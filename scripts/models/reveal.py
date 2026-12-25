"""Offline hero. Run from the project root, using a scratch directory for the intermediate GLB.
Blender -b --factory-startup --python scripts/models/reveal.py -- --from /path/to/raw_GSM/smartphone.glb --to /tmp/model.glb --out /tmp/frames
"""
import sys
import os
import math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from internals import given, bpy, studio, material, linear, MM
from logo import inlay
from common import picture
import numpy as np
from mathutils import Quaternion, Vector

scene = bpy.context.scene
objects = bpy.data.objects
def shader(name, **settings):
    mat = bpy.data.materials[name]
    node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for key, value in settings.items():
        socket = node.inputs[key.replace('_', ' ')]
        for link in list(socket.links):
            mat.node_tree.links.remove(link)
        socket.default_value = (*linear(value), 1) if isinstance(value, str) else value
    return node

for name, tint in {
    'BurgundyGlass':'#71757B', 'BurgundyMetal':'#878A90', 'BurgundyRing':'#9199A1',
    'Chamfer':'#DDE0E3', 'Antenna':'#67696B', 'Control':'#686C71', 'Inside':'#454748',
    'Steel':'#CDD1D5', 'Copper':'#E79354', 'Contacts':'#FFD079'
}.items():
    shader(name, Base_Color=tint)
shader('BurgundyGlass', Roughness=0.35, Metallic=0.34, Coat_Weight=0.28)
shader('CoverGlass', Transmission_Weight=0.92, Alpha=0.23, IOR=1.48, Coat_Weight=0.12)
# Surface of the lit OLED, independently visible through the separated cover glass.
screen = shader('Screen', Base_Color='#060609', Metallic=0.78, Roughness=0.15)
def wallpaper():
    y,x = np.mgrid[-1:1:2048j,-.48:.48:1024j]
    luma = np.zeros_like(y)
    for i in range(10):
        radius = np.hypot((x + .63 - i*.037), (y - .48 + i*.12) * .68)
        edge = radius - .46 - i*.094
        ribbon = .7*np.exp(-abs(edge)*160) + .58*np.exp(-abs(edge)*11)*(edge < 0)
        luma = np.where(edge > 0, np.maximum(luma,ribbon), np.where(edge > -.07, ribbon, luma))
    return picture('Orbit', np.dstack([luma*.88,luma*.93,luma]))
tree = bpy.data.materials['Screen'].node_tree
texture = tree.nodes.new('ShaderNodeTexImage')
texture.image = wallpaper()
panel = objects['Panel'].data
layer = panel.uv_layers.active or panel.uv_layers.new()
for poly in panel.polygons:
    if panel.materials[poly.material_index].name == 'Screen':
        for index in poly.loop_indices:
            coord = panel.vertices[panel.loops[index].vertex_index].co / MM
            layer.data[index].uv = (coord.x / 68 + .5, coord.z / 150)
tree.links.new(texture.outputs['Color'],screen.inputs['Emission Color'])

for mat in bpy.data.materials:
    if mat.name.startswith('OpticGlass') or mat.name.endswith(('Inner','Front')):
        shader(mat.name, Roughness=0.075, Coat_Roughness=0.075)
back = objects['Back']
top = max(v.co.y for v in back.data.vertices if abs(v.co.z-0.065)<0.035)/MM
print('Back surface', top)
badge = inlay(20, (0, 68), top+0.02, material('Satin','#73777D',0.28,0.78),
               material('Polish','#EBEFF3',0.18,1),material('Etch','#44474B',0.4))
for o in badge:
    o.parent = back

studio(sun=(-4, 6, 5), window=((-4, 4, 7), 1.15, 6, -34, 8))
camera = objects.new('Camera', bpy.data.cameras.new('Camera'))
scene.collection.objects.link(camera)
scene.camera = camera
camera.rotation_euler = (math.pi/2, 0, 0)
cam = camera.data
cam.clip_start = 0.003
cam.sensor_fit = 'VERTICAL'
cam.sensor_height = 24
cam.dof.use_dof = True
cam.dof.aperture_blades = 9

# Each stage uses the same dimensions, in mm. Pivot each module around its own centre.
groups = [
    ('LayerDisplay', (0,-5,75), {'Glass':-21}),
    ('Chassis', (0,0,75), {}),
    ('LayerBoard', (0,0,106), {'Die':5}),
    ('LayerPower', (0,0,33), {'Coil':10, 'Foot':4}),
    ('LayerCameras', (14,0,128), {'Rings':20,'Optic1':15,'Optic2':10,'Optic3':5}),
    ('Back', (0,3,75), {})
]
def rotation(yaw, pitch, roll):
    return Quaternion((1,0,0), math.radians(pitch)) @ Quaternion((0,1,0),math.radians(roll)) @ Quaternion((0,0,1),math.radians(yaw))

# View height, camera distance, aperture and focus offset. Increasing distance compresses depth.
shots = [(137,420,12,0),(251,490,14,0),(181,380,8,0),(174,375,8,0),
         (103,260,8,-4),(95,235,8,-5),(67,180,11,-10),(248,475,14,0),(171,410,12,0)]
# Fixed seats in the far field keep the parts circling the plane of focus.
seats = [(-.65,.39,57,38,-28),(.58,-.45,218,49,-36),(-.52,-.37,201,23,-32),
         (.46,.40,210,14,42),(-.26,.49,209,24,-15),(.71,.02,126,25,30)]
closeups = [(31,-11,-40),(51,-24,36),(202,28,-19),(148,24,22),(223,-14,-13)]
def pose(key, i):
    name, pivot, pieces = groups[i]
    pivot = Vector(pivot)
    if key in (0,1,7,8):
        rot = rotation(*{0:(201,-42,-68),1:(119,-21,-28),7:(243,-21,26),8:(203,-22,46)}[key])
        gap = [-53,0,23,23,56,99][i] if key in (1,7) else 0
        pos = rot @ (pivot - Vector((0,18 if key in (1,7) else 0,75)) + Vector((0,gap,0)))
        return pos,rot,0.72 if key in (1,7) else 0
    if key-2 == i:
        return Vector((0,0,0)), rotation(*closeups[i]), 1
    x,z,yaw,pitch,roll = seats[i]
    h,dist,*_ = shots[key]
    depth = 235 + (i%3)*42
    scale = h*(1+depth/dist)
    return Vector((x*scale, depth, z*scale)), rotation(yaw+6*(key-4),pitch,roll+10*(key-4)), .5

def place(frame):
    a = min(7,frame//24)
    u = frame/24-a
    t = u*u*(3-2*u)
    def mix(x,y):
        return x+(y-x)*t
    h,d,f,offset = [mix(x,y) for x,y in zip(shots[a],shots[a+1])]
    camera.location = (0,-d*MM,0)
    cam.lens = 24*d/h
    cam.dof.focus_distance = (d+offset)*MM
    cam.dof.aperture_fstop = f
    for i,(name,pivot,pieces) in enumerate(groups):
        p,r,s = pose(a,i)
        q,k,v = pose(a+1,i)
        obj = objects[name]
        obj.rotation_mode = 'QUATERNION'
        rot = r.slerp(k,t)
        obj.rotation_quaternion = rot
        centre = p.lerp(q,t)
        if a in (0,7):
            # All the parts travel on the same axis until clear of the chassis.
            centre = rot @ (r.inverted() @ p).lerp(k.inverted() @ q,t)
        # Keep the departing and incoming part near the focal plane as they pass.
        if 2 <= a <= 5 and i in (a-2,a-1):
            reach = t if i == a-2 else 1-t
            inside, outside = (p,q) if i == a-2 else (q,p)
            centre = inside.lerp(outside,reach**2)
            centre.y = inside.y + (outside.y-inside.y)*reach**3
        obj.location = (centre - rot @ Vector(pivot))*MM
        for part,gap in pieces.items():
            objects[part].location.y = gap * mix(s,v)*MM

scene.render.engine = 'CYCLES'
scene.cycles.max_bounces = 5
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 3
scene.cycles.use_denoising = True
scene.render.use_persistent_data = True
prefs = bpy.context.preferences.addons['cycles'].preferences
if sys.platform == 'darwin':
    prefs.compute_device_type = 'METAL'
    prefs.refresh_devices()
    for device in prefs.devices:
        device.use = device.type == 'METAL'
    if any(d.use for d in prefs.devices):
        scene.cycles.device = 'GPU'
# A white cyclorama visible to the camera, with studio cards remaining visible in reflections.
scene.render.film_transparent = False
room = objects['Room']
room.visible_camera = True
tree = room.data.materials[0].node_tree
ray = tree.nodes.new('ShaderNodeLightPath')

tree.nodes['Emission'].inputs['Color'].default_value = (1,1,1,1)
tree.nodes['Emission'].inputs['Strength'].default_value = 0.26
# Keep the environment at the original brightness for indirect rays.
def mist(mat, amount, shade):
    tree = mat.node_tree
    out = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
    old = out.inputs[0].links[0].from_socket
    mix = tree.nodes.new('ShaderNodeMixShader')
    white = tree.nodes.new('ShaderNodeEmission')
    white.inputs[0].default_value = (shade,shade,shade,1)
    tree.links.new(old,mix.inputs[1])
    tree.links.new(white.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],out.inputs[0])
    if amount is not None:
        tree.links.new(amount,mix.inputs[0])
    return mix.inputs[0]
mist(room.data.materials[0],ray.outputs['Is Camera Ray'],16)
def haze():
    fades = []
    for group,_,parts in groups:
        owner = objects[group]
        local = {}
        for obj in [owner,*owner.children_recursive]:
            for slot in obj.material_slots:
                mat = slot.material
                if mat not in local:
                    unique = mat.copy()
                    local[mat] = unique
                    fades.append((owner,mist(unique,None,1.1)))
                slot.material = local[mat]
    return fades
fades = haze()
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.compression = 12
scene.render.resolution_percentage = 100
os.makedirs(given['out'],exist_ok=True)
# --cases 1 renders the last frame once for each finish in magsafe.py, seated on the phone. Same pose,
# lens and light, so the page can blend them in place: case-1.png, case-2.png and so on.
frames = [int(i) for i in given['frames'].split(',') if i] if 'frames' in given else range(193)
jobs = [(f'{frame:03}', frame, None) for frame in frames]
wear = None
if 'cases' in given:
    from magsafe import make_case
    count, wear = make_case(top)
    jobs = [(f'case-{index+1}', 192, index) for index in range(count)]
    # The emblem lies under the shell.
    for part in badge:
        part.hide_render = True

for name, frame, finish in jobs:
    path = os.path.join(given['out'],name+'.png')
    if 'frames' not in given and os.path.exists(path):
        continue
    key = frame % 24 == 0
    size = int(given.get('height', 1440 if key else 1080))
    scene.render.resolution_x, scene.render.resolution_y = size*3//2, size
    scene.cycles.samples = int(given.get('samples', 28 if key else 10))
    place(frame)
    if wear:
        wear(finish, objects['Back'].rotation_quaternion)

    # The display wakes up as it leaves the chassis, and sleeps as it rotates away.
    light = min(1,max(0,(frame-36)/6),max(0,(63-frame)/6))
    for mat in bpy.data.materials:
        if mat.name.startswith('Screen.'):
            node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            node.inputs['Emission Strength'].default_value = light * 0.9
    for obj, socket in fades:
        socket.default_value = 0.49 * max(0,min(1,(obj.location.y-0.09)/0.16))
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)

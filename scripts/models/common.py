"""Shared by the model scripts in this folder. They run inside Blender, started by
scripts/sync-models.mjs, read one original from raw_GSM and never write there.

Lengths are millimetres. Blender's axes: X to the right, Z up, and the model's front looks
along -Y. glTF turns that into Y up and front along +Z.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector

MM = 0.001


def arguments():
    """What sync-models.mjs passes after "--": the original, the result, and any extras."""
    given = sys.argv[sys.argv.index("--") + 1:]
    return {name[2:]: value for name, value in zip(given[::2], given[1::2])}


def open_original(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    # Keep every part where it is, but without parents or a scale of its own.
    parts = {}
    for item in list(bpy.data.objects):
        if item.type != "MESH":
            continue
        world = item.matrix_world.copy()
        item.parent = None
        item.data.transform(world)
        item.matrix_world = Matrix.Identity(4)
        parts[item.name] = item
    for item in list(bpy.data.objects):
        if item.type != "MESH":
            bpy.data.objects.remove(item)
    return parts


def discard(*items):
    for item in items:
        bpy.data.objects.remove(item, do_unlink=True)


# ------------------------------------------------------------------ colour and materials

def linear(colour):
    """"#4D1821" as the linear numbers a renderer works with."""
    values = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values)


def material(name, colour, rough, metal=0.0, *, coat=0.0, coat_rough=0.03, specular=None, film=None, film_share=0.6, glow=None, grain=None):
    """`film` is the thickness in nanometres of a lens coating, `film_share` how much of its colour shows. `grain` is (normal, roughness) images and their depth."""
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    made.use_backface_culling = True
    shader = next(node for node in made.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    put = lambda socket, value: setattr(shader.inputs[socket], "default_value", value)
    put("Base Color", (*(linear(colour) if isinstance(colour, str) else colour), 1))
    put("Roughness", rough)
    put("Metallic", metal)
    if coat:
        put("Coat Weight", coat)
        put("Coat Roughness", coat_rough)
    if specular is not None:
        put("Specular IOR Level", specular / 2)
    if film:
        put("Thin Film Thickness", film)
        put("Thin Film IOR", 1.38)
        # The exporter only writes the coating when this node says how strong it is.
        from io_scene_gltf2.blender.com.material_helpers import create_settings_group, get_gltf_node_name

        name = get_gltf_node_name()
        extra = made.node_tree.nodes.new("ShaderNodeGroup")
        extra.node_tree = bpy.data.node_groups.get(name) or create_settings_group(name)
        extra.inputs["Iridescence Factor"].default_value = film_share
    if glow:
        put("Emission Color", (*linear(glow[0]), 1))
        put("Emission Strength", glow[1])
    if grain:
        normal_image, rough_image, depth = grain
        nodes, links = made.node_tree.nodes, made.node_tree.links
        picture = nodes.new("ShaderNodeTexImage")
        picture.image = normal_image
        bump = nodes.new("ShaderNodeNormalMap")
        bump.inputs["Strength"].default_value = depth
        links.new(picture.outputs["Color"], bump.inputs["Color"])
        links.new(bump.outputs["Normal"], shader.inputs["Normal"])
        if rough_image:
            # The picture varies around white, and the factor above keeps its meaning.
            other = nodes.new("ShaderNodeTexImage")
            other.image = rough_image
            split = nodes.new("ShaderNodeSeparateColor")
            links.new(other.outputs["Color"], split.inputs["Color"])
            scale = nodes.new("ShaderNodeMath")
            scale.operation = "MULTIPLY"
            scale.inputs[1].default_value = rough
            links.new(split.outputs["Green"], scale.inputs[0])
            links.new(scale.outputs["Value"], shader.inputs["Roughness"])
    return made


def blurred(noise, x, y):
    """Smooths noise in a way that repeats at the edges, so the picture tiles."""
    rows, columns = noise.shape
    fx, fy = np.fft.fftfreq(columns)[None, :], np.fft.fftfreq(rows)[:, None]
    soft = np.exp(-2 * (np.pi ** 2) * ((fx * x) ** 2 + (fy * y) ** 2))
    out = np.real(np.fft.ifft2(np.fft.fft2(noise) * soft))
    return (out - out.mean()) / out.std()


def grain_pictures(name, seed, streak=0.45, size=512):
    """Blasted and lightly brushed metal: fine isotropic grain under short streaks that run up and down."""
    rng = np.random.default_rng(seed)
    fine = blurred(rng.standard_normal((size, size)), 1.1, 1.1)
    streaks = blurred(rng.standard_normal((size, size)), 0.8, 9)
    height = (1 - streak) * fine + streak * streaks
    # Slopes of that height, repeated at the edges, as a tangent-space normal picture.
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / 2
    dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / 2
    normal = np.dstack([-dx * 0.5, -dy * 0.5, np.ones_like(dx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    # Only fine detail: anything wider than a grain would show the picture repeating across a flat back.
    rough = np.clip(0.86 + 0.045 * streak * streaks + 0.035 * fine, 0, 1)
    packed = np.dstack([np.ones_like(rough), rough, np.ones_like(rough)])
    return picture(f"{name}Normal", normal * 0.5 + 0.5), picture(f"{name}Rough", packed)


def picture(name, pixels):
    rows, columns, _ = pixels.shape
    image = bpy.data.images.new(name, columns, rows, alpha=False, float_buffer=False)
    image.colorspace_settings.name = "Non-Color"
    flat = np.ones((rows, columns, 4), dtype=np.float32)
    flat[:, :, :3] = pixels
    image.pixels.foreach_set(flat.ravel())
    image.update()
    image.pack()
    return image


# ------------------------------------------------------------------ meshes

def part(name, vertices, faces, materials, slots=None, *, sharp=32, uv=None):
    """A new mesh from millimetres. `slots` names the material of each face."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([Vector(v) * MM for v in vertices], [], faces)
    for one in materials if isinstance(materials, (list, tuple)) else [materials]:
        mesh.materials.append(one)
    if slots:
        mesh.polygons.foreach_set("material_index", slots)
    if uv:
        layer = mesh.uv_layers.new(name="UVMap")
        for loop in mesh.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    mesh.validate()
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    smooth(item, sharp)
    return item


def smooth(item, degrees=32):
    item.data.shade_smooth()
    item.data.set_sharp_from_angle(angle=math.radians(degrees))


def apply(item, kind, **settings):
    """Adds one modifier and keeps its result."""
    modifier = item.modifiers.new(kind, kind)
    for name, value in settings.items():
        setattr(modifier, name, value)
    bpy.context.view_layer.update()
    result = bpy.data.meshes.new_from_object(item.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    item.modifiers.clear()
    old, item.data = item.data, result
    name = old.name
    bpy.data.meshes.remove(old)
    item.data.name = name
    return item


def cut(item, *tools):
    """Takes the shape of each tool out of a closed part."""
    for tool in tools:
        apply(item, "BOOLEAN", operation="DIFFERENCE", solver="EXACT", object=tool)
        discard(tool)
    return item


def join(name, items):
    bpy.ops.object.select_all(action="DESELECT")
    for item in items:
        item.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
    if len(items) > 1:
        bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    joined.name = joined.data.name = name
    return joined


def plain(item):
    """Takes the old vertex colours off. A glTF viewer multiplies them into the material's own colour."""
    while item.data.color_attributes:
        item.data.color_attributes.remove(item.data.color_attributes[0])
    return item


def recolour(item, choose):
    """Turns an original's vertex colours into materials: `choose` gets a face's linear colour. Then the colours go."""
    mesh = item.data
    colours = mesh.color_attributes[0]
    corner = colours.domain == "CORNER"
    picks = []
    for face in mesh.polygons:
        sample = [colours.data[i].color for i in (face.loop_indices if corner else face.vertices)]
        picks.append(choose(tuple(sum(c[k] for c in sample) / len(sample) for k in range(3))))
    names = list(dict.fromkeys(picks))
    mesh.materials.clear()
    for one in names:
        mesh.materials.append(one)
    mesh.polygons.foreach_set("material_index", [names.index(one) for one in picks])
    mesh.update()
    return plain(item)


def box_uv(item, tile):
    """Lays a repeating picture on every face from the side it looks to. `tile` millimetres to a repeat."""
    mesh = item.data
    layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for face in mesh.polygons:
        x, y, z = (abs(v) for v in face.normal)
        for index in face.loop_indices:
            point = mesh.vertices[mesh.loops[index].vertex_index].co / MM
            u, v = (point.x, point.z) if y >= x and y >= z else (point.y, point.z) if x >= z else (point.y, point.x)
            layer.data[index].uv = (u / tile, v / tile)
    return item


def rounded(width, height, radius, steps=12, fullness=2.35):
    """A rounded rectangle, anticlockwise from the right, its corners a little fuller than a circle as on the
    real devices. `radius` is one number, or two: for the upper and the lower corners."""
    points = []
    upper, lower = radius if isinstance(radius, tuple) else (radius, radius)
    for quarter, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)]):
        radius = max(0.01, upper if sy > 0 else lower)
        for i in range(steps + 1):
            angle = quarter * math.pi / 2 + (i / steps) * math.pi / 2
            c, s = abs(math.cos(angle)), abs(math.sin(angle))
            points.append((
                sx * (width / 2 - radius + radius * c ** (2 / fullness)),
                sy * (height / 2 - radius + radius * s ** (2 / fullness)),
            ))
    return points


def skin(name, loops, materials, slots=None, *, ends=(True, True), sharp=32):
    """A closed surface through loops with the same number of points. `slots` has one entry for each band between two loops."""
    count = len(loops[0])
    vertices = [point for loop in loops for point in loop]
    faces, marks = [], []
    for row in range(len(loops) - 1):
        for i in range(count):
            j = (i + 1) % count
            faces.append((row * count + i, row * count + j, (row + 1) * count + j, (row + 1) * count + i))
            marks.append(slots[row] if slots else 0)
    if ends[0]:
        faces.append(tuple(reversed(range(count))))
        marks.append(slots[0] if slots else 0)
    if ends[1]:
        faces.append(tuple((len(loops) - 1) * count + i for i in range(count)))
        marks.append(slots[-1] if slots else 0)
    return part(name, vertices, faces, materials, marks, sharp=sharp)


def turned(name, at, outline, materials, slots=None, *, sides=72, sharp=28, shape=None):
    """A part turned on a lathe that looks out of the back (+Y). `outline` lists (radius, height) from the
    outside in, `at` is its centre (x, y, z). A third number bends that circle: 0 leaves it round, 1 gives it
    all of `shape(angle)`, a factor on the radius."""
    x, y, z = at
    loops = []
    for radius, height, *bend in outline:
        loop = []
        for i in range(sides):
            angle = -2 * math.pi * i / sides
            r = radius * (1 + (shape(angle) - 1) * bend[0]) if shape and bend else radius
            loop.append((x + math.cos(angle) * r, y + height, z + math.sin(angle) * r))
        loops.append(loop)
    return skin(name, loops, materials, slots, ends=(False, outline[-1][0] > 0.0), sharp=sharp)


def outward(item):
    """Every face looks out. Needed where a part was built from both sides."""
    work = bmesh.new()
    work.from_mesh(item.data)
    bmesh.ops.recalc_face_normals(work, faces=work.faces)
    work.to_mesh(item.data)
    work.free()
    return item


# ------------------------------------------------------------------ pictures

def studio(sun, window=None):
    """The light of src/three/studio.ts and of the scene's one lamp, so a render here has the site's own colours.
    `window` is one more panel: its place, width, height, tilt in degrees and strength."""
    def panel(name, width, height, at, colour, strength, tilt=0):
        x, y, z = at
        mesh = bpy.data.meshes.new(name)
        w, h = width / 2, height / 2
        mesh.from_pydata([(-w, -h, 0), (w, -h, 0), (w, h, 0), (-w, h, 0)], [], [(0, 1, 2, 3)])
        item = bpy.data.objects.new(name, mesh)
        item.location = (x, -z, y)
        item.rotation_euler = ((-item.location).to_track_quat("Z", "Y") @ Quaternion((0, 0, 1), math.radians(tilt))).to_euler()
        light_up(item, colour, strength)

    def light_up(item, colour, strength):
        bpy.context.scene.collection.objects.link(item)
        glow = bpy.data.materials.new(item.name)
        glow.use_nodes = True
        nodes = glow.node_tree.nodes
        nodes.clear()
        emission, output = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
        emission.inputs["Color"].default_value = (*linear(colour), 1)
        emission.inputs["Strength"].default_value = strength
        glow.node_tree.links.new(emission.outputs[0], output.inputs["Surface"])
        item.data.materials.append(glow)
        item.visible_camera = False

    bpy.ops.mesh.primitive_cube_add(size=1)
    room = bpy.context.active_object
    room.name, room.scale = "Room", (24, 24, 14)
    bpy.context.scene.collection.objects.unlink(room)
    light_up(room, "#a3a5a8", 0.66)
    panel("Above", 11, 8, (0, 6.6, 1), "#ffffff", 5.5)
    panel("Left", 2.4, 10, (-10, 1.5, 3), "#fffdf8", 9)
    panel("Right", 1.6, 9, (10, 1, 1.5), "#e6f0ff", 7)
    panel("Front", 9, 3, (0, -1, 11), "#ffffff", 1.1)
    panel("Back", 5, 2, (3, 3, -11), "#ffffff", 4)
    if window:
        at, width, height, tilt, strength = window
        panel("Window", width, height, at, "#ffffff", strength, tilt)
    lamp = bpy.data.lights.new("Sun", "SUN")
    lamp.energy, lamp.angle = 1.5, math.radians(3)
    item = bpy.data.objects.new("Sun", lamp)
    x, y, z = sun
    item.rotation_euler = Vector((x, -z, y)).to_track_quat("Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(item)


def photograph(path, width, height, tall, samples=256, view=None):
    """A view from the front. Straight on and without perspective, `tall` millimetres fill the picture's height.
    `view` is a real camera instead: its distance in metres, its angle in degrees, and how far below the middle
    of what is `tall` it looks, in metres."""
    scene = bpy.context.scene
    camera = scene.camera or bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
    if not scene.camera:
        scene.collection.objects.link(camera)
        scene.camera = camera
    camera.data.sensor_fit = "VERTICAL"
    if view:
        far, angle, below = view
        camera.data.type = "PERSP"
        camera.data.angle = math.radians(angle)
        camera.location = (0, -far, tall / 2 * MM - below)
    else:
        camera.data.type = "ORTHO"
        camera.data.ortho_scale = tall * MM
        camera.location = (0, -2, tall / 2 * MM)
    camera.rotation_euler = (math.pi / 2, 0, 0)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.seed = 95
    preferences = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "CUDA"):
        try:
            preferences.compute_device_type = kind
        except TypeError:
            continue
        preferences.get_devices()
        for device in preferences.devices:
            device.use = True
        scene.cycles.device = "GPU"
        break
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = width, height, 100
    scene.view_settings.view_transform = "Khronos PBR Neutral"
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"PICTURE {path}")


# ------------------------------------------------------------------ the result

def exact_positions():
    """Blender's meshopt writer rounds everything to 12 bits, which bends a thin ring by 0.07 mm.
    Places get more here, about a hundredth of a millimetre, and directions need fewer."""
    from io_scene_gltf2.io.exp import meshopt

    encode = meshopt.MeshoptEncoder.encode_attribute

    def encode_attribute(name, *rest):
        meshopt.EXP_FILTER_BITS = 14 if name == "POSITION" else 8 if name == "NORMAL" else 12
        return encode(name, *rest)

    meshopt.MeshoptEncoder.encode_attribute = staticmethod(encode_attribute)


def export(path, quality=88):
    """Stands the model on the ground, then writes it small: meshopt for shapes, WebP for pictures."""
    exact_positions()
    low = min((item.matrix_world @ v.co).z for item in bpy.data.objects if item.type == "MESH" for v in item.data.vertices)
    for item in bpy.data.objects:
        if item.type == "MESH":
            item.data.transform(Matrix.Translation((0, 0, -low)))
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_image_format="WEBP",
        export_image_quality=quality,
        export_meshopt_compression_enable=True,
        export_meshopt_extension="EXT_meshopt_compression",
    )
    print(f"MADE {path} {os.path.getsize(path)}")

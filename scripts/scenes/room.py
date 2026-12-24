"""What the five night scenes of Reparăm are built from: surfaces, things people have at home, light, and a camera.

Everything here is made by numbers. The devices are the shop's own models (raw_GSM, or what scripts/models
makes of them); no picture, texture or model comes from anywhere else.

Lengths are metres, as in the models. X to the right, Z up, and the camera looks along +Y.
"""
import math
import random

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector


def linear(colour):
    values = [int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values)


def link(item):
    bpy.context.scene.collection.objects.link(item)
    return item


# ------------------------------------------------------------------ surfaces

class Surface:
    """A material whose nodes are written like sentences: `s.link(a, "Color", b, "Base Color")`."""

    def __init__(self, name):
        self.made = bpy.data.materials.new(name)
        self.made.use_nodes = True
        self.nodes, self.links = self.made.node_tree.nodes, self.made.node_tree.links
        self.shader = next(n for n in self.nodes if n.type == "BSDF_PRINCIPLED")

    def put(self, **values):
        for name, value in values.items():
            socket = self.shader.inputs[name.replace("_", " ")]
            socket.default_value = (*linear(value), 1) if isinstance(value, str) else value
        return self

    def node(self, kind, **settings):
        node = self.nodes.new(f"ShaderNode{kind}")
        for name, value in settings.items():
            if hasattr(node, name):
                setattr(node, name, value)
            else:
                node.inputs[name.replace("_", " ")].default_value = value
        return node

    def link(self, a, out, b, into):
        self.links.new(a.outputs[out], b.inputs[into])

    def where(self, scale=(1, 1, 1), turn=(0, 0, 0), kind="Object"):
        place, mapping = self.node("TexCoord"), self.node("Mapping")
        mapping.inputs["Scale"].default_value = scale
        mapping.inputs["Rotation"].default_value = turn
        self.link(place, kind, mapping, "Vector")
        return mapping

    def ramp(self, stops):
        ramp = self.node("ValToRGB")
        points = ramp.color_ramp.elements
        while len(points) < len(stops):
            points.new(0.5)
        for point, (at, colour) in zip(points, stops):
            point.position = at
            point.color = (*linear(colour), 1)
        return ramp

    def bump(self, source, out, strength, distance):
        bump = self.node("Bump", Strength=strength, Distance=distance)
        self.link(source, out, bump, "Height")
        self.link(bump, "Normal", self.shader, "Normal")
        return bump


def plain(name, colour, rough=0.5, metal=0.0, **more):
    return Surface(name).put(Base_Color=colour, Roughness=rough, Metallic=metal, **more).made


def wood(name, dark, light, rough=0.42, along="X", scale=1.0):
    """Planed boards: long uneven grain, fine pores, and a worn satin finish."""
    s = Surface(name)
    stretch = {"X": (1.1, 13, 13), "Y": (13, 1.1, 13)}[along]
    at = s.where(tuple(v * scale for v in stretch))
    rings = s.node("TexNoise", Scale=1.6, Detail=9, Roughness=0.62, Distortion=1.3)
    fine = s.node("TexNoise", Scale=22, Detail=6, Roughness=0.7)
    for noise in (rings, fine):
        s.link(at, "Vector", noise, "Vector")
    mix = s.node("Math", operation="MULTIPLY_ADD")
    mix.inputs[1].default_value, mix.inputs[2].default_value = 0.22, -0.11
    s.link(fine, "Fac", mix, 0)
    add = s.node("Math", operation="ADD")
    s.link(rings, "Fac", add, 0)
    s.link(mix, "Value", add, 1)
    ramp = s.ramp([(0.33, dark), (0.52, light), (0.7, dark)])
    s.link(add, "Value", ramp, "Fac")
    s.link(ramp, "Color", s.shader, "Base Color")
    worn = s.node("MapRange")
    worn.inputs["To Min"].default_value, worn.inputs["To Max"].default_value = rough - 0.12, rough + 0.16
    s.link(rings, "Fac", worn, "Value")
    s.link(worn, "Result", s.shader, "Roughness")
    s.bump(add, "Value", 0.22, 0.0012)
    return s.made


def cloth(name, colour, other=None, thread=900.0, depth=0.0012, fuzz=0.5):
    """Woven or knitted: two crossed waves of thread, a little uneven, with the soft edge light of fibres."""
    s = Surface(name).put(Roughness=0.92, Sheen_Weight=fuzz, Sheen_Roughness=0.45)
    s.shader.inputs["Sheen Tint"].default_value = (*linear(colour), 1)
    at = s.where()
    waves = [s.node("TexWave", bands_direction=side, Scale=thread / 20, Distortion=1.4, Detail=2.0) for side in ("X", "Y")]
    for wave in waves:
        wave.inputs["Detail Scale"].default_value = 2.2
        s.link(at, "Vector", wave, "Vector")
    weave = s.node("Math", operation="MULTIPLY")
    s.link(waves[0], "Fac", weave, 0)
    s.link(waves[1], "Fac", weave, 1)
    patches = s.node("TexNoise", Scale=9, Detail=5)
    s.link(at, "Vector", patches, "Vector")
    ramp = s.ramp([(0.35, colour), (0.7, other or colour)])
    s.link(patches, "Fac", ramp, "Fac")
    s.link(ramp, "Color", s.shader, "Base Color")
    s.bump(weave, "Value", 0.55, depth)
    return s.made


def plaster(name, colour):
    s = Surface(name).put(Base_Color=colour, Roughness=0.9)
    noise = s.node("TexNoise", Scale=60, Detail=8, Roughness=0.6)
    s.link(s.where(), "Vector", noise, "Vector")
    s.bump(noise, "Fac", 0.18, 0.002)
    return s.made


def ceramic(name, colour):
    s = Surface(name).put(Base_Color=colour, Roughness=0.24, Coat_Weight=0.5, Coat_Roughness=0.08)
    noise = s.node("TexNoise", Scale=18, Detail=3)
    s.link(s.where(), "Vector", noise, "Vector")
    s.bump(noise, "Fac", 0.06, 0.002)
    return s.made


def glass(name, colour="#ffffff"):
    return Surface(name).put(Base_Color=colour, Roughness=0.01, Transmission_Weight=1.0, IOR=1.45).made


def glow(name, colour, power):
    s = Surface(name).put(Base_Color="#000000", Roughness=0.4)
    s.shader.inputs["Emission Color"].default_value = (*linear(colour), 1)
    s.shader.inputs["Emission Strength"].default_value = power
    return s.made


def pictured(name, image, rough=0.6, **more):
    """A surface that carries a drawn picture from edge to edge of its UVs."""
    s = Surface(name).put(Roughness=rough, **more)
    source = s.node("TexImage")
    source.image = image
    s.link(source, "Color", s.shader, "Base Color")
    return s.made


# ------------------------------------------------------------------ shapes

def mesh(name, vertices, faces, made=None, smooth=True, uv=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata([Vector(v) for v in vertices], [], faces)
    if uv:
        layer = data.uv_layers.new(name="UVMap")
        for loop in data.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    data.validate()
    if smooth:
        data.shade_smooth()
    if made:
        data.materials.append(made)
    return link(bpy.data.objects.new(name, data))


def box(name, size, at=(0, 0, 0), made=None, edge=0.002, turn=0.0, segments=3):
    """Stands on its `at`, its edges broken like on anything that is really used."""
    work = bmesh.new()
    bmesh.ops.create_cube(work, size=1)
    bmesh.ops.scale(work, vec=size, verts=work.verts)
    bmesh.ops.translate(work, vec=(0, 0, size[2] / 2), verts=work.verts)
    if edge:
        bmesh.ops.bevel(work, geom=work.edges[:], offset=min(edge, min(size) * 0.49), segments=segments, profile=0.5, affect="EDGES")
    data = bpy.data.meshes.new(name)
    work.to_mesh(data)
    work.free()
    data.shade_smooth()
    data.set_sharp_from_angle(angle=math.radians(35))
    if made:
        data.materials.append(made)
    item = link(bpy.data.objects.new(name, data))
    item.location, item.rotation_euler = at, (0, 0, math.radians(turn))
    return item


def lathe(name, outline, at=(0, 0, 0), made=None, sides=96):
    """Turned from (radius, height) pairs, from the bottom up."""
    vertices, faces = [], []
    for radius, height in outline:
        vertices += [(radius * math.cos(2 * math.pi * i / sides), radius * math.sin(2 * math.pi * i / sides), height) for i in range(sides)]
    for row in range(len(outline) - 1):
        faces += [(row * sides + i, row * sides + (i + 1) % sides, (row + 1) * sides + (i + 1) % sides, (row + 1) * sides + i) for i in range(sides)]
    item = mesh(name, vertices, faces, made)
    item.data.set_sharp_from_angle(angle=math.radians(40))
    item.location = at
    return item


def sheet(name, wide, deep, height, made, cells=(160, 120), at=(0, 0, 0), turn=0.0, thick=0.0):
    """A soft surface: `height(x, y)` in metres, over a rectangle around its middle."""
    nx, ny = cells
    vertices = [((i / nx - 0.5) * wide, (j / ny - 0.5) * deep, 0) for j in range(ny + 1) for i in range(nx + 1)]
    vertices = [(x, y, height(x, y)) for x, y, _ in vertices]
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    item = mesh(name, vertices, faces, made, uv=[(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)])
    item.location, item.rotation_euler = at, (0, 0, math.radians(turn))
    if thick:
        solid = item.modifiers.new("Solidify", "SOLIDIFY")
        solid.thickness = thick
    return item


def folds(seed, depth=0.02, size=0.12):
    """The lie of a blanket somebody has just pushed aside: long soft ridges of uneven height."""
    rng = random.Random(seed)
    waves = [(rng.uniform(0, math.pi), rng.uniform(0.6, 1.9) * 2 * math.pi / size, rng.uniform(0, 6.28), rng.uniform(0.35, 1)) for _ in range(6)]

    def height(x, y):
        total = 0.0
        for angle, rate, phase, weight in waves:
            along = x * math.cos(angle) + y * math.sin(angle)
            bend = 0.03 * math.sin((x * math.sin(angle) - y * math.cos(angle)) * 9 + phase)
            total += weight * (1 - abs(math.sin((along + bend) * rate / 2 + phase))) ** 2
        return depth * total / 2.2

    return height


# ------------------------------------------------------------------ things people have

def book(at, size, cover, turn=0.0, pages="#d9cdb4"):
    """Lying down. Size is (wide, deep, thick)."""
    wide, deep, thick = size
    paper = plain("Pages", pages, 0.95)
    parts = [
        box("Cover", (wide, deep, 0.0025), (0, 0, 0), cover, 0.0009),
        box("Pages", (wide - 0.007, deep - 0.009, thick - 0.005), (-0.002, 0, 0.0025), paper, 0.0006),
        box("Cover", (wide, deep, 0.0025), (0, 0, thick - 0.0025), cover, 0.0009),
        box("Spine", (0.003, deep, thick), (wide / 2 - 0.0015, 0, 0), cover, 0.0012),
    ]
    return group("Book", parts, at, turn)


def mug(at, made, turn=0.0, size=1.0, filled="#2a160c"):
    r, h = 0.041 * size, 0.092 * size
    wall = 0.0035
    body = lathe("Mug", [(0.0, 0.002), (r - 0.006, 0.0), (r - 0.001, 0.004), (r, 0.012), (r, h - 0.002), (r - wall / 2, h), (r - wall, h - 0.002), (r - wall, 0.01), (0.0, 0.008)], made=made)
    drink = lathe("Drink", [(0.0, h * 0.8), (r - wall, h * 0.8)], made=plain("Drink", filled, 0.08))
    ring = bpy.data.curves.new("Handle", "CURVE")
    ring.dimensions, ring.bevel_depth, ring.bevel_resolution, ring.resolution_u = "3D", 0.0052 * size, 6, 24
    line = ring.splines.new("BEZIER")
    points = [(r - 0.002, 0, h * 0.8), (r + 0.026 * size, 0, h * 0.68), (r + 0.024 * size, 0, h * 0.36), (r - 0.002, 0, h * 0.2)]
    line.bezier_points.add(len(points) - 1)
    for point, place in zip(line.bezier_points, points):
        point.co, point.handle_left_type, point.handle_right_type = place, "AUTO", "AUTO"
    handle = link(bpy.data.objects.new("Handle", ring))
    ring.materials.append(made)
    return group("Mug", [body, drink, handle], at, turn)


def tumbler(at, level=0.55):
    r, h, wall = 0.033, 0.098, 0.0018
    body = lathe("Tumbler", [(0.0, 0.0), (r * 0.86, 0.0), (r * 0.9, 0.003), (r, h), (r - wall, h), (r * 0.9 - wall, 0.011), (0.0, 0.011)], made=glass("Tumbler", "#f4fbff"))
    top = h * level
    side = lambda z: r * (0.9 + 0.1 * z / h) - wall - 0.0002
    water = lathe("Water", [(0.0, 0.0112), (side(0.011), 0.0112), (side(top), top), (0.0, top)], made=Surface("Water").put(Base_Color="#eef8ff", Roughness=0.0, Transmission_Weight=1.0, IOR=1.33).made)
    return group("Glass", [body, water], at)


def table_lamp(at, shade, base, lit, power, size=1.0):
    """A fabric shade over a turned foot. Its bulb is a real light, so the shade glows and the wall behind it too."""
    foot = lathe("Foot", [(0.0, 0.0), (0.062, 0.0), (0.066, 0.004), (0.06, 0.012), (0.03, 0.02), (0.045, 0.06), (0.052, 0.1), (0.036, 0.15), (0.012, 0.175), (0.009, 0.21), (0.0, 0.21)], made=base)
    s = Surface("Shade").put(Base_Color=shade, Roughness=0.9, Transmission_Weight=0.0, Subsurface_Weight=0.0)
    thin = s.node("BsdfTranslucent")
    thin.inputs["Color"].default_value = (*linear("#f2cf8e"), 1)
    mix, output = s.node("MixShader"), next(n for n in s.nodes if n.type == "OUTPUT_MATERIAL")
    mix.inputs["Fac"].default_value = 0.45
    s.link(s.shader, "BSDF", mix, 1)
    s.link(thin, "BSDF", mix, 2)
    s.link(mix, "Shader", output, "Surface")
    weave = s.node("TexNoise", Scale=240, Detail=2)
    s.link(s.where((1, 1, 0.25)), "Vector", weave, "Vector")
    s.bump(weave, "Fac", 0.3, 0.001)
    hood = lathe("Hood", [(0.118, 0.19), (0.119, 0.191), (0.082, 0.36), (0.081, 0.36), (0.117, 0.19)], made=s.made)
    parts = [foot, hood]
    if lit:
        parts.append(point("Bulb", (0, 0, 0.265), 0.024, "#ffc27e", power))
    item = group("Lamp", parts, at)
    item.scale = (size,) * 3
    return item


def pencil(at, colour, turn, long=0.09, radius=0.0042, roll=0.0):
    """A wax crayon lying down, its paper sleeve a little paler than its tip."""
    tip = [(0.0, long), (radius * 0.35, long - 0.001), (radius * 0.8, long - 0.009), (radius * 0.82, long - 0.0105)]
    wax = plain("Wax", colour, 0.55, Coat_Weight=0.15)
    stick = lathe("Crayon", [(0.0, 0.0), (radius * 0.82, 0.0), (radius * 0.82, 0.004), *reversed(tip)], made=wax, sides=28)
    sleeve = lathe("Sleeve", [(radius * 0.84, 0.005), (radius, 0.0055), (radius, long - 0.016), (radius * 0.84, long - 0.0155)], made=plain("Sleeve", colour, 0.85), sides=28)
    band = lathe("Band", [(radius * 1.005, 0.016), (radius * 1.008, 0.0162), (radius * 1.008, 0.022), (radius * 1.005, 0.0222)], made=plain("Band", "#17151a", 0.8), sides=28)
    item = group("Pencil", [stick, sleeve, band], (at[0], at[1], at[2] + radius))
    item.rotation_euler = (math.pi / 2, math.radians(roll), math.radians(turn))
    return item


def plant(at, seed=3, leaves=13, size=1.0):
    """Long bent leaves in a pot: a dark shape against the window."""
    rng = random.Random(seed)
    green = Surface("Leaf").put(Base_Color="#1d3a22", Roughness=0.42, Coat_Weight=0.2).made
    parts = [lathe("Pot", [(0.0, 0.0), (0.052, 0.0), (0.056, 0.004), (0.07, 0.11), (0.066, 0.112), (0.062, 0.1), (0.0, 0.098)], made=ceramic("Pot", "#b9a68e"))]
    for i in range(leaves):
        turn, long, lift = i * 2.4 + rng.uniform(-0.3, 0.3), rng.uniform(0.2, 0.36), rng.uniform(0.75, 1.35)
        rows, wide = 18, rng.uniform(0.016, 0.026)
        vertices, x, z, pitch = [], 0.012, 0.09, lift
        for k in range(rows + 1):
            t = k / rows
            half = wide * math.sin(math.pi * min(1, t * 0.94 + 0.06)) ** 0.8
            for side in (-1, 0, 1):
                vertices.append((x * math.cos(turn) - side * half * math.sin(turn), x * math.sin(turn) + side * half * math.cos(turn), z + abs(side) * half * 0.35))
            x += math.cos(pitch) * long / rows
            z += math.sin(pitch) * long / rows
            pitch -= 1.7 * t / rows * 1.6
        faces = [(k * 3 + s, k * 3 + s + 1, k * 3 + s + 4, k * 3 + s + 3) for k in range(rows) for s in (0, 1)]
        parts.append(mesh("Leaf", vertices, faces, green))
    item = group("Plant", parts, at)
    item.scale = (size,) * 3
    return item


def frame(at, image, size=(0.13, 0.17), turn=0.0, lean=12.0, wooden=None):
    """A photo in a frame, leaning back on its foot."""
    wide, tall = size
    rim = 0.013
    parts = []
    for sx in (-1, 1):
        parts.append(box("Side", (rim, 0.014, tall), (sx * (wide - rim) / 2, 0, 0), wooden, 0.0015))
    for z in (0, tall - rim):
        parts.append(box("Rail", (wide, 0.014, rim), (0, 0, z), wooden, 0.0015))
    w, h = wide / 2 - rim * 0.8, tall - rim * 0.8
    parts.append(mesh("Photo", [(-w, -0.001, rim * 0.8), (w, -0.001, rim * 0.8), (w, -0.001, h), (-w, -0.001, h)], [(0, 1, 2, 3)], pictured("Photo", image, 0.35, Coat_Weight=0.6), uv=[(0, 0), (1, 0), (1, 1), (0, 1)]))
    item = group("Frame", parts, at)
    item.rotation_euler = (math.radians(-lean), 0, math.radians(turn))
    return item


def group(name, items, at=(0, 0, 0), turn=0.0):
    holder = link(bpy.data.objects.new(name, None))
    for item in items:
        item.parent = holder
    holder.location, holder.rotation_euler = at, (0, 0, math.radians(turn))
    return holder


# ------------------------------------------------------------------ light

def area(name, at, towards, size, colour, power, spread=180.0):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.shape, lamp.size, lamp.size_y = "RECTANGLE", *size
    lamp.color, lamp.energy, lamp.spread = linear(colour), power, math.radians(spread)
    item = link(bpy.data.objects.new(name, lamp))
    item.location = at
    item.rotation_euler = (Vector(at) - Vector(towards)).to_track_quat("Z", "Y").to_euler()
    item.visible_camera = False
    return item


def point(name, at, radius, colour, power):
    lamp = bpy.data.lights.new(name, "POINT")
    lamp.shadow_soft_size, lamp.color, lamp.energy = radius, linear(colour), power
    item = link(bpy.data.objects.new(name, lamp))
    item.location = at
    item.visible_camera = False
    return item


def city(seed, at, wide, tall, count=70, power=1.0, size=0.012):
    """The windows across the street, a long way out of focus."""
    rng = random.Random(seed)
    tones = [("#ffb45e", 5.0), ("#ffd9a0", 4.0), ("#ff8a3c", 5.5), ("#9fc4ff", 3.0), ("#ff5a48", 4.0)]
    mades = [glow(f"City{i}", colour, strength * power) for i, (colour, strength) in enumerate(tones)]
    for _ in range(count):
        x, z = rng.gauss(0, 0.28) * wide, rng.random() ** 1.5 * tall
        bpy.ops.mesh.primitive_uv_sphere_add(radius=size * rng.uniform(0.5, 1.25), segments=12, ring_count=8, location=(at[0] + x, at[1] + rng.uniform(-0.2, 0.2), at[2] + z))
        bpy.context.active_object.data.materials.append(rng.choices(mades, [5, 5, 3, 2, 1])[0])


def world(colour, power):
    room = bpy.data.worlds.new("Night")
    bpy.context.scene.world = room
    room.use_nodes = True
    back = next(n for n in room.node_tree.nodes if n.type == "BACKGROUND")
    back.inputs["Color"].default_value = (*linear(colour), 1)
    back.inputs["Strength"].default_value = power


# ------------------------------------------------------------------ devices and their displays

def device(path, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    """Brings a model in under one holder, and says which of its parts is called what."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [item for item in bpy.data.objects if item not in before]
    holder = link(bpy.data.objects.new("Device", None))
    parts = {}
    for item in new:
        if item.parent is None:
            item.parent = holder
        if item.type == "MESH":
            parts[item.name.split(".")[0]] = item
            for made in item.data.materials:
                made.use_backface_culling = False
    holder.location, holder.scale = at, (size,) * 3
    holder.rotation_euler = tuple(math.radians(v) for v in turn)
    bpy.context.view_layer.update()
    return holder, parts


def lay_uv(item):
    """Left to right and bottom to top across a flat display, whichever way it leans."""
    data = item.data
    flat = np.array([tuple(item.matrix_basis @ v.co) for v in data.vertices])
    low, high = flat.min(0), flat.max(0)
    # The two axes it is wide in: X, and the longer of the others.
    up = 2 if high[2] - low[2] > high[1] - low[1] else 1
    layer = data.uv_layers.get("Face") or data.uv_layers.new(name="Face")
    for loop in data.loops:
        p = flat[loop.vertex_index]
        layer.data[loop.index].uv = ((p[0] - low[0]) / (high[0] - low[0]), (p[up] - low[up]) / (high[up] - low[up]))
    data.uv_layers.active = layer


def shattered(name, seed, hit, aspect, size=1400, rays=15, rings=6, reach=1.25):
    """
    Glass that has been dropped once: rays that run out from where it was hit, a few arcs between them, and
    splinters that lean a little, each its own way, so what they mirror no longer fits together.
    Returns two pictures: the normals with the lines' strength, and the lines with how far along the break they are.
    """
    rng = np.random.default_rng(seed)
    tall, wide = size, int(size * aspect)
    v, u = np.mgrid[0:tall, 0:wide].astype(np.float32)
    x, y = (u / wide - hit[0]) * aspect, (v / tall) - hit[1]
    noise = np.zeros((tall, wide), np.float32)
    for rate, weight in ((5, 0.05), (13, 0.022), (41, 0.007)):
        a, b, c, d = rng.uniform(0, 6.28, 4)
        noise += weight * (np.sin(x * rate + a + 1.7 * np.sin(y * rate * 0.6 + b)) + np.sin(y * rate * 1.13 + c + 1.4 * np.sin(x * rate * 0.7 + d))) / 2
    r = np.hypot(x, y)
    turn = np.arctan2(y, x) + noise * (1.6 + 0.5 / (r + 0.08))
    edges = np.sort((np.arange(rays) + rng.uniform(-0.36, 0.36, rays)) / rays * 2 * np.pi - np.pi)
    ray = np.searchsorted(edges, turn) % rays
    # Every slice is broken across at places of its own; some run to the rim in one piece.
    across = np.sort(rng.uniform(0.02, 0.92, (rays, rings)) ** 1.25 * reach, axis=1)
    across[rng.random((rays, rings)) < 0.3] = 9
    ring = np.zeros((tall, wide), np.int32)
    bent = r + noise * 0.55
    for k in range(rings):
        ring += bent > across[ray, k]
    cell = ray * (rings + 1) + ring
    # Not every ray gets as far as the rim.
    ends = rng.uniform(0.35, 1.6, rays) * reach
    line = np.zeros((tall, wide), np.float32)
    for dy, dx in ((0, 1), (1, 0)):
        other_ray, other_ring = np.roll(ray, (-dy, -dx), (0, 1)), np.roll(ring, (-dy, -dx), (0, 1))
        line = np.maximum(line, ((other_ray != ray) & (r < ends[ray])) | (other_ring != ring))
    line[0] = line[-1] = 0
    line[:, 0] = line[:, -1] = 0

    def soft(field, by):
        fx, fy = np.fft.rfftfreq(wide)[None, :], np.fft.fftfreq(tall)[:, None]
        return np.fft.irfft2(np.fft.rfft2(field) * np.exp(-2 * np.pi ** 2 * by ** 2 * (fx ** 2 + fy ** 2)), field.shape)

    thin = np.clip(soft(line, size / 1500) * 2.6, 0, 1)
    dust = np.exp(-((r / 0.026) ** 2)) * np.clip(0.55 + 9 * soft(rng.standard_normal((tall, wide)).astype(np.float32), 1.3), 0, 1)
    lines = np.clip(thin * np.clip(1.15 - 0.45 * r, 0.45, 1) + dust, 0, 1)
    lean = rng.normal(0, 0.016, (rays * (rings + 1), 2)).astype(np.float32)
    dx, dy = lean[cell, 0], lean[cell, 1]
    slope = soft(line, size / 900)
    gx, gy = np.gradient(slope, axis=1), np.gradient(slope, axis=0)
    normal = np.dstack([dx - gx * 1.6, dy - gy * 1.6, np.ones_like(dx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    along = np.clip(r / (reach * 0.95), 0, 1)
    return picture(f"{name}Normal", normal * 0.5 + 0.5), picture(f"{name}Lines", np.dstack([lines, along, lines]))


def picture(name, pixels):
    tall, wide, _ = pixels.shape
    image = bpy.data.images.new(name, wide, tall, alpha=False, float_buffer=False)
    image.colorspace_settings.name = "Non-Color"
    flat = np.ones((tall, wide, 4), np.float32)
    flat[:, :, :3] = pixels
    image.pixels.foreach_set(flat.ravel())
    image.update()
    image.pack()
    return image


def display(item, image, lit, power=2.2, crack=None):
    """The glass over a display. Dark, it only mirrors the room; broken, it mirrors it in pieces."""
    lay_uv(item)
    s = Surface("Display").put(Base_Color="#020204", Roughness=0.06, Specular_IOR_Level=0.55, Coat_Weight=0.35, Coat_Roughness=0.03)
    place = s.node("UVMap")
    place.uv_map = "Face"
    if lit and image:
        source = s.node("TexImage")
        source.image = image
        s.link(place, "UV", source, "Vector")
        s.link(source, "Color", s.shader, "Emission Color")
        s.shader.inputs["Emission Strength"].default_value = power
    if crack and not lit:
        normal, lines = (s.node("TexImage") for _ in range(2))
        normal.image, lines.image = crack
        for source in (normal, lines):
            s.link(place, "UV", source, "Vector")
        # In world space the display leans, so the normals must follow its own tangents.
        lean = s.node("NormalMap", uv_map="Face", Strength=1.0)
        s.link(normal, "Color", lean, "Color")
        s.link(lean, "Normal", s.shader, "Normal")
        s.link(lean, "Normal", s.shader, "Coat Normal")
        split = s.node("SeparateColor")
        s.link(lines, "Color", split, "Color")
        ramp = s.ramp([(0.0, "#020204"), (1.0, "#c4ccd8")])
        s.link(split, "Red", ramp, "Fac")
        s.link(ramp, "Color", s.shader, "Base Color")
        rough = s.node("MapRange")
        rough.inputs["To Min"].default_value, rough.inputs["To Max"].default_value = 0.06, 0.6
        s.link(split, "Red", rough, "Value")
        s.link(rough, "Result", s.shader, "Roughness")
    item.data.materials.clear()
    item.data.materials.append(s.made)
    for face in item.data.polygons:
        face.material_index = 0
    item["display"] = True
    item["lines"] = crack[1].name if crack else ""
    return item


def glint(item, power, colour="#9db8ee", wide=0.5, tall=0.9, aside=(0.0, 0.0), far=1.3):
    """What a dark display mirrors: a pale piece of the room behind the camera, put exactly where this glass
    looks. Broken glass takes it apart, and that is how one sees that it is broken."""
    bpy.context.view_layer.update()
    face = max(item.data.polygons, key=lambda one: one.area)
    turn = item.matrix_world.to_3x3()
    normal = (turn @ face.normal).normalized()
    corners = [item.matrix_world @ v.co for v in item.data.vertices]
    middle = sum(corners, Vector()) / len(corners)
    eye = (bpy.context.scene.camera.matrix_world.translation - middle).normalized()
    if normal.dot(eye) < 0:
        normal.negate()
    way = (2 * normal.dot(eye) * normal - eye).normalized()
    side = way.cross(Vector((0, 0, 1))).normalized()
    at = middle + way * far + side * aside[0] + side.cross(way) * aside[1]
    return area("Glint", at, middle, (wide, tall), colour, power, 120)


# ------------------------------------------------------------------ the picture

def camera(at, towards, lens, focus, stop, roll=0.0):
    data = bpy.data.cameras.new("Camera")
    data.lens, data.sensor_width = lens, 36
    data.dof.use_dof, data.dof.aperture_fstop = True, stop
    data.dof.focus_distance = (Vector(focus) - Vector(at)).length
    data.dof.aperture_blades = 9
    item = link(bpy.data.objects.new("Camera", data))
    item.location = at
    look = (Vector(at) - Vector(towards)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    item.rotation_euler = (look @ Matrix.Rotation(math.radians(roll), 4, "Z")).to_euler()
    bpy.context.scene.camera = item
    return item


def on_gpu():
    preferences = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("METAL", "OPTIX", "CUDA"):
        try:
            preferences.compute_device_type = kind
        except TypeError:
            continue
        preferences.get_devices()
        for one in preferences.devices:
            one.use = True
        return "GPU"
    return "CPU"


def shoot(path, wide, tall, samples, exposure=0.0):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = on_gpu()
    scene.cycles.samples, scene.cycles.use_adaptive_sampling, scene.cycles.adaptive_threshold = samples, True, 0.012
    scene.cycles.use_denoising, scene.cycles.seed = True, 95
    scene.cycles.max_bounces, scene.cycles.transparent_max_bounces = 10, 12
    scene.cycles.sample_clamp_indirect = 6
    scene.cycles.caustics_reflective = scene.cycles.caustics_refractive = False
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = wide, tall, 100
    scene.view_settings.view_transform, scene.view_settings.look = "AgX", "AgX - Medium High Contrast"
    scene.view_settings.exposure = exposure
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGB"
    scene.render.image_settings.color_depth = "16"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"PICTURE {path}")


def chart(path, wide, tall, near, far, samples=48):
    """The same view as numbers. Red: how near. Green: display or not. Blue: the break, stronger the further it is from where it began."""
    def measured(name, shown=None):
        made = bpy.data.materials.new(name)
        made.use_nodes = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        nodes.clear()
        eye, span, join = nodes.new("ShaderNodeCameraData"), nodes.new("ShaderNodeMapRange"), nodes.new("ShaderNodeCombineColor")
        emit, out = nodes.new("ShaderNodeEmission"), nodes.new("ShaderNodeOutputMaterial")
        for key, value in {"From Min": near, "From Max": far, "To Min": 1.0, "To Max": 0.0}.items():
            span.inputs[key].default_value = value
        links.new(eye.outputs["View Distance"], span.inputs["Value"])
        links.new(span.outputs["Result"], join.inputs["Red"])
        if shown is not None:
            join.inputs["Green"].default_value = 1
            if shown:
                place, lines, split, by = nodes.new("ShaderNodeUVMap"), nodes.new("ShaderNodeTexImage"), nodes.new("ShaderNodeSeparateColor"), nodes.new("ShaderNodeMath")
                place.uv_map, lines.image = "Face", bpy.data.images[shown]
                links.new(place.outputs["UV"], lines.inputs["Vector"])
                links.new(lines.outputs["Color"], split.inputs["Color"])
                # Lines are at least a third bright, so the shader can tell "no line" from "where it began".
                add = nodes.new("ShaderNodeMath")
                add.operation = "MULTIPLY_ADD"
                add.inputs[1].default_value, add.inputs[2].default_value = 0.66, 0.34
                links.new(split.outputs["Green"], add.inputs[0])
                by.operation = "MULTIPLY"
                links.new(split.outputs["Red"], by.inputs[0])
                links.new(add.outputs["Value"], by.inputs[1])
                links.new(by.outputs["Value"], join.inputs["Blue"])
        links.new(join.outputs["Color"], emit.inputs["Color"])
        links.new(emit.outputs[0], out.inputs["Surface"])
        return made

    base = measured("Chart")
    for item in list(bpy.data.objects):
        if item.type == "LIGHT":
            bpy.data.objects.remove(item)
        elif item.type in ("MESH", "CURVE"):
            made = measured("ChartDisplay", item["lines"]) if "display" in item else base
            if not item.data.materials:
                item.data.materials.append(made)
            for i in range(len(item.data.materials)):
                item.data.materials[i] = made
    world("#000000", 0)
    scene = bpy.context.scene
    scene.cycles.use_denoising, scene.cycles.use_adaptive_sampling, scene.cycles.samples = False, False, samples
    scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = "Raw", "None", 0
    scene.render.resolution_x, scene.render.resolution_y = wide, tall
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f"PICTURE {path}")

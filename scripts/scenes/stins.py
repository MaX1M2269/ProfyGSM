"""The five rooms of Reparăm, each photographed twice from the same place, and once as numbers.

    stins   the device is dead. Moonlight, a street far away, nothing else
    salvat  the same second in the same room, but the device is back and somebody has put a lamp on
    harta   depth, display and cracks, for the page to move the light through the room (see room.chart)

Started by scripts/sync-scenes.mjs:
    Blender -b --python stins.py -- --scene telefon --state stins --device x.glb --screens dir --to x.png --wide 960 --samples 64
"""
import math
import os
import random
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from room import *  # noqa: E402, F403

given = dict(zip((a[2:] for a in sys.argv[sys.argv.index("--") + 1::2]), sys.argv[sys.argv.index("--") + 2::2]))
STATE = given["state"]
LIT = STATE == "salvat"
WIDE = int(given.get("wide", 960))
TALL = round(WIDE * 9 / 16)

bpy.ops.wm.read_factory_settings(use_empty=True)
drawn = lambda name: bpy.data.images.load(os.path.join(given["screens"], f"{name}.png"))
model = lambda name: os.path.join(given["models"], f"{name}.glb")
rad = math.radians


def moon(at, towards, size, power, colour="#7f9fdc"):
    """Through the window. It is there in both pictures, only the lamp outshines it in the second."""
    area("Moon", at, towards, size, colour, power * (0.5 if LIT else 1.0))


def night(power=0.05):
    world("#2b3a63" if not LIT else "#3a3140", power)


def window(at, wide, tall, wall, seed, turn=0.0):
    """A window in the wall behind: its bars, the dark outside, and the lights across the street."""
    white = plain("Bars", "#8d8a86", 0.5)
    parts = [box("Pane", (wide + 0.1, 0.05, 0.05), (0, 0, -0.05), white, 0.004), box("Pane", (wide + 0.1, 0.05, 0.05), (0, 0, tall), white, 0.004)]
    for x in (-wide / 2 - 0.025, 0, wide / 2 + 0.025):
        parts.append(box("Pane", (0.045 if x else 0.03, 0.05, tall), (x, 0, 0), white, 0.004))
    group("Window", parts, at, turn)


def walls(colour, y, hole=None):
    """The wall at the back, all of it or with a hole for the window: (x, z, wide, tall)."""
    made = plaster("Wall", colour)
    if not hole:
        return [box("Wall", (8, 0.1, 5), (0, y + 0.05, -1.5), made, 0)]
    x, z, wide, tall = hole
    return [
        box("Wall", (6, 0.1, 5), (x - wide / 2 - 3, y + 0.05, -1.5), made, 0),
        box("Wall", (6, 0.1, 5), (x + wide / 2 + 3, y + 0.05, -1.5), made, 0),
        box("Wall", (wide, 0.1, z + 1.5), (x, y + 0.05, -1.5), made, 0),
        box("Wall", (wide, 0.1, 3), (x, y + 0.05, z + tall), made, 0),
    ]


def curtain(x, y, wide, tall, colour, seed, z=-0.4):
    rng = random.Random(seed)
    waves = [(rng.uniform(14, 34), rng.uniform(0, 6), rng.uniform(0.008, 0.02)) for _ in range(4)]
    s = Surface("Curtain").put(Base_Color=colour, Roughness=0.95, Sheen_Weight=0.4)
    vertices, faces, nx, nz = [], [], 220, 12
    for j in range(nz + 1):
        for i in range(nx + 1):
            u = (i / nx - 0.5) * wide
            vertices.append((x + u, y + sum(d * math.sin(u * k * 2.2 + p + j * 0.05) for k, p, d in waves) * (0.7 + 0.5 * j / nz), z + tall * j / nz))
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(nz) for i in range(nx)]
    return mesh("Curtain", vertices, faces, s.made)


def broken(seed, hit, aspect, **more):
    return shattered("Crack", seed, hit, aspect, **more)


# ------------------------------------------------------------------ 1. On the night table

def telefon():
    top = wood("Walnut", "#2a160c", "#6b4024", 0.4)
    box("Table", (1.5, 0.62, 0.04), (0, 0.06, -0.04), top, 0.006)
    walls("#6d6a70", 1.5, hole=(-0.62, 0.02, 0.95, 1.4))
    window((-0.62, 1.48, 0.02), 0.95, 1.4, None, 4)
    city(8, (-0.72, 6.2, -0.3), 2.6, 1.9, 80, 1.1, 0.026)
    curtain(-1.18, 1.32, 0.52, 2.6, "#8a7f86", 5, -0.6)
    curtain(-0.02, 1.34, 0.36, 2.6, "#8a7f86", 9, -0.6)

    linen, red, blue = cloth("Linen", "#8b3a34", "#7a2f2c", 1500, 0.0004, 0.2), cloth("Green", "#31473e", "#2a3d36", 1500, 0.0004, 0.2), cloth("Sand", "#c0a684", "#b1956f", 1500, 0.0004, 0.2)
    book((0.235, 0.1, 0), (0.205, 0.145, 0.03), red, 9)
    book((0.24, 0.1, 0.03), (0.19, 0.135, 0.022), linen, -4)
    book((0.225, 0.105, 0.052), (0.165, 0.118, 0.017), blue, 13)

    # It leans on the books, a little turned away, the way it was put down in the evening.
    holder, parts = device(model("smartphone"), (0.15, -0.006, 0.001), (-17, 0, 0), 1)
    holder.rotation_euler = (rad(-17), 0, rad(-13))
    display(parts["Screen"], drawn("phone"), LIT, 2.1, broken(21, (0.7, 0.68), 0.46))

    frame((-0.045, 0.2, 0), drawn("seaside"), (0.125, 0.165), 16, 13, wood("Frame", "#1d120b", "#3d2618", 0.35, "Y", 3))
    tumbler((0.352, 0.0, 0), 0.5)
    table_lamp((0.47, 0.3, 0), "#e8d6bb", ceramic("Foot", "#4f6a6d"), LIT, 15, 1.0)
    # Somebody's glasses would be next. A blanket is simpler, and says as much: the bed begins here.
    wool = cloth("Wool", "#9a8a78", "#87766a", 420, 0.0022, 0.8)
    sheet("Blanket", 1.3, 0.42, folds(6, 0.05, 0.2), wool, (300, 110), (-0.32, -0.36, -0.055), 7, 0.012)

    moon((-1.25, 1.2, 1.15), (0.1, 0.0, 0.05), (0.9, 1.3), 48)
    area("Sky", (-0.6, 1.3, 0.8), (0, 0, 0), (0.9, 1.3), "#5f7fc4", 8 if LIT else 18)
    # The room itself is never black: some of the street comes back from the other walls.
    area("Back", (-1.0, -1.5, 1.3), (0.1, 0.1, 0.05), (1.6, 1.2), "#6f86bd", 5 if LIT else 9)
    night(0.12)
    if LIT:
        point("Hall", (1.1, -1.0, 0.9), 0.3, "#ff9d57", 11)
        area("Glow", (0.5, 0.1, 0.75), (0.1, 0.05, 0), (0.5, 0.5), "#ffb673", 9)
    camera((-0.075, -0.575, 0.2), (0.03, 0.05, 0.083), 47, (0.15, -0.03, 0.09), 2.2)
    glint(parts["Screen"], 0.5 if LIT else 2.6, wide=0.42, tall=0.5, aside=(0.17, 0.22))
    return 0.45, 2.0, 0.45


# ------------------------------------------------------------------ 2. On the floor, among the crayons

def tableta():
    planks = wood("Oak", "#4a2f1c", "#8a6240", 0.46, "X", 0.8)
    for i in range(-3, 6):
        box("Plank", (2.6, 0.139, 0.02), (0.13 * (i % 3), i * 0.14, -0.02), planks, 0.0016)
    pile = cloth("Rug", "#b9a58e", "#a08a74", 760, 0.003, 0.9)
    wave = folds(14, 0.012, 0.3)
    sheet("Rug", 1.7, 0.62, lambda x, y: 0.007 + wave(x, y) * 0.55, pile, (300, 130), (-0.5, 0.62, 0), -7, 0.007)

    holder, parts = device(model("tablet"), (0.12, -0.02, 0.0075), (0, 0, 0), 1)
    holder.rotation_euler = (rad(-90), 0, rad(-19))
    holder.location = (0.075, -0.085, 0.0062)
    display(parts["Screen"], drawn("tablet"), LIT, 0.8, broken(12, (0.24, 0.27), 0.69, rays=17))

    page = pictured("Paper", drawn("paper"), 0.92)
    curl = lambda x, y: 0.0016 + 0.02 * max(0, (x + y * 0.4) * 6 - 0.55) ** 2 + 0.0012 * math.sin(x * 40)
    sheet("Paper", 0.21, 0.297, curl, page, (60, 80), (-0.215, 0.03, 0.0024), 24)
    sheet("Paper", 0.21, 0.297, lambda x, y: 0.0012 + 0.0008 * math.sin(y * 24), plain("Blank", "#e9e2d6", 0.93), (40, 60), (-0.15, 0.1, 0.0), -8)

    rng = random.Random(4)
    tones = ["#c23b34", "#e59a26", "#3f8f4e", "#2f6db0", "#7b4a94", "#d85a86", "#e5c630"]
    places = [(-0.02, -0.16, 38), (-0.075, -0.125, -64), (-0.12, -0.19, 12), (0.33, 0.03, 70), (0.345, -0.09, -28), (-0.055, 0.015, 105), (0.27, 0.27, 155)]
    for (x, y, turn), colour in zip(places, tones):
        pencil((x, y, 0.0), colour, turn, rng.uniform(0.066, 0.092), roll=rng.uniform(0, 300))
    # Wooden blocks: a tower that did not make it
    for (x, y, z), turn, colour, size in [((0.4, 0.27, 0), 14, "#c9953f", 0.05), ((0.462, 0.3, 0), -20, "#a8473a", 0.05), ((0.425, 0.285, 0.05), 40, "#3c6f86", 0.05), ((0.3, 0.38, 0), 8, "#d9c7a4", 0.05), ((-0.33, 0.27, 0.012), 33, "#3c6f86", 0.05)]:
        box("Block", (size,) * 3, (x, y, z), plain("Painted", colour, 0.5, Coat_Weight=0.25, Coat_Roughness=0.3), 0.0032, turn)
    mug((-0.36, 0.05, 0.008), ceramic("Mug", "#5d7a80"), 130, 0.86, "#7a4a2b")

    # The bars of the window lie across the floor: a small, hard moon far away, and two crossed slats before it.
    moon((-2.6, 1.7, 2.3), (0, 0, 0), (0.14, 0.14), 64)
    for i in range(4):
        slat = box("Bar", (0.02, 0.05, 2.2), (-1.0, 0.36 + i * 0.27, 0.0), plain("Bar", "#000000"), 0)
        slat.visible_camera = False
    slat = box("Bar", (0.02, 1.8, 0.05), (-1.0, 0.7, 0.92), plain("Bar", "#000000"), 0)
    slat.visible_camera = False
    area("Sky", (-1.2, 1.4, 1.2), (0, 0.1, 0), (1.2, 1.0), "#5f7fc4", 3 if LIT else 7)
    night(0.12)
    if LIT:
        point("Lamp", (0.8, 0.85, 0.66), 0.08, "#ffb066", 34)
        point("Hall", (-0.9, -1.2, 1.1), 0.25, "#ff9d57", 7)
    camera((-0.05, -0.6, 0.5), (-0.005, 0.02, -0.015), 41, (0.07, -0.05, 0.01), 2.8)
    glint(parts["Screen"], 0.3 if LIT else 1.35, wide=0.5, tall=0.36, aside=(-0.1, 0.16))
    return 0.5, 1.4, 0.45


# ------------------------------------------------------------------ 3. Friday evening

def consola():
    top = wood("Oak", "#3a2415", "#73502f", 0.4)
    box("Bench", (2.6, 0.46, 0.04), (0.2, 0.08, -0.04), top, 0.005)
    walls("#5d6068", 0.42)
    holder, parts = device(model("console"), (0.155, 0.06, 0.0), (0, 0, -34), 1)
    slits = parts["LightSlits"].data
    slits.materials.clear()
    slits.materials.append(glow("On", "#cfe2ff", 5) if LIT else plain("Off", "#2a2d33", 0.4))
    # The television: most of it is outside the picture, as in a room
    rim = plain("Rim", "#0a0a0c", 0.35)
    box("Television", (1.3, 0.03, 0.74), (0.93, 0.27, 0.07), rim, 0.004, -9)
    face = mesh("Screen", [(-0.64, 0, 0), (0.64, 0, 0), (0.64, 0, 0.72), (-0.64, 0, 0.72)], [(0, 1, 2, 3)], rim)
    face.location, face.rotation_euler = (0.9275, 0.2542, 0.08), (0, 0, rad(-9))
    bpy.context.view_layer.update()
    display(face, drawn("tv"), LIT, 0.62)
    for x in (0.55, 1.3):
        box("Foot", (0.03, 0.2, 0.07), (x, 0.2, 0), rim, 0.004, -9)

    plant((-0.33, 0.2, 0), 8, 15, 1.05)
    linen = [cloth(f"Spine{i}", c, None, 1500, 0.0004, 0.2) for i, c in enumerate(("#7a2f2c", "#2f4a58", "#b89a6a", "#3b4a3a"))]
    book((-0.09, 0.2, 0), (0.17, 0.13, 0.024), linen[1], 6)
    book((-0.085, 0.2, 0.024), (0.15, 0.12, 0.02), linen[0], -7)
    # A bowl left over from last time, and the cable that was never tidied away
    bowl = lathe("Bowl", [(0.0, 0.0), (0.04, 0.0), (0.045, 0.004), (0.086, 0.058), (0.083, 0.06), (0.042, 0.01), (0.0, 0.009)], (-0.115, -0.045, 0), ceramic("Bowl", "#c8b89f"))
    rng = random.Random(2)
    corn = Surface("Corn").put(Base_Color="#f1dfae", Roughness=0.85, Subsurface_Weight=0.2).made
    for _ in range(85):
        a, r = rng.uniform(0, 6.28), 0.061 * math.sqrt(rng.random())
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rng.uniform(0.007, 0.0115), location=(-0.115 + r * math.cos(a), -0.045 + r * math.sin(a), 0.044 + (0.068 - r) * 0.4 + rng.uniform(0, 0.014)))
        kernel = bpy.context.active_object
        for v in kernel.data.vertices:
            v.co *= 1 + 0.24 * math.sin(v.co.x * 420 + kernel.location.x * 900) * math.cos(v.co.y * 390 + kernel.location.y * 700)
        kernel.data.shade_smooth()
        kernel.data.materials.append(corn)
    cable = bpy.data.curves.new("Cable", "CURVE")
    cable.dimensions, cable.bevel_depth, cable.resolution_u = "3D", 0.0026, 24
    line = cable.splines.new("BEZIER")
    points = [(0.2, 0.16, 0.05), (0.3, 0.03, 0.003), (0.42, -0.02, 0.003), (0.5, 0.09, 0.003), (0.56, 0.24, 0.01)]
    line.bezier_points.add(len(points) - 1)
    for p, at in zip(line.bezier_points, points):
        p.co, p.handle_left_type, p.handle_right_type = at, "AUTO", "AUTO"
    cable.materials.append(plain("Rubber", "#0c0c0e", 0.6))
    link(bpy.data.objects.new("Cable", cable))
    # What one sees from the sofa: the edge of a blanket over somebody's knees
    wool = cloth("Wool", "#7c3b32", "#6b3029", 380, 0.0026, 0.8)
    sheet("Blanket", 1.7, 0.5, folds(11, 0.06, 0.24), wool, (320, 110), (-0.1, -0.52, -0.155), -4, 0.012)

    moon((-1.5, -0.7, 1.35), (0.1, 0.1, 0.1), (0.8, 1.2), 34)
    area("Back", (0.6, -1.4, 1.1), (0.15, 0.1, 0.15), (1.4, 1.0), "#6f86bd", 2 if LIT else 6)
    area("Sky", (-1.6, -0.2, 0.8), (0, 0, 0.1), (0.7, 1.1), "#5f7fc4", 5 if LIT else 10)
    night(0.1)
    if LIT:
        # Behind the bench, against the wall: the light people put there to watch by
        area("Strip", (0.0, 0.36, 0.02), (0.0, 0.42, 0.6), (1.7, 0.02), "#ff9a50", 5)
        point("Lamp", (-0.95, 0.1, 0.55), 0.09, "#ffab5e", 11)
        area("Match", (0.8, 0.12, 0.42), (0.0, -0.3, 0.1), (1.1, 0.6), "#a9dcb0", 0.7)
        point("Hall", (-0.5, -1.2, 0.9), 0.25, "#ff9d57", 9)
    camera((-0.1, -0.98, 0.265), (0.09, 0.06, 0.165), 46, (0.13, -0.03, 0.18), 2.2)
    return 0.6, 1.7, 0.32


# ------------------------------------------------------------------ 4. Three nights before it is due

def laptop():
    top = wood("Desk", "#33200f", "#6d4a2a", 0.38)
    box("Desk", (2.4, 0.86, 0.035), (0, 0.1, -0.035), top, 0.005)
    walls("#666872", 1.1, hole=(-0.62, 0.14, 1.0, 1.5))
    window((-0.62, 1.08, 0.14), 1.0, 1.5, None, 4)
    city(19, (-0.85, 5.6, -0.25), 2.6, 1.9, 95, 1.1, 0.028)
    curtain(-1.24, 0.98, 0.45, 2.7, "#6f7480", 15, -0.5)

    holder, parts = device(model("laptop"), (0.13, 0.03, 0), (0, 0, -17), 1)
    keys = plain("Keys", "#101114", 0.55)
    for name in ("Keyboard",):
        parts[name].data.materials[0] = parts[name].data.materials[0] or keys
    display(parts["Screen"], drawn("laptop"), LIT, 1.0, broken(33, (0.8, 0.74), 1.55, rays=14, rings=5, size=1100))

    # The tower under the shelf: its fans are the last thing to come on
    tower, inside = device(model("desktop"), (0.62, 0.42, 0), (0, 0, 62), 1)
    for part in inside.values():
        for made in part.data.materials:
            shader = next((n for n in made.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if shader:
                shader.inputs["Emission Strength"].default_value = 0
                for one in list(shader.inputs["Emission Color"].links):
                    made.node_tree.links.remove(one)
    if LIT:
        lights = inside["AccentLights"].data
        while lights.color_attributes:
            lights.color_attributes.remove(lights.color_attributes[0])
        for i in range(len(lights.materials)):
            lights.materials[i] = glow("Fans", "#ffb27a", 3)

    mug((-0.165, 0.06, 0), ceramic("Mug", "#b5523f"), 205)
    paper = plain("Paper", "#e6dfd2", 0.93)
    rng = random.Random(5)
    for i in range(9):
        sheet("Sheet", 0.21, 0.297, lambda x, y, k=i: 0.0006 * k + 0.0009 * math.sin(x * 20 + k), paper, (24, 30), (-0.29 + rng.uniform(-0.012, 0.012), -0.045 + rng.uniform(-0.012, 0.012), 0.0006), 12 + rng.uniform(-7, 7))
    covers = [cloth(f"Cover{i}", c, None, 1500, 0.0004, 0.2) for i, c in enumerate(("#2f4a58", "#a8863f", "#5c2a2a", "#3b4a3a"))]
    z = 0
    for i, (w, d, t, turn) in enumerate([(0.24, 0.17, 0.034, 8), (0.225, 0.165, 0.026, -5), (0.21, 0.15, 0.03, 14), (0.2, 0.14, 0.018, 2)]):
        book((-0.34, 0.33, z), (w, d, t), covers[i], turn)
        z += t
    pen = lathe("Pen", [(0.0, 0.0), (0.0035, 0.002), (0.0042, 0.02), (0.0042, 0.13), (0.002, 0.142), (0.0, 0.143)], (-0.215, -0.15, 0.0095), plain("Pen", "#14223f", 0.3, Coat_Weight=0.6))
    pen.rotation_euler = (rad(90), 0, rad(48))
    for x, y, c in ((-0.05, 0.245, "#e6c84a"), (0.0, 0.25, "#e58a72")):
        sheet("Note", 0.074, 0.074, lambda x, y: 0.0008 + 0.012 * max(0, y * 14 - 0.1) ** 2, plain("Note", c, 0.9), (20, 20), (x, y - 0.02, 0), rng.uniform(-14, 14))

    moon((-1.4, 0.95, 1.35), (0.05, 0.0, 0.1), (0.9, 1.4), 44)
    area("Sky", (-0.6, 0.98, 0.95), (0, 0, 0), (0.95, 1.3), "#5f7fc4", 9 if LIT else 18)
    area("Back", (-1.2, -1.5, 1.4), (0.1, 0.2, 0.05), (1.6, 1.2), "#6f86bd", 5 if LIT else 9)
    night(0.12)
    if LIT:
        point("Lamp", (-0.5, 0.16, 0.5), 0.06, "#ffb066", 21)
        point("Hall", (1.2, -0.9, 1.1), 0.3, "#ff9d57", 11)
    camera((-0.2, -0.82, 0.36), (0.02, 0.1, 0.105), 43, (0.13, 0.08, 0.12), 2.5)
    glint(parts["Screen"], 0.3 if LIT else 2.6, wide=0.6, tall=0.5, aside=(0.2, 0.18))
    return 0.55, 2.2, 0.4


# ------------------------------------------------------------------ 5. The song that stopped

def audio():
    top = wood("Walnut", "#2a160c", "#6b4024", 0.36)
    box("Sideboard", (2.4, 0.5, 0.04), (0, 0.08, -0.04), top, 0.006)
    walls("#6e6462", 0.6)

    # A radio: a walnut box, cloth in front of the speaker, a dial that glows, two knobs
    body = wood("Case", "#3a1f10", "#7a4a28", 0.3, "X", 2.2)
    radio = [box("Case", (0.36, 0.14, 0.205), (0, 0, 0.008), body, 0.017, segments=6)]
    radio.append(box("Face", (0.325, 0.006, 0.172), (0, -0.0695, 0.0245), plain("Brass", "#8e6d3c", 0.32, 1.0), 0.004))
    radio.append(box("Grille", (0.312, 0.006, 0.088), (0, -0.0715, 0.0305), cloth("Grille", "#a58d68", "#947b57", 3200, 0.0006, 0.3), 0.002))
    dial = mesh("Dial", [(-0.112, 0, 0), (0.112, 0, 0), (0.112, 0, 0.0535), (-0.112, 0, 0.0535)], [(0, 1, 2, 3)], plain("x", "#000000"))
    dial.location = (0, -0.0742, 0.131)
    radio.append(dial)
    radio.append(box("Bezel", (0.232, 0.005, 0.0625), (0, -0.0712, 0.1265), plain("Black", "#0b0a0a", 0.3), 0.002))
    for x in (-0.137, 0.137):
        knob = lathe("Knob", [(0.0185, 0.0), (0.0185, 0.013), (0.0165, 0.0155), (0.0, 0.0158)], (x, -0.0725, 0.157), plain("Knob", "#d2b27a", 0.26, 1.0), 64)
        knob.rotation_euler = (rad(90), 0, 0)
        radio.append(knob)
    for x in (-0.14, 0.14):
        radio.append(lathe("Foot", [(0.0, 0.0), (0.011, 0.0), (0.013, 0.009), (0.0, 0.009)], (x, 0, 0), plain("Brass2", "#8e6d3c", 0.3, 1.0), 32))
    group("Radio", radio, (0.185, 0.14, 0), -11)
    bpy.context.view_layer.update()
    display(dial, drawn("radio"), LIT, 2.6)
    if not LIT:
        # Its glass is not black when it is off: the scale is still there, asleep.
        made = pictured("Asleep", drawn("radio"), 0.12, Coat_Weight=0.8)
        nodes = made.node_tree
        shader = next(n for n in nodes.nodes if n.type == "BSDF_PRINCIPLED")
        source = next(n for n in nodes.nodes if n.type == "TEX_IMAGE")
        dim = nodes.nodes.new("ShaderNodeHueSaturation")
        dim.inputs["Saturation"].default_value, dim.inputs["Value"].default_value = 0.35, 0.05
        nodes.links.new(source.outputs["Color"], dim.inputs["Color"])
        nodes.links.new(dim.outputs["Color"], shader.inputs["Base Color"])
        dial.data.materials[0] = made

    # The headphones lean on it, one cup down
    holder, parts = device(model("audio"), (0, 0, 0), (0, 0, 0), 1)
    # In the original every colour lies on the corners of the mesh; a renderer shows plain white without it.
    holder.rotation_euler = (rad(-24), 0, rad(24))
    holder.location = (-0.045, -0.015, 0.0035)

    # Records that have been in the family longer than anybody
    sleeves = ["#7a2f2c", "#c0a26a", "#2f4a58", "#1b1a1d", "#8a5a3a", "#40584a", "#b9b0a0", "#5a3148"]
    x = 0.465
    for i, colour in enumerate(sleeves * 2):
        wide = 0.0042 + 0.0018 * (i % 3)
        one = box("Sleeve", (wide, 0.305, 0.305), (x, 0.2, 0), cloth(f"Sleeve{i}", colour, None, 1800, 0.0003, 0.1), 0.0006)
        one.rotation_euler = (0, rad(5.5), 0)
        x += wide * 1.1
    plant((-0.47, 0.27, 0), 21, 14, 1.05)
    book((-0.29, 0.07, 0), (0.18, 0.13, 0.022), cloth("Cover", "#40584a", None, 1500, 0.0004, 0.2), -12)
    mug((-0.29, 0.075, 0.022), ceramic("Mug", "#cdbfa8"), 215, 0.9)
    table_lamp((-0.2, 0.4, 0), "#e8d6bb", ceramic("Foot", "#6b5246"), LIT, 11, 0.95)
    linen = cloth("Runner", "#b7a78f", "#a69579", 700, 0.0012, 0.5)
    sheet("Runner", 0.9, 0.2, lambda x, y: 0.0013 + 0.0011 * math.sin(x * 17) * math.cos(y * 30), linen, (160, 40), (0.05, -0.1, 0), 0, 0.0012)

    moon((-1.4, -0.75, 1.2), (0.05, 0.05, 0.1), (0.8, 1.2), 38)
    area("Sky", (-1.5, 0.0, 0.9), (0, 0, 0.1), (0.7, 1.1), "#5f7fc4", 5 if LIT else 10)
    night(0.1)
    if LIT:
        point("Hall", (0.9, -0.95, 0.8), 0.25, "#ff9d57", 12)
        area("Glow", (-0.35, -0.5, 0.7), (0.1, 0.1, 0.1), (0.5, 0.5), "#ffb673", 6)
    camera((-0.05, -0.86, 0.215), (0.03, 0.06, 0.125), 44, (0.05, -0.03, 0.1), 2.3)
    return 0.55, 1.6, 0.4


scenes = {"telefon": telefon, "tableta": tableta, "consola": consola, "laptop": laptop, "audio": audio}
near, far, exposure = scenes[given["scene"]]()
bpy.context.view_layer.update()
if STATE == "harta":
    chart(given["to"], WIDE, TALL, near, far)
else:
    shoot(given["to"], WIDE, TALL, int(given.get("samples", 64)), float(given.get("exposure", exposure if LIT else exposure + 0.35)))

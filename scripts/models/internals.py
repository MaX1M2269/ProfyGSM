"""The hero's phone, whole: the outside from smartphone.py, and inside it every layer the page takes apart.

The drawing in scripts/draw-teardown.mjs is laid over parts with real depth, each at its place in the
drawing (scripts/models/art). Every layer hangs from a node of its own, at rest where it belongs; the page
moves these nodes along the phone's depth and nothing else, see src/three/layers.ts.

    LayerDisplay   Glass, Panel
    LayerCameras   Rings, Optic1 to Optic3, Bodies
    LayerBoard     Board, Die
    LayerPower     Coil, Cell, Foot
    Chassis        the frame, its keys and the plate in the middle
    Back           the rear glass and the plateau

    --from raw_GSM/smartphone.glb --to public/models/internals.glb [--hero open.png] [--exploded exploded.png]
"""
import json
import math
import os
import re
import sys

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from common import *  # noqa: E402, F403
from logo import flatten, tinted  # noqa: E402
from smartphone import BLACK, CENTRES, CHAMFER, METAL, PLATEAU, coated, dome, given, parts  # noqa: E402

DRAWN = json.load(open(os.path.join(HERE, "art/parts.json"), encoding="utf8"))
UNIT = DRAWN["unit"]

# ------------------------------------------------------------------ from the drawing to millimetres

#: The drawing looks at the back, so its right is the model's -X.
place = lambda u, v: (36.43 - u / UNIT, 150.02 - v / UNIT)


def around(points):
    """Clockwise as seen from the front: then walls look out and a lid looks out of the back."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    return points[::-1] if area > 0 else points


def drawn_box(x, y, w, h, r=0.0, steps=3):
    cx, cz = place(x + w / 2, y + h / 2)
    if not r:
        return around([(cx + a * w / UNIT / 2, cz + b * h / UNIT / 2) for a, b in ((1, 1), (-1, 1), (-1, -1), (1, -1))])
    return around([(cx + a, cz + b) for a, b in rounded(w / UNIT, h / UNIT, r / UNIT, steps=steps, fullness=2)])


def drawn_path(d):
    return around([place(u, v) for u, v in flatten(d, 14.0)[0]])


def disc(u, v, r, sides=48):
    cx, cz = place(u, v)
    return around([(cx + r / UNIT * math.cos(2 * math.pi * i / sides), cz + r / UNIT * math.sin(2 * math.pi * i / sides)) for i in range(sides)])


def inset(points, by):
    """The outline moved inwards by a few hundredths of a millimetre, for a chamfer."""
    if not by:
        return points
    count, out = len(points), []
    for i, (x, z) in enumerate(points):
        (ax, az), (bx, bz) = points[i - 1], points[(i + 1) % count]
        e, f = Vector((x - ax, z - az)), Vector((bx - x, bz - z))
        # Clockwise, so the inside lies to the right of the way
        n = Vector((e.y, -e.x)).normalized() + Vector((f.y, -f.x)).normalized()
        n.normalize()
        k = max(0.5, n.dot(Vector((e.y, -e.x)).normalized()))
        out.append((x + n.x * by / k, z + n.y * by / k))
    return out


def block(name, points, levels, materials, slots=None, *, foot=False, sharp=34):
    """Stands on its outline: `levels` are (inset, height) from the front to the back, the last one closed by a lid."""
    return skin(name, [[(x, y, z) for x, z in inset(points, by)] for by, y in levels], materials, slots, ends=(foot, True), sharp=sharp)


# ------------------------------------------------------------------ materials

def laid(name, layer, rough, metal=0.0, coat=0.0):
    """One layer's drawing as a surface."""
    path = os.path.join(HERE, f"art/{layer}.webp")
    image = bpy.data.images.get(f"{layer}.webp") or bpy.data.images.load(path)
    return tinted(material(name, "#FFFFFF", rough, metal, coat=coat, coat_rough=0.2), image, (1, 1, 1))


def lay(item, layer):
    """Puts the drawing on a part as it lies there: straight through, along the depth of the phone."""
    x, y, w, h = DRAWN["crops"][layer]
    mesh = item.data
    uv = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        point = mesh.vertices[loop.vertex_index].co / MM
        uv.data[loop.index].uv = (((36.43 - point.x) * UNIT - x) / w, 1 - ((150.02 - point.z) * UNIT - y) / h)
    return item


PRINT = laid("BoardPrint", "board", 0.5, 0.12)
STAMPED = laid("BoardSteel", "board", 0.36, 0.55)
EPOXY = material("Epoxy", "#1C1E23", 0.52)
EDGE = material("BoardEdge", "#6A6440", 0.5, 0.25)
UNDER = material("BoardUnder", "#121A26", 0.5, 0.1)
CAN = laid("CameraCan", "cameras", 0.4, 0.45)
POUCH = laid("Pouch", "cell", 0.42, 0.18, coat=0.25)
WINDING = laid("Winding", "coil", 0.34, 0.5)
FOOT = laid("FootParts", "foot", 0.4, 0.4)
TRAY = laid("Tray", "tray", 0.56, 0.2)
ALLOY = material("Alloy", "#5B5F67", 0.42, 0.85)
GRAPHITE = material("Graphite", "#26282D", 0.6, 0.2)
COPPER = material("Copper", "#C27A48", 0.3, 0.95)
GOLD = material("Contacts", "#D9AE5C", 0.28, 0.95)
FLEX = material("Flex", "#3A2F22", 0.42, 0.1, coat=0.3)
SHIELD = material("PanelShield", "#34373E", 0.38, 0.7)
CLEAR = material("CoverGlass", "#DCE6F2", 0.05, 0.0, coat=1.0)
SENSOR = material("ImageSensor", "#1B1430", 0.16, 0.3, coat=1.0, film=480, film_share=1.0)
clear = next(node for node in CLEAR.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
clear.inputs["Alpha"].default_value = 0.13
CLEAR.surface_render_method = "BLENDED"

for name, image in list(bpy.data.images.items()):
    if name.startswith(("BurgundyNormal", "BurgundyRough")) and image.size[0] > 256:
        image.scale(256, 256)
        image.update()
        image.pack()

solids = {}
for one in DRAWN["solids"]:
    solids.setdefault((one["layer"], one["kind"]), []).append(one)
boxes = lambda layer, kind: [(one["x"], one["y"], one["w"], one["h"], one["r"]) for one in solids[layer, kind]]
path_of = lambda layer, kind: [drawn_path(one["d"]) for one in solids[layer, kind]]

# ------------------------------------------------------------------ the board: two of them, back to back

BOARD = 0.3
[main] = path_of("board", "board")
board = [
    lay(block("Print", main, [(0, -0.75), (0, BOARD - 0.06), (0.06, BOARD)], [PRINT, EDGE], [1, 0], foot=True), "board"),
    block("Spacer", inset(main, 0.9), [(0, -1.2), (0, -0.75)], GOLD),
    block("Second", inset(main, 0.35), [(0.05, -2.3), (0, -2.24), (0, -1.2)], [UNDER, EDGE], [0, 1], foot=True),
]
for kind, high, chamfer in (("chip", 0.78, 0.07), ("q", 0.8, 0.12), ("c", 0.5, 0)):
    for i, (x, y, w, h, r) in enumerate(boxes("board", kind)):
        # A little larger than drawn: the chamfer then falls on what is drawn as its lit edge.
        levels = [(0, BOARD), (0, BOARD + high - chamfer), (chamfer, BOARD + high)] if chamfer else [(0, BOARD), (0, BOARD + high)]
        board.append(lay(block(f"{kind}{i}", drawn_box(x, y, w, h), levels, PRINT), "board"))
for i, (x, y, w, h, r) in enumerate(boxes("board", "module")):
    board.append(lay(block(f"Module{i}", drawn_box(x, y, w, h, r, 5), [(0, -1.4), (0, 1.5), (0.18, 1.68)], STAMPED), "board"))
[(x, y, w, h, r)] = boxes("board", "can")
board.append(lay(block("Can", drawn_box(x, y, w, h, r), [(0, BOARD), (0, 1.3), (0.2, 1.5)], STAMPED), "board"))
# The ribbons that come from the display, and the steel that holds their plugs down
for i, u in enumerate((266, 600)):
    board.append(lay(block(f"Ribbon{i}", drawn_box(u, 1000, 76, 158, 5), [(0, 0.34), (0, 0.46)], PRINT, foot=True), "board"))
    board.append(lay(block(f"Plug{i}", drawn_box(u - 20, 1095, 116, 30, 4), [(0, 0.46), (0.05, 0.95)], PRINT), "board"))
board.append(lay(block("Bracket", path_of("board", "bracket")[0], [(0, 0.62), (0, 1.02), (0.12, 1.14)], STAMPED, foot=True), "board"))

dx, dy, wide = DRAWN["die"]
board.append(lay(block("Carrier", drawn_box(dx - 38, dy - 38, wide + 76, wide + 76, 22), [(0, BOARD), (0, 0.6), (0.06, 0.66)], PRINT), "board"))
# Capacitors in a row along each side of it
for i in range(26):
    at = 6 + i * 13.4
    for u, v, a, b in ((at, -28, 7.6, 13), (at, wide + 28, 7.6, 13), (-28, at, 13, 7.6), (wide + 28, at, 13, 7.6)):
        board.append(lay(block(f"Row{i}", drawn_box(dx + u - a / 2, dy + v - b / 2, a, b), [(0, 0.66), (0, 1.0)], PRINT), "board"))
outer, inner = drawn_box(dx - 17, dy - 17, wide + 34, wide + 34, 50, 8), drawn_box(dx + 4, dy + 4, wide - 8, wide - 8, 42, 8)
rim = [[(px, py, pz) for px, pz in inset(line, by)] for line, by, py in ((outer, 0, 0.66), (outer, 0, 1.06), (outer, 0.14, 1.2), (inner, -0.1, 1.2), (inner, 0, 0.7))]
board.append(lay(skin("Stiffener", rim, STAMPED, ends=(False, True), sharp=30), "board"))
join("Board", board)

DIE = tinted(material("DieFace", "#FFFFFF", 0.4, 0.42), bpy.data.images.load(os.path.join(HERE, "../../public/images/teardown/die.webp")), (1, 1, 1))
bpy.data.images["die.webp"].scale(400, 400)
bpy.data.images["die.webp"].pack()
die = block("Die", drawn_box(dx, dy, wide, wide, wide * 0.13, 7), [(0, 0.7), (0, 1.2), (0.05, 1.25)], [DIE, EPOXY], [1, 0])
layer = die.data.uv_layers.new(name="UVMap")
for loop in die.data.loops:
    point = die.data.vertices[loop.vertex_index].co / MM
    layer.data[loop.index].uv = (((36.43 - point.x) * UNIT - dx) / wide, 1 - ((150.02 - point.z) * UNIT - dy) / wide)

# ------------------------------------------------------------------ the cameras

TOP = 2.1
OPTIC = [coated(f"OpticGlass{k}", film, "#0B1020") for k, film in enumerate((300, 460, 255))]
bodies, optics = [], [[], [], []]
for at, (name, (x, z)) in enumerate(CENTRES.items()):
    u, v = (36.43 - x) * UNIT, (150.02 - z) * UNIT
    square = drawn_box(u - 105, v - 105, 210, 210, 34, 11)
    circle = lambda r: [(x + r * math.cos(a), z + r * math.sin(a)) for a in (math.atan2(pz - z, px - x) for px, pz in square)]
    loops = [
        (square, 0, -3.1), (square, 0, TOP - 0.3), (square, 0.3, TOP), (circle(6.95), 0, TOP), (circle(6.75), 0, TOP - 0.2),
        (circle(6.75), 0, -1.3), (circle(3.2), 0, -1.3),
    ]
    bodies.append(lay(skin(f"{name}Body", [[(px, y, pz) for px, pz in inset(line, by)] for line, by, y in loops], [CAN, BLACK], [0, 0, 0, 0, 1, 1], ends=(True, True), sharp=30), "cameras"))
    # What moves the lens to steady the picture: a coil on each side. At the bottom, the sensor.
    for k in range(4):
        turn = k * math.pi / 2 + math.pi / 4
        side = lambda a, b: (x + math.cos(turn) * a - math.sin(turn) * b, z + math.sin(turn) * a + math.cos(turn) * b)
        for step, (long, deep) in enumerate(((2.3, 0.62), (1.5, 0.3))):
            points = around([side(5.75 + a, b) for a, b in rounded(deep * 2, long * 2, deep * 0.9, steps=3, fullness=2)])
            bodies.append(block(f"{name}Coil{k}{step}", points, [(0, 0.4 + step * 0.02), (0, 1.5 + step * 0.02)], COPPER if step == 0 else BLACK))
    bodies.append(block(f"{name}Sensor", around([(x + a, z + b) for a, b in rounded(8.2, 6.4, 0.3, steps=2, fullness=2)]), [(0, -1.3), (0, -0.95)], [GOLD, SENSOR], [0]))
    lid = bodies[-1].data
    lid.polygons[len(lid.polygons) - 1].material_index = 1
    # Three groups of glass, each in a black holder of its own
    for k, (foot, high, r, glass, rise) in enumerate(((2.35, 1.55, 6.55, 5.3, 0.55), (0.95, 1.1, 6.35, 4.7, 0.5), (-0.6, 1.25, 6.1, 4.0, 0.7))):
        outline = [(r, 0), (r, high - 0.12), (r - 0.12, high), (glass + 0.42, high), (glass + 0.3, high - 0.18), (glass, high - 0.3)]
        slots = [0, 0, 1, 0, 0]
        for radius, height in dome(glass, 0.05, high - 0.3, rise, 5)[1:]:
            outline.append((radius, height))
            slots.append(2)
        lens = turned(f"{name}Optic{k}", (x, foot, z), outline, [BLACK, CHAMFER if k == 0 else COPPER, OPTIC[k]], slots, sides=40)
        back = turned(f"{name}OpticBack{k}", (x, foot, z), [(r, 0), (glass, 0.02), (0.05, 0.1)], BLACK, sides=40)
        back.data.flip_normals()
        optics[k] += [lens, back]
for i, points in enumerate(path_of("cameras", "brace")):
    bodies.append(lay(block(f"Brace{i}", points, [(0, TOP - 0.45), (0, TOP - 0.06), (0.1, TOP)], CAN, foot=True), "cameras"))
for i, (u, w, plug) in enumerate(((336, 58, 328), (412, 46, 408))):
    bodies.append(lay(block(f"CameraRibbon{i}", drawn_box(u, 380, w, 206, 5), [(0, 0.62), (0, 0.76)], CAN, foot=True), "cameras"))
    bodies.append(lay(block(f"CameraPlug{i}", drawn_box(plug, 566, 74 if i == 0 else 58, 28, 4), [(0, 0.42), (0.05, 1.05)], CAN, foot=True), "cameras"))
join("Bodies", bodies)
for k, group in enumerate(optics):
    join(f"Optic{k + 1}", group)
bpy.data.objects["Lenses"].name = "Rings"

# ------------------------------------------------------------------ battery, coil, and the foot with the port

cell = lay(block("Cell", drawn_box(96, 1132, 780, 560, 26, 6), [(0.5, -3.1), (0, -2.6), (0, 0.55), (0.3, 1.0), (0.85, 1.15)], POUCH, foot=True, sharp=60), "cell")

u, v = 486, 1416
coil = [
    lay(block("Base", disc(u, v, 236, 72), [(0, 1.22), (0, 1.42), (0.08, 1.5)], WINDING, foot=True), "coil"),
    lay(turned("Wire", (*place(u, v)[:1], 1.5, place(u, v)[1]), [
        (r / UNIT, h) for turn in range(9) for r, h in ((192 - turn * 12.2, 0.02), (189 - turn * 12.2, 0.26), (183 - turn * 12.2, 0.26))
    ] + [(81 / UNIT, 0.02)], WINDING, sides=72, sharp=50), "coil"),
    lay(block("Hub", disc(u, v, 80, 40), [(0, 1.5), (0, 1.86), (0.1, 1.95)], WINDING), "coil"),
    lay(block("Tag", drawn_box(u - 25, v - 25, 50, 50, 5), [(0, 1.95), (0.04, 2.1)], WINDING), "coil"),
    lay(block("Leads", drawn_box(u - 24, v + 170, 48, 152, 5), [(0, 1.24), (0, 1.38)], WINDING, foot=True), "coil"),
]
for i in range(36):
    if i in (17, 18):
        continue
    a, b = math.radians(i * 10 + 1.1 - 90), math.radians(i * 10 + 8.9 - 90)
    corner = lambda angle, r: place(u + math.cos(angle) * r, v + math.sin(angle) * r)
    points = around([corner(a, 229), corner((a + b) / 2, 229.6), corner(b, 229), corner(b, 203), corner(a, 203)])
    coil.append(lay(block(f"Magnet{i}", points, [(0, 1.5), (0, 1.84), (0.08, 1.92)], WINDING), "coil"))
join("Coil", coil)

join("Foot", [
    lay(block("Haptic", drawn_box(112, 1722, 308, 158, 18, 4), [(0, -3.1), (0, 1.35), (0.15, 1.5)], FOOT, foot=True), "foot"),
    lay(block("Speaker", drawn_box(552, 1722, 308, 158, 18, 4), [(0, -3.1), (0, 1.1), (0.25, 1.35)], FOOT, foot=True), "foot"),
    lay(block("SpeakerRim", drawn_box(592, 1760, 146, 80, 22, 4), [(0, 1.35), (0.1, 1.55)], FOOT), "foot"),
    lay(block("PortFlex", drawn_box(434, 1716, 104, 158, 5), [(0, 0.5), (0, 0.66)], FOOT, foot=True), "foot"),
    lay(block("PortPlug", drawn_box(440, 1700, 92, 30, 4), [(0, 0.66), (0.05, 1.2)], FOOT), "foot"),
    # The socket itself: a pill of steel whose mouth looks down, with the tongue and its contacts in it
    lay(block("Port", drawn_box(416, 1850, 140, 66, 31, 6), [(0, -2.6), (0, 0.9), (0.2, 1.1)], FOOT, foot=True), "foot"),
])

# ------------------------------------------------------------------ frame and middle plate

INSET = 1.725
wide_in, tall_in, corner = 71.92 - INSET * 2, 150.02 - INSET * 2, 12.3 - INSET
level = lambda by, y, steps=14: [(x, y, z + 75.01) for x, z in around(rounded(wide_in - by * 2, tall_in - by * 2, corner - by, steps=steps, fullness=2))]
plain_metal = material("Inside", "#2A1218", 0.6, 0.3)
frame = cut(parts["Frame"], outward(skin("Hollow", [level(0, 9, 24), level(0, -9, 24)], [plain_metal])))
lip = outward(skin("Lip", [level(-0.1, 0.9), level(-0.02, 1.12), level(0.16, 1.02), level(0.3, 0.3), level(0.3, -3.2)], [CHAMFER, METAL], [0, 0, 1, 1], ends=(False, False)))
plate = lay(skin("Plate", [level(0.05, -4.3), level(0.0, -4.2), level(0.0, -3.3), level(0.1, -3.2)], [TRAY, ALLOY], [1, 1, 1], ends=(True, True), sharp=30), "tray")
plate.data.polygons[len(plate.data.polygons) - 1].material_index = 0
chassis = [frame, lip, plate, parts["Buttons"], parts["Connectors"]]
# What the plate looks like from the front, once the display is off: a graphite sheet, copper, and slots for the ribbons
for name, box, high, made in (
    ("Sheet", (150, 640, 672, 1040, 40), 0.12, GRAPHITE), ("Foil", (150, 300, 300, 270, 30), 0.1, COPPER), ("Cover", (520, 240, 300, 330, 30), 0.14, GRAPHITE),
    ("SlotA", (266, 590, 120, 26, 12), 0.06, BLACK), ("SlotB", (560, 590, 120, 26, 12), 0.06, BLACK), ("Bar", (150, 1730, 672, 90, 30), 0.16, GRAPHITE),
):
    item = block(name, drawn_box(*box, 5), [(0, 0.0), (0.08, high)], made)
    # Turned to the front: its lid now looks at the display.
    item.data.transform(Matrix.Diagonal((1, -1, 1, 1)))
    item.data.transform(Matrix.Translation((0, -4.3 * MM, 0)))
    item.data.flip_normals()
    chassis.append(item)
join("Chassis", chassis)

# ------------------------------------------------------------------ the display

panel_at = lambda by, y: [(x, y, z + 75.02) for x, z in around(rounded(69.6 - by * 2, 147.6 - by * 2, 10.9 - by, steps=8, fullness=2.2))]
panel = [
    skin("PanelBody", [panel_at(0.5, -5.5), panel_at(0.5, -5.1), panel_at(0.7, -4.95)], [SHIELD, BLACK], [1, 0], ends=(True, True)),
    block("PanelSheet", drawn_box(120, 330, 732, 1250, 36, 5), [(0, -4.95), (0.06, -4.85)], GRAPHITE),
    block("Driver", drawn_box(250, 1640, 472, 120, 14), [(0, -4.95), (0.1, -4.45)], EPOXY),
    block("Strip", drawn_box(300, 70, 372, 120, 22), [(0, -4.95), (0.1, -4.55)], FLEX),
    # The front camera and the sensors beside it, which move over to a new display
    turned("FrontCam", (*place(430, 128)[:1], -4.55, place(430, 128)[1]), [(2.6, 0), (2.6, 1.1), (2.4, 1.25), (1.7, 1.25), (1.5, 1.0), (0.05, 1.15)], [BLACK, OPTIC[0]], [0, 0, 0, 0, 1], sides=28),
    turned("Projector", (*place(560, 128)[:1], -4.55, place(560, 128)[1]), [(2.2, 0), (2.2, 0.8), (2.0, 0.95), (0.05, 0.95)], [BLACK, SENSOR], [0, 0, 1], sides=24),
]
for i, a in enumerate((286, 620)):
    panel.append(block(f"Tail{i}", drawn_box(a, 960, 76, 420, 8), [(0, -4.85), (0, -4.68)], FLEX))
    panel.append(block(f"TailPlug{i}", drawn_box(a - 16, 950, 108, 40, 5), [(0, -4.68), (0.06, -4.2)], EPOXY))
    for k in range(9):
        panel.append(block(f"Pin{i}{k}", drawn_box(a - 8 + k * 11, 958, 5, 24), [(0, -4.2), (0, -4.12)], GOLD))
# The page draws on this one: see src/three/screens.ts.
parts["Screen"].data.materials.clear()
parts["Screen"].data.materials.append(material("Screen", "#05060A", 0.15))
panel += [parts["Bezel"], parts["Screen"]]
join("Panel", panel)
glass_at = lambda by, y: [(x, y, z + 75.02) for x, z in around(rounded(71.0 - by * 2, 149.1 - by * 2, 11.8 - by, steps=8, fullness=2.2))]
glass = outward(skin("Sheet2", [glass_at(0.22, -6.3), glass_at(0.02, -6.24), glass_at(0.02, -6.17)], CLEAR, ends=(True, False), sharp=60))
# The original's bezel is a whole plate and stays behind the picture. The glass has its own: a printed black border.
border = [(69.95, 148.05, 11.2, -6.165), (67.0, 145.1, 9.8, -6.165)]
printed = skin("Border", [[(x, y, z + 75.02) for x, z in around(rounded(w, h, r, steps=8, fullness=2.2))[::-1]] for w, h, r, y in border], BLACK, ends=(False, False))
if printed.data.polygons[0].normal.y > 0:
    printed.data.flip_normals()
join("Glass", [parts["DynamicIsland"], printed, glass])

# The frame is hollow now, so the rear glass brings the metal it is glued to: nothing of the inside shows past its edge.
bed = skin("Bed", [level(0.03, 1.7), level(0.03, 2.38), level(0.16, 2.46)], METAL, ends=(True, True), sharp=30)
box_uv(bed, 20)
join("Back", [parts["RearGlass"], parts["CameraPlateau"], bed, bpy.data.objects["Sensors"]])

# ------------------------------------------------------------------ every layer hangs from a node of its own

LAYERS = {
    "LayerDisplay": ["Glass", "Panel"],
    "LayerCameras": ["Rings", "Optic1", "Optic2", "Optic3", "Bodies"],
    "LayerBoard": ["Board", "Die"],
    "LayerPower": ["Coil", "Cell", "Foot"],
}
for name, members in LAYERS.items():
    node = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(node)
    for member in members:
        bpy.data.objects[member].parent = node
for item in bpy.data.objects:
    if item.type == "MESH":
        print("PART", item.name.ljust(10), sum(len(p.vertices) - 2 for p in item.data.polygons), len(item.data.materials))
export(given["to"], quality=int(given.get("quality", 84)))

# ------------------------------------------------------------------ pictures


def apart(step, much=1.0):
    """Takes the phone apart as the page does, by the numbers in src/three/layers.ts."""
    text = open(os.path.join(HERE, "../../src/three/layers.ts"), encoding="utf8").read()
    for name, numbers in re.findall(r"^  (\w+): \{([^}]+)\}", text, re.M):
        by = {key: float(value) for key, value in re.findall(r"(\w+): (-?[\d.]+)", numbers)}
        bpy.data.objects[name].location.y = (by["open"] + by.get(step, 0)) * much * MM


def seen(path, yaw, pitch, wide, high, samples, middle=0.0, far=1.0):
    """The camera of src/three/framing.ts: `yaw` 0 looks at the display, 180 at the back."""
    scene = bpy.context.scene
    turn.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    photograph(path, wide, high, 150, samples=samples, view=(0.576 * far, 20, middle))


if "hero" in given or "exploded" in given:
    # The site's reflections are blurred a little, by studio.ts. Clear glass would mirror the lamps' hard edges.
    for one in bpy.data.materials:
        if one.name.endswith(("Front", "Inner")):
            shader = next(node for node in one.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
            shader.inputs["Roughness"].default_value = shader.inputs["Coat Roughness"].default_value = 0.11
    turn = bpy.data.objects.new("Turn", None)
    bpy.context.scene.collection.objects.link(turn)
    for item in list(bpy.data.objects):
        if item is not turn and item.parent is None:
            item.parent = turn
    studio(sun=(-3, 6, 6), window=((-3.4, 4.6, 8.2), 1.1, 5.2, -34, 7))
    samples = int(given.get("samples", 40))

if "hero" in given:
    # The open phone as the page first shows it: straight on, from behind, its rear glass off. The 3D phone
    # takes its place at the first movement, so both are the same model in the same light.
    turn.rotation_euler = (0, 0, math.pi)
    for name in ("Back", "Glass"):
        bpy.data.objects[name].hide_render = True
    # 972 x 2000 units, a pixel and a half to a unit, 13.332 units to a millimetre: the phone's own outline fills it.
    photograph(given["hero"], 1458, 3000, 2000 / 13.332, samples=samples)
    for name in ("Back", "Glass"):
        bpy.data.objects[name].hide_render = False

if "exploded" in given:
    bpy.data.objects["Back"].hide_render = True
    for step, yaw, pitch in json.loads(given.get("poses", '[["placa", 216, 10]]')):
        apart(step)
        seen(given["exploded"].replace("STEP", step), yaw, pitch, int(given.get("wide", 1000)), int(given.get("high", 1100)), samples, far=1.12)

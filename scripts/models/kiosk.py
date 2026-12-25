"""The payment terminal of Partener StartPay, rebuilt on the plan of raw_GSM/payment-terminal.glb.

Kept: its footprint, its height, the tilted display over a shelf, and what it has: a slot for notes,
a contactless pad, a receipt slot, a service door, a lock and vents at the back.
New: everything one sees, after the terminals photographed on startpay.ro. A cabinet in StartPay's orange
from side to side, one sheet of black glass for the display, black mouths for notes and receipts, and a
dark foot that spreads out under it. It carries one name only, StartPay's, in white on the door:
src/components/brand/startpay-paths.ts, the same lines the page draws.

Nothing of it is shown in 3D: it is photographed here from all round, on nothing, and the page turns the
pictures. Its display and the lit sign over it are left dark, because the page lays its own live display on
them: places.json says, for every picture, how a flat sheet has to be bent to lie exactly there.

    --from raw_GSM/payment-terminal.glb --to a folder --angles [0, 3.75, ...] --wide 720 --high 1300
"""
import json
import math
import os
import re
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402, F403
from logo import MIDDLE, brushed, flatten, raised, tinted  # noqa: E402

given = arguments()
parts = open_original(given["from"])
reach = lambda axis, pick: pick(getattr(v.co, axis) for item in parts.values() for v in item.data.vertices) / MM
TALL = reach("z", max)
discard(*parts.values())

# ------------------------------------------------------------------ surfaces

POWDER = grain_pictures("Powder", 22, streak=0.0, size=512)
STEEL = brushed("Brushed", seed=12)
# StartPay's orange, #FF7900: the numbers are deeper than that, and give it under src/three/studio.ts.
# Powder coat, not plastic: it takes the light softly and mirrors nothing.
COAT = material("Coat", "#F87200", 0.56, 0.0, specular=0.5, grain=(*POWDER, 0.2))
SIDE_COAT = material("Side", "#EE6900", 0.56, 0.0, specular=0.5, grain=(*POWDER, 0.2))
DOOR = material("Door", "#F67000", 0.55, 0.0, specular=0.5, grain=(*POWDER, 0.2))
REAR = material("Rear", "#DE6000", 0.56, 0.0, specular=0.5, grain=(*POWDER, 0.18))
#: Black round everything that is glass or has a mouth, and the foot.
TRIM = material("Trim", "#14161B", 0.38, 0.15, specular=0.8)
FOOT = material("FootCoat", "#26292F", 0.5, 0.2, specular=0.8, grain=(*POWDER, 0.16))
METAL = tinted(material("Brushed", "#A9ADB6", 0.32, 0.95, grain=(STEEL[1], STEEL[2], 0.55)), STEEL[0], linear("#C6C9D0"))
CHROME = material("Polished", "#D9DCE2", 0.16, 1.0)
GLASS = material("Glass", "#04050A", 0.14, specular=0.7)
SATIN = material("Satin", "#12141B", 0.42, 0.2)
RUBBER = material("Rubber", "#0C0D12", 0.8)
VOID = material("Void", "#020204", 0.9)
SCREEN = material("Screen", "#0E1A3A", 0.12)
SIGN = material("Sign", "#0F1A28", 0.2)
PRINT = material("Print", "#FFFFFF", 0.5)
lamp = lambda name, colour, power=1.0: material(name, "#0A0D16", 0.3, glow=(colour, power))
# As on the real ones: blue where notes go in, green where the receipt comes out.
BILL, SHELF, CARD, PAPER = lamp("BillGlow", "#2F6BFF"), lamp("ShelfGlow", "#FFD9B0"), lamp("CardGlow", "#FFB066"), lamp("ReceiptGlow", "#35E04A")
WAVES = [lamp(f"Nfc{i}", "#FFE2BD") for i in (1, 2, 3)]
#: The mark on the door. Enamel, so a little smoother than the coat.
WHITE = material("StartFace", "#F6F7F8", 0.46, 0.0, specular=0.4)
RIM = material("StartEdge", "#DCDFE3", 0.4, 0.0, specular=0.6)

# ------------------------------------------------------------------ the cabinet, from its side

#: Seen from the right: (depth, height, how round the corner is). The front looks along -Y.
SIDE = [
    (188, 82, 5), (-166, 82, 5), (-188, 896, 14), (-250, 930, 12), (-250, 960, 11),
    (-198, 986, 18), (-54, TALL - 18, 24), (188, TALL, 46),
]


def inset(points, by):
    """The same outline, each side moved inwards."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    turn, out, count = 1 if area > 0 else -1, [], len(points)
    for i, (y, z, r) in enumerate(points):
        (py, pz, _), (ny, nz, _) = points[i - 1], points[(i + 1) % count]
        a, b = Vector((y - py, z - pz)).normalized(), Vector((ny - y, nz - z)).normalized()
        na, nb = Vector((-a.y, a.x)) * turn, Vector((-b.y, b.x)) * turn
        bisector = (na + nb).normalized()
        moved = Vector((y, z)) + bisector * (by / max(0.2, bisector.dot(na)))
        inner = (a.x * b.y - a.y * b.x) * turn > 0
        out.append((moved.x, moved.y, max(1.0, r - by if inner else r + by)))
    return out


def soft(points, steps=7):
    """Every corner as an arc of its own radius."""
    out, count = [], len(points)
    for i, (y, z, r) in enumerate(points):
        at = Vector((y, z))
        a, b = (Vector(points[i - 1][:2]) - at).normalized(), (Vector(points[(i + 1) % count][:2]) - at).normalized()
        half = math.acos(max(-1, min(1, a.dot(b)))) / 2
        away = min(r / math.tan(half), 60)
        middle = at + (a + b).normalized() * (away / math.cos(half))
        first, last = at + a * away - middle, at + b * away - middle
        size, start = first.length, math.atan2(first.y, first.x)
        sweep = (math.atan2(last.y, last.x) - start + math.pi) % (2 * math.pi) - math.pi
        out += [(middle.x + size * math.cos(start + sweep * k / steps), middle.y + size * math.sin(start + sweep * k / steps)) for k in range(steps + 1)]
    return out


def slab(name, outline, left, right, made, edge):
    """The outline as a sheet between two places on X, its rims rounded by `edge`."""
    item = outward(skin(name, [[(left, y, z) for y, z in outline], [(right, y, z) for y, z in outline]], made))
    if edge:
        apply(item, "BEVEL", width=edge * MM, segments=3, limit_method="ANGLE", angle_limit=math.radians(50), harden_normals=False)
        smooth(item, 30)
    return item


CORE, RIBBON, CHEEK = 243.0, 251.0, 262.0
cabinet = [slab("Core", soft(inset(SIDE, 3.2)), -CORE, CORE, COAT, 0)]
ribbons, cheeks = [], []
for side in (-1, 1):
    a, b, c = sorted((side * CORE, side * RIBBON)), sorted((side * RIBBON, side * CHEEK)), None
    ribbons.append(slab("Ribbon", soft(SIDE, 12), *a, SIDE_COAT, 1.6))
    cheeks.append(slab("Cheek", soft(inset(SIDE, 5.5)), *b, SIDE_COAT, 4.5))
box_uv(join("Cabinet", cabinet), 46)
box_uv(join("Sides", cheeks), 46)
box_uv(join("Ribbons", ribbons), 60)

# ------------------------------------------------------------------ things on its faces


class Plane:
    """A flat front of the cabinet: across, up from its lower edge, and out of it."""

    def __init__(self, low, high):
        a, b = Vector(low), Vector(high)
        self.low, self.long = a, (b - a).length
        self.up = (b - a).normalized()
        self.out = Vector((-self.up.y, self.up.x))

    def at(self, across, up, out):
        point = self.low + self.up * up + self.out * out
        return (across, point.x, point.y)

    def loop(self, wide, tall, radius, centre, out, steps=7):
        return [self.at(centre[0] + x, centre[1] + y, out) for x, y in rounded(wide, tall, radius, steps=steps, fullness=2.2)]

    def plate(self, name, wide, tall, radius, centre, back, front, made, edge=1.2, steps=7, hollow=None):
        """A plate with a rounded rim. `hollow` is (margin, depth, material): a well sunk into it."""
        loops = [
            self.loop(wide, tall, radius, centre, back, steps),
            self.loop(wide, tall, radius, centre, front - edge, steps),
            self.loop(wide - edge * 0.6, tall - edge * 0.6, radius - edge * 0.3, centre, front - edge * 0.3, steps),
            self.loop(wide - edge * 2, tall - edge * 2, max(0.4, radius - edge), centre, front, steps),
        ]
        slots, mats = [0, 0, 0], [made]
        if hollow:
            margin, depth, inside = hollow
            size = lambda more: (wide - margin * 2 - more * 2, tall - margin * 2 - more * 2, max(0.4, radius - margin - more))
            loops += [self.loop(*size(0), centre, front, steps), self.loop(*size(edge * 0.8), centre, front - edge * 0.8, steps), self.loop(*size(edge * 1.2), centre, front - depth, steps)]
            slots += [0, 0, 1]
            mats.append(inside)
        return outward(skin(name, loops, mats, slots, ends=(False, True), sharp=38))

    def picture(self, name, wide, tall, radius, centre, out, made):
        """A flat face that carries a picture from edge to edge."""
        flat = rounded(wide, tall, radius, steps=6, fullness=2.2)
        uv = [(x / wide + 0.5, y / tall + 0.5) for x, y in flat]
        item = part(name, [self.at(centre[0] + x, centre[1] + y, out) for x, y in flat], [tuple(range(len(flat)))], made, uv=uv)
        if (item.data.polygons[0].normal.y * self.out.x + item.data.polygons[0].normal.z * self.out.y) < 0:
            item.data.flip_normals()
        return item


base = inset(SIDE, 3.2)
front, tilted, shelf = Plane(base[1][:2], base[2][:2]), Plane(base[5][:2], base[6][:2]), Plane(base[3][:2], base[4][:2])

# The display: one sheet of glass in a slim metal frame, with the picture and the lit sign under it
GLASS_TALL, MARGIN = 452.0, (tilted.long - 452.0) / 2 + 3
middle = (0, MARGIN + GLASS_TALL / 2)
rim = tilted.plate("Rim", 462, GLASS_TALL + 10, 21, middle, -2, 4.4, TRIM, edge=1.4, steps=9)
glass = tilted.plate("Glass", 452, GLASS_TALL, 17, middle, 0, 6.4, GLASS, edge=1.6, steps=9)
tilted.picture("Screen", 424, 318, 7, (0, MARGIN + 18 + 159), 6.55, SCREEN)
tilted.picture("Sign", 424, 62, 7, (0, MARGIN + 18 + 318 + 20 + 31), 6.55, SIGN)
join("Eye", [
    tilted.plate("EyeRing", 9, 9, 4.4, (0, MARGIN + GLASS_TALL - 11), 6, 6.8, SATIN, edge=0.3, steps=5),
    tilted.plate("EyeLens", 5, 5, 2.4, (0, MARGIN + GLASS_TALL - 11), 6, 7.0, GLASS, edge=0.3, steps=5),
])

# The shelf: a metal nose, and a line of light under it
nose = shelf.plate("Nose", CORE * 2 - 10, 9, 4.4, (0, shelf.long * 0.62), -1, 2.2, SIDE_COAT, edge=1.0, steps=5)
light = Plane(base[2][:2], base[3][:2])
light.plate("ShelfGlow", 420, 5, 2.4, (0, light.long * 0.62), -1, 0.9, SHELF, edge=0.4, steps=4)

# The service door, a hair's breadth away from the cabinet all round
DOOR_WIDE, DOOR_TALL, DOOR_AT = 452.0, front.long - 58, (0, front.long / 2 - 2)
front.plate("DoorGap", DOOR_WIDE + 7, DOOR_TALL + 7, 17, DOOR_AT, -1, 0.35, VOID, edge=0.2)
door = front.plate("Door", DOOR_WIDE, DOOR_TALL, 14, DOOR_AT, 0, 6, DOOR, edge=2.4)
box_uv(door, 46)
ON = 6.0
TOP = DOOR_AT[1] + DOOR_TALL / 2
UPPER, LOWER, LEFT, RIGHT = TOP - 132, TOP - 306, -112.0, 112.0

# Notes: a metal mouth whose throat narrows to a lit slot
cash = front.plate("CashBezel", 184, 108, 20, (RIGHT, UPPER), ON - 1, ON + 15, TRIM, edge=3, hollow=(15, 11, SATIN), steps=9)
join("CashSlot", [
    front.plate("CashLip", 138, 44, 12, (RIGHT, UPPER), ON + 3, ON + 11, SATIN, edge=3.4, hollow=(11, 7, VOID)),
    front.plate("CashStep", 108, 4.4, 2, (RIGHT, UPPER), ON + 3, ON + 7, RUBBER, edge=0.8, steps=3),
])
join("BillGlow", [front.plate("BillLine", 112, 3.0, 1.4, (RIGHT, UPPER + dy), ON + 4, ON + 8.2, BILL, edge=0.5, steps=3) for dy in (-8.4, 8.4)])

# The receipt: the twin of the mouth beside it, with a tray to catch the paper
receipt = front.plate("ReceiptBezel", 184, 108, 20, (LEFT, UPPER), ON - 1, ON + 15, TRIM, edge=3, hollow=(15, 11, SATIN), steps=9)
join("ReceiptSlot", [
    front.plate("ReceiptMouth", 132, 13, 4, (LEFT, UPPER + 14), ON + 3, ON + 6.5, VOID, edge=0.8, steps=4),
    front.plate("ReceiptTear", 132, 3.2, 1.4, (LEFT, UPPER + 5.4), ON + 3, ON + 9.5, CHROME, edge=0.7, steps=3),
    front.plate("ReceiptTray", 138, 17, 6, (LEFT, UPPER - 21), ON + 3, ON + 13, SATIN, edge=3, steps=5),
])
front.plate("ReceiptGlow", 112, 2.6, 1.2, (LEFT, UPPER + 25.5), ON + 3, ON + 6.2, PAPER, edge=0.5, steps=3)

# Contactless and card: a glass pad, three waves of light, and the slot under them
pad = front.plate("PadBezel", 184, 150, 26, (RIGHT, LOWER), ON - 1, ON + 9, TRIM, edge=2.6, steps=9)
front.plate("Pad", 172, 138, 20, (RIGHT, LOWER), ON, ON + 11.5, GLASS, edge=2, steps=9)
HEART = (RIGHT - 15, LOWER + 20)
for i, name in enumerate(("Nfc1", "Nfc2", "Nfc3")):
    inner, outer, steps = 10 + i * 11.5, 14.6 + i * 11.5, 16
    ends = lambda r, k: front.at(HEART[0] + r * math.cos(k), HEART[1] + r * math.sin(k), ON + 11.7)
    angles = [math.radians(-42 + 84 * k / steps) for k in range(steps + 1)]
    points = [ends(inner, k) for k in angles] + [ends(outer, k) for k in reversed(angles)]
    count = len(points)
    faces = [(k, k + 1, count - 2 - k, count - 1 - k) for k in range(steps)]
    arc = part(name, points, faces, WAVES[i])
    if arc.data.polygons[0].normal.y > 0:
        arc.data.flip_normals()
join("CardSlot", [
    front.plate("CardLip", 96, 16, 6, (RIGHT, LOWER - 43), ON + 9, ON + 16, SATIN, edge=2.2, steps=5),
    front.plate("CardMouth", 78, 4, 1.8, (RIGHT, LOWER - 43), ON + 9, ON + 16.3, VOID, edge=0.3, steps=3),
])
front.plate("CardGlow", 78, 1.8, 0.8, (RIGHT, LOWER - 31), ON + 9, ON + 12.2, CARD, edge=0.3, steps=3)

# The speaker, across from the pad: a field of drilled holes
holes = []
for row in range(9):
    for column in range(15):
        across, up = (column - 7) * 9.4 + (4.7 if row % 2 else 0) - 2.35, (row - 4) * 8.2
        if (across / 72) ** 2 + (up / 38) ** 2 > 1.0:
            continue
        ring = [front.at(LEFT + across + 2.5 * math.cos(k * math.pi / 5), LOWER + up + 2.5 * math.sin(k * math.pi / 5), ON + 0.25) for k in range(10)]
        holes.append(ring)
speaker = part("Speaker", [p for ring in holes for p in ring], [tuple(range(i * 10, i * 10 + 10)) for i in range(len(holes))], VOID)
if speaker.data.polygons[0].normal.y > 0:
    speaker.data.flip_normals()



def printed(words, across, up, tall):
    """Letters on the door, in the font that comes with Blender: `tall` is the height of a capital."""
    curve = bpy.data.curves.new(words, "FONT")
    curve.body, curve.align_x, curve.align_y = words, "CENTER", "CENTER"
    curve.size, curve.space_character, curve.extrude = tall / 0.72 * MM, 1.22, 0
    curve.offset = 0.012 * tall * MM
    item = bpy.data.objects.new(words, curve)
    bpy.context.scene.collection.objects.link(item)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(item.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    discard(item)
    lean = math.atan2(front.up.x, front.up.y)
    mesh.transform(Matrix.Translation(Vector(front.at(across, up, ON + 0.3)) * MM) @ Matrix.Rotation(-lean, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "X"))
    mesh.materials.clear()
    mesh.materials.append(PRINT)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(f"Label {words}", mesh))


for words, across, up in (("BANCNOTE", RIGHT, UPPER + 74), ("CHITANȚĂ", LEFT, UPPER + 74), ("CARD", RIGHT, LOWER + 95)):
    printed(words, across, up, 9.5)

# The lock
KEY = (DOOR_WIDE / 2 - 30, DOOR_AT[1] - DOOR_TALL / 2 + 34)
join("Lock", [
    front.plate("LockRing", 25, 25, 12.4, KEY, ON - 1, ON + 4.6, CHROME, edge=1.4, steps=8),
    front.plate("LockCore", 16, 16, 7.9, KEY, ON, ON + 5.4, METAL, edge=0.8, steps=8),
    front.plate("LockKey", 2.4, 9, 1.1, KEY, ON, ON + 5.7, VOID, edge=0.2, steps=3),
])

# StartPay's mark in white enamel, straight on the door: the ring over the name and its line. It is made to
# look along +Y, so it is turned round and leaned with the door.
MARK_AT = (0, DOOR_AT[1] - DOOR_TALL / 2 + 186)
text = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/components/brand/startpay-paths.ts"), encoding="utf8").read()
drawn = dict(re.findall(r'(\w+):\s*"(M[^"]+)"', text))


def carried(name, width, middle, fine):
    """The lines of one path, from their own units into the ones logo.py works in."""
    unit = MIDDLE * 2 / width
    return [[(x * unit, (y - middle) * unit + MIDDLE) for x, y in line] for line in flatten(drawn[name], fine)]


RING, NAME = 150.0, 268.0
mark = [
    raised("Ring", carried("ring", 1000, 500, 7.0) + carried("bar", 1000, 500, 7.0), RING, (0, 58), 0, 1.7, 0.4),
    raised("Name", carried("start", 490.4, 68, 1.6) + carried("pay", 490.4, 68, 1.6), NAME, (0, -44), 0, 1.7, 0.3),
    raised("Line", carried("tagline", 490.4, 68, 1.3), NAME, (0, -44), 0, 1.0, 0.1),
]
for item in mark:
    item.data.materials.clear()
    item.data.materials.append(WHITE)
    item.data.materials.append(RIM)
    for one in item.data.polygons:
        one.material_index = 0 if one.normal.y > 0.98 else 1
        one.use_smooth = False
place = front.at(MARK_AT[0], MARK_AT[1], ON - 0.05)
lean = math.atan2(front.up.x, front.up.y)
turn = Matrix.Translation(Vector(place) * MM) @ Matrix.Rotation(-lean, 4, "X") @ Matrix.Rotation(math.pi, 4, "Z")
for item in mark:
    item.data.transform(turn)
    item.data.update()
join("StartPay", mark)

# ------------------------------------------------------------------ what it stands on, and its back

# A foot of dark steel that spreads out to all sides, wide enough that nobody can tip it over.
SPREAD = [(604, 446, 40, 0), (612, 454, 44, 3), (612, 454, 44, 9), (604, 446, 40, 14), (566, 406, 30, 46), (540, 380, 20, 76), (534, 374, 17, 84)]
foot = outward(skin("Plinth", [[(x, y + 9, z) for x, y in rounded(wide, deep, turn, steps=9)] for wide, deep, turn, z in SPREAD], FOOT))
smooth(foot, 40)
box_uv(foot, 60)

rear = Plane((185, 82), (185, TALL))
rear.out = Vector((1, 0))
rear.plate("RearGap", 429, 1020, 15, (0, 570), -1, 0.4, VOID, edge=0.2)
box_uv(rear.plate("RearDoor", 422, 1013, 12, (0, 570), 0, 4, REAR, edge=2), 46)
vents = [rear.plate("Vent", 200, 6, 2.8, (0, 900 + i * 15), 3, 4.4, VOID, edge=0.3, steps=3) for i in range(9)]
vents += [rear.plate("Vent", 200, 6, 2.8, (0, 190 + i * 15), 3, 4.4, VOID, edge=0.3, steps=3) for i in range(5)]
vents.append(rear.plate("RearLock", 22, 22, 10.8, (180, 600), 3, 8, CHROME, edge=1.2, steps=8))
join("Rear", vents)

for item in (cash, receipt, pad, rim, nose):
    box_uv(item, 70)

# ------------------------------------------------------------------ the pictures

#: Metres that a picture shows from top to bottom, and what is in its middle. The whole terminal turns in it.
TALL_VIEW, LOOK, ANGLE = 1.70, 0.715, 24
wide, high = int(given["wide"]), int(given["high"])
angles = json.loads(given["angles"])
scene = bpy.context.scene

turn = bpy.data.objects.new("Turn", None)
scene.collection.objects.link(turn)
for item in list(bpy.data.objects):
    if item is not turn and item.parent is None:
        item.parent = turn

# The room of the hero's phone, with two tall lights behind it: their edge is what parts it from a dark page.
studio(sun=(-3, 6, 5))
# Less of the room and more of its lamps: on slate the cabinet needs a light side and a dark one.
next(node for node in bpy.data.objects["Room"].data.materials[0].node_tree.nodes if node.type == "EMISSION").inputs["Strength"].default_value = 0.2
for name, x, power in (("RimLeft", -1, 26), ("RimRight", 1, 22)):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.shape, lamp.size, lamp.size_y, lamp.energy = "RECTANGLE", 0.35, 2.2, power
    lamp.color = (0.86, 0.93, 1.0)
    item = bpy.data.objects.new(name, lamp)
    item.location = (x * 1.35, 1.15, 1.0)
    item.rotation_euler = (Vector((0, 0, 0.8)) - item.location).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(item)

# It stands on the page: the floor is not seen, only what falls on it.
bpy.ops.mesh.primitive_plane_add(size=5)
bpy.context.active_object.is_shadow_catcher = True

reach = TALL_VIEW / 2 / math.tan(math.radians(ANGLE) / 2)
camera = bpy.data.objects.new("Camera", bpy.data.cameras.new("Camera"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.sensor_fit, camera.data.angle = "VERTICAL", math.radians(ANGLE)
rise = 0.1 * reach
camera.location = (0, -reach, LOOK + rise)
camera.rotation_euler = (Vector((0, 0, LOOK)) - camera.location).to_track_quat("-Z", "Y").to_euler()

# Set first: where a point lies in the picture depends on its shape.
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = wide, high, 100
scene.render.engine = "CYCLES"
scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.seed = int(given.get("samples", 14)), True, 95
scene.cycles.max_bounces = 5
for name, value in (("denoising_use_gpu", True), ("use_adaptive_sampling", True), ("adaptive_threshold", 0.03)):
    setattr(scene.cycles, name, value)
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
# Only the terminal turns, so everything else is handed to the graphics chip once.
scene.render.use_persistent_data = True
scene.render.film_transparent = True
# A little darker than the room would have it: the brighter an orange is shown, the paler it gets.
scene.view_settings.view_transform, scene.view_settings.exposure = "Khronos PBR Neutral", -0.55
scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"
scene.render.image_settings.compression = 15


def shoot(name, size=1.0):
    scene.render.resolution_x, scene.render.resolution_y = round(wide * size), round(high * size)
    scene.render.filepath = os.path.join(given["to"], f"{name}.png")
    bpy.ops.render.render(write_still=True)


#: The live display covers the lit sign and the screen under it, in one sheet of 424 by 400 millimetres.
SHEET = (424.0, 400.0)
low = MARGIN + 18
corners = [Vector(tilted.at(x, up, 6.7)) * MM for x, up in ((-212, low + 400), (212, low + 400), (212, low), (-212, low))]


def bent():
    """The eight numbers of the CSS matrix that lays a sheet of SHEET pixels, from its upper left corner, on the display."""
    from bpy_extras.object_utils import world_to_camera_view

    bpy.context.view_layer.update()
    seen = [world_to_camera_view(scene, camera, turn.matrix_world @ corner) for corner in corners]
    rows, goal = [], []
    for (x, y), at in zip(((0, 0), (SHEET[0], 0), SHEET, (0, SHEET[1])), seen):
        u, v = at.x * wide, (1 - at.y) * high
        rows += [[x, y, 1, 0, 0, 0, -x * u, -y * u], [0, 0, 0, x, y, 1, -x * v, -y * v]]
        goal += [u, v]
    return [float(f"{value:.9g}") for value in np.linalg.solve(np.array(rows, dtype=np.float64), np.array(goal, dtype=np.float64))]


places = []
for i, angle in enumerate(angles):
    turn.rotation_euler = (0, 0, math.radians(angle))
    places.append(bent())
    if "only" in given and i not in json.loads(given["only"]):
        continue
    shoot(f"{i:02d}")
turn.rotation_euler = (0, 0, 0)
scene.cycles.samples = int(given.get("samples", 14)) * 2
shoot("front", 2)
json.dump({"wide": wide, "high": high, "sheet": SHEET, "places": places}, open(os.path.join(given["to"], "places.json"), "w"))

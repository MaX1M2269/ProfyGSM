"""iPhone 18 Pro Max in Burgundy, from raw_GSM/smartphone.glb.

Kept: the frame, keys, plateau, back glass, display and every outside measure, so the hero's
picture and the 3D phone still trade places without a change of shape.
New: the finish, and the whole rear camera. Three lenses with real depth, each one different.

    --from raw_GSM/smartphone.glb --to public/models/smartphone.glb [--hero picture.png]
"""
import math
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402, F403

given = arguments()
parts = open_original(given["from"])

# ------------------------------------------------------------------ the finish

GRAIN = grain_pictures("Burgundy", 18, streak=0.3)
FROST = grain_pictures("Frost", 76, streak=0.0, size=256)
# Apple's Burgundy, #4D1821. These numbers are not that colour but give it: they were tuned until
# the back glass and the plateau, lit by src/three/studio.ts and seen from three sides, came out
# at #4B1C27 and #5A1E2D, the glass on the colour itself and the metal one shade brighter.
METAL = material("BurgundyMetal", "#5A2C37", 0.38, 0.65, grain=(*GRAIN, 0.16))
GLASS = material("BurgundyGlass", "#4A212A", 0.46, 0.0, specular=0.34, grain=(FROST[0], None, 0.1))
CROWN = material("BurgundyRing", "#6A2C38", 0.24, 0.85)
CHAMFER = material("Chamfer", "#A8737A", 0.16, 1.0)
SEAM = material("Antenna", "#6E444B", 0.62)
CONTROL = material("Control", "#431A23", 0.24, 0.4)
BLACK = material("Black", "#050506", 0.42)
BAFFLE = material("Baffle", "#08080A", 0.46)
STEEL = material("Steel", "#8D7F80", 0.35, 0.9)
HAIR = material("Retainer", "#6F6A70", 0.2, 1.0)
SELFIE = material("FrontCamera", "#04050B", 0.06, coat=1.0, film=420)

bright = lambda colour: sum(colour) / 3
recolour(parts["Frame"], lambda c: METAL if bright(c) > 0.4 else SEAM)
recolour(parts["Buttons"], lambda c: METAL if bright(c) > 0.3 else CONTROL if bright(c) > 0.14 else BLACK)
recolour(parts["CameraPlateau"], lambda c: METAL)
recolour(parts["RearGlass"], lambda c: GLASS)
recolour(parts["Bezel"], lambda c: BLACK)
recolour(parts["Connectors"], lambda c: STEEL if bright(c) > 0.1 else BLACK)
recolour(parts["DynamicIsland"], lambda c: SELFIE if c[2] > 0.045 else BLACK)
plain(parts["Screen"])
for name in ("Frame", "Buttons", "CameraPlateau"):
    box_uv(parts[name], 20)
box_uv(parts["RearGlass"], 12)

# ------------------------------------------------------------------ the rear camera

discard(parts.pop("Lenses"), parts.pop("Sensors"))

#: Where the plateau's flat back lies, and how far the rings stand out of it, as in the original.
PLATEAU, STAND = 4.59, 1.61


def coated(name, film, tint="#050407"):
    """Dark glass under an anti-reflection coating, whose colour turns with the angle it is seen from."""
    return material(name, tint, 0.04, 0.0, coat=1.0, coat_rough=0.02, film=film)


def dome(radius, inner, foot, rise, steps=7):
    """A lens surface from its rim to `inner`, for turned()."""
    return [
        (r, foot + rise * (1 - (r / radius) ** 2))
        for r in (radius + (inner - radius) * i / steps for i in range(steps + 1))
    ]


def lens(name, x, z, *, front, opening, rise, depth, films, shape=None, bend=1.0, wide=6.95):
    """From the outside in: the machined ring, its polished chamfer, a stepped black barrel, the front
    element, the opening behind it with its walls, and the small element at the bottom."""
    outline, slots = [], []

    def add(points, slot):
        for point in points:
            outline.append(point)
            slots.append(slot)

    ring, chamfer, baffle, first, second, hair = range(6)
    add([(8.19, -0.3), (8.19, STAND - 0.52), (8.1, STAND - 0.27), (7.9, STAND - 0.08), (7.66, STAND)], ring)
    add([(7.36, STAND), (7.24, STAND - 0.06)], chamfer)
    # The barrel goes down in fine steps, each with a lit edge
    top, low = STAND - 0.34, 0.12
    count = max(3, round((wide - front) / 0.24))
    add([(wide + 0.06, top)], baffle)
    for i in range(count):
        r = wide + (front + 0.05 - wide) * i / count
        after = wide + (front + 0.05 - wide) * (i + 1) / count
        h = top + (low - top) * (i + 1) / count
        add([(r, h), (after, h)], baffle)
    # A thin steel ring holds the front element
    add([(front + 0.05, 0.16), (front - 0.05, 0.2)], hair)
    # Towards its middle the glass takes on the shape of the opening it looks through
    glass = dome(front - 0.07, opening + 0.2, 0.12, rise)
    add([(r, h, bend * (i / (len(glass) - 1)) ** 2) for i, (r, h) in enumerate(glass)], first)
    edge = outline[-1][1]
    add([(opening + 0.1, edge + 0.04, bend), (opening, edge + 0.01, bend)], hair)
    add([(opening, edge - 0.03, bend), (opening - 0.1, edge - 0.5, bend), (opening - 0.22, edge - 0.54, bend), (opening - 0.3, -depth, bend)], baffle)
    small = opening - 0.42
    add([(r, h, bend * (r / small) ** 2) for r, h in dome(small, 0.05, -depth, small * 0.24)], second)
    return turned(
        name, (x, PLATEAU, z), outline,
        [CROWN, CHAMFER, BAFFLE, coated(f"{name}Front", films[0]), coated(f"{name}Inner", films[1], "#020203"), HAIR],
        slots[:-1], sides=84, shape=shape,
    )


def blades(count, straight=0.75):
    """An opening with straight sides, as the blades of an iris leave it. Never wider than the circle it is cut from."""
    step = 2 * math.pi / count

    def factor(angle):
        side = math.cos(step / 2) / math.cos((angle % step) - step / 2)
        return 1 - (1 - side) * straight
    return factor


def squarish(angle, power=4.2):
    """The folded light path of the telephoto looks out through a rounded square."""
    c, s = abs(math.cos(angle)), abs(math.sin(angle))
    return (c ** power + s ** power) ** (-1 / power) * 0.84


CENTRES = {"Main": (22.29, 137.14), "UltraWide": (22.29, 119.57), "Telephoto": (6.31, 128.35)}
lenses = [
    lens("Main", *CENTRES["Main"], front=5.9, opening=3.15, rise=0.78, depth=1.7, films=(300, 430), shape=blades(7), bend=1.0),
    lens("UltraWide", *CENTRES["UltraWide"], front=4.5, opening=1.75, rise=0.95, depth=1.5, films=(460, 310)),
    lens("Telephoto", *CENTRES["Telephoto"], front=5.3, opening=3.0, rise=0.58, depth=1.75, films=(255, 500), shape=squarish, bend=1.0),
]
for x, z in CENTRES.values():
    hole = turned("Hole", (x, PLATEAU, z), [(7.4, -1.95), (7.4, 1.0), (0.01, 1.0)], BLACK, sides=84)
    # Closed underneath too, or it could not be cut with.
    bottom = bmesh.new()
    bottom.from_mesh(hole.data)
    bmesh.ops.holes_fill(bottom, edges=[edge for edge in bottom.edges if edge.is_boundary])
    bmesh.ops.recalc_face_normals(bottom, faces=bottom.faces)
    bottom.to_mesh(hole.data)
    bottom.free()
    cut(parts["CameraPlateau"], hole)

# Flash, microphone and depth sensor, where the original has them
LED = material("Flash", "#E9D9BC", 0.34, coat=0.8, coat_rough=0.08, glow=("#FFE9BE", 0.05))
SENSOR = material("DepthSensor", "#08070B", 0.08, coat=1.0, film=380)
FX, FLASH, DEPTH = -23.31, 137.64, 119.12
extras = [
    turned("FlashRing", (FX, PLATEAU, FLASH), [(3.62, -0.1), (3.62, 0.14), (3.5, 0.2), (3.24, 0.2), (3.14, 0.1), (3.12, -0.02)], CROWN, sides=56),
    turned("FlashLight", (FX, PLATEAU, FLASH), [(3.12, 0.02), (2.6, 0.09), (2.56, 0.05), (2.1, 0.12), (2.06, 0.08), (1.5, 0.14), (1.46, 0.1), (0.8, 0.16), (0.05, 0.16)], LED, sides=56, sharp=20),
    turned("Mic", (FX, PLATEAU, 128.38), [(0.62, 0.03), (0.52, 0.03), (0.5, 0.012), (0.03, 0.012)], [CROWN, BLACK], [0, 0, 1], sides=28),
    turned("Depth", (FX, PLATEAU, DEPTH), [(3.62, -0.1), (3.62, 0.12), (3.52, 0.17), (3.34, 0.17), (3.28, 0.1), (2.2, 0.13), (0.05, 0.14)], [CROWN, SENSOR], [0, 0, 0, 0, 1, 1], sides=56),
]
join("Lenses", lenses)
join("Sensors", extras)
export(given["to"])

# ------------------------------------------------------------------ the hero's picture

if "hero" in given:
    # The open phone of the hero, seen from behind: only the metal frame and the three cameras.
    # scripts/draw-teardown.mjs lays them over its drawing of the inside. Same metal, same glass
    # and same light as the 3D phone, so the scroll can swap one for the other.
    INSET = 1.725  # where the drawing's own inside begins, 23 of its units
    wide, tall, corner = 71.92 - INSET * 2, 150.02 - INSET * 2, 12.3 - INSET

    def level(by, y):
        return [(x, y, z + 75.01) for x, z in rounded(wide - by * 2, tall - by * 2, corner - by, steps=24, fullness=2)]

    frame = cut(parts["Frame"], outward(skin("Inside", [level(0, 9), level(0, -9)], [SEAM])))
    lip = outward(skin("Lip", [level(-0.1, 0.9), level(-0.02, 1.12), level(0.16, 1.02), level(0.3, 0.3), level(0.3, -2)], [CHAMFER, METAL], [0, 0, 1, 1], ends=(False, False)))
    shown = [frame, lip, parts["Buttons"], bpy.data.objects["Lenses"]]
    discard(*(item for item in list(bpy.data.objects) if item not in shown))
    for item in shown:
        item.data.transform(Matrix.Rotation(math.pi, 4, "Z"))
    # The site's reflections are blurred a little, by studio.ts. Clear glass would mirror the lamps' hard edges.
    for one in bpy.data.materials:
        if one.name.endswith(("Front", "Inner")):
            shader = next(node for node in one.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
            shader.inputs["Roughness"].default_value = shader.inputs["Coat Roughness"].default_value = 0.11
    # The drawing is lit from the left, so the scene's lamp stands on that side here, and a slim
    # window beside it draws one slanted highlight on each lens, at its own place on each curve.
    studio(sun=(-3, 6, 6), window=((-3.4, 4.6, 8.2), 1.1, 5.2, -34, 7))
    # 972 x 2000 units, two pixels to a unit, 13.332 units to a millimetre: the phone's own outline fills it.
    photograph(given["hero"], 1944, 4000, 2000 / 13.332, samples=int(given.get("samples", 96)))

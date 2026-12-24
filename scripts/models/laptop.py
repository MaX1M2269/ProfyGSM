"""MacBook Pro, from raw_GSM/laptop.glb.

Kept: keyboard, trackpad, ports, feet, the display's picture and the outside measures.
New: a clutch hinge that lies in a notch of the body, as on the real one, and a lid whose black
border is 2.2 mm at the sides, 2.4 above and 5.2 below, where the original had 3.9, 3.8 and 13.8.

    --from raw_GSM/laptop.glb --to public/models/laptop.glb
"""
import math
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402, F403

given = arguments()
parts = open_original(given["from"])

GRAIN = grain_pictures("Aluminium", 14, streak=0.0, size=512)[0], None
ALUMINIUM = material("Aluminium", (0.56, 0.585, 0.62), 0.36, 0.65, grain=(*GRAIN, 0.07))
BORDER = material("Border", "#030304", 0.2, specular=0.45)
HINGE = material("Clutch", "#121316", 0.4, specular=0.7)
SHADE = material("HingeEnds", "#08080A", 0.55)
CAMERA = material("Camera", "#05060C", 0.06, coat=1.0, film=420)

# ------------------------------------------------------------------ the body and its notch

#: The clutch's axis, across the back of the body, and how thick it is.
AXIS_Y, AXIS_Z, CLUTCH = 69.35, 7.95, 4.55
NOTCH, BACK, TOP = 137.0, 74.09, 11.46

discard(parts.pop("Unibody"))
LEVELS = [(3.8, 0.99), (2.35, 1.3), (1.11, 2.1), (0.29, 3.3), (0, 4.8), (0, 10.5), (0.16, 11.02), (0.5, 11.32), (1.15, TOP)]
body = outward(skin("Unibody", [
    [(x, y - 36.51, z) for x, y in rounded(312.6 - inset * 2, 221.2 - inset * 2, 12.5 - inset, steps=12, fullness=2.1)]
    for inset, z in LEVELS
], [ALUMINIUM]))
notch = [(x, y + 74.2) for x, y in rounded(NOTCH * 2, 20, 3.2, steps=6, fullness=2)]
thumb = [(x, z + 13.4) for x, z in rounded(66, 6.4, 3.1, steps=8, fullness=2)]
cut(
    body,
    outward(skin("Notch cut", [[(x, y, z) for x, y in notch] for z in (3.1, 30)], [ALUMINIUM])),
    # The scoop you open it by
    outward(skin("Thumb cut", [[(x * (1 - 0.01 * i), y, z + 0.35 * i) for x, z in thumb] for i, y in enumerate((-155, -146.2, -144.9, -144.2))], [ALUMINIUM])),
)
apply(body, "BEVEL", width=0.3 * MM, segments=2, limit_method="ANGLE", angle_limit=math.radians(58), affect="EDGES")
smooth(body, 40)
box_uv(body, 34)


def rod(name, half, radius, materials, slots=None, sides=56):
    """A round bar on the hinge's axis with softened ends. `half` lists (x, radius) from its middle out."""
    loops = []
    for x, r in [(-x, r) for x, r in reversed(half)] + half:
        loops.append([(x, AXIS_Y + math.cos(a) * r * radius, AXIS_Z + math.sin(a) * r * radius) for a in (2 * math.pi * i / sides for i in range(sides))])
    return outward(skin(name, loops, materials, slots, sharp=35))


# One bar from end to end, with the two joints where the clutch turns in the body
bar = [(118, 1), (118.25, 0.965), (118.75, 0.965), (119, 1), (NOTCH - 0.75, 1), (NOTCH - 0.4, 0.94)]
hinge = rod("Hinge", bar, CLUTCH, [HINGE, SHADE], [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1])

# ------------------------------------------------------------------ the lid

#: It stands open at 110 degrees. `up` runs along it from the axis, `out` points away from its back.
LEAN = math.radians(20)
WIDTH, LOW, HIGH = 156.3, 4.78, 224.4


def lid(x, up, out):
    return (x, AXIS_Y + up * math.sin(LEAN) + out * math.cos(LEAN), AXIS_Z + up * math.cos(LEAN) - out * math.sin(LEAN))


def panel(name, levels, materials, slots=None, *, half=WIDTH, low=LOW, high=HIGH, corners=(9.5, 4.5), sharp=32, ends=(True, True)):
    """A plate parallel to the lid. `levels` lists (inset, out) from its front to its back."""
    loops = []
    for inset, out in levels:
        shape = rounded((half - inset) * 2, high - low - inset * 2, tuple(max(0.4, r - inset) for r in corners), steps=10)
        loops.append([lid(x, y + (high + low) / 2, out) for x, y in shape])
    return outward(skin(name, loops, materials, slots, sharp=sharp, ends=ends))


discard(*(parts.pop(name) for name in ("Hinge", "Bezel", "Notch", "Lid.001")))
shell = panel("Lid", [(0.75, -2.3), (0.25, -2.24), (0.02, -2.0), (0, -1.7), (0, 0.5), (0.18, 1.1), (0.7, 1.62), (1.6, 1.92), (3.2, 2.05)], [ALUMINIUM], sharp=40)
box_uv(shell, 34)
# The clutch's cover: it grows out of the lid's lower edge and ends inside the bar, so no light passes between them.
cover = panel("Cover", [(0.35, -2.12), (0, -1.85), (0, 1.3), (0.35, 1.6)], [HINGE], half=NOTCH - 0.6, low=1.2, high=LOW + 1.6, corners=(0.6, 0.6))

EDGE, SIDE, ABOVE, BELOW = 0.95, 2.2, 2.4, 5.2
glass = panel("Border", [(0.28, -2.2), (0.14, -2.4), (0.3, -2.46)], [BORDER], half=WIDTH - EDGE + 0.14, low=LOW + EDGE - 0.14, high=HIGH - EDGE + 0.14, corners=(8.7, 3.8))

half = WIDTH - EDGE - SIDE
low, high = LOW + EDGE + BELOW, HIGH - EDGE - ABOVE

# The picture keeps its proportions: what the new, slightly taller display cannot show is cut at both sides.
old = parts.pop("Screen")
layer = old.data.uv_layers[0]
seen = [(old.data.vertices[loop.vertex_index].co / MM, layer.data[loop.index].uv) for loop in old.data.loops]
across = np.polyfit([p.x for p, _ in seen], [uv.x for _, uv in seen], 1)
upward = np.polyfit([p.z for p, _ in seen], [uv.y for _, uv in seen], 1)
span_x = [f([p.x for p, _ in seen]) for f in (min, max)]
span_z = [f([p.z for p, _ in seen]) for f in (min, max)]
before = (span_x[1] - span_x[0]) / ((span_z[1] - span_z[0]) / math.cos(LEAN))
keep = (half * 2) / (high - low) / before
picture_of = old.data.materials[0]
discard(old)
shape = rounded(half * 2, high - low, (6.6, 2.6), steps=10)
place_u = lambda x: np.polyval(across, (x / half) * (span_x[1] - span_x[0]) / 2 * min(1, keep))
place_v = lambda y: np.polyval(upward, span_z[0] + (y / (high - low) + 0.5) * (span_z[1] - span_z[0]))
screen = part(
    "Screen",
    [lid(x, y + (high + low) / 2, -2.49) for x, y in shape],
    [tuple(range(len(shape)))],
    [picture_of],
    uv=[(place_u(x), place_v(y)) for x, y in shape],
)
if screen.data.polygons[0].normal.y > 0:
    screen.data.flip_normals()

# The camera's notch hangs from the border above. It is part of the same glass, so it is flat too.
drop = rounded(26.4, 6.2, (0.4, 1.7), steps=8)
notch = part("Notch", [lid(x, y + high - 1.9, -2.52) for x, y in drop], [tuple(range(len(drop)))], [material("NotchGlass", "#020203", 0.3, specular=0.3)])
if notch.data.polygons[0].normal.y > 0:
    notch.data.flip_normals()
centre = lid(0, high - 2.3, -2.55)
eye = part("Eye", [(centre[0] + math.cos(a) * 1.05, centre[1] + math.sin(a) * 1.05 * math.sin(LEAN), centre[2] + math.sin(a) * 1.05 * math.cos(LEAN)) for a in (2 * math.pi * i / 24 for i in range(24))], [tuple(range(24))], [CAMERA])
if eye.data.polygons[0].normal.y > 0:
    eye.data.flip_normals()

join("Hinge", [hinge, cover])
join("Bezel", [glass, notch, eye])
export(given["to"])

"""The case the hero's phone tries on, made to measure for the phone in raw_GSM/smartphone.glb, and its SIM tray.

One shell for all four finishes; src/three/cases.ts gives each its own surface. It holds the phone by
its back and its four corners and leaves the camera plateau, the keys and most of the rails open,
so the burgundy is part of every case.

    --from raw_GSM/smartphone.glb --to public/models/case.glb
"""
import math
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402, F403
from logo import brushed, inlay, tinted  # noqa: E402

given = arguments()
parts = open_original(given["from"])
reach = lambda name, axis, pick: pick(getattr(v.co, axis) for v in parts[name].data.vertices) / MM
WIDE = reach("Frame", "x", max) - reach("Frame", "x", min)
LOW, HIGH = reach("Frame", "z", min), reach("Frame", "z", max)
GLASS = reach("RearGlass", "y", max)
FRONT = reach("Frame", "y", min)
EYE = [(reach("CameraPlateau", "z", min), reach("CameraPlateau", "z", max)), reach("CameraPlateau", "x", max) - reach("CameraPlateau", "x", min)]
discard(*parts.values())

TALL, MIDDLE, ROUND = HIGH - LOW, (LOW + HIGH) / 2, 12.3
#: How far the shell stands out around the phone, and behind its glass. cases.ts repeats WALL.
WALL, BACK = 1.5, GLASS + 1.5

# ------------------------------------------------------------------ surfaces

FROST = grain_pictures("Matte", 41, streak=0.0, size=256)
SHELL = material("Shell", "#808080", 0.6, 0.0, grain=(FROST[0], None, 0.22))
TRIM = material("Lip", "#808080", 0.4, 0.0)


def twill(size=256, tows=4):
    """Carbon cloth: every strand passes over two and under two, one step further in each row."""
    axis = (np.arange(size) + 0.5) / size * tows
    u, v = np.meshgrid(axis, axis)
    column, row = np.floor(u).astype(int), np.floor(v).astype(int)
    upright = ((column + row) % 4) < 2
    across, along = np.where(upright, u % 1, v % 1) - 0.5, np.where(upright, v % 1, u % 1)
    height = np.sqrt(np.clip(1 - (across * 1.85) ** 2, 0, 1)) * 0.6
    dx, dy = (np.roll(height, -1, 1) - np.roll(height, 1, 1)), (np.roll(height, -1, 0) - np.roll(height, 1, 0))
    normal = np.dstack([-dx * 5, -dy * 5, np.ones_like(dx)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    fibre = 0.05 * np.sin(across * 60)
    tone = np.clip(np.where(upright, 0.94, 0.62) + fibre - (np.abs(across) > 0.45) * 0.3, 0, 1)
    images = picture("TwillTone", np.dstack([tone] * 3)), picture("TwillNormal", normal * 0.5 + 0.5)
    images[0].colorspace_settings.name = "sRGB"
    return images


TONE, WEAVE = twill()
# The seat under the logo lends its pictures to the whole shell when that is carbon.
SEAT = tinted(material("Seat", "#808080", 0.5, 0.0, grain=(WEAVE, None, 0.5)), TONE, linear("#808080"))
METAL = brushed("Steel")
FACE = tinted(material("LogoFace", "#8B8E95", 0.42, 0.62, grain=(METAL[1], METAL[2], 0.35)), METAL[0], linear("#A4A7AE"))
EDGE = material("LogoEdge", "#E4E6EA", 0.2, 0.9)
GAP = material("LogoGap", "#0B0C10", 0.6)

# ------------------------------------------------------------------ the shell

STEPS, SIDE = 14, 18


def outline(out):
    """Around the phone, `out` millimetres away from it, with enough points on the straight sides for the rim to rise and fall."""
    points, corner = [], []
    radius = max(0.2, ROUND + out)
    cx, cz = WIDE / 2 - ROUND, TALL / 2 - ROUND
    centres = [(cx, cz), (-cx, cz), (-cx, -cz), (cx, -cz)]
    for quarter, (x, z) in enumerate(centres):
        for i in range(STEPS + 1):
            angle = (quarter + i / STEPS) * math.pi / 2
            points.append((x + radius * math.cos(angle), z + radius * math.sin(angle)))
            corner.append(0.0)
        angle = (quarter + 1) * math.pi / 2
        nx, nz = centres[(quarter + 1) % 4]
        a = (x + radius * math.cos(angle), z + radius * math.sin(angle))
        b = (nx + radius * math.cos(angle), nz + radius * math.sin(angle))
        length = math.dist(a, b)
        for i in range(1, SIDE):
            # Close together near the corners, where the rim moves
            t = 0.5 - 0.5 * math.cos(math.pi * i / SIDE)
            points.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            corner.append(min(t, 1 - t) * length)
    return points, corner


ease = lambda t: (lambda k: k * k * (3 - 2 * k))(min(1.0, max(0.0, t)))
#: The rim: almost to the display at the corners, just behind the keys between them.
DEEP, SHALLOW = FRONT + 1.0, 0.95
rim = lambda away: DEEP + (SHALLOW - DEEP) * ease((away - 1.0) / 11.0)


def ring(out, level):
    points, corner = outline(out)
    return [(x, level(away) if callable(level) else level, MIDDLE + z) for (x, z), away in zip(points, corner)]


curve = [(WALL - 2.7 * (1 - math.cos(a)), BACK - 2.7 * (1 - math.sin(a))) for a in (i / 8 * math.pi / 2 for i in range(9))]
loops = [
    ring(-1.4, GLASS + 0.05),
    ring(0.08, 1.7),
    ring(0.08, lambda away: rim(away) + 0.35),
    ring(0.42, rim),
    ring(WALL - 0.42, rim),
    ring(WALL, lambda away: rim(away) + 0.42),
    *(ring(out, level) for out, level in curve),
    ring(-6.0, BACK),
]
shell = outward(skin("Shell", loops, SHELL, sharp=40))

(low, high), wide = EYE
GAPS = 0.55
eye_wide, eye_tall, eye_at, eye_round = wide + GAPS * 2, high - low + GAPS * 2, (low + high) / 2, 11.4
frame = lambda out, y: [(x, y, eye_at + z) for x, z in rounded(eye_wide + out * 2, eye_tall + out * 2, eye_round + out, steps=18, fullness=2.15)]
cut(shell, outward(skin("Opening", [frame(0, GLASS - 4), frame(0, BACK + 5)], SHELL)))
smooth(shell, 40)
box_uv(shell, 14)

# A soft wall around the cameras, a little higher than the plateau, so they never touch the table first
lip = [(0.0, GLASS), (0.0, BACK + 0.52), (0.14, BACK + 0.72), (0.42, BACK + 0.8), (0.72, BACK + 0.74), (0.98, BACK + 0.5), (1.12, BACK + 0.12), (1.12, GLASS)]
box_uv(outward(skin("Lip", [frame(out, y) for out, y in lip], TRIM, ends=(False, False), sharp=50)), 14)

# ------------------------------------------------------------------ the logo, at the exact middle of the back

SIZE = 38.0
centre = (0.0, MIDDLE)
seat = turned("Seat", (0, BACK, MIDDLE), [(SIZE / 2 + 2.6, -0.2), (SIZE / 2 + 2.6, 0.03), (SIZE / 2 + 2.35, 0.09), (0.02, 0.09)], SEAT, sides=96)
box_uv(seat, 14)
inlay(SIZE, centre, BACK + 0.09, FACE, EDGE, GAP)

# ------------------------------------------------------------------ the SIM tray, on the left rail under the keys

RAIL = -WIDE / 2
TRAY = material("TrayMetal", "#7A3B49", 0.3, 0.85)
EDGED = material("TrayEdge", "#B98792", 0.22, 0.9)
WELL = material("TrayWell", "#2A161B", 0.62, 0.35)
CARD = material("TrayCard", "#F1F2F5", 0.42)
CONTACT = material("TrayContact", "#D9AE5C", 0.24, 0.95)
GROOVE = material("TrayGroove", "#7D5B22", 0.5, 0.7)
SLOT = material("TraySlot", "#0A0608", 0.6)
AT, DEPTH = 58.0, -1.7


def plate(name, tall, deep, radius, inner, outer, made):
    face = [(y, z) for y, z in rounded(deep, tall, radius, steps=8, fullness=2)]
    return outward(skin(name, [[(x, DEPTH + y, AT + z) for y, z in face] for x in (outer, inner)], made))


def sheet(name, near, far, tall, front, back, radius, made, *, bevel=0.0, cut=0.0):
    """Lies flat behind the display's glass, seen from the front: from `near` to `far` millimetres inside the
    rail, `front` and `back` measured from the middle of the slot. `cut` takes a corner off, as on a SIM."""
    wide = far - near

    def outline(less):
        points = [(x, z) for x, z in rounded(wide - 2 * less, tall - 2 * less, max(0.05, radius - less), steps=6, fullness=2)]
        if cut:
            limit = wide / 2 + tall / 2 - cut - less
            points = [(x - max(0, (x + z) - limit) / 2, z - max(0, (x + z) - limit) / 2) for x, z in points]
        return points

    loops = [(bevel, front), (0, front + bevel), (0, back)] if bevel else [(0, front), (0, back)]
    middle = RAIL + (near + far) / 2
    return outward(skin(name, [[(middle + x, DEPTH + y, AT + z) for x, z in outline(less)] for less, y in loops], made))


# A frame of metal with the card let into it: 12.3 by 8.8 mm, its corner cut, its contacts in six fields.
def frame(near, far, tall, wall, front, back):
    bars = [
        (near, far, AT + tall / 2 - wall, AT + tall / 2), (near, far, AT - tall / 2, AT - tall / 2 + wall),
        (near, near + wall, AT - tall / 2, AT + tall / 2), (far - wall, far, AT - tall / 2, AT + tall / 2),
    ]
    made = []
    for i, (x0, x1, z0, z1) in enumerate(bars):
        face = lambda less: [(RAIL + x0 + less, z0 + less), (RAIL + x1 - less, z0 + less), (RAIL + x1 - less, z1 - less), (RAIL + x0 + less, z1 - less)]
        made.append(outward(skin(f"TrayBar{i}", [[(x, DEPTH + y, z) for x, z in face(less)] for less, y in ((0.14, front), (0, front + 0.14), (0, back))], [TRAY, EDGED], [1, 0], sharp=20)))
    return made


pads = [
    sheet(f"TrayPad{row}{column}", 4.05 + column * 2.45, 6.3 + column * 2.45, 1.95, -0.47, -0.3, 0.35, CONTACT, bevel=0.05)
    for row in range(3) for column in range(2)
]
for i, pad in enumerate(pads):
    for vertex in pad.data.vertices:
        vertex.co.z += (1 - i // 2) * 2.2 * MM

plate("TraySlot", 15.6, 3.0, 1.5, RAIL + 0.4, RAIL - 0.012, SLOT)
join("Tray", [
    plate("TrayPlate", 15.2, 2.6, 1.3, RAIL + 0.9, RAIL - 0.05, TRAY),
    *frame(0.85, 12.4, 14.4, 0.85, -0.66, 0.62),
    sheet("TrayWell", 1.6, 11.7, 12.9, -0.02, 0.5, 0.4, WELL),
    sheet("TrayCard", 2.05, 10.85, 12.3, -0.36, 0.0, 0.8, CARD, bevel=0.09, cut=1.7),
    sheet("TrayGroove", 3.8, 9.0, 6.9, -0.41, -0.3, 0.6, GROOVE),
    *pads,
])

foot = min((v.co.z for item in bpy.data.objects if item.type == "MESH" for v in item.data.vertices)) / MM
print(f"FOOT {foot:.4f}")
export(given["to"], quality=90)

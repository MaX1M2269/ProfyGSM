"""PlayStation 5, from raw_GSM/console.glb.

Kept: the dark core, vents, lights, ports, stand and the disc drive's front.
New: the four white plates. All come from one smooth surface that follows the original's sides,
so they still close on the core and the drive, but the collar opens gently, its corners are
round instead of pointed, and the edges are soft.

    --from raw_GSM/console.glb --to public/models/console.glb
"""
import math
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *  # noqa: E402, F403
from mathutils.bvhtree import BVHTree

given = arguments()
parts = open_original(given["from"])

GRAIN = grain_pictures("Plate", 5, streak=0.0, size=512)[0], None
WHITE = material("MatteWhite", "#EEEEEF", 0.52, 0.0, specular=0.8, grain=(*GRAIN, 0.07))
DRIVE = material("DriveWhite", "#EEEEEF", 0.46, 0.0, specular=0.8)

#: The console's own middle: the drive makes the whole model wider on one side.
CENTRE = -9.3
THICK = 3.1

points = lambda name: [vertex.co / MM for vertex in parts[name].data.vertices]

# ------------------------------------------------------------------ the surface

# One polynomial through the outer side of the plates that have no drive behind them. Being one
# formula from the foot to the collar, it cannot have a dent or a ripple.
sample = [(p.x - CENTRE, p.y, p.z) for p in points("UpperRight")] + [(CENTRE - p.x, p.y, p.z) for p in points("LowerLeft")]
powers = [(i, j) for i in range(4) for j in range(6) if i + j <= 6]
terms = lambda y, z: np.array([(y / 108) ** i * ((z - 180) / 180) ** j for i, j in powers])
rows = np.array([terms(y, z) for _, y, z in sample])
goal = np.array([x for x, _, _ in sample])
keep = np.ones(len(goal), bool)
for _ in range(12):
    # The outer side lies above the middle of all points: each round leaves out what is well below.
    fit, *_ = np.linalg.lstsq(rows[keep], goal[keep], rcond=None)
    keep = goal > rows @ fit - 0.35
surface = lambda y, z: float(terms(y, z) @ fit)

# What the drive adds: measured on the original, then smoothed so its shoulders are round.
tree = BVHTree.FromObject(parts["LowerRight"], bpy.context.evaluated_depsgraph_get())
STEP = 3.0
ys, zs = np.arange(-126, 127, STEP), np.arange(-12, 253, STEP)
bulge = np.full((len(ys), len(zs)), np.nan)
for i, y in enumerate(ys):
    for k, z in enumerate(zs):
        hit, *_ = tree.ray_cast(Vector((0.2, y * MM, z * MM)), Vector((-1, 0, 0)))
        if hit:
            bulge[i, k] = max(0.0, hit.x / MM - CENTRE - surface(y, z))
# Past the plate's edge the nearest value goes on
known = np.argwhere(~np.isnan(bulge))
for i, k in np.argwhere(np.isnan(bulge)):
    near = known[np.argmin(((known - (i, k)) ** 2).sum(axis=1))]
    bulge[i, k] = bulge[tuple(near)]


def soften(grid, sigma):
    radius = int(sigma * 3 + 1)
    weights = np.exp(-0.5 * (np.arange(-radius, radius + 1) / sigma) ** 2)
    weights /= weights.sum()
    for axis in (0, 1):
        padded = np.pad(grid, [(radius, radius) if a == axis else (0, 0) for a in (0, 1)], mode="edge")
        grid = np.apply_along_axis(lambda line: np.convolve(line, weights, "valid"), axis, padded)
    return grid


# Its foot falls off more slowly than the original's, whose steep step lay in its own shade
wide = soften(bulge, 5)
ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
share = ease((ys + 96) / 40)[:, None] * ease((95 - zs) / 45)[None, :]
bulge = soften(bulge, 1.7) * (1 - share) + wide * share


def cubic(grid, a, b):
    """Reads between the grid's points without a crease."""
    def weights(t):
        return (((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2)
    i, k = int(math.floor(a)), int(math.floor(b))
    wa, wb = weights(a - i), weights(b - k)
    clamp = lambda v, top: max(0, min(top - 1, v))
    return sum(wa[m] * wb[n] * grid[clamp(i + m - 1, grid.shape[0]), clamp(k + n - 1, grid.shape[1])] for m in range(4) for n in range(4))


extra = lambda y, z: max(0.0, cubic(bulge, (y - ys[0]) / STEP, (z - zs[0]) / STEP))

# ------------------------------------------------------------------ the outline, seen from the side

edge = lambda pairs, degree: np.polynomial.Polynomial.fit(*zip(*pairs), degree)
#: Front and back edges by height, measured on the original.
front = edge([(12, -108.6), (30, -107.8), (60, -105.5), (90, -102.8), (120, -98.8), (150, -96.6), (180, -95.2), (210, -95.4), (240, -97.2), (270, -100.8), (300, -103.6), (330, -105.6), (360, -106.6)], 5)
back = edge([(12, 108.2), (45, 106.2), (90, 104.1), (150, 102.4), (195, 102.2), (240, 102.8), (300, 104.7), (360, 106.4)], 4)
#: The seam between upper and lower plate, and the collar: a shallow bow instead of two horns.
seam = edge([(-108, 232.6), (-60, 234.0), (-24, 233.8), (24, 231.8), (60, 228.8), (108, 223.4)], 3)
collar = edge([(-108, 359.2), (-54, 354.6), (0, 353.4), (54, 356.2), (108, 361.6)], 4)
foot = edge([(-108, 14.0), (-48, 14.6), (0, 14.4), (54, 12.4), (108, 10.9)], 3)


def corner(a, b, c, radius, steps=14):
    """Rounds the corner at b, between the directions to a and c, a little fuller than a circle."""
    a, b, c = (np.array(p, float) for p in (a, b, c))
    p, q = b + (a - b) / np.linalg.norm(a - b) * radius, b + (c - b) / np.linalg.norm(c - b) * radius
    lean = 0.62
    return [tuple((1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * (p + (b - p) * lean) + 3 * (1 - t) * t * t * (q + (b - q) * lean) + t ** 3 * q) for t in (i / steps for i in range(steps + 1))]


def outline(below, above, radii):
    """The plate's shape as (y, z), once round: bottom front, bottom back, top back, top front."""
    y_low, y_high = lambda z: float(front(z)), lambda z: float(back(z))

    def meet(side, curve, z):
        for _ in range(20):
            z = float(curve(side(z)))
        return z

    z0, z1, z2, z3 = meet(y_low, below, 15), meet(y_high, below, 15), meet(y_high, above, 300), meet(y_low, above, 300)
    corners = [(y_low(z0), z0), (y_high(z1), z1), (y_high(z2), z2), (y_low(z3), z3)]
    along = [
        lambda t: (lambda y: (y, float(below(y))))(corners[0][0] + (corners[1][0] - corners[0][0]) * t),
        lambda t: (lambda z: (y_high(z), z))(corners[1][1] + (corners[2][1] - corners[1][1]) * t),
        lambda t: (lambda y: (y, float(above(y))))(corners[2][0] + (corners[3][0] - corners[2][0]) * t),
        lambda t: (lambda z: (y_low(z), z))(corners[3][1] + (corners[0][1] - corners[3][1]) * t),
    ]
    size = [math.dist(corners[i], corners[(i + 1) % 4]) for i in range(4)]
    points = []
    for i in range(4):
        r, after = radii[i], radii[(i + 1) % 4]
        previous = along[i - 1](1 - r / size[i - 1])
        points += corner(previous, corners[i], along[i](r / size[i]), r)
        first, last = r / size[i], 1 - after / size[i]
        count = max(2, int((last - first) * size[i] / 4))
        points += [along[i](first + (last - first) * n / count) for n in range(1, count)]
    return points


def plate(name, side, shape, rows, drive=False):
    """Cuts the outline into small fields, bends them onto the surface, and gives the sheet its thickness and round edges."""
    work = bmesh.new()
    work.faces.new([work.verts.new((0, y * MM, z * MM)) for y, z in shape])
    # No level cut comes near the seam, the collar or the foot, where it would shave off a sliver.
    for axis, (low, high) in ((1, (-88, 90)), (2, rows)):
        for at in np.linspace(low, high, round((high - low) / 8) + 1):
            place, normal = [0, 0, 0], [0, 0, 0]
            place[axis], normal[axis] = at * MM, 1
            bmesh.ops.bisect_plane(work, geom=work.verts[:] + work.edges[:] + work.faces[:], plane_co=place, plane_no=normal, dist=1e-6)
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=0.25 * MM)
    for vertex in work.verts:
        y, z = vertex.co.y / MM, vertex.co.z / MM
        vertex.co.x = (CENTRE + side * (surface(y, z) + (extra(y, z) if drive else 0))) * MM
    bmesh.ops.recalc_face_normals(work, faces=work.faces)
    if sum(face.normal.x for face in work.faces) * side < 0:
        bmesh.ops.reverse_faces(work, faces=work.faces)
    mesh = bpy.data.meshes.new(name)
    work.to_mesh(mesh)
    work.free()
    mesh.materials.append(WHITE)
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    apply(item, "SOLIDIFY", thickness=THICK * MM, offset=-1, use_even_offset=True)
    apply(item, "BEVEL", width=1.25 * MM, segments=3, limit_method="ANGLE", angle_limit=math.radians(50), harden_normals=False)
    smooth(item, 60)
    apply(item, "WEIGHTED_NORMAL", keep_sharp=True, weight=60)
    return box_uv(item, 34)


GAP = 3.8
above_seam = lambda y: seam(y) + GAP
upper = outline(above_seam, collar, (5, 5, 30, 27))
lower = outline(foot, seam, (13, 13, 5, 5))
for name in ("UpperLeft", "UpperRight", "LowerLeft", "LowerRight"):
    discard(parts.pop(name))
plate("UpperLeft", -1, upper, (246, 344))
plate("UpperRight", 1, upper, (246, 344))
plate("LowerLeft", -1, lower, (23, 216))
plate("LowerRight", 1, lower, (23, 216), drive=True)
recolour(parts["DiscDrive"], lambda c: DRIVE)

# The core's upper corners were hidden by the horns. Behind a round corner they have to step back.
for name in ("Intake", "Spine", "LightSlits", "RearVents"):
    for vertex in parts[name].data.vertices:
        rise = max(0.0, min(1.0, (vertex.co.z / MM - 296) / 48))
        vertex.co.y *= 1 - 0.055 * rise * rise * (3 - 2 * rise)
export(given["to"])

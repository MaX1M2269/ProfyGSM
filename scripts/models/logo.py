"""The shop's logo as inlaid metal, for the scripts in this folder.

The outlines are read from src/components/brand/logo-paths.ts, the same ones the page draws, so a
logo in 3D can never differ from the one beside it.
"""
import math
import os
import re

import bpy
import numpy as np
from common import MM, apply, blurred, bmesh, discard, join, material, part, picture, smooth
from mathutils import Matrix

PATHS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/components/brand/logo-paths.ts")
MIDDLE = 833.5


def outlines():
    """Every closed line of the logo by the name of its path, in the logo's own 1667 units."""
    text = open(PATHS, encoding="utf8").read()
    found = dict(re.findall(r'(\w+):\s*"(M[^"]+)"', text))
    return {name: flatten(d) for name, d in found.items() if not name.startswith("arc")}


def flatten(d, fine=9.0):
    """An SVG path of absolute M L H V C A Z as polygons."""
    lines, line, at = [], [], (0.0, 0.0)
    for command, rest in re.findall(r"([MLHVCAZ])([^MLHVCAZ]*)", d):
        numbers = [float(n) for n in re.findall(r"-?\d*\.?\d+", rest)]
        if command == "Z":
            lines.append(line)
            line = []
        elif command == "M":
            at = (numbers[0], numbers[1])
            line = [at]
        elif command in "LHV":
            step = 2 if command == "L" else 1
            for i in range(0, len(numbers), step):
                at = (numbers[i], numbers[i + 1]) if command == "L" else (numbers[i], at[1]) if command == "H" else (at[0], numbers[i])
                line.append(at)
        elif command == "C":
            for i in range(0, len(numbers), 6):
                a, b, c, e = at, numbers[i:i + 2], numbers[i + 2:i + 4], numbers[i + 4:i + 6]
                count = max(4, int(math.dist(a, e) / fine / 2))
                for k in range(1, count + 1):
                    t = k / count
                    line.append(tuple((1 - t) ** 3 * a[j] + 3 * (1 - t) ** 2 * t * b[j] + 3 * (1 - t) * t * t * c[j] + t ** 3 * e[j] for j in (0, 1)))
                at = tuple(e)
        elif command == "A":
            for i in range(0, len(numbers), 7):
                radius, large, sweep, end = numbers[i], numbers[i + 3], numbers[i + 4], tuple(numbers[i + 5:i + 7])
                line += arc(at, end, radius, large, sweep, fine)
                at = end
    return [clean(one) for one in lines]


def arc(start, end, radius, large, sweep, fine):
    (x0, y0), (x1, y1) = start, end
    half = math.dist(start, end) / 2
    radius = max(radius, half)
    high = math.sqrt(max(0.0, radius * radius - half * half)) * (1 if bool(large) != bool(sweep) else -1)
    cx = (x0 + x1) / 2 - high * (y1 - y0) / (2 * half)
    cy = (y0 + y1) / 2 + high * (x1 - x0) / (2 * half)
    first, last = math.atan2(y0 - cy, x0 - cx), math.atan2(y1 - cy, x1 - cx)
    if sweep and last < first:
        last += 2 * math.pi
    if not sweep and last > first:
        last -= 2 * math.pi
    # Small arcs, in the letters, need no fewer steps for a quarter turn than the ring needs for its size.
    count = max(3, int(abs(last - first) * radius / (fine * 2.2)), int(abs(last - first) / 0.32))
    return [(cx + radius * math.cos(first + (last - first) * k / count), cy + radius * math.sin(first + (last - first) * k / count)) for k in range(1, count + 1)]


def clean(line):
    out = [p for i, p in enumerate(line) if i == 0 or math.dist(p, line[i - 1]) > 0.05]
    return out[:-1] if math.dist(out[0], out[-1]) < 0.05 else out


def raised(name, lines, wide, centre, level, height, edge, grow=0.0):
    """The lines as a plate that stands on `level` of a back that looks along +Y, `wide` millimetres across the
    whole logo. `edge` is its chamfer, `grow` how far it reaches past its outline."""
    unit = wide / (MIDDLE * 2)
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions, curve.fill_mode = "2D", "BOTH"
    for line in lines:
        spline = curve.splines.new("POLY")
        spline.points.add(len(line) - 1)
        for point, (u, v) in zip(spline.points, line):
            point.co = ((u - MIDDLE) * unit * MM, (MIDDLE - v) * unit * MM, 0, 1)
        spline.use_cyclic_u = True
    curve.extrude = max(0.0, height / 2 - edge) * MM
    curve.bevel_depth, curve.bevel_resolution = edge * MM, 0
    curve.offset = (grow - edge) * MM
    item = bpy.data.objects.new(name, curve)
    bpy.context.scene.collection.objects.link(item)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(item.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    discard(item)
    x, z = centre
    # Seen from behind, the page's right is the model's -X.
    mesh.transform(Matrix(((-1, 0, 0, x * MM), (0, 0, 1, (level + height / 2) * MM), (0, 1, 0, z * MM), (0, 0, 0, 1))))
    made = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(made)
    # The underside is never seen.
    work = bmesh.new()
    work.from_mesh(mesh)
    bmesh.ops.remove_doubles(work, verts=work.verts, dist=1e-7)
    bmesh.ops.delete(work, geom=[f for f in work.faces if f.normal.y < -0.5], context="FACES")
    work.to_mesh(mesh)
    work.free()
    return made


def brushed(name, seed=95, size=512):
    """The face of the hero's processor: gunmetal ground in one direction, in long uneven strokes. Colour, normal and roughness."""
    rng = np.random.default_rng(seed)
    long = blurred(rng.standard_normal((size, size)), 34, 0.75)
    fine = blurred(rng.standard_normal((size, size)), 9, 0.6)
    strokes = 0.62 * long + 0.38 * fine
    tone = np.clip(0.9 + 0.052 * strokes, 0.6, 1)
    colour = np.dstack([tone] * 3)
    slope = (np.roll(strokes, -1, 0) - np.roll(strokes, 1, 0)) / 2
    normal = np.dstack([np.zeros_like(slope), -slope * 0.55, np.ones_like(slope)])
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    rough = np.clip(0.9 + 0.05 * fine, 0, 1)
    images = picture(f"{name}Tone", colour), picture(f"{name}Normal", normal * 0.5 + 0.5), picture(f"{name}Rough", np.dstack([np.ones_like(rough), rough, np.ones_like(rough)]))
    images[0].colorspace_settings.name = "sRGB"
    return images


def tinted(made, image, colour):
    """Multiplies a picture into a material's colour, the way glTF does."""
    nodes, links = made.node_tree.nodes, made.node_tree.links
    shader = next(node for node in nodes if node.type == "BSDF_PRINCIPLED")
    source = nodes.new("ShaderNodeTexImage")
    source.image = image
    mix = nodes.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
    mix.inputs["Factor"].default_value = 1
    links.new(source.outputs["Color"], mix.inputs[6])
    mix.inputs[7].default_value = (*colour, 1)
    links.new(mix.outputs[2], shader.inputs["Base Color"])
    return made


def inlay(wide, centre, level, face, edge, gap, *, height=0.16, chamfer=0.13, letters=0.045, groove=0.24, tile=22.0):
    """The logo set into a back: `Logo`, whose rim is polished and catches the light, and `Groove`, the dark
    line all round it that keeps it apart from what it lies in."""
    lines = outlines()
    big = [line for name in ("ringYellow", "ringBlue", "monogram") for line in lines[name]]
    small = [line for name in ("wordProfy", "wordGsm") for line in lines[name]]
    plates = [
        raised("Mark", big, wide, centre, level, height, chamfer),
        raised("Word", small, wide, centre, level, height, letters),
    ]
    for plate in plates:
        mesh = plate.data
        mesh.materials.clear()
        mesh.materials.append(face)
        mesh.materials.append(edge)
        for one in mesh.polygons:
            one.material_index = 0 if one.normal.y > 0.98 else 1
            one.use_smooth = False
        layer = mesh.uv_layers.get("UVMap") or mesh.uv_layers.new(name="UVMap")
        for loop in mesh.loops:
            point = mesh.vertices[loop.vertex_index].co / MM
            layer.data[loop.index].uv = (-point.x / tile, point.z / tile)
    dark = [
        raised("Around", big, wide, centre, level, 0.05, 0.0, groove),
        raised("AroundWord", small, wide, centre, level, 0.05, 0.0, groove * 0.62),
    ]
    for plate in dark:
        plate.data.materials.clear()
        plate.data.materials.append(gap)
    return join("Logo", plates), join("Groove", dark)

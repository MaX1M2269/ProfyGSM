"""One fitted shell for the offline reveal. All dimensions in millimetres."""
import math
import numpy as np
from mathutils import Vector
from common import MM, box_uv, cut, material, outward, picture, rounded, skin, smooth
from logo import tinted


def finishes():
    # Irregular pebbled leather, with the valleys in the grain slightly darker.
    v, u = np.mgrid[0:16:512j, 0:16:512j]
    rng = np.random.default_rng(42)
    centres = rng.random((16, 16, 2)) * .86
    distances = []
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            x, y = u.astype(int) + dx, v.astype(int) + dy
            a, b = centres[y % 16, x % 16].transpose(2, 0, 1)
            distances.append(np.hypot(u-x-a, v-y-b))
    first, second = np.sort(distances, axis=0)[:2]
    pore = np.sqrt(np.minimum(1, (second - first) * 2.4))
    # Carbon tow changes reflectance and direction every two strands.
    x, y = u * .5, v * .5
    warp = (x.astype(int) + y.astype(int)) % 4 < 2
    across = np.where(warp, x % 1, y % 1) - .5
    arc = np.sqrt(1 - (across * 1.98)**2)
    twill = np.where(warp, .96, .44) * arc + .12 * np.cos(across * 42)

    def surface(name, base, rough, metal, coat, height, tone):
        du, dv = [np.roll(height, -1, i) - np.roll(height, 1, i) for i in (1, 0)]
        normal = np.dstack([-du, -dv, np.ones_like(du)])
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        bump = picture(name + 'Grain', .5 + normal * .5)
        mat = material(name, base, rough, metal, coat=coat, coat_rough=.18, grain=(bump, None, .65))
        return tinted(mat, picture(name + 'Tone', np.dstack([tone]*3)), base)

    leather = surface('Cognac', (.49, .136, .04), .51, 0, .09, 2*pore + rng.normal(0,.05,pore.shape), .51+.48*pore)
    carbon = surface('Carbon', (.082, .094, .115), .36, .34, .38, 4*arc, twill)
    silicone = material('Sky', '#56B8F4', .75, specular=.25)
    ice = material('Ice', '#BEEAFF', .12, coat=.6, coat_rough=.07)
    node = next(n for n in ice.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    node.inputs['Transmission Weight'].default_value = .79
    node.inputs['IOR'].default_value = 1.58
    return [leather, carbon, silicone, ice]


def make_case(top):
    mats = finishes()
    rear = top + 1.64
    def rim(extra, depth):
        return [(x, depth, z+75) for x,z in rounded(72.86+extra*2, 150+extra*2, 12.3+extra, 16, 2.06)]
    levels = [(0, top+.04), (0,-5), (.4,-5.7), (1.1,-5.7), (1.6,-5.1)]
    levels += [(1.6 - 3*(1-math.cos(a)), rear - 3*(1-math.sin(a))) for a in np.linspace(0,math.pi/2,10)]
    shell = outward(skin('Case', [rim(*p) for p in levels], mats[0]))
    def eye(extra, depth):
        return [(x, depth, z+128.37) for x,z in rounded(68.9+extra*2, 40.9+extra*2, 11.6+extra, 18, 2.15)]
    cut(shell, outward(skin('Cutout', [eye(0,top-5),eye(0,rear+5)], mats[0])))
    smooth(shell, 40)
    box_uv(shell, 16)
    lip = skin('Bumper', [eye(e,rear+d) for e,d in [(0,-.8),(0,.7),(.18,.95),(.8,.95),(1.2,.53),(1.4,-.2)]],
               mats[0], ends=(False,False))
    box_uv(lip, 16)
    silver = material('Ceramic', '#F6FAFF', .29, .12, coat=.35, glow=('#FFFFFF',.24))
    def circle(radius, depth):
        return [(radius*math.cos(a), rear+depth, 73+radius*math.sin(a))
                for a in np.linspace(0,2*math.pi,144,endpoint=False)]
    ring = skin('MagSafe', [circle(r,d) for r,d in [(27,-.1),(27,.08),(26.87,.21),(22.55,.21),(22.42,.08),(22.42,-.1)]],
                silver, ends=(False,False))
    stem = outward(skin('Alignment', [[(x,rear+d,z+34) for x,z in rounded(4.5,15,2.24)] for d in (-.1,.21)], silver))

    def wear(index, rot):
        """Seat one finish on the phone at this rotation. The shell itself never moves on it."""
        for part in (shell,lip,ring,stem):
            part.rotation_mode = 'QUATERNION'
            part.rotation_quaternion = rot
            part.location = (rot @ Vector((0,0,-75))) * MM
        shell.data.materials[0] = lip.data.materials[0] = mats[index]
    return len(mats), wear

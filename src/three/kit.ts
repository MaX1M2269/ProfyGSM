import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  type Material,
  Matrix4,
  Mesh,
  Path,
  Quaternion,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Triple = [number, number, number];
export type Place = { at?: Triple; turn?: Triple; size?: Triple };

const matrix = ({ at = [0, 0, 0], turn = [0, 0, 0], size = [1, 1, 1] }: Place) =>
  new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(...size));

/**
 * Collects parts and joins everything that shares a material into one mesh, so
 * a model with a hundred parts still costs only a handful of draw calls.
 */
export class Kit {
  private readonly parts = new Map<Material, BufferGeometry[]>();
  private readonly named: Mesh[] = [];

  add(geometry: BufferGeometry, material: Material, place: Place = {}) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(part.attributes)) {
      if (!["position", "normal", "uv"].includes(name)) part.deleteAttribute(name);
    }
    part.applyMatrix4(matrix(place));
    const list = this.parts.get(material);
    if (list) list.push(part);
    else this.parts.set(material, [part]);
    return this;
  }

  /** A part that stays its own mesh, so the scene can find it by name. */
  mesh(name: string, geometry: BufferGeometry, material: Material, place: Place = {}) {
    const mesh = new Mesh(geometry.clone().applyMatrix4(matrix(place)), material);
    mesh.name = name;
    this.named.push(mesh);
    return this;
  }

  build() {
    const group = new Group();
    for (const [material, list] of this.parts) {
      const mesh = new Mesh(mergeGeometries(list), material);
      // Glass goes last, over what is behind it.
      if (material.transparent) mesh.renderOrder = 2;
      group.add(mesh);
      for (const part of list) part.dispose();
    }
    if (this.named.length) group.add(...this.named);
    return group;
  }
}

function outline<T extends Path>(path: T, w: number, h: number, r: number) {
  const [x, y] = [w / 2, h / 2];
  // Slightly fuller than a quarter circle, like the corners of the real devices.
  const k = r * 0.4;
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.bezierCurveTo(x - k, -y, x, -y + k, x, -y + r);
  path.lineTo(x, y - r);
  path.bezierCurveTo(x, y - k, x - k, y, x - r, y);
  path.lineTo(-x + r, y);
  path.bezierCurveTo(-x + k, y, -x, y - k, -x, y - r);
  path.lineTo(-x, -y + r);
  path.bezierCurveTo(-x, -y + k, -x + k, -y, -x + r, -y);
  return path;
}

/** Turns any shape into a solid with a rounded edge, centred on its depth (Z). */
export function solid(shape: Shape, depth: number, bevel: number, { steps = 3, curve = 10 } = {}) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: Math.max(0.0001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: steps,
    curveSegments: curve,
  });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return toCreasedNormals(geometry, 0.62);
}

/** A rounded slab, `w` by `h` by `d`, centred on the origin and facing +Z. */
export const slab = (w: number, h: number, d: number, r: number, bevel = Math.min(d / 2.2, 0.01), detail = {}) =>
  solid(outline(new Shape(), w, h, r), d, bevel, detail);

/** The same slab with an opening through it: a frame. */
export function frame(w: number, h: number, d: number, r: number, wall: number, bevel = 0.008) {
  const shape = outline(new Shape(), w, h, r);
  shape.holes.push(outline(new Path(), w - wall * 2, h - wall * 2, Math.max(0.01, r - wall)));
  return solid(shape, d, bevel);
}

/** A flat rounded face with 0 to 1 texture coordinates, for displays and labels. */
export function face(w: number, h: number, r = 0) {
  const geometry = new ShapeGeometry(r ? outline(new Shape(), w, h, r) : outline(new Shape(), w, h, 0.0001), 10);
  const position = geometry.attributes.position!;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) / w + 0.5;
    uv[i * 2 + 1] = position.getY(i) / h + 0.5;
  }
  geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  return geometry;
}

/** A disc or rod whose flat face looks at +Z. */
export const disc = (radius: number, depth: number, sides = 40, top = radius) =>
  new CylinderGeometry(top, radius, depth, sides).rotateX(Math.PI / 2);

export const tube = (points: Triple[], radius: number, steps = 40, sides = 10) =>
  new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, radius, sides);

/** A closed skin through a stack of loops that all have the same number of points. */
export function loft(loops: Triple[][]) {
  const count = loops[0]!.length;
  const position: number[] = [];
  const uv: number[] = [];
  const triangle = (...corners: Triple[]) => {
    for (const corner of corners) {
      position.push(...corner);
      uv.push(0, 0);
    }
  };
  for (let i = 0; i < loops.length - 1; i++) {
    const [low, high] = [loops[i]!, loops[i + 1]!];
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      triangle(low[j]!, low[k]!, high[k]!);
      triangle(low[j]!, high[k]!, high[j]!);
    }
  }
  for (const [loop, top] of [[loops[0]!, false], [loops[loops.length - 1]!, true]] as const) {
    const middle = loop.reduce<Triple>((sum, p) => [sum[0] + p[0] / count, sum[1] + p[1] / count, sum[2] + p[2] / count], [0, 0, 0]);
    for (let j = 0; j < count; j++) {
      const k = (j + 1) % count;
      if (top) triangle(loop[j]!, loop[k]!, middle);
      else triangle(loop[k]!, loop[j]!, middle);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  return toCreasedNormals(geometry, 0.9);
}

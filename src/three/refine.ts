import { Box3, LatheGeometry, type Material, Mesh, MeshStandardMaterial, type Object3D, Vector2, Vector3 } from "three";
import { disc, Kit, slab } from "./kit";
import type { ShownSlot } from "./models";

/**
 * Corrections made after loading and before the first frame, to a file whose copy in public/models
 * stays byte for byte the shop's own. Larger rebuilds are done ahead of time, by scripts/models.
 *
 * There is one: raw_GSM/tablet.glb has a single, too large lens where an iPad Pro has two.
 */

const paint = (color: string, roughness: number, metalness: number) => new MeshStandardMaterial({ color, roughness, metalness });

/** A turned part that faces -Z, from its outline: distance from the axis, and height above the plate. */
const turned = (outline: [radius: number, height: number][]) =>
  new LatheGeometry(outline.map(([radius, height]) => new Vector2(radius, height)), 56).rotateX(-Math.PI / 2);

/** Each layer stands this much above the one it covers: far more than the depth buffer needs to tell them apart. */
const LIFT = 0.006;

/**
 * The rear camera of an iPad Pro, for a plateau one unit wide whose foot is at Z = 0. It looks
 * along -Z. An upright pair of equal lenses, 11.4 mm on the real 29.5 mm, stands on the side
 * of the tablet's edge (+X); flash, microphone and depth sensor share the other half.
 */
export function rearCamera() {
  const metal = paint("#a3a9b4", 0.32, 0.7);
  const plate = paint("#8e94a0", 0.24, 0.62);
  const silver = paint("#eceef2", 0.16, 0.95);
  const well = paint("#08090d", 0.4, 0.2);
  const sapphire = paint("#0b1538", 0.06, 0.3);
  const deep = paint("#03050c", 0.08, 0.12);
  const iris = paint("#15286a", 0.12, 0.45);
  const warm = paint("#fbe6b4", 0.35, 0.05);

  const kit = new Kit();
  const [height, bevel] = [0.062, 0.02];
  // Its foot reaches a little into the back of the tablet, so no light shows under it.
  kit.add(slab(1, 1, height + 0.02, 0.27, bevel), metal, { at: [0, 0, -height / 2 + 0.01] });
  kit.add(slab(0.93, 0.93, 0.012, 0.24, 0.004), plate, { at: [0, 0, -height] });
  const top = height + 0.006;
  const flat = (radius: number, level: number, at: [number, number], material: Material) =>
    kit.add(disc(radius, LIFT, 56), material, { at: [at[0], at[1], -level + LIFT / 2] });

  for (const y of [0.212, -0.212]) {
    const at: [number, number] = [0.198, y];
    const rim = top + 0.036;
    // A thin silver ring with a rounded crown, open in the middle
    kit.add(turned([[0.194, 0], [0.194, 0.026], [0.191, 0.033], [0.185, 0.036], [0.177, 0.036], [0.173, 0.033], [0.171, 0.026], [0.171, 0]]), silver, {
      at: [at[0], at[1], -top],
    });
    const floor = rim - LIFT * 4.5;
    flat(0.1715, floor, at, well);
    flat(0.152, floor + LIFT, at, sapphire);
    flat(0.104, floor + LIFT * 2, at, deep);
    flat(0.068, floor + LIFT * 3, at, iris);
    flat(0.042, floor + LIFT * 4, at, deep);
  }
  // LED flash, microphone, depth sensor
  flat(0.082, top + LIFT, [-0.235, 0.212], silver);
  flat(0.07, top + LIFT * 2, [-0.235, 0.212], warm);
  flat(0.018, top + LIFT, [-0.235, 0], well);
  flat(0.094, top + LIFT, [-0.235, -0.212], metal);
  flat(0.084, top + LIFT * 2, [-0.235, -0.212], deep);
  flat(0.036, top + LIFT * 3, [-0.235, -0.212], iris);
  return kit.build();
}

const meshesOf = (object: Object3D) => {
  const list: Mesh[] = [];
  object.traverse((child) => {
    if (child instanceof Mesh) list.push(child);
  });
  return list;
};

/** The separate solids a part is made of, each as its box. Corners that touch belong together. */
function solids(part: Object3D) {
  const boxes: Box3[] = [];
  for (const mesh of meshesOf(part)) {
    const { position } = mesh.geometry.attributes;
    const index = mesh.geometry.index;
    if (!position) continue;
    const points = Array.from({ length: position.count }, (_, i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
    // Hard edges repeat a corner, so equal places count as one.
    const seen = new Map<string, number>();
    const same = points.map((point, i) => {
      const place = point.toArray().map((value) => value.toFixed(6)).join();
      if (!seen.has(place)) seen.set(place, i);
      return seen.get(place)!;
    });
    const head = same.map((_, i) => i);
    const find = (i: number) => {
      while (head[i] !== i) i = head[i] = head[head[i]!]!;
      return i;
    };
    const count = index?.count ?? position.count;
    for (let i = 0; i < count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => find(same[index ? index.getX(i + k) : i + k]!));
      head[b!] = a!;
      head[find(c!)] = find(a!);
    }
    const own = new Map<number, Box3>();
    points.forEach((point, i) => {
      const at = find(same[i]!);
      if (!own.has(at)) own.set(at, new Box3());
      own.get(at)!.expandByPoint(point);
    });
    boxes.push(...own.values());
  }
  return boxes;
}

/** How many lenses there are: solids of a lens's size that do not share a centre. */
function countLenses(lenses: Object3D, plateau: Vector3) {
  const centres: Vector3[] = [];
  for (const box of solids(lenses)) {
    const size = box.getSize(new Vector3());
    if (Math.max(size.x, size.y) < plateau.x * 0.2) continue;
    const centre = box.getCenter(new Vector3()).setZ(0);
    if (!centres.some((other) => other.distanceTo(centre) < plateau.x * 0.1)) centres.push(centre);
  }
  return centres.length;
}

/**
 * True only for what is wrong in today's file: exactly one lens, about as tall as it is wide,
 * and over 40% of its plateau. A corrected file has two, or a pair twice as tall as wide, or
 * parts by other names, and is left exactly as it comes.
 */
export function hasOneLargeLens(object: Object3D) {
  const [plateau, lenses] = [object.getObjectByName("CameraPlateau"), object.getObjectByName("Lenses")];
  if (!plateau || !lenses) return false;
  object.updateMatrixWorld(true);
  const base = new Box3().setFromObject(plateau).getSize(new Vector3());
  const group = new Box3().setFromObject(lenses).getSize(new Vector3());
  if (!base.x || !group.x) return false;
  const ratio = group.y / group.x;
  return ratio > 0.75 && ratio < 1.33 && group.x / base.x > 0.4 && countLenses(lenses, base) === 1;
}

/** Takes parts out of a model and frees what nothing else in it uses. */
function remove(object: Object3D, names: string[]) {
  const gone = names.flatMap((name) => object.getObjectByName(name) ?? []);
  const old = gone.flatMap(meshesOf);
  for (const part of gone) part.removeFromParent();
  const materials = (list: Mesh[]) => list.flatMap(({ material }) => material);
  const [geometries, used] = [new Set(meshesOf(object).map(({ geometry }) => geometry)), new Set(materials(meshesOf(object)))];
  for (const { geometry } of old) if (!geometries.has(geometry)) geometry.dispose();
  // Their pictures, if any, may be shared with the display, and go with the model itself.
  for (const material of new Set(materials(old))) if (!used.has(material)) material.dispose();
}

export function refine(slot: ShownSlot, object: Object3D) {
  if (slot !== "tablet" || !hasOneLargeLens(object)) return;
  const plateau = new Box3().setFromObject(object.getObjectByName("CameraPlateau")!);
  const [size, centre] = [plateau.getSize(new Vector3()), plateau.getCenter(new Vector3())];
  remove(object, ["CameraPlateau", "Lenses", "Sensors"]);
  const camera = rearCamera();
  camera.name = "RearCamera";
  camera.scale.setScalar(size.x);
  camera.position.set(centre.x, centre.y, plateau.max.z);
  object.add(camera);
}

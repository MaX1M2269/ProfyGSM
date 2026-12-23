import { CylinderGeometry, TorusGeometry } from "three";
import { disc, face, Kit, loft, slab, tube } from "../kit";
import { MeshStandardMaterial } from "three";
import type { Paint } from "../paint";
import { tvBox } from "../screens";

type Triple = [number, number, number];

/** AirPods Max in sky blue, with an Apple TV 4K and its Siri Remote. */
export function audioTv(paint: Paint) {
  const kit = new Kit();
  const shell = new MeshStandardMaterial({ color: "#7fa3bd", roughness: 0.34, metalness: 0.72 });
  const knit = new MeshStandardMaterial({ color: "#6d8aa3", roughness: 0.95 });
  const centre = -0.62;
  const cup = 0.86;

  for (const side of [-1, 1]) {
    const x = centre + side * cup;
    const turn: Triple = [0, Math.PI / 2, side * -0.05];
    kit.add(slab(0.84, 1.12, 0.3, 0.36, 0.13, { steps: 8, curve: 16 }), shell, { at: [x + side * 0.05, 0.6, 0], turn });
    kit.add(slab(0.8, 1.06, 0.24, 0.35, 0.1, { steps: 6, curve: 14 }), knit, { at: [x - side * 0.17, 0.6, 0], turn });
    kit.add(slab(0.46, 0.68, 0.02, 0.2, 0.005), paint.black, { at: [x - side * 0.292, 0.6, 0], turn });
    // Steel stem from cup to band
    kit.add(new CylinderGeometry(0.03, 0.03, 0.42, 20), paint.steel, { at: [x + side * 0.02, 1.32, 0], turn: [0, 0, side * 0.05] });
    kit.add(new CylinderGeometry(0.055, 0.055, 0.08, 24), paint.steel, { at: [x + side * 0.03, 1.15, 0] });
  }
  // Digital Crown and button
  kit.add(new CylinderGeometry(0.062, 0.062, 0.09, 36), paint.steel, { at: [centre + cup + 0.05, 1.17, 0.2] });
  kit.add(slab(0.17, 0.05, 0.05, 0.024, 0.01), paint.steel, { at: [centre + cup + 0.05, 1.155, -0.2], turn: [0, Math.PI / 2, 0] });

  // Two steel rails and the mesh canopy between them
  const arch = (angle: number, rx: number, ry: number, z: number): Triple => [centre + Math.cos(angle) * rx, 1.5 + Math.sin(angle) * ry, z];
  const sweep = (rx: number, ry: number, z: (t: number) => number) =>
    Array.from({ length: 21 }, (_, i) => arch(Math.PI - (Math.PI * i) / 20, rx, ry, z(i / 20)));
  for (const side of [-1, 1]) {
    kit.add(tube(sweep(0.885, 0.78, (t) => side * 0.24 * Math.sin(Math.PI * t) ** 0.5), 0.034, 64, 12), shell);
  }
  const canopy = Array.from({ length: 29 }, (_, i) => {
    const angle = Math.PI * (0.13 + (0.74 * i) / 28);
    const width = 0.235 * Math.sin(Math.PI * (i / 28)) ** 0.35 + 0.01;
    const sag = 0.05 * Math.sin(Math.PI * (i / 28));
    const at = (thick: number, z: number): Triple => arch(angle, 0.875 - sag + thick, 0.77 - sag + thick, z);
    return [at(0.018, width), at(-0.018, width), at(-0.018, -width), at(0.018, -width)];
  });
  kit.add(loft(canopy), knit);

  // Apple TV 4K
  const tv = 1.12;
  kit.add(slab(0.93, 0.93, 0.31, 0.24, 0.03, { steps: 4, curve: 14 }), paint.satin, { at: [tv, 0.165, -0.12], turn: [-Math.PI / 2, 0, 0] });
  kit.mesh("mark", face(0.5, 0.5, 0.1), new MeshStandardMaterial({ map: tvBox(), roughness: 0.3 }), { at: [tv, 0.3215, -0.12], turn: [-Math.PI / 2, 0, 0] });
  kit.add(disc(0.012, 0.006, 14), paint.white, { at: [tv, 0.12, 0.347] });

  // Siri Remote, leaning on the box
  const lean = -0.5;
  const on = (up: number, out: number): Triple => [
    tv + 0.02,
    0.055 + Math.cos(lean) * up - Math.sin(lean) * out,
    0.86 + Math.sin(lean) * up + Math.cos(lean) * out,
  ];
  const turn: Triple = [lean, 0, 0];
  kit.add(slab(0.36, 1.3, 0.09, 0.06, 0.02), paint.silver, { at: on(0.65, 0), turn });
  kit.add(disc(0.135, 0.012, 44), paint.black, { at: on(1.0, 0.047), turn });
  kit.add(new TorusGeometry(0.088, 0.004, 8, 44), paint.graphite, { at: on(1.0, 0.055), turn });
  for (const [dx, up] of [[-0.075, 0.76], [0.075, 0.76], [-0.075, 0.6], [-0.075, 0.44]] as const) {
    const [x, y, z] = on(up, 0.047);
    kit.add(disc(0.052, 0.01, 26), paint.black, { at: [x + dx, y, z], turn });
  }
  const [x, y, z] = on(0.52, 0.047);
  kit.add(slab(0.1, 0.26, 0.01, 0.049, 0.003), paint.black, { at: [x + 0.075, y, z], turn });
  return kit.build();
}

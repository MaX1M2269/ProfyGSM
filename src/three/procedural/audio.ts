import { CylinderGeometry, MeshStandardMaterial } from "three";
import { Kit, loft, slab, tube } from "../kit";
import type { Paint } from "../paint";

type Triple = [number, number, number];

/** AirPods Max in sky blue. */
export function audio(paint: Paint) {
  const kit = new Kit();
  const shell = new MeshStandardMaterial({ color: "#7fa3bd", roughness: 0.34, metalness: 0.72 });
  const knit = new MeshStandardMaterial({ color: "#6d8aa3", roughness: 0.95 });
  const centre = 0;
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
  return kit.build();
}

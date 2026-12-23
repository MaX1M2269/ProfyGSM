import { MeshStandardMaterial, TorusGeometry } from "three";
import { disc, face, Kit, slab } from "../kit";
import type { Paint } from "../paint";
import { tvBox } from "../screens";

type Triple = [number, number, number];

/** An Apple TV 4K with its Siri Remote. */
export function appleTv(paint: Paint) {
  const kit = new Kit();
  const tv = 0;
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

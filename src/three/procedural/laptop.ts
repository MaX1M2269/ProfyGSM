import { CylinderGeometry } from "three";
import { face, Kit, slab } from "../kit";
import { display, type Paint } from "../paint";
import { laptopScreen } from "../screens";

const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];

/** A 14-inch MacBook Pro, open to 112 degrees. */
export function laptop(paint: Paint) {
  const [w, depth, base] = [3.126, 2.212, 0.1];
  const kit = new Kit();
  kit.add(slab(w, depth, base, 0.12, 0.022), paint.graphite, { at: [0, base / 2 + 0.03, 0], turn: FLAT });
  for (const x of [-1.25, 1.25]) {
    for (const z of [-0.85, 0.85]) kit.add(new CylinderGeometry(0.09, 0.08, 0.04, 20), paint.rubber, { at: [x, 0.016, z] });
  }

  const top = base + 0.03;
  kit.add(slab(2.76, 1.13, 0.008, 0.05, 0.002), paint.black, { at: [0, top, -0.38], turn: FLAT });
  const key = (x: number, z: number, width: number, length = 0.155) =>
    kit.add(slab(width - 0.022, length, 0.018, 0.022, 0.005, { steps: 1, curve: 2 }), paint.satin, { at: [x, top + 0.009, z], turn: FLAT });
  const row = (z: number, widths: number[], length?: number) => {
    const unit = 2.7 / widths.reduce((sum, value) => sum + value, 0);
    let x = -1.35;
    for (const width of widths) {
      key(x + (width * unit) / 2, z, width * unit, length);
      x += width * unit;
    }
  };
  row(-0.85, Array<number>(14).fill(1), 0.13);
  row(-0.665, [...Array<number>(13).fill(1), 1.5]);
  row(-0.48, [1.5, ...Array<number>(13).fill(1)]);
  row(-0.295, [1.75, ...Array<number>(11).fill(1), 1.75]);
  row(-0.11, [2.25, ...Array<number>(10).fill(1), 2.25]);
  row(0.075, [1, 1, 1, 1.25, 5, 1.25, 1, 1, 1, 1]);
  kit.add(slab(1.32, 0.82, 0.004, 0.05, 0.001), paint.silver, { at: [0, top + 0.001, 0.62], turn: FLAT });
  // The lip you open it by
  kit.add(slab(0.46, 0.03, 0.02, 0.014, 0.004), paint.satin, { at: [0, top - 0.012, depth / 2 - 0.004] });

  // Lid, turning on the back edge
  const [tall, tilt] = [2.13, -0.38];
  const on = (up: number, out: number): [number, number, number] => [
    0,
    top + 0.02 + Math.cos(tilt) * up - Math.sin(tilt) * out,
    -depth / 2 + 0.05 + Math.sin(tilt) * up + Math.cos(tilt) * out,
  ];
  kit.add(slab(w, tall, 0.05, 0.12, 0.014), paint.graphite, { at: on(tall / 2, 0), turn: [tilt, 0, 0] });
  kit.add(slab(w - 0.035, tall - 0.035, 0.008, 0.1, 0.003), paint.glass, { at: on(tall / 2, 0.024), turn: [tilt, 0, 0] });
  kit.mesh("screen", face(w - 0.12, tall - 0.19, 0.06), display(laptopScreen()), { at: on(tall / 2 + 0.03, 0.0292), turn: [tilt, 0, 0] });
  kit.add(new CylinderGeometry(0.045, 0.045, 2.5, 20), paint.black, { at: [0, top + 0.012, -depth / 2 + 0.04], turn: [0, 0, Math.PI / 2] });
  return kit.build();
}

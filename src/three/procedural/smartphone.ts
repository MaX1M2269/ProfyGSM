import { BoxGeometry } from "three";
import { disc, face, frame, Kit, slab } from "../kit";
import { display, type Paint } from "../paint";
import { phoneScreen } from "../screens";

/** An iPhone Pro in blue titanium, in decimetres. */
export const PHONE = { w: 0.71, h: 1.466, d: 0.086, r: 0.128 };
const { w, h, d, r } = PHONE;

/** What both versions share, so the cut in Noutăți lines up exactly. */
export function housing(kit: Kit, paint: Paint) {
  kit.add(frame(w, h, d, r, 0.03, 0.013), paint.titanium);
  kit.add(slab(w - 0.02, h - 0.02, 0.02, r - 0.01, 0.006), paint.titaniumBack, { at: [0, 0, -d / 2 + 0.008] });

  // Camera plateau: three lenses, flash and LiDAR
  const [x, y, z] = [w / 2 - 0.2, h / 2 - 0.205, -d / 2 - 0.012];
  kit.add(slab(0.35, 0.36, 0.03, 0.1, 0.012), paint.titaniumBack, { at: [x, y, z] });
  for (const [dx, dy] of [[0.078, 0.082], [0.078, -0.082], [-0.078, 0]] as const) {
    const at = (depth: number): [number, number, number] => [x + dx, y + dy, z - depth];
    kit.add(disc(0.07, 0.035), paint.titanium, { at: at(0.022) });
    kit.add(disc(0.058, 0.006), paint.glass, { at: at(0.041) });
    kit.add(disc(0.03, 0.004), paint.satin, { at: at(0.045) });
    kit.add(disc(0.013, 0.004), paint.sign, { at: at(0.047) });
  }
  kit.add(disc(0.022, 0.006), paint.white, { at: [x - 0.09, y + 0.115, z - 0.016] });
  kit.add(disc(0.022, 0.006), paint.glass, { at: [x - 0.09, y - 0.115, z - 0.016] });

  // Side keys, antenna lines, USB-C
  const key = (side: 1 | -1, top: number, length: number) =>
    kit.add(slab(0.03, length, 0.012, 0.014, 0.005), paint.titanium, {
      at: [side * (w / 2 + 0.003), top, 0],
      turn: [0, Math.PI / 2, 0],
    });
  key(1, 0.24, 0.2);
  key(-1, 0.44, 0.065);
  key(-1, 0.3, 0.115);
  key(-1, 0.155, 0.115);
  for (const side of [1, -1]) {
    for (const end of [1, -1]) {
      kit.add(new BoxGeometry(0.004, 0.01, d * 0.8), paint.graphite, { at: [side * (w / 2 - 0.001), end * (h / 2 - 0.17), 0] });
    }
  }
  kit.add(slab(0.09, 0.03, 0.01, 0.014, 0.001), paint.black, { at: [0, -h / 2 + 0.003, 0], turn: [Math.PI / 2, 0, 0] });
}

export function smartphone(paint: Paint) {
  const kit = new Kit();
  housing(kit, paint);
  // Solid from the back plate to the glass, so a cut through it is never hollow.
  kit.add(slab(w - 0.05, h - 0.05, d - 0.022, r - 0.02, 0.004), paint.satin, { at: [0, 0, 0.002] });
  kit.add(slab(w - 0.026, h - 0.026, 0.014, r - 0.012, 0.006), paint.glass, { at: [0, 0, d / 2 - 0.002] });
  kit.mesh("screen", face(w - 0.066, h - 0.066, r - 0.03), display(phoneScreen()), { at: [0, 0, d / 2 + 0.0062] });
  kit.add(slab(0.2, 0.056, 0.002, 0.027, 0.0005), paint.glass, { at: [0, h / 2 - 0.098, d / 2 + 0.0078] });
  return kit.build();
}

import { BoxGeometry, MeshStandardMaterial, Shape } from "three";
import { paymentServices } from "../../content/services";
import { face, frame, Kit, slab, solid } from "../kit";
import { BRAND, display, glow, type Paint } from "../paint";
import { terminalDoor, terminalScreen } from "../screens";

/** The shop's payment kiosk: a tapered cabinet under a tilted touch display. */
export function paymentTerminal(paint: Paint) {
  const kit = new Kit();
  const w = 1.3;

  kit.add(slab(1.5, 1.1, 0.07, 0.08, 0.015), paint.graphite, { at: [0, 0.035, 0], turn: [-Math.PI / 2, 0, 0] });

  // Cabinet in profile: z runs forward, so the front leans back towards the shelf
  const side = new Shape();
  side.moveTo(-0.42, 0);
  side.lineTo(0.42, 0);
  side.lineTo(0.36, 1.78);
  side.lineTo(0.5, 1.86);
  side.lineTo(0.5, 2.02);
  side.lineTo(0.27, 2.1);
  side.lineTo(-0.02, 3.18);
  side.bezierCurveTo(-0.05, 3.27, -0.12, 3.3, -0.2, 3.3);
  side.lineTo(-0.42, 3.3);
  side.closePath();
  kit.add(solid(side, w, 0.035, { steps: 4 }), paint.sign, { at: [0, 0.06, 0], turn: [0, -Math.PI / 2, 0], size: [1, 1, 1] });

  // Door with the partner's name
  const lean = -Math.atan2(0.06, 1.78);
  kit.add(slab(w - 0.2, 1.42, 0.03, 0.05, 0.01), paint.white, { at: [0, 0.9, 0.412], turn: [lean, 0, 0] });
  kit.mesh("door", face(w - 0.24, 1.38, 0.035), new MeshStandardMaterial({ map: terminalDoor(), roughness: 0.4 }), {
    at: [0, 0.9, 0.4285],
    turn: [lean, 0, 0],
  });

  // Shelf: cash, card and receipt
  kit.add(slab(0.5, 0.13, 0.04, 0.03, 0.01), paint.black, { at: [-0.32, 2.0, 0.505] });
  kit.add(slab(0.36, 0.022, 0.03, 0.01, 0.003), glow("#35e08a", 1.2), { at: [-0.32, 2.0, 0.515] });
  kit.add(slab(0.44, 0.13, 0.04, 0.03, 0.01), paint.black, { at: [0.34, 2.0, 0.505] });
  kit.add(slab(0.32, 0.02, 0.02, 0.009, 0.002), paint.steel, { at: [0.34, 1.985, 0.521] });
  kit.add(new BoxGeometry(0.26, 0.012, 0.13), paint.white, { at: [0.34, 1.974, 0.585], turn: [0.5, 0, 0] });

  // Tilted display
  const tilt = -Math.atan2(0.29, 1.08);
  const on = (out: number): [number, number, number] => [0, 2.7 - Math.sin(tilt) * out, 0.135 + Math.cos(tilt) * out];
  const turn: [number, number, number] = [tilt, 0, 0];
  kit.add(frame(w - 0.1, 0.94, 0.06, 0.07, 0.05, 0.014), paint.silver, { at: on(0.02), turn });
  kit.add(slab(w - 0.16, 0.88, 0.03, 0.04, 0.006), paint.glass, { at: on(0.01), turn });
  kit.mesh("screen", face(w - 0.22, 0.81, 0.02), display(terminalScreen(paymentServices.filter((s) => s.enabled), 0)), { at: on(0.0265), turn });
  kit.add(new BoxGeometry(w - 0.3, 0.02, 0.012), glow(BRAND.yellow, 1.1), { at: [0, 3.24, -0.045], turn });
  return kit.build();
}

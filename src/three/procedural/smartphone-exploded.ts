import { BoxGeometry, Shape } from "three";
import { disc, face, Kit, slab, solid, tube } from "../kit";
import { drawn, type Paint } from "../paint";
import { MeshStandardMaterial } from "three";
import { housing, PHONE } from "./smartphone";

const { w, h, d, r } = PHONE;

/**
 * The same phone with its display off: battery, logic board, cameras, haptics,
 * speaker. Every part reaches down to the back plate, so nothing floats.
 */
export function smartphoneExploded(paint: Paint) {
  const kit = new Kit();
  housing(kit, paint);
  const floor = -d / 2 + 0.018;
  const lay = (width: number, height: number, tall: number, x: number, y: number, material: Paint[keyof Paint], corner = 0.012) =>
    kit.add(slab(width, height, tall, corner, Math.min(0.004, tall / 3)), material, { at: [x, y, floor + tall / 2] });

  lay(w - 0.06, h - 0.06, 0.006, 0, 0, paint.graphite, r - 0.03);

  // Battery with its label
  lay(0.36, 0.86, 0.046, -0.115, -0.085, paint.black, 0.02);
  const label = drawn(360, 860, (pen, width, height) => {
    pen.fillStyle = "#171a24";
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = "#c9d0de";
    pen.font = "600 40px system-ui, sans-serif";
    pen.fillText("Li-ion", 40, 700);
    pen.font = "500 24px system-ui, sans-serif";
    pen.fillText("3,87 V", 40, 742);
    pen.fillRect(40, 772, 110, 3);
    pen.fillStyle = "#fdf100";
    pen.fillRect(40, 60, 46, 46);
  });
  kit.mesh("label", face(0.35, 0.85, 0.016), new MeshStandardMaterial({ map: label, roughness: 0.55 }), {
    at: [-0.115, -0.085, floor + 0.0475],
  });
  lay(0.3, 0.018, 0.05, -0.115, 0.3, paint.gold, 0.004);

  // Logic board: an L down the right side
  const board = new Shape();
  board.moveTo(-0.02, -0.5);
  board.lineTo(0.17, -0.5);
  board.lineTo(0.17, 0.4);
  board.lineTo(-0.3, 0.4);
  board.lineTo(-0.3, 0.27);
  board.lineTo(-0.02, 0.27);
  board.closePath();
  kit.add(solid(board, 0.014, 0.002), paint.board, { at: [0.135, 0.0, floor + 0.02] });
  const chip = (width: number, height: number, x: number, y: number, material: Paint[keyof Paint] = paint.satin, tall = 0.014) =>
    kit.add(slab(width, height, tall, 0.006, 0.002), material, { at: [x, y, floor + 0.027 + tall / 2] });
  chip(0.15, 0.15, 0.212, 0.12);
  chip(0.13, 0.19, 0.212, -0.085, paint.silver);
  chip(0.13, 0.12, 0.212, -0.27);
  chip(0.13, 0.08, 0.212, -0.4, paint.silver);
  chip(0.12, 0.085, 0.03, 0.335, paint.silver);
  chip(0.07, 0.07, -0.09, 0.335);
  for (let i = 0; i < 30; i++) {
    const [column, row] = [i % 3, Math.floor(i / 3)];
    kit.add(new BoxGeometry(0.012, 0.007, 0.008), i % 4 ? paint.gold : paint.white, {
      at: [0.146 + column * 0.062, 0.245 - row * 0.073, floor + 0.03],
    });
  }

  // Cameras, seen from inside
  for (const [x, y] of [[0.235, 0.61], [0.235, 0.445], [0.075, 0.53]] as const) {
    lay(0.142, 0.142, 0.05, x, y, paint.black, 0.03);
    kit.add(disc(0.05, 0.006), paint.steel, { at: [x, y, floor + 0.053] });
    kit.add(disc(0.034, 0.006), paint.gold, { at: [x, y, floor + 0.056] });
  }
  lay(0.17, 0.09, 0.045, -0.2, 0.6, paint.graphite, 0.02);
  lay(0.12, 0.05, 0.05, -0.02, 0.655, paint.black, 0.02);

  // Haptic engine, port and speaker
  lay(0.26, 0.105, 0.046, -0.145, -0.605, paint.steel, 0.02);
  lay(0.1, 0.075, 0.05, 0.02, -0.64, paint.black, 0.01);
  lay(0.21, 0.13, 0.048, 0.2, -0.6, paint.black, 0.025);
  kit.add(tube([[-0.02, -0.57, floor + 0.05], [0.02, -0.53, floor + 0.056], [0.07, -0.51, floor + 0.05], [0.13, -0.47, floor + 0.045]], 0.008, 16, 6), paint.copper);
  kit.add(tube([[-0.24, 0.55, floor + 0.05], [-0.2, 0.48, floor + 0.056], [-0.16, 0.42, floor + 0.05], [-0.1, 0.38, floor + 0.045]], 0.008, 16, 6), paint.copper);
  for (const [x, y] of [[0.3, 0.33], [-0.3, 0.5], [0.3, -0.5], [-0.3, -0.53], [0.05, 0.42], [-0.3, 0.68], [0.3, -0.69]] as const) {
    kit.add(disc(0.011, 0.012, 14), paint.steel, { at: [x, y, floor + 0.035] });
  }
  return kit.build();
}

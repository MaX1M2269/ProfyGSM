import { BoxGeometry, CylinderGeometry, TorusGeometry } from "three";
import { disc, Kit, slab, tube } from "../kit";
import { BRAND, clear, glow, type Paint } from "../paint";

type Triple = [number, number, number];

/** A gaming tower: glass front and side, lit fans, liquid cooler, long graphics card. */
export function desktop(paint: Paint) {
  const [w, h, d] = [1.2, 2.45, 2.3];
  const kit = new Kit();
  const blue = glow(BRAND.blue, 1.5);
  const yellow = glow(BRAND.yellow, 1.15);
  const white = glow("#d8ecff", 1.1);
  const [left, right] = [-w / 2, w / 2];

  // Shell: floor, roof, back and the closed side. Posts hold the glass.
  kit.add(slab(w, d, 0.09, 0.05, 0.02), paint.satin, { at: [0, 0.16, 0], turn: [-Math.PI / 2, 0, 0] });
  kit.add(slab(w, d, 0.09, 0.05, 0.02), paint.satin, { at: [0, h, 0], turn: [-Math.PI / 2, 0, 0] });
  kit.add(slab(d, h - 0.16, 0.06, 0.03, 0.012), paint.black, { at: [right - 0.03, h / 2 + 0.08, 0], turn: [0, Math.PI / 2, 0] });
  kit.add(slab(w - 0.06, h - 0.2, 0.05, 0.02, 0.01), paint.black, { at: [0, h / 2 + 0.08, -d / 2 + 0.03] });
  for (const [x, z] of [[left + 0.03, d / 2 - 0.03], [left + 0.03, -d / 2 + 0.03], [right - 0.03, d / 2 - 0.03]] as const) {
    kit.add(new BoxGeometry(0.05, h - 0.16, 0.05), paint.satin, { at: [x, h / 2 + 0.08, z] });
  }
  for (const x of [-0.42, 0.42]) {
    kit.add(slab(0.12, d - 0.2, 0.1, 0.04, 0.02), paint.black, { at: [x, 0.07, 0], turn: [-Math.PI / 2, 0, 0] });
  }
  // Roof grille
  for (let i = 0; i < 16; i++) kit.add(new BoxGeometry(w - 0.3, 0.012, 0.035), paint.graphite, { at: [0, h + 0.046, -0.85 + i * 0.113] });

  const fan = (at: Triple, turn: Triple, radius: number, ring = blue) => {
    kit.add(new TorusGeometry(radius, 0.022, 8, 44), ring, { at, turn });
    kit.add(new TorusGeometry(radius + 0.045, 0.03, 8, 44), paint.black, { at, turn });
    kit.add(disc(radius * 0.3, 0.07, 28), paint.satin, { at, turn });
    kit.add(disc(radius * 0.16, 0.076, 24), ring, { at, turn });
    for (let i = 0; i < 9; i++) {
      const blade = new BoxGeometry(radius * 0.66, radius * 0.3, 0.012)
        .rotateX(0.62)
        .translate(radius * 0.62, 0, 0)
        .rotateZ((i * Math.PI * 2) / 9);
      kit.add(blade, paint.graphite, { at, turn });
    }
  };
  for (const [i, y] of [0.62, 1.29, 1.96].entries()) fan([-0.02, y, d / 2 - 0.14], [0, 0, 0], 0.27, i === 1 ? yellow : blue);
  fan([0, 1.86, -d / 2 + 0.12], [0, 0, 0], 0.25);

  // Motherboard on the closed side, facing the glass
  const wall = right - 0.075;
  const face: Triple = [0, -Math.PI / 2, 0];
  kit.add(slab(1.35, 1.5, 0.03, 0.03, 0.006), paint.board, { at: [wall, 1.5, -0.32], turn: face });
  kit.add(slab(0.24, 0.62, 0.12, 0.03, 0.015), paint.graphite, { at: [wall - 0.07, 1.86, -0.82], turn: face });
  kit.add(slab(0.7, 0.2, 0.1, 0.03, 0.015), paint.graphite, { at: [wall - 0.06, 2.1, -0.42], turn: face });
  for (let i = 0; i < 4; i++) {
    kit.add(new BoxGeometry(0.17, 0.62, 0.035), paint.black, { at: [wall - 0.1, 1.76, 0.05 + i * 0.075] });
    kit.add(new BoxGeometry(0.03, 0.62, 0.037), i % 2 ? white : blue, { at: [wall - 0.195, 1.76, 0.05 + i * 0.075] });
  }
  // Liquid cooler and its two hoses
  const pump: Triple = [wall - 0.14, 1.76, -0.36];
  kit.add(new CylinderGeometry(0.19, 0.2, 0.18, 40).rotateZ(Math.PI / 2), paint.satin, { at: pump });
  kit.add(new TorusGeometry(0.155, 0.018, 8, 44), yellow, { at: [pump[0] - 0.092, pump[1], pump[2]], turn: face });
  kit.add(new CylinderGeometry(0.09, 0.09, 0.012, 32).rotateZ(Math.PI / 2), blue, { at: [pump[0] - 0.092, pump[1], pump[2]] });
  for (const shift of [0, 0.09]) {
    kit.add(
      tube([[pump[0] - 0.02, pump[1] + 0.13, pump[2] + shift], [pump[0] - 0.16, pump[1] + 0.34, pump[2] + 0.16 + shift], [pump[0] - 0.12, 2.2, pump[2] + 0.42 + shift], [pump[0], h - 0.12, pump[2] + 0.5 + shift]], 0.032, 28, 10),
      paint.rubber,
    );
  }
  kit.add(slab(0.34, 1.6, 0.13, 0.02, 0.01), paint.black, { at: [0.12, h - 0.13, -0.1], turn: [-Math.PI / 2, 0, 0] });

  // Graphics card across the case, with its light bar
  kit.add(slab(1.62, 0.3, 0.72, 0.05, 0.025), paint.silver, { at: [wall - 0.44, 1.02, -0.24], turn: face });
  kit.add(new BoxGeometry(0.012, 0.035, 1.4), blue, { at: [wall - 0.807, 1.09, -0.24] });
  kit.add(slab(1.3, 0.14, 0.01, 0.03, 0.003), paint.black, { at: [wall - 0.803, 0.98, -0.24], turn: face });
  // Power supply cover
  kit.add(slab(d - 0.2, 0.42, w - 0.16, 0.02, 0.012), paint.black, { at: [0.03, 0.42, -0.05], turn: face });
  kit.add(new BoxGeometry(0.012, 0.02, 1.7), white, { at: [left + 0.075, 0.61, -0.05] });

  // Tempered glass
  const glass = clear("#a9c4e8", 0.13);
  kit.add(slab(d - 0.06, h - 0.2, 0.02, 0.02, 0.004), glass, { at: [left + 0.004, h / 2 + 0.08, 0], turn: face });
  kit.add(slab(w - 0.06, h - 0.2, 0.02, 0.02, 0.004), glass, { at: [0, h / 2 + 0.08, d / 2 - 0.004] });
  return kit.build();
}

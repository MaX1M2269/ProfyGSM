import { CylinderGeometry, Shape, SphereGeometry, TorusGeometry } from "three";
import { disc, Kit, loft, slab, solid } from "../kit";
import { BRAND, glow, type Paint } from "../paint";

type Triple = [number, number, number];

const H = 3.9;
const HALF = 1.3;
/** How far a side panel stands from the centre: narrow at the waist, flaring into the collar. */
const flare = (v: number, u: number) => 0.3 + 0.21 * v ** 2.4 + 0.045 * (1 - v) ** 3 + 0.075 * Math.max(0, u) ** 2 * (0.35 + v);
/** The panel's outline from the side: tall, with soft corners and a swept front edge. */
const reach = (v: number) => (1 - Math.abs(2 * v - 1) ** 9) ** 0.22;

/** One white side panel, a thin curved shell with real thickness. */
function panel(side: 1 | -1) {
  const [rows, columns, thick] = [44, 28, 0.055];
  const loops: Triple[][] = [];
  for (let i = 0; i <= rows; i++) {
    // Rows gather at both ends, where the corners turn.
    const v = 0.002 + (0.5 - 0.5 * Math.cos((i / rows) * Math.PI)) * 0.996;
    const half = HALF * Math.max(0.05, reach(v));
    const lean = 0.07 * Math.sin(v * Math.PI * 1.1);
    const y = 0.12 + v * (H + 0.02);
    const edge = (j: number, out: number): Triple => {
      const u = -1 + (2 * j) / columns;
      const taper = 1 - Math.abs(u) ** 8 * 0.8;
      return [side * (flare(v, u) + (out ? (thick / 2) * taper : (-thick / 2) * taper)), y, u * half + lean];
    };
    const loop: Triple[] = [];
    for (let j = 0; j <= columns; j++) loop.push(edge(j, 1));
    for (let j = columns; j >= 0; j--) loop.push(edge(j, 0));
    // loft() expects loops that run anticlockwise seen from above.
    loops.push(side > 0 ? loop.reverse() : loop);
  }
  return loft(loops);
}

/**
 * The glossy body between the panels. It follows their curve at every depth, so
 * nothing pokes through. `gap` is the space left to the panel, `ahead` and
 * `behind` are where it starts and ends in depth, from 1 (front) to -1 (back).
 */
function core(gap: number, ahead: number, behind: number, from = 0, to = 1) {
  const steps = 12;
  const loops: Triple[][] = [];
  for (let i = 0; i <= 30; i++) {
    const v = from + ((to - from) * i) / 30;
    const half = HALF * Math.min(1, Math.max(0.3, reach(Math.min(0.985, Math.max(0.015, v)))));
    const lean = 0.07 * Math.sin(v * Math.PI * 1.1);
    const y = 0.1 + v * (H - 0.16);
    const edge = (j: number, side: number): Triple => {
      const u = ahead + ((behind - ahead) * j) / steps;
      return [side * (flare(v, u) - gap), y, u * half + lean];
    };
    const loop: Triple[] = [];
    for (let j = 0; j <= steps; j++) loop.push(edge(j, 1));
    for (let j = steps; j >= 0; j--) loop.push(edge(j, -1));
    loops.push(loop);
  }
  return loft(loops);
}

function dualSense(kit: Kit, paint: Paint, place: { at: Triple; turn: Triple }) {
  // Built flat facing +Z, then every part gets the same placement.
  const pad = new Kit();
  const body = new Shape();
  body.moveTo(-0.5, 0.36);
  body.bezierCurveTo(-0.2, 0.4, 0.2, 0.4, 0.5, 0.36);
  body.bezierCurveTo(0.74, 0.34, 0.8, 0.12, 0.84, -0.14);
  body.bezierCurveTo(0.89, -0.44, 0.84, -0.66, 0.68, -0.66);
  body.bezierCurveTo(0.52, -0.66, 0.46, -0.4, 0.34, -0.26);
  body.bezierCurveTo(0.24, -0.2, -0.24, -0.2, -0.34, -0.26);
  body.bezierCurveTo(-0.46, -0.4, -0.52, -0.66, -0.68, -0.66);
  body.bezierCurveTo(-0.84, -0.66, -0.89, -0.44, -0.84, -0.14);
  body.bezierCurveTo(-0.8, 0.12, -0.74, 0.34, -0.5, 0.36);
  pad.add(solid(body, 0.34, 0.15, { steps: 7, curve: 14 }), paint.white);
  const dark = new Shape();
  dark.moveTo(-0.34, 0.06);
  dark.bezierCurveTo(-0.2, 0.0, 0.2, 0.0, 0.34, 0.06);
  dark.bezierCurveTo(0.5, 0.02, 0.46, -0.24, 0.36, -0.31);
  dark.bezierCurveTo(0.24, -0.25, -0.24, -0.25, -0.36, -0.31);
  dark.bezierCurveTo(-0.46, -0.24, -0.5, 0.02, -0.34, 0.06);
  pad.add(solid(dark, 0.34, 0.06, { steps: 4, curve: 12 }), paint.black, { at: [0, 0, 0.012] });
  pad.add(slab(0.5, 0.27, 0.03, 0.05, 0.012), paint.white, { at: [0, 0.2, 0.172] });
  const blue = glow(BRAND.blue, 1.4);
  for (const side of [-1, 1]) {
    pad.add(slab(0.018, 0.25, 0.012, 0.008, 0.003), blue, { at: [side * 0.268, 0.2, 0.172], turn: [0, 0, side * -0.12] });
    pad.add(new CylinderGeometry(0.075, 0.095, 0.1, 28).rotateX(Math.PI / 2), paint.satin, { at: [side * 0.24, -0.09, 0.2] });
    pad.add(new TorusGeometry(0.085, 0.024, 10, 32), paint.rubber, { at: [side * 0.24, -0.09, 0.25] });
    pad.add(disc(0.08, 0.012, 28), paint.black, { at: [side * 0.24, -0.09, 0.248] });
    pad.add(slab(0.24, 0.1, 0.12, 0.04, 0.03), paint.black, { at: [side * 0.52, 0.37, -0.04], turn: [-0.5, 0, side * -0.08] });
  }
  for (const [dx, dy] of [[0, 0.085], [0, -0.085], [0.085, 0], [-0.085, 0]] as const) {
    pad.add(disc(0.036, 0.03, 22), paint.silver, { at: [0.53 + dx, 0.13 + dy, 0.166] });
    pad.add(slab(dx ? 0.075 : 0.055, dx ? 0.055 : 0.075, 0.03, 0.016, 0.008), paint.silver, { at: [-0.53 + dx * 0.8, 0.13 + dy * 0.8, 0.164] });
  }
  for (const mesh of pad.build().children) {
    if ("geometry" in mesh) kit.add((mesh as never as { geometry: SphereGeometry }).geometry, (mesh as never as { material: Paint["white"] }).material, place);
  }
}

/** A PlayStation 5 standing on its base, with a DualSense leaning on it. */
export function consoleModel(paint: Paint) {
  const kit = new Kit();
  kit.add(core(0.05, 0.93, -0.95), paint.satin);
  kit.add(panel(1), paint.white);
  kit.add(panel(-1), paint.white);
  // The blue light that runs between body and panels
  kit.add(core(0.033, 0.905, 0.84, 0.36, 0.97), glow(BRAND.blue, 1.7));

  const front = HALF * 0.93 + 0.055;
  kit.add(slab(0.028, 1.0, 0.02, 0.01, 0.003), paint.glass, { at: [0.2, 1.35, front] });
  kit.add(slab(0.09, 0.03, 0.02, 0.012, 0.003), paint.graphite, { at: [0, 1.72, front], turn: [0, 0, Math.PI / 2] });
  kit.add(slab(0.075, 0.03, 0.02, 0.014, 0.003), paint.graphite, { at: [0, 1.5, front], turn: [0, 0, Math.PI / 2] });
  for (const y of [0.98, 1.14]) kit.add(disc(0.02, 0.016, 18), paint.steel, { at: [0, y, front] });

  kit.add(new CylinderGeometry(0.7, 0.74, 0.07, 56), paint.satin, { at: [0, 0.035, 0] });
  kit.add(new CylinderGeometry(0.26, 0.3, 0.1, 32), paint.black, { at: [0, 0.1, 0] });
  dualSense(kit, paint, { at: [0.5, 0.69, 1.86], turn: [-0.42, -0.16, 0] });
  return kit.build();
}

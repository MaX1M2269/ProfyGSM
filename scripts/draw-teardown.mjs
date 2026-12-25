/**
 * Draws the inside of the hero's phone, seen from behind with its back glass off, one picture for each
 * layer that comes apart, and the face of its processor. Run `npm run draw-hero` after changing it, then
 * `npm run sync-assets`, which builds the 3D phone from these pictures.
 *
 * Everything is drawn here as SVG and lit with SVG filters. Browsers render those slowly and not alike,
 * so the page never sees them: sharp turns them into WebP here, once, on this computer.
 *   scripts/models/art/*.webp   one layer each, laid by scripts/models/internals.py over parts with real depth
 *   scripts/models/art/parts.json  where the solid parts of each layer are, so that depth fits the drawing
 *   public/images/teardown/die.webp  the processor's face. The intro ends on it, and the 3D phone wears it
 *
 * The grid is 972 x 2000. All outside measures are those of raw_GSM/smartphone.glb: 13.332 units to a
 * millimetre, a frame of 71.9 by 150 mm with corners of 12.3 mm, and the same three lenses.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { ART, hero as files } from "./assets.config.mjs";
import { LOGO_VIEWBOX, logoPaths } from "../src/components/brand/logo-paths.ts";
import { hero } from "../src/content/hero.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [W, H] = [972, 2000];
/** Pixels per unit in the finished picture. */
const SCALE = 2;
const MM = 13.332;

// The same "random" every time, so the drawing only changes when this file does.
let seed = 95;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const between = (a, b) => a + (b - a) * random();
const n = (value) => Number(value.toFixed(2));

/* ------------------------------------------------------------------ writing SVG */

const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== false)
    .map(([k, v]) => ` ${k}="${typeof v === "number" ? n(v) : v}"`)
    .join("");
const rect = (x, y, width, height, rx, o = {}) => `<rect${attrs({ x, y, width, height, ...(rx && { rx }), ...o })}/>`;
const circle = (cx, cy, r, o = {}) => `<circle${attrs({ cx, cy, r, ...o })}/>`;
const line = (d, o = {}) => `<path${attrs({ d, fill: "none", ...o })}/>`;
const shape = (d, o = {}) => `<path${attrs({ d, ...o })}/>`;
const text = (x, y, size, value, o = {}) =>
  `<text${attrs({ x, y, "font-size": size, "font-family": "Helvetica Neue,Helvetica,Arial,sans-serif", ...o })}>${value}</text>`;
const group = (children, o = {}) => `<g${attrs(o)}>${children.flat(9).join("")}</g>`;
const box = (x, y, w, h, r) =>
  `M${n(x + r)} ${n(y)}h${n(w - r * 2)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - r * 2)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(-(w - r * 2))}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(-(h - r * 2))}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

const defs = [];
const stopsOf = (stops) => stops.map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`).join("");
const gradient = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1], o = {}) =>
  void defs.push(`<linearGradient id="${id}"${attrs({ x1, y1, x2, y2, ...o })}>${stopsOf(stops)}</linearGradient>`);
const radial = (id, stops, o = {}) => void defs.push(`<radialGradient id="${id}"${attrs(o)}>${stopsOf(stops)}</radialGradient>`);
const filter = (id, body, room = 20) =>
  void defs.push(`<filter id="${id}" x="${-room}%" y="${-room}%" width="${100 + room * 2}%" height="${100 + room * 2}%" color-interpolation-filters="sRGB">${body}</filter>`);

/* ------------------------------------------------------------------ light and materials */

for (const [id, size, room] of [["soft1", 1.1, 30], ["soft3", 3, 40], ["soft7", 7, 40], ["soft14", 14, 50], ["soft30", 30, 60]]) {
  filter(id, `<feGaussianBlur stdDeviation="${size}"/>`, room);
}
/** Lit from the top left: edges turned to the light shine, the others fall off. */
const bevel = (id, round, height, shine, sharpness) =>
  filter(
    id,
    `<feGaussianBlur in="SourceAlpha" stdDeviation="${round}" result="a"/>` +
      `<feSpecularLighting in="a" surfaceScale="${height}" specularConstant="${shine}" specularExponent="${sharpness}" lighting-color="#fff" result="s"><feDistantLight azimuth="236" elevation="40"/></feSpecularLighting>` +
      `<feComposite in="s" in2="SourceAlpha" operator="in" result="s"/>` +
      `<feDiffuseLighting in="a" surfaceScale="${height * 0.8}" diffuseConstant="1.28" lighting-color="#fff" result="d"><feDistantLight azimuth="236" elevation="52"/></feDiffuseLighting>` +
      `<feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="g"/>` +
      `<feComposite in="g" in2="s" operator="arithmetic" k1="0" k2="1" k3=".75" k4="0" result="lit"/>` +
      `<feComposite in="lit" in2="SourceAlpha" operator="in"/>`,
    8,
  );
bevel("edge", 1.1, 2, 0.8, 26);
bevel("raised", 2.4, 4, 0.9, 24);
bevel("thick", 5, 8, 0.8, 20);

/** Streaks or grain, laid over a shape and cut to it. `strength` and `floor` set how much of the noise shows. */
const noise = (id, frequency, color, strength, floor, octaves = 2, start = 3) =>
  filter(
    id,
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${start}" result="t"/>` +
      `<feColorMatrix in="t" values="0 0 0 0 ${color} 0 0 0 0 ${color} 0 0 0 0 ${color} ${strength} 0 0 0 ${floor}" result="c"/>` +
      `<feComposite in="c" in2="SourceAlpha" operator="in"/>`,
    0,
  );
noise("brushLight", ".0035 .55", 1, 2.6, -1.18);
noise("brushDark", ".003 .7", 0, 2.6, -1.2, 2, 11);
noise("brushDownLight", ".55 .0035", 1, 2.6, -1.18);
noise("brushDownDark", ".7 .003", 0, 2.6, -1.2, 2, 11);
noise("grainLight", ".85", 1, 2.4, -1.25, 2, 5);
noise("grainDark", ".7", 0, 2.4, -1.2, 2, 9);
noise("foil", ".012 .02", 1, 2.2, -1.02, 3, 21);

const brushed = (d, opacity = 0.32, down = false) => [
  shape(d, { filter: `url(#brush${down ? "Down" : ""}Light)`, opacity }),
  shape(d, { filter: `url(#brush${down ? "Down" : ""}Dark)`, opacity: opacity * 0.8 }),
];
const grained = (d, light = 0.1, dark = 0.28) => [
  shape(d, { filter: "url(#grainLight)", opacity: light }),
  shape(d, { filter: "url(#grainDark)", opacity: dark }),
];
/** A tight dark line where two things touch, and the wide soft shadow under the upper one. */
const shadow = (d, { by = 7, blur = 7, opacity = 0.6, contact = 0.7 } = {}) => [
  shape(d, { fill: "#000", opacity, transform: `translate(${n(by * 0.45)} ${by})`, filter: `url(#soft${blur})` }),
  contact && shape(d, { fill: "#000", opacity: contact, transform: "translate(.8 1.8)", filter: "url(#soft1)" }),
].filter(Boolean);

gradient("lip", [[0, "#3a161e"], [0.5, "#6b303c"], [1, "#2a0e15"]], [0, 0, 1, 1]);
gradient("floor", [[0, "#3b2c31"], [0.45, "#281e22"], [1, "#1c1518"]], [0, 0, 1, 1]);
gradient("steel", [[0, "#dfe0e2"], [0.24, "#aeb0b5"], [0.46, "#c9cbce"], [0.7, "#8c8f96"], [1, "#b0b2b7"]], [0, 0, 1, 1]);
gradient("steelCool", [[0, "#c5c7cb"], [0.4, "#888b92"], [0.62, "#a2a5ab"], [1, "#6a6d75"]], [0, 0, 1, 1]);
gradient("graphite", [[0, "#5d616b"], [0.45, "#3b3e47"], [1, "#2a2d34"]], [0, 0, 1, 1]);
gradient("mask", [[0, "#1a2130"], [0.5, "#121824"], [1, "#0b0f18"]], [0, 0, 1, 1]);
gradient("epoxy", [[0, "#303238"], [0.5, "#212328"], [1, "#17181c"]], [0, 0, 1, 1]);
gradient("pouch", [[0, "#33353b"], [0.2, "#222429"], [0.7, "#191a1e"], [1, "#121316"]], [0, 0, 1, 1]);
gradient("flex", [[0, "#1c1a18"], [0.5, "#38322a"], [1, "#1a1816"]], [0, 0, 1, 0]);
gradient("gold", [[0, "#fff0c4"], [0.45, "#dfb562"], [1, "#96691f"]], [0, 0, 1, 1]);
gradient("goldFlat", [[0, "#f6dc9c"], [1, "#c1913f"]]);
gradient("body", [[0, "#dcc29b"], [0.45, "#b9966a"], [1, "#8d6c46"]]);
gradient("tin", [[0, "#fbfcfd"], [0.5, "#b4b9c2"], [1, "#7e848f"]]);
gradient("sheen", [[0, "#fff", 0.34], [0.32, "#fff", 0.05], [0.5, "#fff", 0.16], [0.56, "#fff", 0], [1, "#fff", 0]], [0, 0, 1, 1]);
gradient("window", [[0, "#fff", 0.95], [1, "#cfe2ff", 0.25]], [0, 0, 1, 1]);
gradient("plate", [[0, "#34363c"], [0.35, "#22242a"], [0.62, "#2a2c32"], [1, "#17181d"]], [0, 0, 1, 1]);
radial("glassDeep", [[0, "#1c2a5e"], [0.35, "#0d1533"], [0.7, "#060914"], [1, "#020306"]], { cx: 0.46, cy: 0.42, r: 0.62 });
radial("screwHead", [[0, "#fafbfc"], [0.5, "#c2c6cd"], [0.85, "#8b909a"], [1, "#5d626c"]], { cx: 0.36, cy: 0.3, r: 0.8 });
radial("led", [[0, "#fffdf2"], [0.45, "#ffe9a6"], [0.8, "#e9bd5b"], [1, "#a97c2b"]]);

/** A turned metal ring: its shine runs round it in fans, which no plain gradient can do. */
const spun = (x, y, inner, outer, { dark = 96, light = 244, turns = 2, start = -0.65, parts = 120, tint = [0, 2, 8] } = {}) =>
  Array.from({ length: parts }, (_, i) => {
    const [a, b] = [(i / parts) * Math.PI * 2, ((i + 1.25) / parts) * Math.PI * 2];
    const wave = 0.5 + 0.5 * Math.cos((a - start) * turns);
    const tone = dark + (light - dark) * (0.22 * wave + 0.78 * wave ** 5);
    const p = (angle, r) => `${n(x + Math.cos(angle) * r)} ${n(y + Math.sin(angle) * r)}`;
    return shape(`M${p(a, outer)}A${n(outer)} ${n(outer)} 0 0 1 ${p(b, outer)}L${p(b, inner)}A${n(inner)} ${n(inner)} 0 0 0 ${p(a, inner)}Z`, {
      fill: `rgb(${tint.map((t) => Math.min(255, Math.round(tone + t))).join(",")})`,
    });
  }).join("");

defs.push(
  `<g id="s"><circle r="13.5" cx="1.2" cy="3" fill="#000" opacity=".55" filter="url(#soft1)"/><circle r="12.4" fill="#4b505a"/><circle r="11.7" fill="url(#screwHead)"/>` +
    Array.from({ length: 5 }, (_, i) => `<circle r="${n(10.8 - i * 0.9)}" fill="none" stroke="${i % 2 ? "#fff" : "#6b707b"}" stroke-opacity=".28" stroke-width=".45"/>`).join("") +
    `<path d="M0-6.6 1.8-2 6.3-2 2.9 1 4.1 5.4 0 2.8-4.1 5.4-2.9 1-6.3-2-1.8-2z" fill="#14161b"/><path d="M0-6.6 1.8-2 6.3-2" fill="none" stroke="#000" stroke-width=".8"/><path d="M4.1 5.4 0 2.8-4.1 5.4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/></g>`,
  // Capacitors, a resistor and a small coil, each with its own ground shadow, solder and top light
  ...[["c", 18, 10], ["d", 13, 7.6]].map(
    ([id, w, h]) =>
      `<g id="${id}"><rect x="${-w / 2 - 1}" y="${-h / 2 + 0.6}" width="${w + 3}" height="${h + 2.4}" rx="2" fill="#000" opacity=".6"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="1.3" fill="url(#body)"/>` +
      `<rect x="${-w / 2}" y="${-h / 2}" width="${n(w * 0.24)}" height="${h}" rx="1.2" fill="url(#tin)"/><rect x="${n(w / 2 - w * 0.24)}" y="${-h / 2}" width="${n(w * 0.24)}" height="${h}" rx="1.2" fill="url(#tin)"/><path d="M${-w / 2 + 1.2} ${-h / 2 + 1.1}h${w - 2.4}" stroke="#fff" stroke-opacity=".55" stroke-width=".9"/></g>`,
  ),
  `<g id="r"><rect x="-9" y="-3.8" width="19" height="10.6" rx="1.6" fill="#000" opacity=".6"/><rect x="-8" y="-4.4" width="16" height="8.8" rx="1" fill="#17181c"/><rect x="-8" y="-4.4" width="3.6" height="8.8" rx="1" fill="url(#tin)"/><rect x="4.4" y="-4.4" width="3.6" height="8.8" rx="1" fill="url(#tin)"/><path d="M-4-3.5h8" stroke="#fff" stroke-opacity=".3" stroke-width=".8"/></g>`,
  `<g id="q"><rect x="-13" y="-11" width="28" height="28" rx="4" fill="#000" opacity=".6"/><rect x="-13" y="-13" width="26" height="26" rx="3" fill="url(#steelCool)"/><rect x="-11.4" y="-11.4" width="22.8" height="22.8" rx="5.4" fill="#2b2d33"/><path d="M-9-10.4H9" stroke="#fff" stroke-opacity=".28" stroke-width="1"/></g>`,
);
const place = (id, x, y, turn = 0) => `<use href="#${id}" transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${turn})` : ""}"/>`;
const screw = (x, y, size = 1) => `<use href="#s" transform="translate(${n(x)} ${n(y)}) scale(${size}) rotate(${Math.floor(between(0, 72))})"/>`;

/** What is drawn, by the layer it belongs to, and the parts of it that stand up from that layer. */
const art = { tray: [], board: [], cameras: [], cell: [], coil: [], foot: [] };
const solids = [];
let onto = "tray";
const out = { push: (...items) => art[onto].push(...items) };
/** `kind` tells internals.py how high and of what. A path, or a box with rounded corners. */
const solid = (kind, x, y, w, h, r = 0) => solids.push({ layer: onto, kind, x: n(x), y: n(y), w: n(w), h: n(h), r });
const outline = (kind, d) => solids.push({ layer: onto, kind, d });

/* ------------------------------------------------------------------ the tray inside the frame */

const wide = 71.92 * MM;
const side = (W - wide) / 2;
const R = 164;
const step = (by) => box(side + by, by, wide - by * 2, H - by * 2, n(R - by));

out.push(
  // The step down to where the glass was glued
  shape(step(23), { fill: "#14161b" }),
  shape(step(24.5), { fill: "url(#lip)", filter: "url(#edge)" }),
  shape(step(32), { fill: "#08090b" }),
  shape(step(34), { fill: "none", stroke: "#2c2f36", "stroke-width": 2.4 }),
  // What is left of the seal: a dull black bead
  shape(step(28.4), { fill: "none", stroke: "#050608", "stroke-width": 4.4 }),
  shape(step(27.4), { fill: "none", stroke: "#5b606b", "stroke-opacity": 0.55, "stroke-width": 0.9 }),
  shape(step(39), { fill: "url(#floor)" }),
  brushed(step(39), 0.1, true),
);
defs.push(`<clipPath id="well"><path d="${step(39)}"/></clipPath>`);

// Milled pockets and ribs of the tray
const pocket = (x, y, w, h, r = 5) => [
  rect(x, y, w, h, r, { fill: "#0d0e12" }),
  rect(x + 0.6, y + 0.6, w - 1.2, h - 1.2, r, { fill: "none", stroke: "#000", "stroke-width": 1.2 }),
  line(`M${x + r} ${y + h + 0.4}h${w - r * 2}`, { stroke: "#fff", "stroke-opacity": 0.24, "stroke-width": 1 }),
];
for (let y = 150; y < 1860; y += 47) out.push(pocket(52, y, 16, 29), pocket(W - 68, y, 16, 29));
for (let x = 196; x < 780; x += 53) out.push(pocket(x, 50, 33, 12), pocket(x, H - 62, 33, 12));
// Spring clips the back glass locked into
for (const y of [336, 706, 1096, 1486]) {
  for (const x of [38, W - 54]) {
    const d = box(x, y, 16, 66, 4);
    out.push(shadow(d, { by: 3, blur: 3, opacity: 0.5 }), shape(d, { fill: "url(#steelCool)", filter: "url(#edge)" }), rect(x + 4, y + 22, 8, 22, 3, { fill: "#30333b" }));
  }
}

/* ------------------------------------------------------------------ the main board */

onto = "board";
const half = (hero.chip.size * W) / 2;
const [cx, cy] = [hero.chip.x * W, hero.chip.y * H];
// A wide block around the processor, with an arm up beside the cameras
const board = "M566 78H846A30 30 0 0 1 876 108V1034A30 30 0 0 1 846 1064H126A30 30 0 0 1 96 1034V576A26 26 0 0 1 122 550H508A28 28 0 0 0 536 522V108A30 30 0 0 1 566 78Z";
out.push(shadow(board, { by: 10, blur: 14, opacity: 0.75 }), shape(board, { fill: "#4c4a35", transform: "translate(0 2.4)" }), shape(board, { fill: "url(#mask)", filter: "url(#edge)" }));
outline("board", board);
defs.push(`<clipPath id="board"><path d="${board}"/></clipPath>`);
const onBoard = [];

// Copper under the solder mask: buses that leave the processor side by side and turn at 45 degrees
const traces = [];
const vias = [];
const bus = (count, gap, start) => {
  for (let i = 0; i < count; i++) {
    const { d, end } = start(i * gap);
    traces.push(d);
    vias.push(end);
  }
};
bus(13, 9, (o) => ({ d: `M${n(cx - 54 + o)} ${n(cy - half)}V${n(604 + o * 0.6)}L${n(cx - 4 + o)} ${n(560 + o * 0.6)}`, end: [cx - 4 + o, 560 + o * 0.6] }));
bus(15, 8, (o) => ({ d: `M${n(cx + half)} ${n(cy - 128 + o)}H${n(738 + o * 0.5)}L${n(778 + o * 0.5)} ${n(cy - 168 + o)}V${n(600 - o)}`, end: [778 + o * 0.5, 600 - o] }));
bus(12, 9, (o) => ({ d: `M${n(cx + half)} ${n(cy + 30 + o)}H${n(720 + o)}L${n(764 + o)} ${n(cy + 74 + o)}H${n(862 - (o % 27))}`, end: [862 - (o % 27), cy + 74 + o] }));
bus(14, 8.5, (o) => ({ d: `M${n(cx - half)} ${n(cy - 110 + o)}H${n(246 - o * 0.5)}L${n(206 - o * 0.5)} ${n(cy - 150 + o)}H${n(112 + (o % 34))}`, end: [112 + (o % 34), cy - 150 + o] }));
bus(12, 9, (o) => ({ d: `M${n(cx - half)} ${n(cy + 44 + o)}H${n(236 - o)}L${n(196 - o * 0.6)} ${n(cy + 84 + o)}V${n(1040 - (o % 30))}`, end: [196 - o * 0.6, 1040 - (o % 30)] }));
bus(9, 9, (o) => ({ d: `M${n(640 + o)} 548V${n(420 + o)}L${n(666 + o)} ${n(394 + o)}V${n(130 + o)}`, end: [666 + o, 130 + o] }));
onBoard.push(
  line(traces.join(""), { stroke: "#000", "stroke-width": 3, "stroke-opacity": 0.35, transform: "translate(.6 1.2)", "stroke-linejoin": "round" }),
  line(traces.join(""), { stroke: "#50618f", "stroke-width": 2, "stroke-opacity": 0.42, "stroke-linejoin": "round" }),
);
const via = (x, y) => [circle(x, y, 3.3, { fill: "url(#gold)" }), circle(x, y, 1.3, { fill: "#07080c" })];
onBoard.push(vias.map(([x, y]) => via(x, y)));
for (let i = 0; i < 240; i++) {
  const [x, y] = random() < 0.68 ? [between(106, 866), between(562, 1054)] : [between(548, 866), between(90, 548)];
  onBoard.push(circle(x, y, 1.5, { fill: "#8ea3dc", opacity: 0.35 }));
}

// Everything soldered on: nothing may overlap, so each part books its place first
const taken = [[cx - half - 40, cy - half - 40, half * 2 + 80, half * 2 + 80]];
const free = (x, y, w, h, gap = 4) => taken.every(([a, b, c, d]) => x + w + gap < a || x > a + c + gap || y + h + gap < b || y > b + d + gap);
const book = (x, y, w, h) => taken.push([x, y, w, h]);
const inBoard = (x, y, w, h) => (x > 106 && x + w < 866 && y > 560 && y + h < 1054) || (x > 548 && x + w < 866 && y > 88 && y + h < 640);

/** Laser marks: thin, grey and a little uneven, never printed white. */
const mark = (x, y, size, value, o = {}) => text(x, y, size, value, { fill: "#a9adb5", "fill-opacity": 0.62, "letter-spacing": 0.4, ...o });
/** The square code beside the marks. */
const code = (x, y, cell, color = "#a9adb5", opacity = 0.55) =>
  shape(
    Array.from({ length: 100 }, (_, i) => [i % 10, Math.floor(i / 10)])
      .filter(([a, b]) => a === 0 || b === 9 || random() < 0.48)
      .map(([a, b]) => `M${n(x + a * cell)} ${n(y + b * cell)}h${cell}v${cell}h${-cell}z`)
      .join(""),
    { fill: color, opacity },
  );
const chip = (x, y, w, h, name, small) => {
  book(x, y, w, h);
  solid("chip", x, y, w, h, 3);
  const d = box(x, y, w, h, 3);
  const size = Math.min(15, w / (name.length * 0.74));
  return [
    // Underfill creeps out from below
    shape(box(x - 3, y - 2, w + 6, h + 6, 6), { fill: "#05060a", opacity: 0.75 }),
    shadow(d, { by: 5, blur: 3, opacity: 0.7 }),
    shape(d, { fill: "url(#epoxy)", filter: "url(#edge)" }),
    grained(d, 0.12, 0.3),
    shape(d, { fill: "url(#sheen)", opacity: 0.35 }),
    circle(x + 9, y + 9, 2.6, { fill: "#0c0d10" }),
    circle(x + 9.4, y + 9.6, 2.6, { fill: "none", stroke: "#fff", "stroke-opacity": 0.2, "stroke-width": 0.6 }),
    mark(x + w / 2, y + h / 2 + (small ? 0 : size * 0.35), size, name, { "text-anchor": "middle", "font-weight": 600 }),
    small && mark(x + w / 2, y + h / 2 + size * 0.95, size * 0.58, small, { "text-anchor": "middle", "fill-opacity": 0.45 }),
  ];
};
onBoard.push(
  chip(556, 98, 92, 86, "PM-9512", "95A 0998"), chip(556, 204, 78, 78, "U14"), chip(646, 246, 78, 78, "NAND", "TLC 256"), chip(556, 302, 74, 58, "Q2"),
  chip(556, 378, 110, 108, "MODEM", "RF 98 IS"), chip(686, 480, 60, 60, "U9"), chip(766, 484, 88, 60, "NFC", "13.56"),
  chip(114, 572, 96, 66, "TRISTAR"), chip(228, 572, 60, 60, "U2"), chip(114, 660, 60, 94, "AUDIO"), chip(114, 904, 78, 110, "BB", "2018"),
  chip(802, 640, 52, 104, "UWB"), chip(114, 776, 52, 52, "Y1"), chip(742, 776, 80, 52, "TOUCH"),
);

const scatter = (id, w, h, count, gap) => {
  for (let i = 0, tries = 0; i < count && tries < 9000; tries++) {
    const across = random() < 0.5;
    const [a, b] = across ? [w, h] : [h, w];
    const upper = random() < 0.4;
    const x = Math.round(between(upper ? 548 : 106, 862) / 4) * 4;
    const y = Math.round(between(upper ? 90 : 562, upper ? 556 : 1050) / 4) * 4;
    if (!inBoard(x, y, a, b) || !free(x, y, a, b, gap)) continue;
    book(x, y, a, b);
    if (id === "q" || id === "c") solid(id, x, y, a, b, 1);
    onBoard.push(place(id, x + a / 2, y + b / 2, across ? 0 : 90));
    i++;
  }
};
// The covers, flash and depth sensor come later, but their places are taken now.
book(736, 100, 122, 132);
book(740, 350, 116, 122);
book(720, 894, 138, 140);
book(290, 1000, 400, 70);
scatter("q", 28, 28, 20, 5);
scatter("c", 18, 10, 150, 3);
scatter("r", 16, 9, 120, 3);
scatter("d", 13, 7.6, 330, 2);

// The processor's own carrier: a green-black substrate, capacitors in two rows, a steel stiffener
const carrier = box(cx - half - 38, cy - half - 38, half * 2 + 76, half * 2 + 76, 22);
onBoard.push(shadow(carrier, { by: 6, blur: 7, opacity: 0.7 }), shape(carrier, { fill: "#0e1a22", filter: "url(#edge)" }));
for (const [ring, gap] of [[28, 13.4]]) {
  for (let i = -half + 6; i <= half - 4; i += gap) {
    onBoard.push(place("d", cx + i, cy - half - ring, 90), place("d", cx + i, cy + half + ring, 90), place("d", cx - half - ring, cy + i), place("d", cx + half + ring, cy + i));
  }
}
const stiffener = `${box(cx - half - 17, cy - half - 17, half * 2 + 34, half * 2 + 34, 50)}${box(cx - half + 4, cy - half + 4, half * 2 - 8, half * 2 - 8, 42)}`;
onBoard.push(
  shape(box(cx - half - 17, cy - half - 17, half * 2 + 34, half * 2 + 34, 50), { fill: "#000", opacity: 0.6, filter: "url(#soft3)", transform: "translate(1.5 4)" }),
  shape(stiffener, { fill: "url(#steel)", "fill-rule": "evenodd", filter: "url(#raised)" }),
  shape(stiffener, { "fill-rule": "evenodd", filter: "url(#brushDark)", opacity: 0.3 }),
  shape(box(cx - half + 3, cy - half + 3, half * 2 - 6, half * 2 - 6, 43), { fill: "#06070d" }),
);
out.push(group(onBoard, { "clip-path": "url(#board)" }));

/** A stamped steel cover: folded rim, pressed field, laser marks. */
const can = (x, y, w, h, { name, small, holes } = {}) => {
  const d = box(x, y, w, h, 9);
  const field = box(x + 9, y + 9, w - 18, h - 18, 5);
  return [
    shadow(d, { by: 7, blur: 7, opacity: 0.65 }),
    shape(d, { fill: "url(#steel)", filter: "url(#raised)" }),
    brushed(d, 0.34),
    shape(field, { fill: "#000", opacity: 0.2, filter: "url(#soft1)" }),
    shape(field, { fill: "url(#steel)", opacity: 0.92, transform: "translate(.6 .9)" }),
    brushed(field, 0.36),
    line(`M${x + 14} ${y + h - 9}h${w - 28}M${x + w - 9} ${y + 14}v${h - 28}`, { stroke: "#fff", "stroke-opacity": 0.7, "stroke-width": 1 }),
    ...(holes ? Array.from({ length: holes[0] * holes[1] }, (_, i) => {
      const [a, b] = [x + w / 2 + ((i % holes[0]) - (holes[0] - 1) / 2) * 14.5, y + h / 2 + (Math.floor(i / holes[0]) - (holes[1] - 1) / 2) * 14.5];
      return [circle(a, b, 3.4, { fill: "#1a1c21" }), circle(a + 0.5, b + 0.8, 3.4, { fill: "none", stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 0.7 })];
    }) : []),
    name && text(x + 18, y + 34, 15, name, { fill: "#4d525c", "font-weight": 600, "letter-spacing": 0.6 }),
    small && text(x + 18, y + 51, 9.5, small, { fill: "#5d626c", "letter-spacing": 0.5 }),
  ];
};
out.push(can(720, 896, 138, 138, { holes: [7, 7] }));
solid("can", 720, 896, 138, 138, 9);

/* ------------------------------------------------------------------ cameras */
onto = "cameras";

/** The steel can each lens sits in. The lens itself comes with the frame's photograph. */
const camera = (x, y) => {
  const [r, s] = [109.5, 105];
  const plate = box(x - s, y - s, s * 2, s * 2, 34);
  return [
    shadow(plate, { by: 12, blur: 14, opacity: 0.8 }),
    shape(plate, { fill: "url(#graphite)", filter: "url(#thick)" }),
    brushed(plate, 0.22),
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [
      circle(x + a * (s - 15), y + b * (s - 15), 5.6, { fill: "#101115" }),
      circle(x + a * (s - 15) + 0.6, y + b * (s - 15) + 0.9, 5.6, { fill: "none", stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 0.8 }),
    ]),
    // The ring stands proud of the can and throws its shadow to the lower right
    circle(x + 6, y + 11, r, { fill: "#000", opacity: 0.55, filter: "url(#soft7)" }),
    circle(x + 1.5, y + 3, r, { fill: "#000", opacity: 0.8, filter: "url(#soft1)" }),
  ];
};
const lens = (mmX, mmY) => camera((36.43 - mmX) * MM, (75.01 - mmY) * MM);
// Ribbons from the cameras to the board, under the modules
const ribbon = (x, y, w, h, lines) => {
  const d = box(x, y, w, h, 5);
  return [
    shadow(d, { by: 5, blur: 3, opacity: 0.6 }),
    shape(d, { fill: "url(#flex)", filter: "url(#edge)" }),
    Array.from({ length: lines }, (_, i) => line(`M${n(x + ((i + 1) * w) / (lines + 1))} ${y + 3}v${h - 6}`, { stroke: "#c99a4b", "stroke-opacity": 0.42, "stroke-width": 1.3 })),
    shape(d, { fill: "url(#sheen)", opacity: 0.5 }),
  ];
};
/** A board connector: black housing, two rows of gold. */
const plug = (x, y, w, h) => {
  const d = box(x, y, w, h, 4);
  const count = Math.floor((w - 12) / 6);
  return [
    shadow(d, { by: 4, blur: 3 }),
    shape(d, { fill: "#1b1c21", filter: "url(#edge)" }),
    rect(x + 5, y + h / 2 - 3, w - 10, 6, 2, { fill: "#08090b" }),
    Array.from({ length: count }, (_, i) => [rect(x + 7 + i * 6, y + 2.5, 3.2, 5, 0.6, { fill: "url(#goldFlat)" }), rect(x + 7 + i * 6, y + h - 7.5, 3.2, 5, 0.6, { fill: "url(#goldFlat)" })]),
  ];
};
out.push(ribbon(336, 380, 58, 206, 8), ribbon(412, 380, 46, 206, 6), plug(328, 566, 74, 28), plug(408, 566, 58, 28));
out.push(lens(22.29, 62.13), lens(22.29, 44.56), lens(6.31, 53.34));
// The bracket that holds the three of them together
for (const [d, sx, sy] of [
  ["M300 74H508A14 14 0 0 1 520 88V172A8 8 0 0 1 508 180C486 168 452 164 424 170L308 190A10 10 0 0 1 296 180V84A10 10 0 0 1 300 74Z", [326, 490], [98, 98]],
  ["M296 400A10 10 0 0 1 308 390L424 408C452 414 486 410 508 398A8 8 0 0 1 520 406V486A14 14 0 0 1 508 500H306A10 10 0 0 1 296 490Z", [326, 490], [476, 476]],
]) {
  outline("brace", d);
  out.push(shadow(d, { by: 7, blur: 7, opacity: 0.7 }), shape(d, { fill: "url(#steel)", filter: "url(#raised)" }), brushed(d, 0.4), sx.map((x, i) => screw(x, sy[i])));
}
out.push(circle(408, 128, 7, { fill: "#0a0b0d" }), circle(408.6, 129, 7, { fill: "none", stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 1 }), text(408, 452, 12, "PG 95", { fill: "#565b65", "text-anchor": "middle", "letter-spacing": 1.6, "font-weight": 600 }));

// Flash and depth sensor, on the far side of the arm
onto = "board";
const flash = [(36.43 + 23.31) * MM, (75.01 - 62.63) * MM];
const depth = [(36.43 + 23.31) * MM, (75.01 - 44.11) * MM];
{
  const [x, y] = flash;
  const d = box(x - 58, y - 58, 116, 116, 26);
  solid("module", x - 58, y - 58, 116, 116, 26);
  out.push(
    shadow(d, { by: 8, blur: 7, opacity: 0.7 }), shape(d, { fill: "url(#graphite)", filter: "url(#raised)" }), brushed(d, 0.2),
    spun(x, y, 38, 45, { dark: 110, light: 250 }), circle(x, y, 38, { fill: "#caa251" }), circle(x, y, 37, { fill: "url(#led)" }),
    // The two warm and two cool diodes behind the diffuser
    [[-1, -1, "#fff6d2"], [1, -1, "#ffd978"], [-1, 1, "#ffd978"], [1, 1, "#fff6d2"]].map(([a, b, c]) => rect(x + a * 11 - 9.5, y + b * 11 - 9.5, 19, 19, 3, { fill: c, stroke: "#b98a34", "stroke-opacity": 0.55, "stroke-width": 0.9 })),
    Array.from({ length: 9 }, (_, i) => circle(x, y, 35 - i * 3.6, { fill: "none", stroke: "#fff", "stroke-opacity": 0.3, "stroke-width": 1 })),
    `<ellipse cx="${n(x - 11)}" cy="${n(y - 14)}" rx="15" ry="8" transform="rotate(-38 ${n(x - 11)} ${n(y - 14)})" fill="#fff" opacity=".7" filter="url(#soft3)"/>`,
  );
}
{
  const [x, y] = depth;
  const d = box(x - 56, y - 58, 112, 116, 26);
  solid("module", x - 56, y - 58, 112, 116, 26);
  out.push(
    shadow(d, { by: 8, blur: 7, opacity: 0.7 }), shape(d, { fill: "url(#graphite)", filter: "url(#raised)" }), brushed(d, 0.2),
    spun(x, y, 41, 46, { dark: 60, light: 190 }), circle(x, y, 41, { fill: "#08080c" }),
    circle(x - 13, y, 14, { fill: "#1c1230", stroke: "#4a3a78", "stroke-width": 1.4 }), circle(x + 16, y, 10, { fill: "#130d22", stroke: "#3c315e", "stroke-width": 1.2 }),
    `<ellipse cx="${n(x - 17)}" cy="${n(y - 5)}" rx="5" ry="3" transform="rotate(-40 ${n(x - 17)} ${n(y - 5)})" fill="#c3b2ff" opacity=".8" filter="url(#soft1)"/>`,
    `<ellipse cx="${n(x - 10)}" cy="${n(y - 24)}" rx="22" ry="8" transform="rotate(-24 ${n(x - 10)} ${n(y - 24)})" fill="#fff" opacity=".22" filter="url(#soft3)"/>`,
  );
}

/* ------------------------------------------------------------------ battery, coil and magnets */

onto = "cell";
const cell = { x: 96, y: 1132, w: 780, h: 560 };
{
  const { x, y, w, h } = cell;
  const d = box(x, y, w, h, 26);
  const inner = box(x + 9, y + 9, w - 18, h - 18, 20);
  out.push(
    shadow(d, { by: 10, blur: 14, opacity: 0.8 }),
    shape(d, { fill: "#3b3e45", filter: "url(#raised)" }),
    shape(inner, { fill: "url(#pouch)", filter: "url(#thick)" }),
    // The film is not quite flat
    shape(inner, { filter: "url(#foil)", opacity: 0.1 }),
    grained(inner, 0.05, 0.16),
    shape(inner, { fill: "url(#sheen)", opacity: 0.42 }),
    // Folded edges at the top, with the tab that leads to the board
    line(`M${x + 30} ${y + 24}h${w - 60}`, { stroke: "#000", "stroke-opacity": 0.6, "stroke-width": 1.6 }),
    line(`M${x + 30} ${y + 25.6}h${w - 60}`, { stroke: "#fff", "stroke-opacity": 0.14, "stroke-width": 1 }),
    text(x + 36, y + 62, 23, "Li-ion", { fill: "#d5d8dd", "font-weight": 600, "fill-opacity": 0.9 }),
    text(x + 36, y + 84, 11, "Polymer battery pack", { fill: "#9a9ea6" }),
    text(x + 36, y + h - 48, 11, "PG-95 1998", { fill: "#9a9ea6", "letter-spacing": 1.2 }),
    text(x + 36, y + h - 31, 9, "Bd. Tudor Vladimirescu 95", { fill: "#7d8189", "letter-spacing": 0.4 }),
    code(x + w - 86, y + h - 80, 4.8, "#c6cad0", 0.75),
    // Keep out of the bin, and the plus sign
    group([line("M-9-7h18M-7-7l2 17h10l2-17M-3-10h6", { stroke: "#b8bcc3", "stroke-width": 1.7 }), line("M-12 12 12-12", { stroke: "#b8bcc3", "stroke-width": 1.7 })], { transform: `translate(${x + w - 52} ${y + 56})`, opacity: 0.8 }),
    line(`M${x + w - 98} ${y + 56}h16M${x + w - 90} ${y + 48}v16`, { stroke: "#b8bcc3", "stroke-width": 2, opacity: 0.8 }),
  );
}
onto = "coil";
const coil = { x: 486, y: 1416 };
{
  const { x, y } = coil;
  const p = (angle, r) => `${n(x + Math.cos(angle) * r)} ${n(y + Math.sin(angle) * r)}`;
  out.push(circle(x + 4, y + 10, 238, { fill: "#000", opacity: 0.6, filter: "url(#soft14)" }), circle(x, y, 236, { fill: "#24262c", filter: "url(#raised)" }), circle(x, y, 234, { filter: "url(#grainDark)", opacity: 0.3 }));
  // A ring of magnets, open at the foot where the leads come out
  for (let i = 0; i < 36; i++) {
    if (i === 17 || i === 18) continue;
    const [a, b] = [((i * 10 + 1.1 - 90) * Math.PI) / 180, ((i * 10 + 8.9 - 90) * Math.PI) / 180];
    const d = `M${p(a, 229)}A229 229 0 0 1 ${p(b, 229)}L${p(b, 203)}A203 203 0 0 0 ${p(a, 203)}Z`;
    const shine = 0.5 + 0.5 * Math.cos((a + 0.65) * 2);
    const tone = Math.round(116 + 116 * (0.25 * shine + 0.75 * shine ** 4) + (i % 2 ? 0 : 8));
    out.push(shape(d, { fill: "#000", opacity: 0.6, transform: "translate(1.2 2.4)" }), shape(d, { fill: `rgb(${tone},${tone + 2},${tone + 7})`, filter: "url(#edge)" }));
  }
  out.push(circle(x, y, 194, { fill: "#17181c" }), circle(x, y, 194, { fill: "none", stroke: "#000", "stroke-width": 3 }));
  // Copper, wound: every turn is its own round wire, dark underneath, lit on top
  for (let r = 187; r > 82; r -= 5.6) out.push(circle(x, y, r, { fill: "none", stroke: "#4c230e", "stroke-width": 5.6 }));
  defs.push(
    `<mask id="wire"><rect width="${W}" height="${H}" fill="#000"/>${Array.from({ length: 19 }, (_, i) => circle(x, y, 187 - i * 5.6, { fill: "none", stroke: "#fff", "stroke-width": 4.3 })).join("")}</mask>`,
    `<mask id="wireTop"><rect width="${W}" height="${H}" fill="#000"/>${Array.from({ length: 19 }, (_, i) => circle(x, y, 187.7 - i * 5.6, { fill: "none", stroke: "#fff", "stroke-width": 1.3 })).join("")}</mask>`,
  );
  const fan = (from, to, power) =>
    Array.from({ length: 180 }, (_, i) => {
      const [a, b] = [(i / 180) * Math.PI * 2, ((i + 1.3) / 180) * Math.PI * 2];
      const wave = (0.5 + 0.5 * Math.cos((a + 0.65) * 2)) ** power;
      const mixed = from.map((c, k) => Math.round(c + (to[k] - c) * wave));
      return shape(`M${p(a, 192)}A192 192 0 0 1 ${p(b, 192)}L${x} ${y}Z`, { fill: `rgb(${mixed.join(",")})` });
    });
  out.push(group(fan([140, 72, 34], [240, 172, 120], 2.6), { mask: "url(#wire)" }), group(fan([196, 116, 70], [255, 236, 208], 2), { mask: "url(#wireTop)", opacity: 0.85 }));
  const hub = circle(x, y, 80, { fill: "#1d1f24", filter: "url(#raised)" });
  out.push(circle(x + 1, y + 4, 81, { fill: "#000", opacity: 0.6, filter: "url(#soft3)" }), hub, circle(x, y, 79, { filter: "url(#grainDark)", opacity: 0.35 }), circle(x, y, 66, { fill: "none", stroke: "#000", "stroke-opacity": 0.5, "stroke-width": 1.4 }), circle(x, y + 1, 66, { fill: "none", stroke: "#fff", "stroke-opacity": 0.1, "stroke-width": 1 }));
  const nfc = box(x - 25, y - 25, 50, 50, 5);
  out.push(shadow(nfc, { by: 4, blur: 3 }), shape(nfc, { fill: "url(#epoxy)", filter: "url(#edge)" }), grained(nfc), mark(x, y + 4, 11, "NFC", { "text-anchor": "middle", "font-weight": 600 }));
  // The coil's two ends
  out.push(ribbon(x - 24, y + 190, 48, 132, 0), line(`M${x - 11} ${y + 178}v136M${x + 11} ${y + 178}v136`, { stroke: "#6d3515", "stroke-width": 8 }), line(`M${x - 12} ${y + 178}v136M${x + 10} ${y + 178}v136`, { stroke: "#e8a873", "stroke-width": 3.4 }), line(`M${x - 13} ${y + 178}v136M${x + 9} ${y + 178}v136`, { stroke: "#fff1df", "stroke-opacity": 0.8, "stroke-width": 1 }));
}
// Antenna strips on both sides of the battery
onto = "tray";
for (const x of [70, W - 94]) {
  out.push(ribbon(x, 1172, 24, 416, 2));
  for (const y of [1190, 1376, 1560]) out.push(rect(x + 3, y, 18, 13, 2, { fill: "url(#gold)", filter: "url(#edge)" }));
}

/* ------------------------------------------------------------------ the foot: motor, port, speaker */
onto = "foot";

{
  const d = box(112, 1722, 308, 158, 18);
  const lid = box(126, 1736, 280, 130, 10);
  out.push(
    shadow(d, { by: 9, blur: 7, opacity: 0.75 }), shape(d, { fill: "url(#steel)", filter: "url(#raised)" }), brushed(d, 0.42),
    shape(lid, { fill: "none", stroke: "#000", "stroke-opacity": 0.4, "stroke-width": 1.6 }), shape(lid, { fill: "none", stroke: "#fff", "stroke-opacity": 0.6, "stroke-width": 1, transform: "translate(.8 1.4)" }),
    text(158, 1794, 17, "Haptic", { fill: "#474c56", "font-weight": 600 }), text(158, 1813, 10, "LRA 95-012", { fill: "#5f646e", "letter-spacing": 0.6 }), code(158, 1826, 2.6, "#4a4f59", 0.7),
  );
  // A window onto the winding
  const slot = box(292, 1758, 88, 86, 8);
  out.push(shape(slot, { fill: "#0c0d10" }), Array.from({ length: 15 }, (_, i) => [line(`M${297 + i * 5.6} 1762v78`, { stroke: "#7a3f1b", "stroke-width": 4.6 }), line(`M${296.4 + i * 5.6} 1762v78`, { stroke: "#f0b88a", "stroke-opacity": 0.9, "stroke-width": 1.3 })]), rect(292, 1758, 88, 24, 8, { fill: "#000", opacity: 0.45, filter: "url(#soft3)" }), shape(slot, { fill: "none", stroke: "#fff", "stroke-opacity": 0.45, "stroke-width": 1, transform: "translate(.6 1)" }));
}
{
  const d = box(552, 1722, 308, 158, 18);
  out.push(
    shadow(d, { by: 9, blur: 7, opacity: 0.75 }), shape(d, { fill: "url(#epoxy)", filter: "url(#thick)" }), grained(d, 0.12, 0.3),
    shape(box(580, 1748, 170, 104, 30), { fill: "#0a0b0e" }), shape(box(580, 1748, 170, 104, 30), { fill: "none", stroke: "#fff", "stroke-opacity": 0.2, "stroke-width": 1, transform: "translate(.6 1.4)" }),
    shape(box(592, 1760, 146, 80, 22), { fill: "url(#graphite)", filter: "url(#raised)" }), shape(box(612, 1778, 106, 44, 14), { fill: "#24262c", filter: "url(#edge)" }),
    mark(665, 1804, 11, "SPK 95", { "text-anchor": "middle" }),
  );
  // Fine steel mesh over the outlet
  out.push(shape(box(772, 1748, 66, 104, 10), { fill: "#08090b" }));
  for (let i = 0; i < 11 * 17; i++) {
    const [a, b] = [i % 11, Math.floor(i / 11)];
    out.push(circle(776.5 + a * 5.6 + (b % 2) * 1.6, 1753 + b * 5.9, 1.9, { fill: "none", stroke: "#8b909a", "stroke-opacity": 0.6, "stroke-width": 0.9 }));
  }
}
out.push(ribbon(434, 1716, 104, 158, 12), plug(440, 1700, 92, 30));
{
  const d = box(416, 1850, 140, 66, 31);
  out.push(
    shadow(d, { by: 6, blur: 3, opacity: 0.75 }), shape(d, { fill: "url(#steel)", filter: "url(#thick)" }), brushed(d, 0.3),
    shape(box(428, 1862, 116, 42, 21), { fill: "#050608" }), shape(box(428, 1862, 116, 42, 21), { fill: "none", stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 1.1, transform: "translate(.5 1.3)" }),
    rect(446, 1876, 80, 14, 5, { fill: "#2a2c32" }), rect(446, 1876, 80, 3, 1.5, { fill: "#5b5f68" }),
    Array.from({ length: 12 }, (_, i) => rect(451 + i * 6, 1878.5, 3.2, 9, 0.6, { fill: "url(#goldFlat)" })),
  );
}
onto = "tray";
for (const x of [150, 180, 210, 240, 270, 300]) {
  for (const at of [x, W - x]) out.push(circle(at, 1918, 7.4, { fill: "#050608" }), circle(at + 0.4, 1919.2, 7.4, { fill: "none", stroke: "#fff", "stroke-opacity": 0.32, "stroke-width": 1 }));
}

// Flex connectors, insulating pads and stamped steel retaining bracket.
onto = "board";
{
  const bracket = "M201 1022H355L379 1038H584L607 1022H735C743.7 1022 748 1026.3 748 1035V1098C748 1106 743.7 1110 735 1110H604L586 1095H384L361 1110H201C192.3 1110 188 1105.7 188 1097V1035C188 1026.3 192.3 1022 201 1022Z";
  for (const x of [266, 600]) {
    out.push(ribbon(x, 1000, 76, 158, 9), plug(x - 20, 1003, 116, 27), plug(x - 20, 1095, 116, 30));
  }
  outline("bracket", bracket);
  out.push(
    shadow(bracket, { by: 9, blur: 10, opacity: 0.95 }),
    shape(bracket, { fill: "url(#steel)", filter: "url(#raised)" }), brushed(bracket, 0.52),
    grained(bracket, 0.08, 0.25), screw(212, 1066, 1.05), screw(724, 1066, 1.05),
    code(396, 1050, 3.1, "#454850", 0.85), screw(564, 1066, 0.87),
    ribbon(758, 1018, 34, 98, 3), plug(744, 1097, 62, 24),
  );
  for (const x of [245, 596]) {
    const pad = box(x, 1033, 101, 65, 8);
    out.push(shape(pad, { fill: "url(#plate)", filter: "url(#edge)" }), grained(pad, 0.3, 0.4));
  }
  for (let x = 450; x < 535; x += 16) {
    out.push(rect(x, 1054, 9, 24, 4, { fill: "url(#gold)", filter: "url(#edge)" }));
  }
}

const fasteners = [
  [112, 540], [548, 566], [862, 566], [862, 250], [108, 1082], [W - 108, 1082], [738, 912], [842, 1018], [104, 1706], [W - 104, 1706],
  [132, 1742], [400, 1742], [400, 1860], [132, 1860], [572, 1742], [840, 1742], [840, 1860], [572, 1860], [862, 96], [440, 1690], [532, 1690],
];
for (const [x, y] of fasteners) {
  onto = y > 1710 ? "foot" : x > 100 && x < 872 && y < 1070 && (y > 545 || x > 545) ? "board" : "tray";
  out.push(screw(x, y, 0.94));
}

const page = (width, height, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width * SCALE}" height="${height * SCALE}"><defs>${defs.join("")}</defs>${body}</svg>\n`;
const picture = (svg) => sharp(Buffer.from(svg), { unlimited: true });

/* ------------------------------------------------------------------ the processor's face */

/**
 * Bare silicon, ground to a dull gunmetal, with the shop's logo etched into it by laser: no ink and
 * no colour. The etched parts are only a little darker and rougher, their upper wall lies in
 * shadow and their lower one catches the light.
 */
const DIE = half * 2;
const face = `M0 0H${DIE}V${DIE}H0Z`;
gradient("silicon", [[0, "#8b8e95"], [0.3, "#6f7279"], [0.52, "#7d8087"], [0.78, "#5e6168"], [1, "#6b6e75"]], [0, 0, 1, 1]);
gradient("etched", [[0, "#3a3c42"], [1, "#4a4d54"]], [0, 0, 1, 1]);
noise("dieLight", ".02 .9", 1, 2.2, -1.06, 2, 7);
noise("dieDark", ".016 .8", 0, 2.4, -1.12, 2, 17);
filter(
  "etch",
  // The shadow of the upper wall falls inside the cut
  `<feOffset in="SourceAlpha" dx="5" dy="9" result="moved"/><feGaussianBlur in="moved" stdDeviation="5" result="soft"/>` +
    `<feComposite in="SourceAlpha" in2="soft" operator="out" result="wall"/><feFlood flood-color="#000" flood-opacity=".6"/><feComposite in2="wall" operator="in" result="dark"/>` +
    `<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="dark"/></feMerge>`,
  4,
);
/** The circuit under the surface, only just visible: blocks of memory and cores. */
const blocks = [
  [16, 16, 96, 60], [120, 16, 60, 60], [188, 16, 146, 60], [16, 84, 40, 88], [294, 84, 40, 120], [16, 180, 40, 90], [294, 212, 40, 58], [16, 278, 130, 56], [154, 278, 84, 56], [246, 278, 88, 56], [64, 84, 222, 186],
].map(([x, y, w, h]) => rect((x * DIE) / 350, (y * DIE) / 350, (w * DIE) / 350, (h * DIE) / 350, 2, { fill: "none", stroke: "#fff", "stroke-opacity": 0.075, "stroke-width": 0.8 }));
const [, , logoSize] = LOGO_VIEWBOX.split(" ").map(Number);
const size = DIE * 0.74;
const mark74 = Object.entries(logoPaths).filter(([name]) => !name.startsWith("arc")).map(([, d]) => d).join("");
const logoAt = (dx, dy) => `translate(${n((DIE - size) / 2 + dx)} ${n((DIE - size) / 2 + dy)}) scale(${(size / logoSize).toFixed(5)})`;
radial("dieRoom", [[0, "#fff", 0.2], [0.55, "#fff", 0.02], [1, "#000", 0.24]], { cx: 0.26, cy: 0.16, r: 1.05 });
const die = [
  shape(face, { fill: "url(#silicon)" }),
  shape(face, { filter: "url(#dieLight)", opacity: 0.2 }),
  shape(face, { filter: "url(#dieDark)", opacity: 0.24 }),
  shape(face, { filter: "url(#grainDark)", opacity: 0.16 }),
  ...blocks,
  `<path d="${mark74}" fill-rule="evenodd" transform="${logoAt(0.7, 1.5)}" fill="#fff" fill-opacity=".34"/>`,
  `<path d="${mark74}" fill-rule="evenodd" transform="${logoAt(0, 0)}" fill="url(#etched)" fill-opacity=".9" filter="url(#etch)"/>`,
  circle(21, 21, 3.4, { fill: "#3f4147" }), circle(21.4, 21.9, 3.4, { fill: "none", stroke: "#fff", "stroke-opacity": 0.35, "stroke-width": 0.7 }),
  shape(face, { fill: "url(#dieRoom)" }),
  rect(0.6, 0.6, DIE - 1.2, DIE - 1.2, DIE * 0.13, { fill: "none", stroke: "#fff", "stroke-opacity": 0.22, "stroke-width": 1.2 }),
].join("");

/* ------------------------------------------------------------------ baking */

/** Which part of the grid each picture shows, and its width in pixels: no wider than a screen ever shows it. */
const CROPS = {
  tray: { x: 0, y: 0, w: 972, h: 2000, wide: 480, quality: 74 },
  board: { x: 84, y: 66, w: 804, h: 1100, wide: 1024, quality: 76 },
  cameras: { x: 60, y: 62, w: 472, h: 544, wide: 448, quality: 78 },
  cell: { x: 92, y: 1128, w: 788, h: 568, wide: 640, quality: 78 },
  coil: { x: 244, y: 1174, w: 484, h: 566, wide: 512, quality: 72 },
  foot: { x: 104, y: 1694, w: 764, h: 232, wide: 704, quality: 78 },
};
const at = (file) => path.join(root, file);
await Promise.all([mkdir(at(ART), { recursive: true }), mkdir(path.dirname(at(files.die)), { recursive: true })]);
await Promise.all(
  Object.entries(CROPS).map(async ([name, { x, y, w, h, wide, quality }]) => {
    const drawing = await picture(page(W, H, art[name].flat(9).filter(Boolean).join(""))).png().toBuffer();
    const { data, info } = await sharp(drawing)
      .extract({ left: x * SCALE, top: y * SCALE, width: w * SCALE, height: h * SCALE })
      .resize({ width: wide })
      // Whatever lies round a part is never seen, so it need not be kept: the parts' own edges run out into it.
      .flatten({ background: "#15161a" })
      .webp({ quality, effort: 6, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    await writeFile(at(`${ART}/${name}.webp`), data);
    console.log(`${ART}/${name}.webp  ${info.width}x${info.height}  ${(data.length / 1024).toFixed(0)} KB`);
  }),
);
const boxes = Object.fromEntries(Object.entries(CROPS).map(([name, { x, y, w, h }]) => [name, [x, y, w, h]]));
await writeFile(at(`${ART}/parts.json`), `${JSON.stringify({ unit: MM, crops: boxes, die: [n(cx - half), n(cy - half), n(half * 2)], solids })}\n`);
const faceOfDie = await picture(page(DIE, DIE, die)).webp({ quality: 88, effort: 6 }).toBuffer();
await writeFile(at(files.die), faceOfDie);
console.log(`${files.die}  ${Math.round(DIE * SCALE)} px  ${(faceOfDie.length / 1024).toFixed(0)} KB\nNow run \`npm run sync-assets\`: the 3D phone is built from these.`);

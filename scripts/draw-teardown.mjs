/**
 * Draws the open phone of the hero, seen from behind with its back glass off, as three
 * SVG files that lie on top of each other: the frame, the parts, the metal covers.
 * Run `npm run draw-hero` after changing it. The processor in the middle is left empty:
 * the page puts the navy tile and our logo there (src/content/hero.ts).
 *
 * Drawn on a 972 x 2000 grid, the proportions of raw_GSM/smartphone.glb.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hero as files } from "./assets.config.mjs";
import { hero } from "../src/content/hero.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [W, H] = [972, 2000];

// The same "random" every time, so the drawing only changes when this file does.
let seed = 95;
const random = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const between = (a, b) => a + (b - a) * random();
const pick = (list) => list[Math.floor(random() * list.length)];
const n = (value) => Number(value.toFixed(1));
const attrs = (o) => Object.entries(o).map(([k, v]) => ` ${k}="${typeof v === "number" ? n(v) : v}"`).join("");
const rect = (x, y, width, height, rx, o = {}) => `<rect${attrs({ x, y, width, height, ...(rx && { rx }), ...o })}/>`;
const circle = (cx, cy, r, o = {}) => `<circle${attrs({ cx, cy, r, ...o })}/>`;
const line = (d, o = {}) => `<path${attrs({ d, fill: "none", ...o })}/>`;
const shape = (d, o = {}) => `<path${attrs({ d, ...o })}/>`;
const text = (x, y, size, value, o = {}) =>
  `<text${attrs({ x, y, "font-size": size, ...o })} font-family="ui-monospace,Menlo,Consolas,monospace">${value}</text>`;
const group = (children, o = {}) => `<g${attrs(o)}>${children.join("")}</g>`;

const gradient = (id, stops, [x1, y1, x2, y2] = [0, 0, 0, 1]) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`)
    .join("")}</linearGradient>`;
const radial = (id, stops, extra = "") =>
  `<radialGradient id="${id}"${extra}>${stops
    .map(([at, color, opacity]) => `<stop offset="${at}" stop-color="${color}"${opacity === undefined ? "" : ` stop-opacity="${opacity}"`}/>`)
    .join("")}</radialGradient>`;

const defs = [
  gradient("rim", [[0, "#8d93a8"], [0.05, "#e9ecf3"], [0.12, "#aab0c1"], [0.5, "#c9cedb"], [0.88, "#a4aabc"], [0.95, "#eef1f6"], [1, "#838aa0"]], [0, 0, 1, 0]),
  gradient("rimInner", [[0, "#5d647c"], [0.5, "#8a91a8"], [1, "#5a6179"]], [0, 0, 1, 0]),
  gradient("tray", [[0, "#2a3050"], [0.5, "#1f2542"], [1, "#262c4b"]], [0, 0, 1, 1]),
  gradient("steel", [[0, "#f6f8fb"], [0.35, "#cdd3df"], [0.62, "#a5acbe"], [1, "#dde2eb"]], [0, 0, 1, 1]),
  gradient("steelDark", [[0, "#b9c0cf"], [0.5, "#8b93a8"], [1, "#a9b0c2"]], [0, 0, 1, 1]),
  gradient("can", [[0, "#e6eaf1"], [0.48, "#bcc3d1"], [0.52, "#aeb6c6"], [1, "#d4dae5"]], [0, 0, 0.7, 1]),
  gradient("pcb", [[0, "#22306f"], [0.5, "#1a2458"], [1, "#151d49"]], [0, 0, 1, 1]),
  gradient("pack", [[0, "#3d435e"], [0.42, "#2c314a"], [1, "#20243a"]], [0, 0, 1, 1]),
  gradient("packEdge", [[0, "#6a718c"], [1, "#343a55"]]),
  gradient("copper", [[0, "#f3c49a"], [0.5, "#c9834c"], [1, "#8f4f28"]], [0, 0, 1, 1]),
  gradient("gold", [[0, "#ffe7ad"], [0.5, "#d8ab55"], [1, "#a77a2d"]], [0, 0, 1, 1]),
  gradient("chip", [[0, "#343a52"], [1, "#191d2f"]], [0, 0, 1, 1]),
  gradient("flex", [[0, "#2f3654"], [0.5, "#3f4769"], [1, "#2b3150"]], [0, 0, 1, 0]),
  gradient("cap", [[0, "#8a8f9f"], [0.2, "#d7ba8d"], [0.8, "#c3a271"], [1, "#8a8f9f"]], [0, 0, 1, 0]),
  gradient("res", [[0, "#dfe4ec"], [0.22, "#23283d"], [0.78, "#23283d"], [1, "#dfe4ec"]], [0, 0, 1, 0]),
  radial("lens", [[0, "#5a7ed6"], [0.16, "#22397f"], [0.44, "#0d1430"], [0.75, "#060914"], [1, "#151a30"]]),
  radial("lensRing", [[0.8, "#0a0d1a"], [0.9, "#4d556f"], [0.95, "#1a1f33"], [1, "#0b0e1c"]]),
  radial("glint", [[0, "#ffffff", 0.95], [1, "#9fc6ff", 0]]),
  radial("screw", [[0, "#eef1f6"], [0.62, "#b2b9c9"], [1, "#767e95"]], ' cx="0.36" cy="0.32" r="0.8"'),
  gradient("shine", [[0, "#ffffff", 0.2], [0.45, "#ffffff", 0.03], [1, "#ffffff", 0]], [0, 0, 1, 1]),
  `<g id="s"><circle r="13" fill="#10142a" opacity=".42" cy="2.5"/><circle r="12" fill="url(#screw)"/><circle r="7.6" fill="#7b839a"/><path d="M0-6.4 1.9-2 6.1-2 2.9 .9 4 5.2 0 2.8-4 5.2-2.9 .9-6.1-2-1.9-2z" fill="#2b3048"/></g>`,
  `<g id="c"><rect x="-9" y="-5" width="18" height="10" rx="1.4" fill="url(#cap)"/></g>`,
  `<g id="d"><rect x="-6.5" y="-3.8" width="13" height="7.6" rx="1" fill="url(#cap)"/></g>`,
  `<g id="r"><rect x="-8" y="-4.4" width="16" height="8.8" rx="1" fill="url(#res)"/></g>`,
  `<g id="q"><rect x="-13" y="-13" width="26" height="26" rx="3.4" fill="#8f97ab"/><rect x="-9.6" y="-9.6" width="19.2" height="19.2" rx="4.6" fill="#3a4059"/></g>`,
];

const svg = (children) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${neededBy(children)}</defs>${children.join("")}</svg>\n`;
/** Only the definitions a layer really refers to, including the ones they refer to themselves. */
function neededBy(children) {
  const needed = new Set();
  const scan = (source) => {
    for (const [, id] of source.matchAll(/(?:url\(#|href="#)([\w]+)/g)) {
      if (needed.has(id)) continue;
      needed.add(id);
      const own = defs.find((one) => one.includes(`id="${id}"`));
      if (own) scan(own);
    }
  };
  scan(children.join(""));
  return defs.filter((one) => needed.has(one.match(/id="(\w+)"/)[1])).join("");
}
const place = (id, x, y, turn = 0) => `<use href="#${id}" x="0" y="0" transform="translate(${n(x)} ${n(y)})${turn ? ` rotate(${turn})` : ""}"/>`;
const screw = (x, y) => place("s", x, y, Math.floor(between(0, 72)));

/* ---------------------------------------------------------------- the frame */

const R = 165;
const chassis = [
  rect(0, 0, W, H, R, { fill: "url(#rim)" }),
  rect(2.5, 2.5, W - 5, H - 5, R - 2, { fill: "none", stroke: "#fff", "stroke-opacity": 0.55, "stroke-width": 2 }),
  // Antenna breaks
  ...[[0, 236], [W - 19, 236], [0, H - 250], [W - 19, H - 250]].map(([x, y]) => rect(x, y, 19, 12, 0, { fill: "#6d758d", opacity: 0.75 })),
  ...[[186, 0], [W - 198, 0], [186, H - 19], [W - 198, H - 19]].map(([x, y]) => rect(x, y, 12, 19, 0, { fill: "#6d758d", opacity: 0.75 })),
  rect(18, 18, W - 36, H - 36, R - 17, { fill: "#4a516b" }),
  rect(21, 21, W - 42, H - 42, R - 20, { fill: "url(#rimInner)" }),
  // The black seal around the opening
  rect(29, 29, W - 58, H - 58, R - 28, { fill: "#10142a" }),
  rect(35, 35, W - 70, H - 70, R - 34, { fill: "none", stroke: "#38405f", "stroke-width": 1.5 }),
  rect(43, 43, W - 86, H - 86, R - 42, { fill: "url(#tray)" }),
  rect(43, 43, W - 86, H - 86, R - 42, { fill: "none", stroke: "#0c1024", "stroke-width": 4 }),
];
// Milled ribs and pockets of the tray, seen in the gaps between the parts
for (let y = 130; y < 1900; y += 46) {
  chassis.push(rect(51, y, 17, 26, 5, { fill: "#141933" }), rect(W - 68, y, 17, 26, 5, { fill: "#141933" }));
}
for (let x = 190; x < 800; x += 52) {
  chassis.push(rect(x, 52, 30, 14, 5, { fill: "#141933" }), rect(x, H - 66, 30, 14, 5, { fill: "#141933" }));
}
// Clips the back glass locks into
for (const y of [330, 700, 1090, 1480]) {
  chassis.push(rect(35, y, 13, 64, 4, { fill: "url(#steelDark)" }), rect(W - 48, y, 13, 64, 4, { fill: "url(#steelDark)" }));
}
for (const [x, y] of [[104, 560], [W - 104, 560], [104, 1068], [W - 104, 1068], [104, 1706], [W - 104, 1706]]) {
  chassis.push(circle(x, y, 20, { fill: "url(#steelDark)" }), circle(x, y, 13, { fill: "#1b2040" }));
}

/* ---------------------------------------------------------------- the parts */

const parts = [];
const shadow = (x, y, w, h, r, by = 8, opacity = 0.42) => rect(x + 1, y + by, w, h, r, { fill: "#080b1c", opacity });
const chipBox = {
  x: hero.chip.x * W - (hero.chip.size * W) / 2,
  y: hero.chip.y * H - (hero.chip.size * W) / 2,
  s: hero.chip.size * W,
};
const [cx, cy] = [chipBox.x + chipBox.s / 2, chipBox.y + chipBox.s / 2];

// Main board: a wide block around the processor with an arm up beside the cameras
const board = "M612 96H838A34 34 0 0 1 872 130V1010A30 30 0 0 1 842 1040H130A30 30 0 0 1 100 1010V588A26 26 0 0 1 126 562H552A34 34 0 0 0 586 528V122A26 26 0 0 1 612 96Z";
parts.push(
  shape(board, { fill: "#080b1c", opacity: 0.45, transform: "translate(1 9)" }),
  shape(board, { fill: "url(#pcb)", stroke: "#3b4b98", "stroke-width": 2.5 }),
);

// Copper: buses that leave the processor in parallel and turn at 45 degrees
const traces = [];
const vias = [];
const bus = (count, gap, start) => {
  for (let i = 0; i < count; i++) {
    const { d, end } = start(i * gap);
    traces.push(d);
    vias.push(end);
  }
};
const half = chipBox.s / 2;
bus(13, 9, (o) => ({ d: `M${n(cx - 54 + o)} ${n(cy - half)}V${n(612 + o * 0.6)}L${n(cx - 54 + o + 50)} ${n(562 + o * 0.6 + 6)}`, end: [cx - 4 + o, 568 + o * 0.6] }));
bus(15, 8, (o) => ({ d: `M${n(cx + half)} ${n(cy - 128 + o)}H${n(738 + o * 0.5)}L${n(778 + o * 0.5)} ${n(cy - 168 + o)}V${n(600 - o)}`, end: [778 + o * 0.5, 600 - o] }));
bus(12, 9, (o) => ({ d: `M${n(cx + half)} ${n(cy + 30 + o)}H${n(720 + o)}L${n(764 + o)} ${n(cy + 74 + o)}H${n(858 - (o % 27))}`, end: [858 - (o % 27), cy + 74 + o] }));
bus(14, 8.5, (o) => ({ d: `M${n(cx - half)} ${n(cy - 110 + o)}H${n(246 - o * 0.5)}L${n(206 - o * 0.5)} ${n(cy - 150 + o)}H${n(118 + (o % 34))}`, end: [118 + (o % 34), cy - 150 + o] }));
bus(12, 9, (o) => ({ d: `M${n(cx - half)} ${n(cy + 44 + o)}H${n(236 - o)}L${n(196 - o * 0.6)} ${n(cy + 84 + o)}V${n(1024 - (o % 30))}`, end: [196 - o * 0.6, 1024 - (o % 30)] }));
bus(17, 9, (o) => ({ d: `M${n(cx - 76 + o)} ${n(cy + half)}V${n(1004 + (o % 27))}`, end: [cx - 76 + o, 1004 + (o % 27)] }));
bus(9, 9, (o) => ({ d: `M${n(700 + o)} 548V${n(420 + o)}L${n(726 + o)} ${n(394 + o)}V${n(142 + o)}`, end: [726 + o, 142 + o] }));
parts.push(
  line(traces.join(""), { stroke: "#5f7be0", "stroke-width": 2.2, "stroke-opacity": 0.42, "stroke-linejoin": "round" }),
  group(vias.map(([x, y]) => circle(x, y, 3.1)), { fill: "url(#gold)" }),
);
for (let i = 0; i < 170; i++) {
  const [x, y] = random() < 0.68 ? [between(112, 860), between(574, 1030)] : [between(598, 860), between(108, 560)];
  parts.push(circle(x, y, 1.7, { fill: "#8fa4ee", opacity: 0.4 }));
}

// Everything soldered on: nothing may overlap, so each part books its place first
const taken = [[chipBox.x - 24, chipBox.y - 24, chipBox.s + 48, chipBox.s + 48]];
const free = (x, y, w, h, gap = 4) => taken.every(([a, b, c, d]) => x + w + gap < a || x > a + c + gap || y + h + gap < b || y > b + d + gap);
const book = (x, y, w, h) => taken.push([x, y, w, h]);
const inBoard = (x, y, w, h) =>
  (x > 110 && x + w < 862 && y > 572 && y + h < 1030) || (x > 598 && x + w < 862 && y > 106 && y + h < 640);

const packages = [
  [612, 118, 116, 92, "PM-9512"], [748, 118, 100, 62, "RF 700"], [612, 226, 74, 74, "U14"], [702, 226, 146, 104, "NAND"],
  [612, 316, 74, 52, "Q2"], [612, 384, 108, 108, "MODEM"], [738, 350, 110, 74, "WTR"], [738, 440, 54, 54, "U9"], [806, 440, 44, 84, "PA"],
  [122, 584, 92, 66, "TRISTAR"], [230, 584, 58, 58, "U2"], [122, 668, 60, 92, "AUDIO"], [122, 906, 74, 104, "BB"], [726, 900, 118, 110, "PMIC"],
  [726, 580, 60, 46, "NFC"], [800, 640, 48, 104, "UWB"], [206, 956, 62, 56, "U21"], [122, 780, 50, 50, "Y1"], [744, 772, 76, 50, "TOUCH"],
];
const chips = [];
for (const [x, y, w, h, name] of packages) {
  book(x, y, w, h);
  chips.push(shadow(x, y, w, h, 5, 5, 0.5), rect(x, y, w, h, 5, { fill: "url(#chip)" }));
  chips.push(rect(x + 1, y + 1, w - 2, h - 2, 4, { fill: "none", stroke: "#59617f", "stroke-width": 1.2 }), circle(x + 10, y + 10, 2.8, { fill: "#7e88a8" }));
  chips.push(text(x + w / 2, y + h / 2 + 4, Math.min(15, w / (name.length * 0.72)), name, { fill: "#8a94b5", "text-anchor": "middle", "letter-spacing": 0.6 }));
  // Solder along the two long sides
  for (let i = x + 7; i < x + w - 6; i += 9) chips.push(rect(i, y - 4, 4.4, 5, 0, { fill: "#c9d0dd" }), rect(i, y + h - 1, 4.4, 5, 0, { fill: "#c9d0dd" }));
}
parts.push(...chips);

const scatter = (id, w, h, count, gap) => {
  for (let i = 0, tries = 0; i < count && tries < 6000; tries++) {
    const across = random() < 0.5;
    const [a, b] = across ? [w, h] : [h, w];
    const upper = random() < 0.34;
    const x = Math.round(between(upper ? 600 : 112, 860) / 5) * 5;
    const y = Math.round(between(upper ? 108 : 574, upper ? 560 : 1028) / 5) * 5;
    if (!inBoard(x, y, a, b) || !free(x, y, a, b, gap)) continue;
    book(x, y, a, b);
    parts.push(place(id, x + a / 2, y + b / 2, across ? 0 : 90));
    i++;
  }
};
scatter("q", 26, 26, 22, 5);
scatter("c", 18, 10, 120, 4);
scatter("r", 16, 9, 90, 3);
scatter("d", 13, 8, 230, 2);

// Decoupling capacitors in two rows around the processor, as on the real board
for (const ring of [15, 31]) {
  for (let i = -half + 8; i <= half - 6; i += ring === 15 ? 15 : 19) {
    parts.push(place("d", cx + i, cy - half - ring, 90), place("d", cx + i, cy + half + ring, 90));
    parts.push(place("d", cx - half - ring, cy + i), place("d", cx + half + ring, cy + i));
  }
}

// Cameras: three modules in a triangle, seen through their glass
const camera = (x, y, r) => {
  const s = r * 1.09;
  parts.push(
    shadow(x - s, y - s, s * 2, s * 2, 34, 10, 0.55),
    rect(x - s, y - s, s * 2, s * 2, 34, { fill: "url(#steelDark)" }),
    rect(x - s + 5, y - s + 5, s * 2 - 10, s * 2 - 10, 30, { fill: "none", stroke: "#eef1f6", "stroke-opacity": 0.55, "stroke-width": 1.6 }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => circle(x + a * (s - 19), y + b * (s - 19), 7, { fill: "#5e667f" })),
    circle(x, y, r * 0.97, { fill: "url(#steel)" }),
    circle(x, y, r * 0.9, { fill: "#0a0d1b" }),
    circle(x, y, r * 0.84, { fill: "url(#lensRing)" }),
    circle(x, y, r * 0.67, { fill: "#05070f", stroke: "#39415e", "stroke-width": 2 }),
    circle(x, y, r * 0.56, { fill: "url(#lens)" }),
    circle(x, y, r * 0.4, { fill: "none", stroke: "#6f8fe6", "stroke-opacity": 0.38, "stroke-width": 1.5 }),
    circle(x, y, r * 0.24, { fill: "#040612", stroke: "#2d3a74", "stroke-width": 1.5 }),
    shape(`M${n(x - r * 0.5)} ${n(y - r * 0.16)}A${n(r * 0.53)} ${n(r * 0.53)} 0 0 1 ${n(x + r * 0.06)} ${n(y - r * 0.52)}A${n(r * 0.7)} ${n(r * 0.7)} 0 0 0 ${n(x - r * 0.5)} ${n(y - r * 0.16)}Z`, { fill: "#b9d3ff", opacity: 0.5 }),
    circle(x + r * 0.2, y + r * 0.24, r * 0.11, { fill: "url(#glint)", opacity: 0.75 }),
  );
};
camera(206, 204, 104);
camera(206, 438, 104);
camera(436, 321, 104);
// Flash, sensor and microphone beside them
parts.push(
  circle(497, 134, 29, { fill: "url(#steel)" }), circle(497, 134, 22, { fill: "#fff4cf" }), circle(497, 134, 13, { fill: "#ffe08a" }),
  line("M484 134h26M497 121v26", { stroke: "#d9b659", "stroke-width": 1.6 }),
  circle(497, 505, 27, { fill: "#0b0e1d", stroke: "#4c5572", "stroke-width": 3 }), circle(497, 505, 13, { fill: "#251c3c" }), circle(493, 501, 4, { fill: "#8d78c9", opacity: 0.8 }),
  circle(412, 134, 6, { fill: "#0b0e1d", stroke: "#4c5572", "stroke-width": 2 }),
);
// Ribbons from the cameras to the board
for (const [x, y] of [[336, 520], [396, 520]]) {
  parts.push(rect(x, y - 88, 44, 116, 7, { fill: "url(#flex)", stroke: "#56608a", "stroke-width": 1.2 }));
  for (let i = 6; i < 40; i += 5.5) parts.push(line(`M${n(x + i)} ${y - 84}v106`, { stroke: "#d8ab55", "stroke-opacity": 0.32, "stroke-width": 1.3 }));
}

// Battery with its charging coil and magnets
const cell = { x: 100, y: 1078, w: 772, h: 612 };
parts.push(
  shadow(cell.x, cell.y, cell.w, cell.h, 30, 9, 0.5),
  rect(cell.x, cell.y, cell.w, cell.h, 30, { fill: "url(#packEdge)" }),
  rect(cell.x + 5, cell.y + 5, cell.w - 10, cell.h - 10, 26, { fill: "url(#pack)" }),
  rect(cell.x + 5, cell.y + 5, cell.w - 10, cell.h - 10, 26, { fill: "url(#shine)" }),
  text(134, 1128, 21, "Li-Ion", { fill: "#aab2cd", "font-weight": 600 }),
  text(134, 1154, 13, "POLYMER BATTERY PACK", { fill: "#7a83a3", "letter-spacing": 1 }),
  text(838, 1128, 21, "+", { fill: "#aab2cd", "text-anchor": "end" }),
  text(134, 1664, 13, "PG-95 1998", { fill: "#7a83a3", "letter-spacing": 1.4 }),
);
let bar = 716;
while (bar < 832) {
  const width = pick([1.6, 2.6, 4.2]);
  parts.push(rect(bar, 1634, width, 32, 0, { fill: "#98a1be" }));
  bar += width + pick([2.2, 3.4, 5]);
}
const coil = { x: 486, y: 1384 };
const ringPath = (r) => `M${n(coil.x - r)} ${coil.y}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
parts.push(
  circle(coil.x, coil.y + 5, 262, { fill: "#080b1c", opacity: 0.38 }),
  circle(coil.x, coil.y, 258, { fill: "#262b45", stroke: "#4b5475", "stroke-width": 2 }),
);
for (let i = 0; i < 36; i++) {
  if (i === 18 || i === 17) continue;
  const a = ((i * 10 + 1.4 - 90) * Math.PI) / 180;
  const b = ((i * 10 + 8.6 - 90) * Math.PI) / 180;
  const p = (angle, r) => `${n(coil.x + Math.cos(angle) * r)} ${n(coil.y + Math.sin(angle) * r)}`;
  parts.push(shape(`M${p(a, 252)}A252 252 0 0 1 ${p(b, 252)}L${p(b, 224)}A224 224 0 0 0 ${p(a, 224)}Z`, { fill: i % 2 ? "url(#steel)" : "url(#steelDark)" }));
}
parts.push(circle(coil.x, coil.y, 212, { fill: "#1a1e34" }));
for (let r = 206; r > 92; r -= 7.6) {
  parts.push(line(ringPath(r), { stroke: "url(#copper)", "stroke-width": 5.8 }));
  parts.push(line(ringPath(r + 1.4), { stroke: "#ffe3c6", "stroke-opacity": 0.34, "stroke-width": 1.1 }));
}
parts.push(
  circle(coil.x, coil.y, 86, { fill: "#20253d", stroke: "#4b5475", "stroke-width": 1.6 }),
  circle(coil.x, coil.y, 60, { fill: "none", stroke: "#39415f", "stroke-width": 1.4, "stroke-dasharray": "3 6" }),
  rect(coil.x - 24, coil.y - 24, 48, 48, 9, { fill: "url(#chip)", stroke: "#59617f", "stroke-width": 1.2 }),
  // The coil's two ends
  rect(coil.x - 20, coil.y + 200, 40, 128, 6, { fill: "url(#flex)", stroke: "#56608a", "stroke-width": 1.2 }),
  line(`M${coil.x - 9} ${coil.y + 196}v124M${coil.x + 9} ${coil.y + 196}v124`, { stroke: "url(#copper)", "stroke-width": 5 }),
);

// Bottom row: vibration motor, charging port, speaker
parts.push(
  shadow(116, 1722, 300, 152, 22, 8), rect(116, 1722, 300, 152, 22, { fill: "url(#steel)" }),
  rect(130, 1736, 272, 124, 13, { fill: "none", stroke: "#8a92a8", "stroke-width": 1.8 }),
  rect(150, 1758, 156, 80, 8, { fill: "url(#steelDark)" }), rect(320, 1758, 62, 80, 8, { fill: "url(#copper)" }),
  ...Array.from({ length: 11 }, (_, i) => line(`M${325 + i * 5.2} 1760v76`, { stroke: "#7c421f", "stroke-opacity": 0.55, "stroke-width": 1.2 })),
  text(228, 1804, 17, "HAPTIC", { fill: "#5a627c", "text-anchor": "middle", "letter-spacing": 2 }),
  shadow(560, 1722, 296, 152, 22, 8), rect(560, 1722, 296, 152, 22, { fill: "url(#chip)" }),
  rect(566, 1728, 284, 140, 18, { fill: "none", stroke: "#555e7c", "stroke-width": 1.4 }),
  rect(596, 1756, 150, 84, 26, { fill: "#2b3049", stroke: "#626b8a", "stroke-width": 1.6 }),
  rect(612, 1772, 118, 52, 18, { fill: "#3b415c" }),
);
for (let i = 0; i < 24; i++) parts.push(circle(772 + (i % 4) * 18, 1760 + Math.floor(i / 4) * 15, 4.2, { fill: "#0b0e1d" }));
parts.push(
  rect(436, 1712, 104, 176, 10, { fill: "url(#flex)", stroke: "#56608a", "stroke-width": 1.4 }),
  ...Array.from({ length: 13 }, (_, i) => line(`M${446 + i * 7} 1716v${96 + (i % 3) * 7}`, { stroke: "#d8ab55", "stroke-opacity": 0.4, "stroke-width": 1.7 })),
  rect(424, 1852, 128, 58, 27, { fill: "url(#steel)" }), rect(434, 1862, 108, 38, 19, { fill: "#0d1122" }), rect(452, 1875, 72, 12, 5, { fill: "#495274" }),
  ...Array.from({ length: 12 }, (_, i) => rect(455 + i * 5.7, 1876.5, 3, 9, 0, { fill: "url(#gold)" })),
);
for (const x of [150, 178, 206, 234, 262, 290]) parts.push(circle(x, 1908, 6.6, { fill: "#0b0e1d" }), circle(W - x, 1908, 6.6, { fill: "#0b0e1d" }));

/* ------------------------------------------------- metal covers and fasteners */

const shields = [];
const cover = (d, extra = []) => {
  shields.push(shape(d, { fill: "#080b1c", opacity: 0.42, transform: "translate(1 7)" }), shape(d, { fill: "url(#can)", stroke: "#f4f6fa", "stroke-width": 1.4 }));
  shields.push(...extra);
};
const box = (x, y, w, h, r) => `M${x + r} ${y}h${w - r * 2}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r * 2)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - r * 2)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const dots = (x, y, columns, rows, gap, r = 2.6) =>
  Array.from({ length: columns * rows }, (_, i) => circle(x + (i % columns) * gap, y + Math.floor(i / columns) * gap, r, { fill: "#868ea3" }));

// Connector cover under the processor, where the battery and display plug in
cover(box(246, 1000, 480, 92, 16), [
  rect(262, 1014, 210, 64, 9, { fill: "none", stroke: "#9aa2b5", "stroke-width": 1.4 }),
  rect(500, 1014, 210, 64, 9, { fill: "none", stroke: "#9aa2b5", "stroke-width": 1.4 }),
  text(367, 1051, 15, "BATT", { fill: "#6c748b", "text-anchor": "middle", "letter-spacing": 3 }),
  text(605, 1051, 15, "DISPLAY", { fill: "#6c748b", "text-anchor": "middle", "letter-spacing": 3 }),
]);
// A can with cooling holes at the top right of the board
cover(box(700, 224, 152, 110, 11), [...dots(722, 248, 8, 4, 15), text(776, 322, 11, "95-A", { fill: "#6c748b", "text-anchor": "middle", "letter-spacing": 2 })]);
cover(box(724, 896, 124, 118, 11), dots(743, 917, 7, 6, 14.6));
// The bracket that holds the three cameras together
cover("M318 96H470A20 20 0 0 1 456 112L352 206A14 14 0 0 1 328 196V106A10 10 0 0 1 318 96Z", []);
cover("M328 446A14 14 0 0 1 352 436L452 530A10 10 0 0 1 446 548H330A12 12 0 0 1 318 536Z", []);
// Antenna strips on both sides of the battery
for (const x of [66, W - 92]) {
  shields.push(rect(x, 1130, 26, 430, 7, { fill: "url(#flex)", stroke: "#56608a", "stroke-width": 1.1 }));
  shields.push(line(`M${x + 9} 1140v410M${x + 17} 1140v410`, { stroke: "#d8ab55", "stroke-opacity": 0.5, "stroke-width": 1.6 }));
  for (const y of [1150, 1340, 1536]) shields.push(rect(x + 4, y, 18, 12, 2.4, { fill: "url(#gold)" }));
}
const fasteners = [
  [262, 1046], [486, 1046], [710, 1046], [714, 238], [838, 238], [838, 320], [738, 1000], [834, 910], [334, 112], [334, 532], [860, 86], [112, 572],
  [100, 324], [860, 560], [134, 1740], [398, 1740], [398, 1856], [134, 1856], [578, 1740], [838, 1740], [838, 1856], [578, 1856], [104, 1068], [W - 104, 1068], [104, 1706], [W - 104, 1706],
];
shields.push(...fasteners.map(([x, y]) => screw(x, y)));

const layers = [chassis, parts, shields];
await mkdir(path.join(root, path.dirname(files.layers[0])), { recursive: true });
for (const [i, file] of files.layers.entries()) {
  const drawing = svg(layers[i]);
  await writeFile(path.join(root, file), drawing);
  console.log(`${file}  ${(drawing.length / 1024).toFixed(0)} KB`);
}

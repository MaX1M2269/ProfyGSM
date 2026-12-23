/**
 * Compares the vector logo with raw_GSM/Logo.png.
 * Usage: node scripts/check-logo.mjs [folder for a visual overlay]
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { LOGO_COLORS, LOGO_VIEWBOX, logoPaths as p } from "../src/components/brand/logo-paths.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIZE = 1667;
const { yellow, blue } = LOGO_COLORS;
const svg = (y = yellow, b = blue) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" width="${SIZE}" height="${SIZE}" fill-rule="evenodd">
  <path fill="${y}" d="${p.ringYellow}"/><path fill="${b}" d="${p.ringBlue}"/><path fill="${y}" d="${p.monogram}"/>
  <path fill="${b}" d="${p.wordProfy}"/><path fill="${y}" d="${p.wordGsm}"/></svg>`);

const flat = async (input) => sharp(input).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer();
const [a, b] = await Promise.all([flat(path.join(root, "raw_GSM/Logo.png")), flat(svg())]);

// 1 = yellow, 2 = blue, 0 = background
const classify = (d, i) => {
  const [r, g, bl] = [d[i], d[i + 1], d[i + 2]];
  if (Math.min(r, g, bl) > 190) return 0;
  return bl > r ? 2 : 1;
};
const n = { 1: [0, 0], 2: [0, 0] };
let different = 0;
for (let i = 0; i < a.length; i += 3) {
  const x = classify(a, i);
  const y = classify(b, i);
  if (x !== y) different++;
  for (const c of [1, 2]) {
    if (x === c || y === c) n[c][1]++;
    if (x === c && y === c) n[c][0]++;
  }
}
const iou = (c) => n[c][0] / n[c][1];
console.log(`yellow overlap ${(iou(1) * 100).toFixed(2)}%`);
console.log(`blue overlap   ${(iou(2) * 100).toFixed(2)}%`);
console.log(`pixels that differ ${((different / (SIZE * SIZE)) * 100).toFixed(3)}%`);

const dir = process.argv[2];
if (dir) {
  const S = 640;
  const cell = (buf) => sharp(buf).resize(S, S).png().toBuffer();
  const white = { create: { width: SIZE, height: SIZE, channels: 3, background: "#fff" } };
  const original = await sharp(path.join(root, "raw_GSM/Logo.png")).flatten({ background: "#fff" }).png().toBuffer();
  const vector = await sharp(white).composite([{ input: svg() }]).png().toBuffer();
  const diff = Buffer.alloc(a.length, 255);
  for (let i = 0; i < a.length; i += 3) {
    const [x, y] = [classify(a, i), classify(b, i)];
    const c = x !== y ? [230, 0, 60] : x ? [205, 212, 222] : [255, 255, 255];
    diff.set(c, i);
  }
  const diffPng = await sharp(diff, { raw: { width: SIZE, height: SIZE, channels: 3 } }).png().toBuffer();
  const file = path.join(dir, "logo-overlay.png");
  await sharp({ create: { width: S * 3 + 160, height: S + 80, channels: 3, background: "#fff" } })
    .composite([
      { input: await cell(original), left: 40, top: 40 },
      { input: await cell(vector), left: S + 80, top: 40 },
      { input: await cell(diffPng), left: S * 2 + 120, top: 40 },
    ])
    .png()
    .toFile(file);
  console.log(`overlay: ${file}`);
}
if (iou(1) < 0.975 || iou(2) < 0.975) process.exitCode = 1;

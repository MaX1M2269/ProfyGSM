/**
 * Reads raw_GSM (never writes to it) and produces web masters.
 * next/image derives the AVIF/WebP sizes from these.
 * Finished files are skipped; pass --force to rebuild them all.
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { OUT_DIR, RAW_DIR, photos, terminal } from "./assets.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const raw = (f) => path.join(root, RAW_DIR, f);
const out = (f) => path.join(root, OUT_DIR, f);
/** True when the output is newer than its source and than the settings. */
const settled = async (source, output) => {
  if (process.argv.includes("--force")) return false;
  const time = (f) => stat(f).then((s) => s.mtimeMs, () => 0);
  const [from, to, config] = await Promise.all([
    time(raw(source)),
    time(out(output)),
    time(path.join(root, "scripts/assets.config.mjs")),
  ]);
  return to > from && to > config;
};
const kb = async (f) => `${Math.round((await stat(f)).size / 1024)} KB`;

await mkdir(path.join(root, OUT_DIR), { recursive: true });

await Promise.all([
  ...photos.map(async ({ source, output, width, crop }) => {
    if (await settled(source, output)) return;
    // rotate() applies EXIF orientation; metadata (camera, GPS) is dropped by default.
    const upright = sharp(raw(source)).rotate();
    const info = await (crop ? upright.extract(crop) : upright)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(out(output));
    console.log(`${source} -> ${output}  ${info.width}x${info.height}  ${await kb(out(output))}`);
  }),
  settled(terminal.source, terminal.output).then(async (done) => {
    if (done) return;
    await Promise.all([
      sharp(raw(terminal.source), { animated: true }).webp({ quality: 80, effort: 6 }).toFile(out(terminal.output)),
      sharp(raw(terminal.source), { pages: 1 }).webp({ quality: 90 }).toFile(out(terminal.poster)),
    ]);
    console.log(`${terminal.source} -> ${terminal.output}, ${terminal.poster}  ${await kb(out(terminal.output))}`);
  }),
]);
console.log("Assets are up to date.");

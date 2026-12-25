/**
 * npm run sync-assets
 *
 * One command for everything that comes from the originals, which are only ever read:
 *   photos   raw_GSM and raw_site -> src/assets/shop, listed in assets.config.mjs
 *   film     raw_GSM/*.mp4 -> public/videos and its poster, see sync-clips.mjs
 *   models   raw_GSM/*.glb -> public/models and the hero's pictures, see sync-models.mjs
 *   terminal raw_GSM/payment-terminal.glb -> public/images/startpay, see sync-turntable.mjs
 * Run it again after replacing any file. Finished photos are skipped; --force redoes them.
 */
import { mkdir, readdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { OUT_DIR, photos } from "./assets.config.mjs";
import { syncClips } from "./sync-clips.mjs";
import { syncModels } from "./sync-models.mjs";
import { syncTurntable } from "./sync-turntable.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const time = (f) => stat(f).then((s) => s.mtimeMs, () => 0);

await mkdir(at(OUT_DIR), { recursive: true });
const config = await time(at("scripts/assets.config.mjs"));

await Promise.all(
  photos.map(async ({ source, output, soft, width, crop, jpeg }) => {
    const file = at(OUT_DIR, output);
    const [from, to] = await Promise.all([time(at(source)), time(file)]);
    if (!process.argv.includes("--force") && to > from && to > config) return;
    // rotate() applies EXIF orientation; metadata (camera, GPS) is dropped by default.
    const upright = sharp(at(source)).rotate();
    const info = await (crop ? upright.extract(crop) : upright)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true, ...jpeg })
      .toFile(file);
    if (soft) await sharp(file).resize({ width: 480 }).blur(13).jpeg({ quality: 72, mozjpeg: true }).toFile(at(OUT_DIR, soft));
    console.log(`${source} -> ${output}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
  }),
);
// Photos taken off the list leave the project too: this folder only holds copies.
const listed = new Set(photos.flatMap(({ output, soft }) => [output, soft]));
for (const file of await readdir(at(OUT_DIR))) {
  if (/\.jpg$/.test(file) && !listed.has(file)) {
    await rm(at(OUT_DIR, file));
    console.log(`removed ${file}, no longer used`);
  }
}

await syncClips();
await syncModels();
await syncTurntable();
console.log("Assets are up to date.");

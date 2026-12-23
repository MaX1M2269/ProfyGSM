/**
 * Reads the originals (never writes to them) and produces web masters.
 * next/image derives the AVIF/WebP sizes from these.
 * Finished files are skipped; pass --force to rebuild them all.
 */
import { mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { OUT_DIR, photos } from "./assets.config.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const time = (f) => stat(f).then((s) => s.mtimeMs, () => 0);

await mkdir(at(OUT_DIR), { recursive: true });
const config = await time(at("scripts/assets.config.mjs"));

await Promise.all(
  photos.map(async ({ source, output, width, crop }) => {
    const file = at(OUT_DIR, output);
    const [from, to] = await Promise.all([time(at(source)), time(file)]);
    if (!process.argv.includes("--force") && to > from && to > config) return;
    // rotate() applies EXIF orientation; metadata (camera, GPS) is dropped by default.
    const upright = sharp(at(source)).rotate();
    const info = await (crop ? upright.extract(crop) : upright)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(file);
    console.log(`${source} -> ${output}  ${info.width}x${info.height}  ${Math.round(info.size / 1024)} KB`);
  }),
);
console.log("Assets are up to date.");

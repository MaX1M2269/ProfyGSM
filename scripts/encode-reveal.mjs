/** Run with node scripts/encode-reveal.mjs /path/to/frames after scripts/models/reveal.py. */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const folder = process.argv[2];
if (!folder) throw new Error("Supply the Blender output directory");
const out = "public/images/reveal";
await mkdir(out, { recursive: true });

const first = Number(process.argv[3] ?? 0);
const last = Number(process.argv[4] ?? 192);
for (let frame = first; frame <= last; frame++) {
  const name = String(frame).padStart(3, "0");
  const source = sharp(path.join(folder, name + ".png"));
  // Bring the studio white point to paper white, including the slight tint from the softboxes.
  const photo = source.removeAlpha().linear([1.025, 1.025, 1.025], [-1, -1, -1]);
  const key = frame % 24 === 0;
  await Promise.all([false, true].map(async (small) => {
    const image = photo.clone();
    if (small) image.resize(key ? 1200 : 900);
    await image.webp({ quality: key ? 92 : 82, effort: 5 }).toFile(path.join(out, name + (small ? "-s" : "") + ".webp"));
  }));
}

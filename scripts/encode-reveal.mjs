/**
 * Run with node scripts/encode-reveal.mjs /path/to/renders after scripts/models/reveal.py.
 *
 * Encodes every render in that folder, 000.png to 192.png and case-1.png to case-4.png, in two sizes, then
 * writes the version all their addresses carry. A folder with only the cases replaces only the cases.
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public/images/reveal");
const RECORD = path.join(root, "src/content/reveal.generated.ts");

/** One hash over all the pictures, so a new render is a new address and an old copy is never shown. */
export async function revealVersion() {
  const sum = createHash("sha256");
  for (const file of (await readdir(OUT)).filter((name) => name.endsWith(".webp")).sort()) sum.update(file).update(await readFile(path.join(OUT, file)));
  return sum.digest("hex").slice(0, 8);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2];
  if (!folder) throw new Error("Supply the Blender output directory");
  await mkdir(OUT, { recursive: true });
  const renders = (await readdir(folder)).map((file) => file.match(/^(\d{3}|case-\d)\.png$/)?.[1]).filter(Boolean).sort();
  for (const name of renders) {
    const source = sharp(path.join(folder, name + ".png"));
    // Bring the studio white point to paper white, including the slight tint from the softboxes.
    const photo = source.removeAlpha().linear([1.025, 1.025, 1.025], [-1, -1, -1]);
    const key = name.startsWith("case") || Number(name) % 24 === 0;
    await Promise.all([false, true].map(async (small) => {
      const image = photo.clone();
      if (small) image.resize(key ? 1200 : 900);
      await image.webp({ quality: key ? 90 : 82, effort: 5 }).toFile(path.join(OUT, name + (small ? "-s" : "") + ".webp"));
    }));
  }
  const version = await revealVersion();
  await writeFile(RECORD, `/** Written by scripts/encode-reveal.mjs. Changes whenever a picture in public/images/reveal does. */\nexport const revealVersion = "${version}";\n`);
  console.log(`${renders.length} renders encoded, version ${version}`);
}

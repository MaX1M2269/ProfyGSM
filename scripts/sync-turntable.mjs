/**
 * raw_GSM/payment-terminal.glb -> public/images/startpay/*.webp, plus src/content/turntable.generated.ts.
 *
 * Part of `npm run sync-assets`. scripts/models/kiosk.py photographs the StartPay terminal from all round and
 * works out how the live display has to be bent to lie on each picture. That takes about a minute, and only
 * happens when the original or a script has changed: built.json says what the pictures were made from.
 */
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { MODEL_RECORD, turntable } from "./assets.config.mjs";
import { checksum, findModels, inBlender, readRecord, recipeOf, record } from "./sync-models.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
export const TURNTABLE = "src/content/turntable.generated.ts";
const NAME = "startpay";
const KB = 1024;

/** One sum over every picture, by name: a missing, added or changed one shows. */
export async function sumOfPictures() {
  const files = (await readdir(at(turntable.out)).catch(() => [])).filter((file) => file.endsWith(".webp")).sort();
  const sums = await Promise.all(files.map(async (file) => `${file}:${checksum(await readFile(at(turntable.out, file)))}`));
  return { files, sum: checksum(sums.join("\n")) };
}

export async function syncTurntable() {
  const { angles, budget, front, out, script, size, small, source: key, webp } = turntable;
  const source = (await findModels()).found[key]?.[0];
  if (!source) throw new Error(`raw_GSM has no ${key}.glb, and the terminal is photographed from it.`);
  const recipe = `${await recipeOf(turntable)}-${checksum(JSON.stringify(turntable)).slice(0, 8)}`;
  const sourceSha256 = checksum(await readFile(at(source)));
  const old = (await readRecord())[NAME];
  const text = await readFile(at(TURNTABLE), "utf8").catch(() => "");
  if (old?.recipe === recipe && old.sourceSha256 === sourceSha256 && old.pictures === (await sumOfPictures()).sum && old.places === checksum(text)) {
    console.log(`same    ${out}  ${angles.length} pictures all round`);
    return;
  }

  const started = performance.now();
  await inBlender(
    script,
    source,
    (folder) => ({ to: folder, angles: JSON.stringify(angles), wide: size.wide, high: size.high }),
    async (folder) => {
      await rm(at(out), { recursive: true, force: true });
      await mkdir(at(out), { recursive: true });
      const save = async (name, picture) => {
        const data = await picture.toBuffer();
        await writeFile(at(out, name), data);
        return { url: `/images/startpay/${name}?v=${checksum(data).slice(0, 10)}`, bytes: data.length };
      };
      const number = (i) => String(i).padStart(2, "0");
      const taken = (i) => sharp(path.join(folder, `${number(i)}.png`));
      const large = await Promise.all(angles.map((_, i) => save(`${number(i)}.webp`, taken(i).webp({ effort: 6, smartSubsample: true, ...webp }))));
      const lean = await Promise.all(small.map((i) => save(`${number(i)}-s.webp`, taken(i).resize({ width: size.smallWide }).webp({ effort: 6, smartSubsample: true, ...webp }))));
      const face = await save("front.webp", sharp(path.join(folder, "front.png")).webp({ effort: 6, smartSubsample: true, ...front }));
      const weigh = (list) => list.reduce((sum, { bytes }) => sum + bytes, 0) / KB;
      for (const [what, weight, limit] of [["all pictures", weigh(large), budget.all], ["the small pictures", weigh(lean), budget.small], ["the front", face.bytes / KB, budget.front]]) {
        if (weight > limit) throw new Error(`StartPay: ${what} weigh ${weight.toFixed(0)} KB, over ${limit.toFixed(0)} KB.`);
      }
      const { sheet, places } = JSON.parse(await readFile(path.join(folder, "places.json"), "utf8"));
      const row = (i, url) => `  { angle: ${angles[i]}, url: ${JSON.stringify(url)}, place: [${places[i].join(", ")}] },`;
      const body =
        `/* Written by \`npm run sync-assets\`, see scripts/sync-turntable.mjs. Do not edit by hand. */\n\n` +
        `/** \`place\` bends a flat sheet of SHEET, laid into the upper left corner of a picture of VIEW, exactly onto the display in it. */\n` +
        `export type Turn = { angle: number; url: string; place: readonly number[] };\n\n` +
        `export const VIEW = { wide: ${size.wide}, high: ${size.high} } as const;\nexport const SHEET = { wide: ${sheet[0]}, high: ${sheet[1]} } as const;\n` +
        `export const front = ${JSON.stringify(face.url)};\n\n` +
        `export const turns: readonly Turn[] = [\n${large.map(({ url }, i) => row(i, url)).join("\n")}\n];\n\n` +
        `/** For phones: half as many, and smaller. */\nexport const smallTurns: readonly Turn[] = [\n${lean.map(({ url }, k) => row(small[k], url)).join("\n")}\n];\n`;
      await writeFile(at(TURNTABLE), body);
      await record(NAME, { source, sourceSha256, recipe, pictures: (await sumOfPictures()).sum, places: checksum(body) });
      console.log(`new     ${out}  ${angles.length} pictures all round, ${weigh(large).toFixed(0)} KB, for phones ${weigh(lean).toFixed(0)} KB, the front ${(face.bytes / KB).toFixed(0)} KB, in ${((performance.now() - started) / 1000).toFixed(0)}s. Noted in ${MODEL_RECORD}.`);
    },
  );
}

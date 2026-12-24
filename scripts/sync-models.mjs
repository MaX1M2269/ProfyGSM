/**
 * raw_GSM/*.glb -> public/models/<slot>.glb, plus src/three/models.generated.ts.
 *
 * Runs as part of `npm run sync-assets`. Originals are only ever read. Most are copied byte for
 * byte. Those listed as rebuiltModels are made from the original by a script in Blender, and
 * built.json records which original and which script. The generated file records what is really
 * inside each finished model, so the page, the loader and scripts/verify.mjs all work from the
 * same facts.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { borrowedModels, hero, MODEL_KIT, MODEL_OUT, MODEL_RAW, MODEL_RECORD, modelBudget, modelParts, modelSlots, rebuiltModels, unusedModels } from "./assets.config.mjs";
import { copyDecoders } from "./copy-decoders.mjs";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
export const GENERATED = "src/three/models.generated.ts";

/** "PS5 final.glb" and "ps-5.glb" both become "ps". */
const plain = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").replace(/\d+$/, "");
const slotOf = (file) => {
  const name = plain(path.parse(file).name);
  return Object.entries({ ...modelSlots, ...unusedModels }).find(([slot, others]) => plain(slot) === name || others.includes(name))?.[0];
};

export async function findModels() {
  const files = (await readdir(at(MODEL_RAW), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.(glb|gltf)$/i.test(entry.name))
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    .sort();
  const found = {};
  const unknown = [];
  const loose = [];
  for (const file of files) {
    if (/\.gltf$/i.test(file)) {
      loose.push(file);
      continue;
    }
    const slot = slotOf(file);
    if (!slot) unknown.push(file);
    else (found[slot] ??= []).push(file);
  }
  for (const [slot, origin] of Object.entries(borrowedModels)) if (found[origin]) found[slot] ??= found[origin];
  return { found, unknown, loose };
}

const DIVISOR = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };

export function readHeader(data) {
  if (data.length < 20 || data.readUInt32LE(0) !== 0x46546c67) throw new Error("not a binary glTF (.glb) file");
  if (data.readUInt32LE(8) !== data.length) throw new Error("the file is cut short or damaged");
  return JSON.parse(data.toString("utf8", 20, 20 + data.readUInt32LE(12)));
}

/** Everything here comes from the file's own JSON header; nothing has to be decompressed. */
export function inspect(data) {
  const json = readHeader(data);
  const { nodes = [], meshes = [], materials = [], accessors = [], images = [] } = json;

  let triangles = 0;
  let screen = false;
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  const visit = (index, parent) => {
    const node = nodes[index];
    const world = multiply(parent, local(node));
    if (node.mesh !== undefined) {
      const mesh = meshes[node.mesh];
      for (const part of mesh.primitives) {
        const position = accessors[part.attributes.POSITION];
        if ((part.mode ?? 4) === 4) triangles += (part.indices === undefined ? position : accessors[part.indices]).count / 3;
        const names = [node.name, mesh.name, materials[part.material]?.name];
        screen ||= names.some((name) => /^screen$/i.test(name ?? ""));
        const by = position.normalized ? DIVISOR[position.componentType] : 1;
        for (let corner = 0; corner < 8; corner++) {
          const point = [0, 1, 2].map((axis) => ((corner >> axis) & 1 ? position.max : position.min)[axis] / by);
          for (let axis = 0; axis < 3; axis++) {
            const value = world[axis] * point[0] + world[4 + axis] * point[1] + world[8 + axis] * point[2] + world[12 + axis];
            low[axis] = Math.min(low[axis], value);
            high[axis] = Math.max(high[axis], value);
          }
        }
      }
    }
    for (const child of node.children ?? []) visit(child, world);
  };
  for (const index of json.scenes?.[json.scene ?? 0]?.nodes ?? []) visit(index, IDENTITY);

  return {
    triangles: Math.round(triangles),
    size: low.map((value, axis) => Number((high[axis] - value).toFixed(4))),
    needs: json.extensionsRequired ?? [],
    textures: [...new Set(images.map((image) => image.mimeType))],
    screen,
    /** The model's lowest point, in its own units. It should stand on 0. */
    low: low[1],
  };
}

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function local({ matrix, translation: t = [0, 0, 0], rotation: [x, y, z, w] = [0, 0, 0, 1], scale: s = [1, 1, 1] }) {
  if (matrix) return matrix;
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ];
}
const multiply = (a, b) =>
  Array.from({ length: 16 }, (_, i) => [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + (i % 4)] * b[(i >> 2) * 4 + k], 0));

export const checksum = (data) => createHash("sha256").update(data).digest("hex");

/** What the finished models and the hero's pictures were made from. */
export const readRecord = async () => JSON.parse(await readFile(at(MODEL_RECORD), "utf8").catch(() => "{}"));
export const writeRecord = (record) => writeFile(at(MODEL_RECORD), `${JSON.stringify(record, null, 2)}\n`);
/** Changes with the slot's script and with everything that script reads. */
export const recipeOf = async (slot) =>
  checksum(Buffer.concat(await Promise.all([MODEL_KIT, rebuiltModels[slot], ...(modelParts[slot] ?? [])].map((file) => readFile(at(file)))))).slice(0, 12);

export async function findBlender() {
  for (const program of [process.env.BLENDER, "/Applications/Blender.app/Contents/MacOS/Blender", "blender"].filter(Boolean)) {
    const works = await run(program, ["--version"]).then(() => true, () => false);
    if (works) return program;
  }
  return null;
}

/** Makes every rebuilt model that is missing or out of date, side by side, and returns the new record. */
async function rebuild(found) {
  const record = await readRecord();
  const due = [];
  for (const slot of Object.keys(rebuiltModels)) {
    const source = found[slot]?.[0];
    if (!source) continue;
    const [sourceSha256, recipe] = [checksum(await readFile(at(source))), await recipeOf(slot)];
    const made = await readFile(at(MODEL_OUT, `${slot}.glb`)).catch(() => null);
    const old = record[slot];
    const frame = slot !== "smartphone" || (existsSync(at(hero.frame)) && checksum(await readFile(at(hero.frame))) === old?.frameSha256);
    const kept = made && frame && old?.sourceSha256 === sourceSha256 && old.recipe === recipe && old.sha256 === checksum(made);
    if (!kept) due.push({ slot, source, sourceSha256, recipe });
  }
  if (!due.length) return record;

  const blender = await findBlender();
  if (!blender) throw new Error(`${due.map(({ slot }) => slot).join(", ")} must be made again, and that needs Blender. Install it, or set BLENDER to its path.`);
  const folder = await mkdtemp(path.join(tmpdir(), "profygsm-models-"));
  try {
    await Promise.all(
      due.map(async ({ slot, source, sourceSha256, recipe }) => {
        const [result, photo] = [path.join(folder, `${slot}.glb`), path.join(folder, "frame.png")];
        const extras = slot === "smartphone" ? ["--hero", photo] : [];
        const started = performance.now();
        await run(
          blender,
          ["-b", "--factory-startup", "--python-exit-code", "1", "--python", at(rebuiltModels[slot]), "--", "--from", at(source), "--to", result, ...extras],
          { maxBuffer: 64 * 1024 * 1024 },
        ).catch((error) => {
          throw new Error(`${rebuiltModels[slot]} failed:\n${`${error.stdout}${error.stderr}`.trim().split("\n").slice(-12).join("\n")}`, { cause: error });
        });
        const data = await readFile(result);
        if (data.length / 1024 > modelBudget.rebuilt) throw new Error(`${slot}.glb came out at ${(data.length / 1024).toFixed(0)} KB, over ${modelBudget.rebuilt} KB.`);
        await writeFile(at(MODEL_OUT, `${slot}.glb`), data);
        record[slot] = { source, sourceSha256, recipe, sha256: checksum(data) };
        if (extras.length) {
          const next = `${at(hero.frame)}.new`;
          await sharp(photo).webp({ quality: 94, alphaQuality: 100, effort: 6 }).toFile(next);
          await rename(next, at(hero.frame));
          record[slot].frameSha256 = checksum(await readFile(at(hero.frame)));
          console.log(`drawn   ${hero.frame}. Run \`npm run draw-hero\` to put it into the hero's picture.`);
        }
        console.log(`rebuilt ${source} -> ${slot}.glb in ${((performance.now() - started) / 1000).toFixed(0)}s`);
      }),
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
  const sorted = Object.fromEntries([...Object.keys(rebuiltModels), "hero"].filter((key) => record[key]).map((key) => [key, record[key]]));
  await writeRecord(sorted);
  return sorted;
}

export async function syncModels() {
  const { found, unknown, loose } = await findModels();
  for (const file of loose) console.warn(`WARN  ${file}: export it as one .glb file, loose .gltf files are skipped.`);
  for (const file of unknown) {
    console.warn(`WARN  ${file} matches no slot. Rename it to one of: ${Object.keys(modelSlots).join(", ")}.`);
  }
  for (const [slot, files] of Object.entries(found)) {
    if (files.length > 1) throw new Error(`Two models for "${slot}": ${files.join(" and ")}. Keep one in ${MODEL_RAW}.`);
  }

  await mkdir(at(MODEL_OUT), { recursive: true });
  await rebuild(found);
  const entries = {};
  for (const slot of Object.keys(modelSlots)) {
    const target = at(MODEL_OUT, `${slot}.glb`);
    const source = found[slot]?.[0];
    if (!source) {
      await rm(target, { force: true });
      entries[slot] = null;
      console.warn(`WARN  no model for "${slot}" in ${MODEL_RAW}: the page shows its generated stand-in.`);
      continue;
    }
    const remade = slot in rebuiltModels;
    const data = await readFile(remade ? target : at(source));
    let facts;
    try {
      const { low, ...rest } = inspect(data);
      facts = rest;
      if (Math.abs(low) > rest.size[1] * 0.005) console.warn(`WARN  ${slot}.glb does not stand on Y = 0, it starts at ${low}.`);
    } catch (error) {
      throw new Error(`${source}: ${error.message}`, { cause: error });
    }
    const sha256 = checksum(data);
    const same = existsSync(target) && checksum(await readFile(target)) === sha256;
    if (!same) await writeFile(target, data);
    entries[slot] = { url: `/models/${slot}.glb?v=${sha256.slice(0, 10)}`, source, rebuilt: remade, bytes: data.length, ...facts, sha256 };
    const kb = data.length / 1024;
    console.log(
      `${remade ? "rebuilt" : same ? "same   " : "copied "} ${source} -> ${slot}.glb  ${kb.toFixed(0)} KB, ${facts.triangles.toLocaleString("en")} triangles` +
        (kb > modelBudget.warn ? `  WARN above ${modelBudget.warn} KB` : ""),
    );
  }

  // This folder only holds what the page uses.
  for (const file of await readdir(at(MODEL_OUT))) {
    if (/\.glb$/.test(file) && !(path.parse(file).name in modelSlots)) {
      await rm(at(MODEL_OUT, file));
      console.log(`removed ${file}, no longer used`);
    }
  }

  const needs = Object.values(entries).flatMap((entry) => entry?.needs ?? []);
  if (needs.some((name) => name === "KHR_draco_mesh_compression" || name === "KHR_texture_basisu")) await copyDecoders();

  const body = Object.entries(entries)
    .map(([slot, entry]) => `  ${JSON.stringify(slot)}: ${JSON.stringify(entry, null, 2).replaceAll("\n", "\n  ")},`)
    .join("\n");
  await writeFile(
    at(GENERATED),
    `/* Written by \`npm run sync-assets\` from the files in ${MODEL_RAW}. Do not edit by hand. */\n\n` +
      `export type SyncedModel = {\n  /** The hash changes with the file, so a new model is never hidden by a cached one. */\n  url: string;\n` +
      `  /** The original it was copied from, or rebuilt from by a script in scripts/models. */\n  source: string;\n  rebuilt: boolean;\n  bytes: number;\n  triangles: number;\n  /** Width, height and depth, in the model's own units. */\n  size: number[];\n` +
      `  needs: string[];\n  textures: string[];\n  /** Has a display the site can draw on. */\n  screen: boolean;\n  sha256: string;\n};\n\n` +
      `export const synced: Record<${Object.keys(modelSlots).map((slot) => JSON.stringify(slot)).join(" | ")}, SyncedModel | null> = {\n${body}\n};\n`,
  );
  return entries;
}

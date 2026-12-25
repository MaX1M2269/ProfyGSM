/**
 * raw_GSM/*.glb -> public/models/<name>.glb, plus src/three/models.generated.ts.
 *
 * Runs as part of `npm run sync-assets`. Originals are only ever read. Each model is made from one by a script
 * in Blender, packed by pack-glb.mjs, and built.json records which original and which script it came from, so
 * nothing is made twice. The generated file records what is really inside each finished model, so the page, the
 * loader and scripts/verify.mjs all work from the same facts.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { MODEL_KIT, MODEL_OUT, MODEL_RAW, MODEL_RECORD, modelBudget, models, modelSources, unusedModels } from "./assets.config.mjs";
import { copyDecoders } from "./copy-decoders.mjs";
import { packGlb } from "./pack-glb.mjs";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
export const GENERATED = "src/three/models.generated.ts";

/** "PS5 final.glb" and "ps-5.glb" both become "ps". */
const plain = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").replace(/\d+$/, "");
const sourceOf = (file) => {
  const name = plain(path.parse(file).name);
  return Object.entries({ ...modelSources, ...unusedModels }).find(([key, others]) => plain(key) === name || others.includes(name))?.[0];
};

/** The 3D originals by what they are, and whatever could not be recognised. */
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
    const key = sourceOf(file);
    if (!key) unknown.push(file);
    else (found[key] ??= []).push(file);
  }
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

/** What every finished model and picture was made from. */
export const readRecord = async () => JSON.parse(await readFile(at(MODEL_RECORD), "utf8").catch(() => "{}"));
/** One entry at a time, because the models and the terminal's pictures are made side by side. */
let writing = Promise.resolve();
export const record = (name, entry) =>
  (writing = writing.then(async () => {
    const all = { ...(await readRecord()), [name]: entry };
    await writeFile(at(MODEL_RECORD), `${JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => a.localeCompare(b))), null, 2)}\n`);
  }));
/** Changes with the script and with everything that script reads. */
export const recipeOf = async ({ script, reads = [] }) =>
  checksum(Buffer.concat(await Promise.all([...MODEL_KIT, script, ...reads].map((file) => readFile(at(file)))))).slice(0, 12);

export async function findBlender() {
  for (const program of [process.env.BLENDER, "/Applications/Blender.app/Contents/MacOS/Blender", "blender"].filter(Boolean)) {
    const works = await run(program, ["--version"]).then(() => true, () => false);
    if (works) return program;
  }
  return null;
}

/** Runs one script in Blender, in a folder of its own, and hands that folder to `collect`. */
export async function inBlender(script, source, options, collect) {
  const blender = await findBlender();
  if (!blender) throw new Error(`${script} has to run again, and that needs Blender. Install it, or set BLENDER to its path.`);
  const folder = await mkdtemp(path.join(tmpdir(), "profygsm-models-"));
  try {
    const args = Object.entries(options(folder)).flatMap(([name, value]) => [`--${name}`, String(value)]);
    await run(blender, ["-b", "--factory-startup", "--python-exit-code", "1", "--python", at(script), "--", "--from", at(source), ...args], { maxBuffer: 64 * 1024 * 1024 }).catch((error) => {
      throw new Error(`${script} failed:\n${`${error.stdout}${error.stderr}`.trim().split("\n").slice(-12).join("\n")}`, { cause: error });
    });
    return await collect(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Makes one model, and the pictures that belong to it, unless all of them are there and up to date. */
async function make(name, source) {
  const { script, pictures = {} } = models[name];
  const target = at(MODEL_OUT, `${name}.glb`);
  const [sourceSha256, recipe, old] = [checksum(await readFile(at(source))), await recipeOf(models[name]), (await readRecord())[name]];
  const sumOf = async (file) => checksum(await readFile(file).catch(() => Buffer.alloc(0)));
  const whole = (await Promise.all(Object.entries(pictures).map(async ([key, { file }]) => (await sumOf(at(file))) === old?.pictures?.[key]))).every(Boolean);
  if (whole && old?.sourceSha256 === sourceSha256 && old.recipe === recipe && old.sha256 === (await sumOf(target))) return false;

  const started = performance.now();
  const shot = (folder, key) => path.join(folder, `${key}.png`);
  await inBlender(
    script,
    source,
    (folder) => ({ to: path.join(folder, "model.glb"), ...Object.fromEntries(Object.keys(pictures).map((key) => [key, shot(folder, key)])) }),
    async (folder) => {
      const data = await packGlb(await readFile(path.join(folder, "model.glb")));
      if (data.length / 1024 > modelBudget.limit) throw new Error(`${name}.glb came out at ${(data.length / 1024).toFixed(0)} KB, over ${modelBudget.limit} KB.`);
      const sums = {};
      for (const [key, { file, webp }] of Object.entries(pictures)) {
        const picture = await sharp(shot(folder, key)).webp({ effort: 6, smartSubsample: true, ...webp }).toBuffer();
        await mkdir(path.dirname(at(file)), { recursive: true });
        await writeFile(at(file), picture);
        sums[key] = checksum(picture);
      }
      await writeFile(target, data);
      await record(name, { source, sourceSha256, recipe, sha256: checksum(data), ...(Object.keys(sums).length && { pictures: sums }) });
    },
  );
  console.log(`rebuilt ${source} -> ${name}.glb in ${((performance.now() - started) / 1000).toFixed(0)}s`);
  return true;
}

export async function syncModels() {
  const { found, unknown, loose } = await findModels();
  for (const file of loose) console.warn(`WARN  ${file}: export it as one .glb file, loose .gltf files are skipped.`);
  for (const file of unknown) console.warn(`WARN  ${file} is not known. Rename it to one of: ${Object.keys(modelSources).join(", ")}.`);
  for (const [key, files] of Object.entries(found)) {
    if (files.length > 1) throw new Error(`Two models for "${key}": ${files.join(" and ")}. Keep one in ${MODEL_RAW}.`);
  }

  await mkdir(at(MODEL_OUT), { recursive: true });
  const entries = {};
  await Promise.all(
    Object.entries(models).map(async ([name, { source: key }]) => {
      const source = found[key]?.[0];
      if (!source) throw new Error(`${MODEL_RAW} has no ${key}.glb, and ${name}.glb is made from it.`);
      const fresh = await make(name, source);
      const data = await readFile(at(MODEL_OUT, `${name}.glb`));
      const { low, ...facts } = inspect(data);
      if (Math.abs(low) > facts.size[1] * 0.005) console.warn(`WARN  ${name}.glb does not stand on Y = 0, it starts at ${low}.`);
      const sha256 = checksum(data);
      const kb = data.length / 1024;
      entries[name] = { url: `/models/${name}.glb?v=${sha256.slice(0, 10)}`, source, bytes: data.length, ...facts, sha256 };
      console.log(`${fresh ? "new    " : "same   "} ${name}.glb  ${kb.toFixed(0)} KB, ${facts.triangles.toLocaleString("en")} triangles${kb > modelBudget.warn ? `  WARN above ${modelBudget.warn} KB` : ""}`);
    }),
  );

  // This folder only holds what the page uses.
  for (const file of await readdir(at(MODEL_OUT))) {
    if (/\.glb$/.test(file) && !(path.parse(file).name in models)) {
      await rm(at(MODEL_OUT, file));
      console.log(`removed ${file}, no longer used`);
    }
  }

  const needs = Object.values(entries).flatMap((entry) => entry.needs);
  if (needs.some((name) => name === "KHR_draco_mesh_compression" || name === "KHR_texture_basisu")) await copyDecoders();

  const names = Object.keys(models);
  const body = names.map((name) => `  ${name}: ${JSON.stringify(entries[name], null, 2).replaceAll("\n", "\n  ")},`).join("\n");
  await writeFile(
    at(GENERATED),
    `/* Written by \`npm run sync-assets\` from the files in ${MODEL_RAW}. Do not edit by hand. */\n\n` +
      `export type SyncedModel = {\n  /** The hash changes with the file, so a new model is never hidden by a cached one. */\n  url: string;\n` +
      `  /** The original it was made from, by a script in scripts/models. */\n  source: string;\n  bytes: number;\n  triangles: number;\n  /** Width, height and depth, in the model's own units. */\n  size: number[];\n` +
      `  needs: string[];\n  textures: string[];\n  /** Has a display the site can draw on. */\n  screen: boolean;\n  sha256: string;\n};\n\n` +
      `export const synced: Record<${names.map((name) => JSON.stringify(name)).join(" | ")}, SyncedModel> = {\n${body}\n};\n`,
  );
  return entries;
}

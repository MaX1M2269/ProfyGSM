/**
 * raw_GSM/*.glb -> public/models/<slot>.glb, plus src/three/models.generated.ts.
 *
 * Runs as part of `npm run sync-assets`. Originals are only ever read. The copy is
 * byte for byte; the generated file records what is really inside each model, so the
 * page, the loader and scripts/verify.mjs all work from the same facts.
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MODEL_OUT, MODEL_RAW, modelBudget, modelSlots } from "./assets.config.mjs";
import { copyDecoders } from "./copy-decoders.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
export const GENERATED = "src/three/models.generated.ts";

/** "PS5 final.glb" and "ps-5.glb" both become "ps". */
const plain = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "").replace(/\d+$/, "");
const slotOf = (file) => {
  const name = plain(path.parse(file).name);
  return Object.entries(modelSlots).find(([slot, others]) => plain(slot) === name || others.includes(name))?.[0];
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
    const data = await readFile(at(source));
    let facts;
    try {
      facts = inspect(data);
    } catch (error) {
      throw new Error(`${source}: ${error.message}`, { cause: error });
    }
    const sha256 = checksum(data);
    const same = existsSync(target) && checksum(await readFile(target)) === sha256;
    if (!same) await writeFile(target, data);
    entries[slot] = { url: `/models/${slot}.glb?v=${sha256.slice(0, 10)}`, source, bytes: data.length, ...facts, sha256 };
    const kb = data.length / 1024;
    console.log(
      `${same ? "same  " : "copied"}  ${source} -> ${slot}.glb  ${kb.toFixed(0)} KB, ${facts.triangles.toLocaleString("en")} triangles` +
        (kb > modelBudget.warn ? `  WARN above ${modelBudget.warn} KB` : ""),
    );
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
      `  source: string;\n  bytes: number;\n  triangles: number;\n  /** Width, height and depth, in the model's own units. */\n  size: number[];\n` +
      `  needs: string[];\n  textures: string[];\n  /** Has a display the site can draw on. */\n  screen: boolean;\n  sha256: string;\n};\n\n` +
      `export const synced: Record<${Object.keys(modelSlots).map((slot) => JSON.stringify(slot)).join(" | ")}, SyncedModel | null> = {\n${body}\n};\n`,
  );
  return entries;
}

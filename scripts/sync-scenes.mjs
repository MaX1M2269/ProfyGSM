/**
 * npm run sync-scenes
 *
 * Convert matched before/after illustrations or Blender renders to two sizes
 * and a packed light map. --only telefon,audio limits the work to those rooms.
 */
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { sceneBudget, SCENE_OUT, SCENE_RECORD, sceneParts, scenes, sceneSizes } from "./assets.config.mjs";
import { drawScreens } from "./scenes/screens.mjs";
import { checksum, findBlender } from "./sync-models.mjs";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const GENERATED = "src/content/scenes.generated.ts";
const SAMPLES = 256;

export const readScenes = async () => JSON.parse(await readFile(at(SCENE_RECORD), "utf8").catch(() => "{}"));
/** Changes with the scripts, the sizes, the models a room uses, and how those are made. */
export const plates = (id) => ["stins", "salvat"].map((state) => `scripts/scenes/plates/${id}-${state}.webp`);

export async function recipeOfScene({ id, models, screen, broken }) {
  if (screen) {
    const settings = Buffer.from(JSON.stringify([sceneSizes, screen, broken]));
    const inputs = await Promise.all([...plates(id), "scripts/sync-scenes.mjs"].map((file) => readFile(at(file))));
    return checksum(Buffer.concat([settings, ...inputs])).slice(0, 12);
  }
  const files = [...sceneParts, ...Object.values(models).flatMap(({ source, script }) => [source, ...(script ? [script, "scripts/models/common.py"] : [])])];
  const settings = Buffer.from(JSON.stringify([sceneSizes, SAMPLES]));
  return checksum(Buffer.concat([settings, ...(await Promise.all(files.map((file) => readFile(at(file)))))])).slice(0, 12);
}
export const filesOf = (id) => ({
  ...Object.fromEntries(["stins", "salvat"].flatMap((state) => Object.keys(sceneSizes).map((size) => [`${state}-${size}`, `${id}-${state}${size === "large" ? "" : `-${size}`}.webp`]))),
  map: `${id}-harta.webp`,
});

async function blend(blender, script, options) {
  await run(blender, ["-b", "--factory-startup", "--python-exit-code", "1", "--python", at(script), "--", ...Object.entries(options).flatMap(([key, value]) => [`--${key}`, String(value)])], { maxBuffer: 256 * 1024 * 1024 }).catch((error) => {
    throw new Error(`${script} failed:\n${`${error.stdout}${error.stderr}`.trim().split("\n").slice(-12).join("\n")}`, { cause: error });
  });
}

/**
 * Three greys under each other in one small picture: how near a place is, when the light gets there, and
 * where the glass is broken. Light starts on the display, then spreads from it through the room, sooner to
 * what stands as near to us as the display does.
 */
async function pack(chart, target) {
  const { data, info } = await sharp(chart).removeAlpha().resize({ width: 1120 }).raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h, channels } = info;
  const planes = [0, 1, 2].map((k) => Float32Array.from({ length: w * h }, (_, i) => data[i * channels + k] / 255));
  const [near, display, crack] = planes;
  let [sum, x, y, depth] = [0, 0, 0, 0];
  display.forEach((value, i) => {
    if (value < 0.5) return;
    sum++;
    x += i % w;
    y += Math.floor(i / w);
    depth += near[i];
  });
  if (!sum) throw new Error(`${chart} shows no display`);
  const [cx, cy, level] = [x / sum, y / sum, depth / sum];
  const reach = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
  const arrival = Float32Array.from({ length: w * h }, (_, i) => {
    const away = Math.hypot((i % w) - cx, Math.floor(i / w) - cy) / reach;
    const room = 0.26 + 0.6 * away + 0.34 * Math.abs(near[i] - level);
    return Math.min(1, room) * (1 - display[i]) + (0.02 + 0.12 * away) * display[i];
  });
  const grey = Buffer.alloc(w * h * 3);
  // Parallax must not tear at an edge, so near and far run softly into each other.
  const soft = await sharp(chart).removeAlpha().extractChannel(0).resize({ width: 1120 }).blur(5).raw().toBuffer();
  for (let i = 0; i < w * h; i++) {
    grey[i] = soft[i];
    grey[w * h + i] = Math.round(arrival[i] * 255);
    grey[2 * w * h + i] = Math.round(crack[i] * 255);
  }
  await sharp(grey, { raw: { width: w, height: h * 3, channels: 1 } }).webp({ quality: 82, effort: 6, smartSubsample: false }).toFile(target);
}

/** Where the glass was hit: where its lines crowd together. And how far from there they reach. Null where nothing is broken. */
async function findBreak(map) {
  const { width: w, height } = await sharp(map).metadata();
  const h = height / 3;
  const lines = () => sharp(map).extractChannel(0).extract({ left: 0, top: 2 * h, width: w, height: h });
  const [sharp_, soft] = await Promise.all([lines().raw().toBuffer(), lines().linear(3).blur(9).raw().toBuffer()]);
  let [best, at_] = [0, 0];
  soft.forEach((value, i) => {
    if (value > best) [best, at_] = [value, i];
  });
  if (best < 12) return null;
  const [x, y] = [at_ % w, Math.floor(at_ / w)];
  let reach = 0;
  sharp_.forEach((value, i) => {
    if (value > 34) reach = Math.max(reach, Math.hypot((i % w) - x, Math.floor(i / w) - y));
  });
  // Distances are in widths of the picture.
  return { x: Number((x / w).toFixed(4)), y: Number((y / h).toFixed(4)), reach: Number((reach / w).toFixed(4)) };
}

/** Estimate foreground depth and isolate fine fracture lines within the glass. */
async function chartFor(source, screen, broken) {
  const width = 1120, height = 630;
  const image = sharp(source).resize(width, height).greyscale();
  const values = await image.clone().raw().toBuffer();
  const soft = await image.blur(2).raw().toBuffer();
  const pixels = Buffer.alloc(width * height * 3);
  const edges = screen.map(([x, y], i) => {
    const [u, v] = screen[(i + 1) % screen.length];
    return { x, y, dx: u - x, dy: v - y };
  });
  for (let i = 0; i < values.length; i++) {
    const x = (i % width) / width, y = Math.floor(i / width) / height;
    const inside = edges.every((edge) => edge.dx * (y - edge.y) >= edge.dy * (x - edge.x));
    pixels[3 * i] = inside ? 165 : Math.round(34 + y * 198);
    pixels[3 * i + 1] = inside ? 255 : 0;
    pixels[3 * i + 2] = inside && broken ? Math.min(255, Math.max(0, values[i] - soft[i] - 4) * 7) : 0;
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

async function photograph(only) {
  const record = await readScenes();
  const due = [];
  for (const scene of scenes) {
    const recipe = await recipeOfScene(scene);
    const old = record[scene.id];
    const whole = old?.recipe === recipe && (await Promise.all(Object.entries(old.files).map(async ([file, { sha256 }]) => checksum(await readFile(at(SCENE_OUT, file)).catch(() => Buffer.alloc(0))) === sha256))).every(Boolean);
    if (!whole && (!only || only.includes(scene.id))) due.push({ ...scene, recipe });
  }
  if (!due.length) return record;
  const renders = due.filter(({ screen }) => !screen);
  const blender = renders.length ? await findBlender() : null;
  if (renders.length && !blender) throw new Error(`${due.map(({ id }) => id).join(", ")} must be photographed again, and that needs Blender. Install it, or set BLENDER to its path.`);

  const folder = await mkdtemp(path.join(tmpdir(), "profygsm-scenes-"));
  try {
    const [models, screens, shots] = ["models", "screens", "shots"].map((name) => path.join(folder, name));
    await Promise.all([models, screens, shots, at(SCENE_OUT)].map((dir) => mkdir(dir, { recursive: true })));
    if (renders.length) await drawScreens(screens);
    const wanted = new Map(renders.flatMap(({ models: used }) => Object.entries(used)));
    for (const [name, { source, script }] of wanted) {
      const target = path.join(models, `${name}.glb`);
      if (script) await blend(blender, script, { from: at(source), to: target });
      else await writeFile(target, await readFile(at(source)));
    }
    // One after the other: two rooms at once do not fit on a small graphics chip.
    for (const { id, recipe, screen, broken, models: used } of due) {
      const started = performance.now();
      const sources = screen ? plates(id) : Object.values(used).map(({ source }) => source);
      const shot = (state) => screen ? at(sources[state === "stins" ? 0 : 1]) : path.join(shots, `${id}-${state}.png`);
      for (const state of screen ? [] : ["stins", "salvat", "harta"]) {
        await blend(blender, "scripts/scenes/stins.py", { scene: id, state, models, screens, to: shot(state), wide: state === "harta" ? 1120 : sceneSizes.large.width, samples: SAMPLES });
      }
      const names = filesOf(id);
      for (const state of ["stins", "salvat"]) {
        for (const [size, { width, quality }] of Object.entries(sceneSizes)) {
          await sharp(shot(state)).resize(width, Math.round(width * 9 / 16)).webp({ quality, effort: 6, smartSubsample: true }).toFile(at(SCENE_OUT, names[`${state}-${size}`]));
        }
      }
      await pack(screen ? await chartFor(shot("stins"), screen, broken) : shot("harta"), at(SCENE_OUT, names.map));
      const files = {};
      for (const file of Object.values(names)) {
        const data = await readFile(at(SCENE_OUT, file));
        files[file] = { bytes: data.length, sha256: checksum(data) };
      }
      record[id] = { recipe, sources, files };
      // Written after every room, so a long run that is stopped keeps what it has.
      await writeFile(at(SCENE_RECORD), `${JSON.stringify(record, null, 2)}\n`);
      console.log(`photographed ${id} in ${((performance.now() - started) / 1000).toFixed(0)}s, ${Math.round(Object.values(files).reduce((sum, { bytes }) => sum + bytes, 0) / 1024)} KB`);
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
  return record;
}

export async function syncScenes(only) {
  const record = await photograph(only);
  const missing = scenes.filter(({ id }) => !record[id]);
  if (missing.length) throw new Error(`No pictures yet of ${missing.map(({ id }) => id).join(", ")}.`);
  const address = (id, file) => `/${path.relative("public", SCENE_OUT)}/${file}?v=${record[id].files[file].sha256.slice(0, 10)}`;
  const entries = await Promise.all(
    scenes.map(async ({ id, focus }) => {
      const names = filesOf(id);
      const tiny = await sharp(at(SCENE_OUT, names["stins-large"])).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
      const urls = Object.fromEntries(Object.entries(names).map(([key, file]) => [key, address(id, file)]));
      return {
        id, focus,
        stins: { large: urls["stins-large"], small: urls["stins-small"] },
        salvat: { large: urls["salvat-large"], small: urls["salvat-small"] },
        map: urls.map,
        hit: await findBreak(at(SCENE_OUT, names.map)),
        blur: `data:image/webp;base64,${tiny.toString("base64")}`,
      };
    }),
  );
  await writeFile(
    at(GENERATED),
    `/* Written by \`npm run sync-scenes\` from scripts/scenes. Do not edit by hand. */\n\n` +
      `export type Scene = {\n  id: string;\n  /** The place that must stay in view on any screen, as shares of the picture. */\n  focus: { x: number; y: number };\n  stins: { large: string; small: string };\n  salvat: { large: string; small: string };\n  /** Three greys under each other: how near, when the light arrives, where the glass is broken. */\n  map: string;\n  /** Where the glass was hit and how far the break reaches, or null where nothing is broken. */\n  hit: { x: number; y: number; reach: number } | null;\n  blur: string;\n};\n\n` +
      `export const scenes: Scene[] = ${JSON.stringify(entries, null, 2)};\n`,
  );
  const total = Object.values(record).flatMap(({ files }) => Object.values(files)).reduce((sum, { bytes }) => sum + bytes, 0) / 1024;
  console.log(`Scenes are up to date, ${total.toFixed(0)} KB in all${total > sceneBudget ? `, over ${sceneBudget} KB` : ""}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at_ = process.argv.indexOf("--only");
  await syncScenes(at_ > 0 ? process.argv[at_ + 1].split(",") : undefined);
}

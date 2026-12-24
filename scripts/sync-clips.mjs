/**
 * raw_GSM/*.mp4 -> public/videos/<output>.mp4, the film's poster, and src/content/clips.generated.ts.
 *
 * Runs as part of `npm run sync-assets`. Originals are only ever read. The copies are encoded
 * again for the web, so they can never equal their originals: the generated file records which
 * original, by checksum, and which settings each copy was made from. scripts/verify.mjs
 * compares those. A copy that still matches both is left alone.
 *
 * Needs ffmpeg only when a clip has to be made. Without it the original is copied as it is.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { CLIP_OUT, CLIP_RAW, clipBudget, clips, filmPoster, smallClip, smallOutput } from "./assets.config.mjs";

const run = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
export const GENERATED_CLIPS = "src/content/clips.generated.ts";

const checksum = (data) => createHash("sha256").update(data).digest("hex");
/** "Soldering_iron on-circuit BOARD.mp4" and "soldering iron on circuit board.mp4" are the same name. */
const plain = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");

/** The original of every clip, found by the words in its name. */
export async function findClips() {
  const files = (await readdir(at(CLIP_RAW), { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile() && /\.mp4$/i.test(entry.name))
    .map((entry) => path.relative(root, path.join(entry.parentPath, entry.name)))
    .sort();
  return Object.fromEntries(
    clips.map(({ id, words }) => [id, files.filter((file) => words.every((word) => plain(path.parse(file).name).includes(word)))]),
  );
}

/**
 * The clips come tagged with the older SD colour matrix. Browsers guess differently about
 * that at this size, so the pixels are converted and the result is labelled as what it is.
 */
const settings = ({ crop, quality }, share = 1) => [
  "-an", "-map_metadata", "-1",
  "-vf", [
    crop && `crop=${crop.width}:${crop.height}:${crop.left}:${crop.top}`,
    `scale=${share < 1 ? `iw*${share.toFixed(6)}:-2:` : ""}in_color_matrix=smpte170m:out_color_matrix=bt709:in_range=tv:out_range=tv:flags=lanczos+accurate_rnd`,
    "format=yuv420p",
  ].filter(Boolean).join(","),
  "-c:v", "libx264", "-preset", "veryslow", "-tune", "film", "-profile:v", "high", "-crf", String(share < 1 ? quality + smallClip.softer : quality),
  "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
  "-movflags", "+faststart",
];

async function probe(file) {
  const { stdout } = await run("ffprobe", [
    "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,duration", "-of", "json", file,
  ]);
  const [{ width, height, duration }] = JSON.parse(stdout).streams;
  return { width, height, seconds: Number(Number(duration).toFixed(3)) };
}

const recorded = async () => {
  if (!existsSync(at(GENERATED_CLIPS))) return null;
  return import(`${at(GENERATED_CLIPS)}?${Date.now()}`).catch(() => null);
};

export async function syncClips() {
  const [found, before, ffmpeg] = await Promise.all([
    findClips(),
    recorded(),
    run("ffmpeg", ["-version"]).then(() => true, () => false),
  ]);
  for (const [id, files] of Object.entries(found)) {
    if (!files.length) throw new Error(`No .mp4 in ${CLIP_RAW} for the "${id}" clip. Its name needs: ${clips.find((c) => c.id === id).words.join(", ")}.`);
    if (files.length > 1) throw new Error(`Two files for the "${id}" clip: ${files.join(" and ")}. Keep one in ${CLIP_RAW}.`);
  }
  await mkdir(at(CLIP_OUT), { recursive: true });

  /** The phone's copy of a clip. Without ffmpeg there is none, and phones play the large one. */
  const makeSmall = async (clip, source, sourceSha256, old) => {
    const name = smallOutput(clip.output);
    const target = at(CLIP_OUT, name);
    const recipe = checksum(settings(clip, smallClip.share).join(" ")).slice(0, 12);
    const kept = old?.small && old.sourceSha256 === sourceSha256 && (old.small.recipe === recipe || !ffmpeg) && existsSync(target) && checksum(await readFile(target)) === old.small.sha256;
    if (kept) return old.small;
    if (!ffmpeg) return null;
    await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", at(source), ...settings(clip, smallClip.share), target]);
    const data = await readFile(target);
    const { width, height } = await probe(target);
    const kb = data.length / 1024;
    console.log(`encoded ${source} -> ${name}  ${width}x${height}  ${kb.toFixed(0)} KB${kb > clipBudget.small ? `  WARN above ${clipBudget.small} KB` : ""}`);
    return { url: `/${path.posix.join(...CLIP_OUT.split("/").slice(1), name)}?v=${checksum(data).slice(0, 10)}`, width, height, bytes: data.length, sha256: checksum(data), recipe };
  };

  let fresh = false;
  const make = async (clip) => {
    const source = found[clip.id][0];
    const target = at(CLIP_OUT, clip.output);
    const sourceSha256 = checksum(await readFile(at(source)));
    const recipe = checksum(settings(clip).join(" ")).slice(0, 12);
    const old = before?.clips.find(({ id }) => id === clip.id);
    const kept =
      old && old.sourceSha256 === sourceSha256 && (old.recipe === recipe || !ffmpeg) && existsSync(target) && checksum(await readFile(target)) === old.sha256;
    if (kept) {
      console.log(`same    ${source} -> ${clip.output}`);
      return { ...old, source, focus: old.recipe === "copy" ? clip.focus.whole : clip.focus.web, small: await makeSmall(clip, source, sourceSha256, old) };
    }
    fresh = true;
    if (ffmpeg) await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", at(source), ...settings(clip), target]);
    else {
      await copyFile(at(source), target);
      console.warn(`WARN  ffmpeg is not installed, so ${source} is used as it is, sound and all. Install it and run this again.`);
    }
    const data = await readFile(target);
    const size = ffmpeg ? await probe(target) : clip.original;
    const kb = data.length / 1024;
    console.log(`${ffmpeg ? "encoded" : "copied "} ${source} -> ${clip.output}  ${size.width}x${size.height}  ${kb.toFixed(0)} KB${kb > clipBudget.limit ? `  WARN above ${clipBudget.limit.toFixed(0)} KB` : ""}`);
    return {
      id: clip.id,
      url: `/${path.posix.join(...CLIP_OUT.split("/").slice(1), clip.output)}?v=${checksum(data).slice(0, 10)}`,
      ...size,
      focus: ffmpeg ? clip.focus.web : clip.focus.whole,
      bytes: data.length,
      sha256: checksum(data),
      source,
      sourceSha256,
      recipe: ffmpeg ? recipe : "copy",
      small: await makeSmall(clip, source, sourceSha256, old),
    };
  };
  // Side by side: they are short, and none needs another.
  const entries = await Promise.all(clips.map(make));

  // The poster is the film's own first frame, so the moment playback starts cannot be seen.
  const poster = at(filmPoster);
  let still = before?.poster;
  if (fresh || !still?.blur || !existsSync(poster) || checksum(await readFile(poster)) !== still.sha256) {
    if (ffmpeg) {
      await mkdir(path.dirname(poster), { recursive: true });
      const { stdout } = await run(
        "ffmpeg",
        ["-hide_banner", "-loglevel", "error", "-nostdin", "-i", at(CLIP_OUT, clips[0].output), "-frames:v", "1",
          "-vf", "scale=in_color_matrix=bt709:in_range=tv:out_range=pc,format=rgb24", "-c:v", "png", "-f", "image2pipe", "-"],
        { encoding: "buffer", maxBuffer: 64 * 1024 * 1024 },
      );
      const info = await sharp(stdout).webp({ quality: 88, effort: 6 }).toFile(poster);
      const data = await readFile(poster);
      const small = await sharp(stdout).resize({ width: 24 }).webp({ quality: 60 }).toBuffer();
      still = {
        url: `/${path.posix.join(...filmPoster.split("/").slice(1))}?v=${checksum(data).slice(0, 10)}`,
        width: info.width,
        height: info.height,
        /** A few pixels of it, blurred by the page until the real one is there. */
        blur: `data:image/webp;base64,${small.toString("base64")}`,
        sha256: checksum(data),
        sourceSha256: entries[0].sourceSha256,
      };
      console.log(`poster  ${clips[0].output} -> ${filmPoster}  ${(data.length / 1024).toFixed(0)} KB`);
    } else if (!still || !existsSync(poster)) {
      throw new Error("The film's poster is missing and ffmpeg is needed to make it.");
    }
  }

  // This folder only holds copies, so whatever is no longer listed leaves.
  const listed = new Set(clips.flatMap(({ output }) => [output, smallOutput(output)]));
  for (const file of await readdir(at(CLIP_OUT))) if (!listed.has(file) && /\.(mp4|webm|mov|m4v)$/i.test(file)) await rm(at(CLIP_OUT, file));

  await writeFile(
    at(GENERATED_CLIPS),
    `/* Written by \`npm run sync-assets\` from the .mp4 files in ${CLIP_RAW}. Do not edit by hand. */\n\n` +
      `export type Clip = {\n  id: string;\n  /** The hash changes with the file, so a new clip is never hidden by a cached one. */\n  url: string;\n` +
      `  width: number;\n  height: number;\n  seconds: number;\n  /** Which part stays in view when the frame is wider or taller than the clip. */\n  focus: string;\n  bytes: number;\n  sha256: string;\n` +
      `  source: string;\n  /** Of the original this copy was encoded from. The copy itself is never identical to it. */\n  sourceSha256: string;\n  recipe: string;\n` +
      `  /** The same clip with 720 lines, for phones, from the same original. */\n  small: { url: string; width: number; height: number; bytes: number; sha256: string; recipe: string } | null;\n};\n\n` +
      `/** In the order they play. */\nexport const clips: Clip[] = ${JSON.stringify(entries, null, 2)};\n\n` +
      `/** The first frame of the first clip. */\nexport const poster = ${JSON.stringify(still, null, 2)};\n`,
  );
  return entries;
}

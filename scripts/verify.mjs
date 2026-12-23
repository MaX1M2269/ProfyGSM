/**
 * Strict checks that need no browser. Run `npm run build` first for the JS report.
 *   - the original photos and clips are byte-for-byte unchanged
 *   - every image on the site comes from raw_GSM or from profygsm.ro (no stock, nothing remote)
 *   - every .glb in raw_GSM is on the site, copied byte for byte, small enough and readable
 *   - video lives in Povestea magazinului alone: the three clips of the shop, each encoded from
 *     the original on record, muted, fetched late and paused off screen
 *   - Decodări, Software and Accesorii use no 3D
 *   - no names of staff, no cedilla letters
 *   - external links are the verified ones; their live status is reported
 *   - JavaScript, split into the site's own, Three.js, motion and the framework
 */
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { paymentServices } from "../src/content/services.ts";
import { links, statusAppLive } from "../src/content/site.ts";
import { synced } from "../src/three/models.generated.ts";
import { clips as film, poster } from "../src/content/clips.generated.ts";
import { CLIP_OUT, clipBudget, clips, filmPoster, hero, interimModels, logo, modelBudget, OUT_DIR, photos, RAW_DIRS } from "./assets.config.mjs";
import { findClips } from "./sync-clips.mjs";
import { checksum, findModels, inspect, readHeader } from "./sync-models.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const IMAGE = /\.(jpe?g|png|gif|webp|avif|svg|ico|bmp|tiff?)$/i;
let failed = 0;
const check = (ok, label, detail = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail && ` (${detail})`}`);
};
const list = async (dir) =>
  existsSync(at(dir))
    ? (await readdir(at(dir), { recursive: true, withFileTypes: true }))
        .filter((e) => e.isFile() && e.name !== ".DS_Store")
        .map((e) => path.relative(root, path.join(e.parentPath, e.name)))
    : [];

// Every original photo and clip in both folders is recorded, and none may change
const recorded = (await readFile(at("scripts/originals.sha256"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => [line.slice(0, 64), line.slice(66)]);
const changed = [];
await Promise.all(
  recorded.map(async ([sum, file]) => {
    const data = await readFile(at(file)).catch(() => null);
    if (!data || checksum(data) !== sum) changed.push(file);
  }),
);
check(changed.length === 0, `${recorded.length} original photos and clips unchanged`, changed.join(", "));

// Provenance. An original may stay unused, but nothing on the page may come from anywhere else.
const [rawFiles, srcFiles, publicFiles] = await Promise.all([
  Promise.all(RAW_DIRS.map(list)).then((all) => all.flat()),
  list("src"),
  list("public"),
]);
const MODEL = /\.(glb|gltf|bin)$/i;
const known = new Set(recorded.map(([, file]) => file));
// 3D files are expected to be replaced, so their checksums live in models.generated.ts instead.
const unrecorded = rawFiles.filter((f) => !known.has(f) && !MODEL.test(f));
check(unrecorded.length === 0, "every original photo and clip is recorded with a checksum", unrecorded.join(", "));
const sources = [...photos.map((p) => p.source), logo.source];
const missing = sources.filter((f) => !known.has(f));
check(missing.length === 0, "every image traces to a recorded original", missing.join(", "));
const untraced = photos.filter(
  (p) => p.source.startsWith("raw_site/") && !p.url?.startsWith("https://www.profygsm.ro/wp-content/uploads/"),
);
check(untraced.length === 0, "every raw_site photo names its page on profygsm.ro", untraced.map((p) => p.source).join(", "));

const approved = new Set([
  ...photos.flatMap((p) => [p.output, p.soft].filter(Boolean).map((f) => path.join(OUT_DIR, f))),
  hero.drawing,
  hero.dropIn,
  filmPoster,
  "src/app/icon.svg",
]);
const strangers = [...srcFiles, ...publicFiles].filter((f) => IMAGE.test(f) && !approved.has(f));
check(strangers.length === 0, "no stock or unknown image files", strangers.join(", "));

const code = await Promise.all(
  srcFiles.filter((f) => /\.(tsx?|css)$/.test(f)).map(async (f) => [f, await readFile(at(f), "utf8")]),
);
const all = code.map(([, text]) => text).join("\n");
const remote = code.filter(([, t]) => /(url\(|src=|srcSet=)\s*["'{(`]*\s*https?:/i.test(t) || /<img\b/.test(t)).map(([f]) => f);
check(remote.length === 0, "no remote images and no raw <img> tags", remote.join(", "));
const notShown = photos.flatMap((p) => [p.output, p.soft].filter(Boolean)).filter((f) => !all.includes(`@/assets/shop/${f}`));
check(notShown.length === 0, "every prepared image is placed on the page", notShown.join(", "));

// Copy: the story is the shop's, and Romanian uses comma-below letters
const content = code.filter(([f]) => /^src\/(content|components|app)\//.test(f));
const named = content.filter(([, t]) => /\b(Emanuel|Maxim|Emi|Stefan|Ștefan)\b/.test(t)).map(([f]) => f);
check(named.length === 0, "no names of staff on the page", named.join(", "));
const cedilla = code.filter(([, t]) => /[şţŞŢ]/.test(t)).map(([f]) => f);
check(cedilla.length === 0, "ș and ț everywhere, never ş or ţ", cedilla.join(", "));

console.log(`NOTE  Hero picture: ${existsSync(at(hero.dropIn)) ? hero.dropIn : `${hero.drawing}, until ${hero.dropIn} exists`}`);
check(existsSync(at(hero.dropIn)) || existsSync(at(hero.drawing)), "the hero has a picture", "npm run draw-hero");

const css = code.filter(([f]) => /^src\/(components\/sections|app)\/.*\.css$/.test(f));
const KB = 1024;

// Film: one place only. The copies are encoded again, so they are never equal to the originals.
// What must hold is that each was made from the original on record, and is still what was made.
const STORY = "src/components/sections/story/Film.tsx";
const originals = new Map(recorded.map(([sum, file]) => [file, sum]));
const VIDEO = /\.(mp4|webm|mov|m4v|ogv)$/i;
const videoFiles = [...srcFiles, ...publicFiles].filter((f) => VIDEO.test(f));
const expected = clips.map(({ output }) => path.join(CLIP_OUT, output));
const otherVideo = videoFiles.filter((f) => !expected.includes(f));
check(otherVideo.length === 0, "no video files but the three clips of the story", otherVideo.join(", "));
const clipFiles = await findClips();
console.log("\nFilm");
for (const [i, { id, output }] of clips.entries()) {
  const entry = film[i];
  const source = clipFiles[id][0];
  const copy = await readFile(at(CLIP_OUT, output)).catch(() => null);
  const problem = !source || clipFiles[id].length > 1
    ? "needs exactly one original"
    : !copy || entry?.id !== id
      ? "not synced"
      : entry.source !== source || entry.sourceSha256 !== originals.get(source)
        ? "made from another original than the one on record"
        : checksum(copy) !== entry.sha256
          ? "changed since it was made"
          : copy.length / KB > clipBudget.limit
            ? `${(copy.length / KB).toFixed(0)} KB, over ${clipBudget.limit.toFixed(0)} KB`
            : "";
  check(!problem, `clip ${i + 1}, ${id}, comes from its recorded original`, problem ? `${problem}: npm run sync-assets` : `${entry.width}x${entry.height}, ${(copy.length / KB).toFixed(0)} KB`);
  if (entry?.recipe === "copy") console.log(`NOTE  ${output} is the original as it is, sound included: install ffmpeg and sync again.`);
}
const still = await readFile(at(filmPoster)).catch(() => null);
check(Boolean(still) && checksum(still) === poster.sha256 && poster.sourceSha256 === film[0].sourceSha256, "the film's poster is the first frame of clip 1", still ? "" : "npm run sync-assets");

const players = code.filter(([, t]) => /<video\b|createElement\(["']video/.test(t)).map(([f]) => f);
check(players.length === 1 && players[0] === STORY, "<video> only in the story, never in the hero or in Specializări", players.join(", "));
const player = code.find(([f]) => f === STORY)?.[1] ?? "";
const tags = player.match(/<video\b[\s\S]*?\/>/g) ?? [];
const guarded = tags.length > 0 && tags.every((tag) => /\bmuted\b/.test(tag) && /\bplaysInline\b/.test(tag) && /preload="none"/.test(tag) && !/autoPlay|\bloop\b/.test(tag));
check(guarded, "every <video> is muted, inline, fetched late and never starts by itself");
check(
  /usePresence\(/.test(player) && /\{loaded && \(/.test(player) && /set\(running && wanted && !hidden\)/.test(player) && /prefers-reduced-motion/.test(player),
  "the film exists only near the screen, plays only on it, and rests with less motion preferred",
);
const presence = code.find(([f]) => f === "src/three/usePresence.ts")?.[1] ?? "";
check((presence.match(/new IntersectionObserver/g) ?? []).length === 3, "usePresence still watches the screen for it");
console.log("");

// The two canvases, and what may not have one
const canvases = code.filter(([f, t]) => f.startsWith("src/components/") && /@\/three\/scenes\//.test(t) && /dynamic\(/.test(t)).map(([f]) => path.basename(f, ".tsx"));
check(canvases.sort().join() === "Opening,Partner", "3D only in Reparăm and at QIWI", canvases.join(", "));
const flatOnly = code.filter(([f, t]) => /^src\/components\/(graphics|intro|sections\/story)\//.test(f) && /from ["'](three|@react-three)|<canvas\b/.test(t)).map(([f]) => f);
check(flatOnly.length === 0, "the hero's drawing and the story use no 3D", flatOnly.join(", "));
const bakery = code.filter(([, t]) => /from ["']sharp["']|require\(["']sharp/.test(t)).map(([f]) => f);
check(bakery.length === 0, "sharp is used by scripts only, never by the site", bakery.join(", "));
const flat = code.filter(([f]) => f.startsWith("src/components/sections/specialties/"));
const heavy = flat.filter(([, t]) => /from ["'](three|@react-three|@\/three)|<canvas\b/.test(t)).map(([f]) => f);
check(flat.length > 0 && heavy.length === 0, "Decodări, Software and Accesorii are plain 2D", heavy.join(", "));
const blurred = css.filter(([, t]) => /@keyframes[^}]*\{[^@]*?filter:/.test(t) || /transition[^;]*filter/.test(t)).map(([f]) => f);
check(blurred.length === 0, "filter is never animated", blurred.join(", "));
check(!/sessionStorage|localStorage/.test(all), "the intro remembers nothing, so it plays on every load");

// 3D models: raw_GSM is the source, public/models the copy, models.generated.ts the record
const { found, unknown, loose } = await findModels();
check(unknown.length + loose.length === 0, "every 3D file in raw_GSM belongs to a slot", [...unknown, ...loose].join(", "));
const slots = Object.entries(synced);
const stale = [];
console.log("\n3D models");
for (const [slot, entry] of slots) {
  const source = found[slot]?.[0];
  if (!source) {
    console.log(`  ${slot.padEnd(17)} no file: the generated stand-in is shown`);
    if (entry) stale.push(slot);
    continue;
  }
  const [raw, copy] = await Promise.all([readFile(at(source)), readFile(at("public/models", `${slot}.glb`)).catch(() => null)]);
  if (!copy || !entry || entry.source !== source || checksum(raw) !== entry.sha256 || checksum(copy) !== entry.sha256) stale.push(slot);
  const facts = inspect(raw);
  const size = raw.length / KB;
  const over = size > modelBudget.limit;
  const interim = interimModels.includes(slot);
  const remark = over ? (interim ? "WARN  over 1.2 MB, noted as interim" : "over 1.2 MB") : size > modelBudget.warn ? `WARN  above ${modelBudget.warn} KB` : "";
  console.log(
    `  ${slot.padEnd(17)} ${size.toFixed(0).padStart(5)} KB  ${facts.triangles.toLocaleString("en").padStart(7)} triangles  ` +
      `${facts.needs.map((n) => n.replace(/^(EXT|KHR)_/, "")).join(", ")}${remark && `  ${remark}`}`,
  );
  if (over && !interim) check(false, `${slot}.glb is at most 1.2 MB`, `${size.toFixed(0)} KB`);
  for (const [extension, folder] of [["KHR_draco_mesh_compression", "draco"], ["KHR_texture_basisu", "basis"]]) {
    if (facts.needs.includes(extension)) check(existsSync(at("public/decoders", folder)), `${slot}.glb has its ${folder} decoder`, "npm run sync-assets");
  }
}
// The page gives today's tablet a second lens (src/three/refine.ts). A corrected file needs no help.
if (found.tablet) {
  const { nodes = [], meshes = [], accessors = [] } = readHeader(await readFile(at(found.tablet[0])));
  const lens = nodes.find(({ name }) => name === "Lenses");
  const boxes = (meshes[lens?.mesh]?.primitives ?? []).map((part) => accessors[part.attributes.POSITION]);
  const span = (axis) => Math.max(...boxes.map(({ max }) => max[axis])) - Math.min(...boxes.map(({ min }) => min[axis]));
  const one = boxes.length > 0 && span(1) / span(0) < 1.33;
  console.log(`  NOTE  tablet.glb ${one ? "has one large rear lens: the page shows the two of an iPad Pro instead" : "is shown exactly as it comes"}`);
}
const triangles = slots.reduce((sum, [, entry]) => sum + (entry?.triangles ?? 0), 0);
const weight = slots.reduce((sum, [, entry]) => sum + (entry?.bytes ?? 0), 0) / KB;
console.log(`  ${"all together".padEnd(17)} ${weight.toFixed(0).padStart(5)} KB  ${triangles.toLocaleString("en").padStart(7)} triangles\n`);
check(stale.length === 0, "public/models matches raw_GSM, byte for byte", stale.length ? `run npm run sync-assets: ${stale.join(", ")}` : "");
const extra = publicFiles.filter((f) => MODEL.test(f) && !slots.some(([slot, entry]) => entry && f === `public/models/${slot}.glb`));
check(extra.length === 0, "nothing else in public/models", extra.join(", "));

// Links
const VERIFIED = {
  statusApp: "https://www.profygsm.ro/client/start.html",
  facebook: "https://www.facebook.com/profygsm/",
};
for (const [key, url] of Object.entries(VERIFIED)) check(links[key] === url, `${key} link is the verified URL`);
const strayLinks = code.filter(([f, t]) => f !== "src/content/site.ts" && /href=["'{`]+https?:/.test(t)).map(([f]) => f);
check(strayLinks.length === 0, "external links only come from content/site.ts", strayLinks.join(", "));

const statuses = await Promise.all(
  Object.entries(links).map(async ([key, url]) => {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(10_000),
        headers: { "user-agent": "Mozilla/5.0" },
      });
      await response.body?.cancel();
      return [key, response.status];
    } catch (error) {
      return [key, error.name];
    }
  }),
);
console.log("\nLive link status");
for (const [key, status] of statuses) console.log(`  ${key}: ${status}`);
const appStatus = statuses.find(([key]) => key === "statusApp")[1];
check(!(statusAppLive && appStatus !== 200), `statusAppLive is ${statusAppLive}, the app answers ${appStatus}`);
if (!statusAppLive && appStatus === 200) console.log("NOTE  The status app is back: set statusAppLive to true.");

const pending = paymentServices.filter((s) => s.enabled && s.needsConfirmation).map((s) => s.name);
if (pending.length) console.log(`NOTE  Shown but still to confirm with the shop: ${pending.join(", ")}`);

// JavaScript, measured from the build: what the page loads at once, and what waits for the 3D
const html = await readFile(at(".next/server/app/index.html"), "utf8").catch(() => null);
if (html) {
  const first = new Set(
    [...html.matchAll(/<script[^>]+src="\/_next\/([^"?]+)[^>]*>/g)].filter((m) => !/nomodule/i.test(m[0])).map((m) => m[1]),
  );
  const chunks = (await list(".next/static/chunks")).filter((f) => f.endsWith(".js")).map((f) => path.relative(".next", f));
  const kinds = [
    // Strings that survive minification and belong to one library or to this project.
    ["Three.js", /THREE\.WebGLRenderer|R3F:|WebGLRenderer: |EXT_meshopt|DRACOLoader|KTX2Loader|MeshoptDecoder/],
    ["motion", /framer-motion|motionValue|useMotionValue/],
    ["own", /dial-list|status-notice|În lucru|data-jumping|jumpend/],
  ];
  const size = { first: {}, later: {} };
  for (const file of new Set([...first, ...chunks])) {
    const text = await readFile(at(".next", file), "utf8").catch(() => "");
    const kind = kinds.find(([, sign]) => sign.test(text))?.[0] ?? "framework";
    const when = first.has(file) ? "first" : "later";
    size[when][kind] = (size[when][kind] ?? 0) + gzipSync(text).length;
  }
  const line = (bytes = 0) => `${(bytes / KB).toFixed(1)} KB`;
  console.log("\nJavaScript, gzipped");
  for (const kind of ["own", "motion", "framework"]) console.log(`  on first load, ${kind}: ${line(size.first[kind])}`);
  console.log(`  later, Three.js and scenes: ${line((size.later["Three.js"] ?? 0) + (size.later.own ?? 0))}`);
  check(!size.first["Three.js"], "no Three.js in the first load", line(size.first["Three.js"]));
  check((size.first.own ?? 0) < 45 * KB, "own JavaScript under 45 KB");
} else {
  console.log("\nNo production build found, so the JavaScript report was skipped.");
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;

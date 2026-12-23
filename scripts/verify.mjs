/**
 * Strict checks that need no browser. Run `npm run build` first for the JS report.
 *   - the original photos are byte-for-byte unchanged
 *   - every image on the site comes from raw_GSM or from profygsm.ro (no stock, nothing remote)
 *   - every .glb in raw_GSM is on the site, copied byte for byte, small enough and readable
 *   - Decodări, Software and Accesorii use no 3D, and nothing on the site uses video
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
import { hero, interimModels, logo, modelBudget, OUT_DIR, photos, RAW_DIRS } from "./assets.config.mjs";
import { checksum, findModels, inspect } from "./sync-models.mjs";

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

// Photos: every original in both folders is recorded, and none may change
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
check(changed.length === 0, `${recorded.length} original photos unchanged`, changed.join(", "));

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
check(unrecorded.length === 0, "every original photo is recorded with a checksum", unrecorded.join(", "));
const sources = [...photos.map((p) => p.source), logo.source];
const missing = sources.filter((f) => !known.has(f));
check(missing.length === 0, "every image traces to a recorded original", missing.join(", "));
const untraced = photos.filter(
  (p) => p.source.startsWith("raw_site/") && !p.url?.startsWith("https://www.profygsm.ro/wp-content/uploads/"),
);
check(untraced.length === 0, "every raw_site photo names its page on profygsm.ro", untraced.map((p) => p.source).join(", "));

const approved = new Set([
  ...photos.flatMap((p) => [p.output, p.soft].filter(Boolean).map((f) => path.join(OUT_DIR, f))),
  ...hero.layers,
  hero.dropIn,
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

console.log(`NOTE  Hero picture: ${existsSync(at(hero.dropIn)) ? hero.dropIn : "the drawing in public/images/teardown, until " + hero.dropIn + " exists"}`);

// The one canvas, and what may not be on it
const css = code.filter(([f]) => /^src\/(components\/sections|app)\/.*\.css$/.test(f));
const video = [...srcFiles, ...publicFiles].filter((f) => /\.(mp4|webm|mov|m4v|ogv)$/i.test(f));
const videoTags = code.filter(([, t]) => /<video\b|createElement\(["']video/.test(t)).map(([f]) => f);
check(video.length + videoTags.length === 0, "no video anywhere", [...video, ...videoTags].join(", "));
const flat = code.filter(([f]) => f.startsWith("src/components/sections/specialties/"));
const heavy = flat.filter(([, t]) => /from ["'](three|@react-three|@\/three)|<canvas\b/.test(t)).map(([f]) => f);
check(flat.length > 0 && heavy.length === 0, "Decodări, Software and Accesorii are plain 2D", heavy.join(", "));
const blurred = css.filter(([, t]) => /@keyframes[^}]*\{[^@]*?filter:/.test(t) || /transition[^;]*filter/.test(t)).map(([f]) => f);
check(blurred.length === 0, "filter is never animated", blurred.join(", "));
check(!/sessionStorage|localStorage/.test(all), "the intro remembers nothing, so it plays on every load");

// 3D models: raw_GSM is the source, public/models the copy, models.generated.ts the record
const KB = 1024;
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

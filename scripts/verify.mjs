/**
 * Strict checks that need no browser. Run `npm run build` first for the JS report.
 *   - the originals are byte-for-byte unchanged
 *   - every image on the site comes from raw_GSM or from profygsm.ro (no stock, nothing remote)
 *   - no names of staff, no cedilla letters
 *   - every .glb switched on in src/three/models.ts exists, is small enough and can be decoded
 *   - external links are the verified ones; their live status is reported
 *   - JavaScript, split into the site's own, Three.js, motion and the framework
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { paymentServices } from "../src/content/services.ts";
import { links, statusAppLive } from "../src/content/site.ts";
import { models } from "../src/three/models.ts";
import { OUT_DIR, RAW_DIRS, logo, photos } from "./assets.config.mjs";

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

// Originals: every file in both folders is recorded, and none may change
const recorded = (await readFile(at("scripts/originals.sha256"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => [line.slice(0, 64), line.slice(66)]);
const changed = [];
await Promise.all(
  recorded.map(async ([sum, file]) => {
    const data = await readFile(at(file)).catch(() => null);
    if (!data || createHash("sha256").update(data).digest("hex") !== sum) changed.push(file);
  }),
);
check(changed.length === 0, `${recorded.length} originals unchanged`, changed.join(", "));

// Provenance. An original may stay unused, but nothing on the page may come from anywhere else.
const [rawFiles, srcFiles, publicFiles] = await Promise.all([
  Promise.all(RAW_DIRS.map(list)).then((all) => all.flat()),
  list("src"),
  list("public"),
]);
const known = new Set(recorded.map(([, file]) => file));
const unrecorded = rawFiles.filter((f) => !known.has(f));
check(unrecorded.length === 0, "every original is recorded with a checksum", unrecorded.join(", "));
const sources = [...photos.map((p) => p.source), logo.source];
const missing = sources.filter((f) => !known.has(f));
check(missing.length === 0, "every image traces to a recorded original", missing.join(", "));
const untraced = photos.filter(
  (p) => p.source.startsWith("raw_site/") && !p.url?.startsWith("https://www.profygsm.ro/wp-content/uploads/"),
);
check(untraced.length === 0, "every raw_site photo names its page on profygsm.ro", untraced.map((p) => p.source).join(", "));

const approved = new Set([...photos.map((p) => path.join(OUT_DIR, p.output)), "src/app/icon.svg"]);
const strangers = [...srcFiles, ...publicFiles].filter((f) => IMAGE.test(f) && !approved.has(f));
check(strangers.length === 0, "no stock or unknown image files", strangers.join(", "));

const code = await Promise.all(
  srcFiles.filter((f) => /\.(tsx?|css)$/.test(f)).map(async (f) => [f, await readFile(at(f), "utf8")]),
);
const all = code.map(([, text]) => text).join("\n");
const remote = code.filter(([, t]) => /(url\(|src=|srcSet=)\s*["'{(`]*\s*https?:/i.test(t) || /<img\b/.test(t)).map(([f]) => f);
check(remote.length === 0, "no remote images and no raw <img> tags", remote.join(", "));
const notShown = photos.map((p) => p.output).filter((f) => !all.includes(`@/assets/shop/${f}`));
check(notShown.length === 0, "every prepared image is placed on the page", notShown.join(", "));

// Copy: the story is the shop's, and Romanian uses comma-below letters
const content = code.filter(([f]) => /^src\/(content|components|app)\//.test(f));
const named = content.filter(([, t]) => /\b(Emanuel|Maxim|Emi|Stefan|Ștefan)\b/.test(t)).map(([f]) => f);
check(named.length === 0, "no names of staff on the page", named.join(", "));
const cedilla = code.filter(([, t]) => /[şţŞŢ]/.test(t)).map(([f]) => f);
check(cedilla.length === 0, "ș and ț everywhere, never ş or ţ", cedilla.join(", "));

// 3D models
const KB = 1024;
const slots = Object.entries(models);
const files = publicFiles.filter((f) => /\.(glb|gltf)$/i.test(f));
const used = slots.flatMap(([slot, { glb }]) => (glb ? [[slot, glb]] : []));
const misnamed = used.filter(([slot, glb]) => glb !== `/models/${slot}.glb`).map(([slot]) => slot);
check(misnamed.length === 0, "every .glb is named after its slot", misnamed.join(", "));
for (const [slot, glb] of used) {
  const data = await readFile(at("public", glb)).catch(() => null);
  if (!data) {
    check(false, `${slot}: public${glb} exists`);
    continue;
  }
  const size = data.length / KB;
  check(size <= 1.2 * KB, `${slot}.glb is at most 1.2 MB`, `${size.toFixed(0)} KB`);
  if (size > 750 && size <= 1.2 * KB) console.log(`WARN  ${slot}.glb is above 750 KB. Aim for 150 to 650 KB.`);
  if (data.readUInt32LE(0) !== 0x46546c67) {
    check(false, `${slot}.glb is a binary glTF file`);
    continue;
  }
  const { extensionsRequired: needs = [] } = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString("utf8"));
  for (const [extension, folder] of [["KHR_draco_mesh_compression", "draco"], ["KHR_texture_basisu", "basis"]]) {
    if (needs.includes(extension)) {
      check(existsSync(at("public/decoders", folder)), `${slot}.glb has its ${folder} decoder`, "npm run decoders");
    }
  }
}
const idle = files.filter((f) => !used.some(([, glb]) => f === `public${glb}`));
if (idle.length) console.log(`NOTE  In public/models but not switched on in src/three/models.ts: ${idle.join(", ")}`);
console.log(`NOTE  3D slots: ${used.length} from .glb files, ${slots.length - used.length} generated`);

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
    ["own", /dial-list|status-title|În lucru|data-jumping|jumpend/],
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

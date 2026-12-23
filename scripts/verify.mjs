/**
 * Strict checks that need no browser. Run `npm run build` first for the JS report.
 *   - raw_GSM originals are byte-for-byte unchanged, and all of them are used
 *   - every image on the site comes from raw_GSM (nothing remote, nothing extra)
 *   - external links are the verified ones; their live status is reported
 */
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { paymentServices } from "../src/content/services.ts";
import { links, statusAppLive } from "../src/content/site.ts";
import { OUT_DIR, RAW_DIR, logo, photos, terminal } from "./assets.config.mjs";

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

// Originals
const recorded = (await readFile(at("scripts/originals.sha256"), "utf8"))
  .trim()
  .split("\n")
  .map((line) => [line.slice(0, 64), line.slice(66)]);
const changed = [];
await Promise.all(
  recorded.map(async ([sum, name]) => {
    const data = await readFile(at(RAW_DIR, name)).catch(() => null);
    if (!data || createHash("sha256").update(data).digest("hex") !== sum) changed.push(name);
  }),
);
check(changed.length === 0, `${recorded.length} originals in ${RAW_DIR} unchanged`, changed.join(", "));

// Provenance
const [rawFiles, srcFiles, publicFiles] = await Promise.all([list(RAW_DIR), list("src"), list("public")]);
const rawNames = rawFiles.map((f) => path.basename(f));
const sources = [...photos.map((p) => p.source), terminal.source, logo.source];
const unused = rawNames.filter((n) => !sources.includes(n));
const missing = sources.filter((n) => !rawNames.includes(n));
check(unused.length === 0, "every raw_GSM file is mapped", unused.join(", "));
check(missing.length === 0, "every mapped source exists in raw_GSM", missing.join(", "));

const outputs = [...photos.map((p) => p.output), terminal.output, terminal.poster].map((f) => path.join(OUT_DIR, f));
const approved = new Set([...outputs, "src/app/icon.svg"]);
const strangers = [...srcFiles, ...publicFiles].filter((f) => IMAGE.test(f) && !approved.has(f));
check(strangers.length === 0, "no image files from outside raw_GSM", strangers.join(", "));

const code = await Promise.all(
  srcFiles.filter((f) => /\.(tsx?|css)$/.test(f)).map(async (f) => [f, await readFile(at(f), "utf8")]),
);
const all = code.map(([, text]) => text).join("\n");
const remote = code.filter(([, t]) => /(url\(|src=|srcSet=)\s*["'{(`]*\s*https?:/i.test(t) || /<img\b/.test(t)).map(([f]) => f);
check(remote.length === 0, "no remote images and no raw <img> tags", remote.join(", "));
const notShown = [...photos.map((p) => p.output), terminal.output].filter((f) => !all.includes(`@/assets/shop/${f}`));
check(notShown.length === 0, "every prepared image is placed on the page", notShown.join(", "));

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

// JavaScript, measured from the built page
const html = await readFile(at(".next/server/app/index.html"), "utf8").catch(() => null);
if (html) {
  const files = [...new Set([...html.matchAll(/<script[^>]+src="\/_next\/([^"?]+)[^>]*>/g)].map((m) => m[0]))]
    .filter((tag) => !/nomodule/i.test(tag))
    .map((tag) => tag.match(/_next\/([^"?]+)/)[1]);
  const size = { own: 0, motion: 0, framework: 0 };
  for (const file of files) {
    const text = await readFile(at(".next", file), "utf8");
    // Strings that only exist in this project, or only in the motion library.
    const kind = /dial-list|status-title|device-detail/.test(text) ? "own" : /framer|motionValue/.test(text) ? "motion" : "framework";
    size[kind] += gzipSync(text).length;
  }
  console.log("\nJavaScript on first load, gzipped");
  for (const [kind, bytes] of Object.entries(size)) console.log(`  ${kind}: ${(bytes / 1024).toFixed(1)} KB`);
  check(size.own < 45 * 1024, "own JavaScript under 45 KB");
} else {
  console.log("\nNo production build found, so the JavaScript report was skipped.");
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;

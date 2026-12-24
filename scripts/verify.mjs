/**
 * Strict checks that need no browser. Run `npm run build` first for the JS report.
 *   - every original in raw_GSM and raw_site, 3D models included, is byte-for-byte unchanged
 *   - every image on the site comes from raw_GSM or from profygsm.ro (no stock, nothing remote)
 *   - 3D models are copied byte for byte, or, for the phone, its case, the console and the payment
 *     terminal, made from today's original by today's script, at most 750 KB, standing on the ground
 *   - exactly two 3D canvases on the whole page: the hero's, which goes on into Reparăm, and QIWI's
 *   - the hero shows today's 3D phone, and its one call line dials the shop
 *   - its four acts have a place each that links and the menu lead to, and nothing is left of what they replaced
 *   - every case wears the logo in the metal of the hero's processor, and every link inside the page has a goal
 *   - video lives in Povestea magazinului alone: the three clips of the shop, each encoded from
 *     the original on record, once more in 720 lines for phones, muted, fetched late and paused
 *     off screen
 *   - no lines between sections; Mărci never stops; Status holds no buttons; Locație leads to Google Maps
 *   - no names of staff, no cedilla letters
 *   - external links are the verified ones; their live status is reported
 *   - JavaScript, split into the site's own, Three.js, motion and the framework
 */
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { devices, paymentServices, specialties } from "../src/content/services.ts";
import { cases, casesNote } from "../src/content/hero.ts";
import { links, moved, sections, site, statusAppLive } from "../src/content/site.ts";
import { offered, terminalWords } from "../src/content/terminal.ts";
import { synced } from "../src/three/models.generated.ts";
import { clips as film, poster } from "../src/content/clips.generated.ts";
import { CLIP_OUT, clipBudget, clips, filmPoster, hero, interimModels, logo, modelBudget, OUT_DIR, photos, RAW_DIRS, rebuiltModels, smallOutput } from "./assets.config.mjs";
import { findClips } from "./sync-clips.mjs";
import { checksum, findModels, inspect, readHeader, readRecord, recipeOf } from "./sync-models.mjs";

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

// Every original in both folders is recorded, and none may change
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
check(changed.length === 0, `${recorded.length} originals unchanged: photos, clips and 3D models`, changed.join(", "));

// Provenance. An original may stay unused, but nothing on the page may come from anywhere else.
const [rawFiles, srcFiles, publicFiles] = await Promise.all([
  Promise.all(RAW_DIRS.map(list)).then((all) => all.flat()),
  list("src"),
  list("public"),
]);
const MODEL = /\.(glb|gltf|bin)$/i;
const known = new Set(recorded.map(([, file]) => file));
const unrecorded = rawFiles.filter((f) => !known.has(f));
check(unrecorded.length === 0, "every original is recorded with a checksum", unrecorded.length ? `${unrecorded.join(", ")}: new or replaced on purpose? Add it to scripts/originals.sha256` : "");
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
  hero.die,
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
const record = await readRecord();
const sumOf = async (file) => checksum(await readFile(at(file)).catch(() => Buffer.alloc(0)));
const [frame, drawing, die] = await Promise.all([hero.frame, hero.drawing, hero.die].map(sumOf));
check(
  frame === record.smartphone?.frameSha256 && frame === record.hero?.frameSha256 && drawing === record.hero?.drawing && die === record.hero?.die,
  "the hero's frame and lenses are those of today's 3D phone",
  "npm run draw-hero",
);
const source = (file) => code.find(([f]) => f === file)?.[1] ?? "";
const teardown = source("src/components/graphics/Teardown.tsx");
check((teardown.match(/<a\b/g) ?? []).length === 1 && /data-call\b[^>]*href=\{site\.phone\.href\}/.test(teardown) && site.phone.href === "tel:+40746277555", "one engraved line in the hero, and it dials the shop", site.phone.href);

const css = code.filter(([f]) => /^src\/(components\/sections|app)\/.*\.css$/.test(f));
const KB = 1024;

// Film: one place only. The copies are encoded again, so they are never equal to the originals.
// What must hold is that each was made from the original on record, and is still what was made.
const STORY = "src/components/sections/story/Film.tsx";
const originals = new Map(recorded.map(([sum, file]) => [file, sum]));
const VIDEO = /\.(mp4|webm|mov|m4v|ogv)$/i;
const videoFiles = [...srcFiles, ...publicFiles].filter((f) => VIDEO.test(f));
const expected = clips.flatMap(({ output }) => [output, smallOutput(output)]).map((file) => path.join(CLIP_OUT, file));
const otherVideo = videoFiles.filter((f) => !expected.includes(f));
check(otherVideo.length === 0, "no video files but the three clips of the story, each in two sizes", otherVideo.join(", "));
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
  // The phone's copy: the same original, the same part of the picture, and really what was made
  const [small, smallCopy] = [entry?.small, await readFile(at(CLIP_OUT, smallOutput(output))).catch(() => null)];
  const wrong = !small || !smallCopy
    ? "not synced"
    : entry.sourceSha256 !== originals.get(source)
      ? "made from another original than the one on record"
      : checksum(smallCopy) !== small.sha256 || !small.url.endsWith(`${smallOutput(output)}?v=${small.sha256.slice(0, 10)}`)
        ? "changed since it was made"
        : Math.abs(small.width / small.height - entry.width / entry.height) > 0.004
          ? "shows another part of the picture than the large one"
          : smallCopy.length / KB > clipBudget.small
            ? `${(smallCopy.length / KB).toFixed(0)} KB, over ${clipBudget.small} KB`
            : "";
  check(!wrong, `clip ${i + 1}, ${id}, has its copy for phones`, wrong ? `${wrong}: npm run sync-assets` : `${small.width}x${small.height}, ${(smallCopy.length / KB).toFixed(0)} KB`);
  if (entry?.recipe === "copy") console.log(`NOTE  ${output} is the original as it is, sound included: install ffmpeg and sync again.`);
}
const still = await readFile(at(filmPoster)).catch(() => null);
check(Boolean(still) && checksum(still) === poster.sha256 && poster.sourceSha256 === film[0].sourceSha256, "the film's poster is the first frame of clip 1", still ? "" : "npm run sync-assets");

const players = code.filter(([, t]) => /<video\b|createElement\(["']video/.test(t)).map(([f]) => f);
check(players.length === 1 && players[0] === STORY, "<video> only in the story, never in the hero or at the terminal", players.join(", "));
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
const stages = code.flatMap(([f, t]) => (t.match(/<Stage\b/g) ?? []).map(() => f));
const scenes = code.filter(([f]) => f.startsWith("src/three/scenes/")).map(([f]) => path.basename(f, ".tsx"));
check(canvases.sort().join() === "Opening,Partner" && stages.length === 2 && scenes.sort().join() === "Kiosk,Showcase", "exactly two 3D canvases on the page: the hero with Reparăm, and the QIWI terminal", canvases.join(", "));
const flatOnly = code
  .filter(([f, t]) => f.startsWith("src/components/") && !/\/(Opening|Partner)\.tsx$/.test(f) && /from ["'](three|@react-three|@\/three\/(Stage|scenes|useStage))|<canvas\b/.test(t))
  .map(([f]) => f);
check(flatOnly.length === 0, "everything else is flat, the map included", flatOnly.join(", "));
const bakery = code.filter(([, t]) => /from ["']sharp["']|require\(["']sharp/.test(t)).map(([f]) => f);
check(bakery.length === 0, "sharp is used by scripts only, never by the site", bakery.join(", "));

// The hero's four acts, and what they took the place of
const timeline = source("src/components/sections/opening/timeline.ts");
const acts = [...timeline.matchAll(/\{ id: "(\w+)", name: "[^"]+", from: ([\d.]+), at: ([\d.]+) \}/g)].map(([, id, from, at_]) => ({ id, from: Number(from), at: Number(at_) }));
const inMenu = sections.filter(({ within }) => within === "acasa").map(({ id }) => id);
check(
  acts.length === 4 && acts.slice(1).map(({ id }) => id).join() === specialties.map(({ id }) => id).join() && inMenu.join() === specialties.map(({ id }) => id).join() && acts.every(({ from, at: goal }, i) => goal >= from && goal < (acts[i + 1]?.from ?? 9)),
  "the hero plays four acts, and the menu leads into each",
  acts.map(({ id }) => id).join(", "),
);
const leftovers = code.filter(([f, t]) => f !== "src/content/site.ts" && /specializari|sections\/specialties\/|slot: "laptop"|"laptop":/.test(t)).map(([f]) => f);
check(leftovers.length === 0 && !srcFiles.some((f) => f.includes("/specialties/")) && !sections.some(({ id }) => id in moved) && Object.values(moved).every((id) => sections.some((one) => one.id === id)), "nothing is left of Specializări but the way from its old address", leftovers.join(", "));
check(devices.length === 5 && !devices.some(({ id }) => id === "laptop") && /Laptopuri: display, tastatură, porturi, mufe\. Curățăm și refacem lipiturile plăcii video/.test(devices.find(({ id }) => id === "desktop").repairs), "Reparăm has five stops, and laptop repairs are named in the PC's");
const looks = source("src/three/cases.ts");
check(cases.length === 4 && cases.every(({ id }) => new RegExp(`\\b${id}: \\{ color`).test(looks)) && /nu produse din stoc/.test(casesNote) && /\{casesNote\}/.test(source("src/components/sections/opening/Acts.tsx")), "four cases, each with a look of its own, and a note that they are illustrations");
const early = source("src/three/early.ts");
check(!/from ["']three/.test(`${early}${timeline}${source("src/three/pose.ts")}${source("src/three/framing.ts")}${source("src/three/terminalLayout.ts")}`) && /whenIdle\(/.test(source("src/components/sections/Opening.tsx")), "the hero's models are fetched in the first quiet moment, by code without Three.js");
// Whole @keyframes blocks, each to its own closing brace: a still filter elsewhere in the file is fine
const moves = (text) => text.match(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g) ?? [];
const blurred = code.filter(([f, t]) => f.endsWith(".css") && (moves(t).some((block) => /filter:/.test(block)) || /transition[^;]*filter/.test(t))).map(([f]) => f);
check(blurred.length === 0, "filter is never animated", blurred.join(", "));
check(!/sessionStorage|localStorage/.test(all), "the intro remembers nothing, so it plays on every load");

// 3D models: raw_GSM is the source, public/models the result, models.generated.ts and built.json the record
const { found, unknown, loose } = await findModels();
check(unknown.length + loose.length === 0, "every 3D file in raw_GSM belongs to a slot", [...unknown, ...loose].join(", "));
const slots = Object.entries(synced);
const stale = [];
console.log("\n3D models");
for (const [slot, entry] of slots) {
  const original = found[slot]?.[0];
  if (!original) {
    console.log(`  ${slot.padEnd(17)} no file: the generated stand-in is shown`);
    if (entry) stale.push(slot);
    continue;
  }
  const remade = slot in rebuiltModels;
  const [raw, result] = await Promise.all([readFile(at(original)), readFile(at("public/models", `${slot}.glb`)).catch(() => null)]);
  if (!result || !entry || entry.source !== original || entry.rebuilt !== remade || checksum(result) !== entry.sha256) {
    stale.push(slot);
    if (!result) continue;
  }
  if (!remade && checksum(raw) !== checksum(result)) stale.push(slot);
  if (remade) {
    const made = record[slot];
    const fresh = made?.sourceSha256 === checksum(raw) && made.recipe === (await recipeOf(slot)) && made.sha256 === checksum(result);
    if (!fresh) stale.push(slot);
  }
  const facts = inspect(result);
  const size = result.length / KB;
  const limit = remade ? modelBudget.rebuilt : modelBudget.limit;
  const interim = interimModels.includes(slot);
  const remark = size > limit ? `over ${limit.toFixed(0)} KB${interim ? ", noted as interim" : ""}` : size > modelBudget.warn ? `WARN  above ${modelBudget.warn} KB` : "";
  console.log(
    `  ${slot.padEnd(17)} ${size.toFixed(0).padStart(5)} KB  ${facts.triangles.toLocaleString("en").padStart(7)} triangles  ${remade ? "rebuilt" : "copied "}  ` +
      `${facts.needs.map((n) => n.replace(/^(EXT|KHR)_/, "")).join(", ")}${remark && `  ${remark}`}`,
  );
  if (size > limit && !interim) check(false, `${slot}.glb is at most ${limit.toFixed(0)} KB`, `${size.toFixed(0)} KB`);
  if (Math.abs(facts.low) > facts.size[1] * 0.005) check(false, `${slot}.glb stands on Y = 0`, `it starts at ${facts.low}`);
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
check(stale.length === 0, "every model is today's original, copied or rebuilt by today's script", stale.length ? `run npm run sync-assets: ${[...new Set(stale)].join(", ")}` : "");
const extra = publicFiles.filter((f) => MODEL.test(f) && !slots.some(([slot, entry]) => entry && f === `public/models/${slot}.glb`));
check(extra.length === 0, "nothing else in public/models", extra.join(", "));

// What the rebuilds are for
const partsOf = async (slot) => {
  const { nodes = [], meshes = [], materials = [] } = readHeader(await readFile(at("public/models", `${slot}.glb`)));
  return nodes.flatMap(({ name, mesh }) => (meshes[mesh]?.primitives ?? []).map(({ attributes, material }) => ({ name, attributes, material: materials[material] ?? {} })));
};
const [phone, ps5, shell, terminal] = await Promise.all(["smartphone", "console", "case", "payment-terminal"].map(partsOf));
// Vertex colours are multiplied into the material, so an old silver one would dull the new finish.
const NEW = /^(MatteWhite|DriveWhite)/;
const tinted = [...phone, ...shell, ...terminal, ...ps5.filter(({ material }) => NEW.test(material.name))].filter(({ attributes }) => "COLOR_0" in attributes);
check(tinted.length === 0, "no old vertex colours under the new finishes", [...new Set(tinted.map(({ name }) => name))].join(", "));
const coats = ["Main", "UltraWide", "Telephoto"].map((lens) => phone.find(({ material }) => material.name === `${lens}Front`)?.material.extensions?.KHR_materials_iridescence?.iridescenceThicknessMaximum);
check(coats.every(Boolean) && new Set(coats).size === 3, "the phone has three different rear lenses", coats.join(", "));
check([phone, terminal].every((parts) => parts.some(({ name, attributes }) => name === "Screen" && "TEXCOORD_0" in attributes)), "phone and terminal have a display the page can draw on");
const has = (parts, names) => names.filter((name) => !parts.some((one) => one.name === name));
const lacking = [...has(shell, ["Shell", "Lip", "Seat", "Logo", "Groove", "Tray", "TraySlot"]), ...has(terminal, ["Screen", "Sign", "LabelCash", "LabelCard", "LabelReceipt", "BillGlow", "CardGlow", "ReceiptGlow", "ShelfGlow", "Nfc1", "Nfc2", "Nfc3", "Logo"])];
check(lacking.length === 0, "case and terminal have every part the page works with", lacking.join(", "));
const metal = [shell, terminal].map((parts) => parts.find(({ material }) => material.name === "LogoFace")?.material.pbrMetallicRoughness ?? {});
check(metal.every(({ baseColorTexture, metallicFactor }) => baseColorTexture && Math.abs(metallicFactor - 0.62) < 0.01) && metal[0].baseColorFactor?.join() === metal[1].baseColorFactor?.join(), "the logo is the same brushed metal in the cases and in the terminal");
check(synced.case.bytes < 350 * KB, "the case weighs less than 350 KB", `${(synced.case.bytes / KB).toFixed(0)} KB`);
console.log("");

// Between the sections there is only air
const globals = source("src/app/globals.css");
const ruled = [
  /\.chapter\)?::(before|after)/.test(globals) && "globals.css",
  ...css.filter(([, t]) => /border-(block|top|bottom)[^;]*var\(--hair/.test(t.replace(/\.author \{[^}]*\}/, ""))).map(([f]) => f),
].filter(Boolean);
check(ruled.length === 0, "no divider lines between sections", ruled.join(", "));

// The order of the page, and of the dial
const page = source("src/app/page.tsx");
const order = ["<StatusFlow", "<Location", "<Brands", "<Contact"].map((tag) => page.indexOf(tag));
const ids = sections.map(({ id }) => id);
check(order.every((at_, i) => at_ > (order[i - 1] ?? 0)) && ids.indexOf("locatie") === ids.indexOf("status") + 1 && ids.indexOf("marci") === ids.indexOf("locatie") + 1, "Locație stands between Status and Mărci, on the page and in the dial");

const brands = `${source("src/components/sections/Brands.tsx")}${source("src/components/sections/Brands.module.css")}`;
check(!/<button|play-state|:hover|onPointer|paused/i.test(brands) && /infinite/.test(brands), "Mărci glides without a stop or a button");
const flow = source("src/components/sections/StatusFlow.tsx");
const run = Number(flow.match(/const RUN = ([\d.]+)/)?.[1]);
check(!/<button|<a\b|onClick|StatusAction|links\./.test(flow) && /createScrub/.test(flow) && run >= 1.6 && run <= 2, "Status is driven by the scroll alone", `held for ${run} screens`);
const users = code.filter(([f, t]) => f !== "src/components/StatusAction.tsx" && /import .*StatusAction/.test(t)).map(([f]) => f);
check(existsSync(at("src/components/StatusAction.tsx")) && users.length === 0, "StatusAction is kept for later and shown nowhere", users.join(", "));

const plan = source("src/components/sections/location/Location.tsx");
const pin = plan.match(/<a\b[^>]*styles\.pin[\s\S]*?>/)?.[0] ?? "";
check(/href=\{links\.googleListing\}/.test(pin) && /target="_blank"/.test(pin) && /rel="noopener noreferrer"/.test(pin), "the pin opens the shop's place on Google Maps in a new tab");
check(!/<iframe|maps\/embed|maps\.googleapis/.test(all), "no embedded map service");
const panel = source("src/components/sections/partner/Panel.tsx");
check(offered.length === 6 && /Înapoi la meniu/.test(terminalWords.back) && /\{say\.back\}/.test(panel) && /say\.back/.test(source("src/three/terminalScreen.ts")), "six services on the terminal's screen, each with a way back, in 3D and as ordinary buttons");
check(terminalWords.demo === "DEMO" && /fără valoare/.test(terminalWords.demoLines[0]), "the paper from the terminal says that it is no receipt");
const leaked = code.filter(([f, t]) => f !== "src/content/services.ts" && /needsConfirmation/.test(t)).map(([f]) => f);
check(leaked.length === 0, "notes about what is still to be confirmed never reach the page", leaked.join(", "));

// Links
const VERIFIED = {
  statusApp: "https://www.profygsm.ro/client/start.html",
  facebook: "https://www.facebook.com/profygsm/",
  googleListing: "https://www.google.com/maps?cid=10145241194401000974",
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

const pending = paymentServices.filter((s) => s.enabled && s.needsConfirmation);
if (pending.length) console.log(`NOTE  To confirm with the shop:${pending.map((s) => `\n        ${s.name}: ${s.needsConfirmation}`).join("")}`);

// JavaScript, measured from the build: what the page loads at once, and what waits for the 3D
const html = await readFile(at(".next/server/app/index.html"), "utf8").catch(() => null);
if (html) {
  const goals = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id));
  const lost = [...new Set([...html.matchAll(/href="#([^"]+)"/g)].map(([, id]) => id))].filter((id) => !goals.has(id));
  check(lost.length === 0 && sections.every(({ id }) => goals.has(id)), "every link inside the page has somewhere to go", lost.join(", "));
  const first = new Set(
    [...html.matchAll(/<script[^>]+src="\/_next\/([^"?]+)[^>]*>/g)].filter((m) => !/nomodule/i.test(m[0])).map((m) => m[1]),
  );
  const chunks = (await list(".next/static/chunks")).filter((f) => f.endsWith(".js")).map((f) => path.relative(".next", f));
  const kinds = [
    // Strings that survive minification and belong to one library or to this project.
    ["Three.js", /THREE\.WebGLRenderer|R3F:|WebGLRenderer: |EXT_meshopt|DRACOLoader|KTX2Loader|MeshoptDecoder/],
    ["motion", /framer-motion|motionValue|useMotionValue/],
    ["own", /dial-list|status-notice|Înapoi la meniu|data-jumping|jumpend/],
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

/**
 * Strict checks that need no browser. Run `npm run build` first: the last ones read the finished build.
 *   - every original in raw_GSM and raw_site, 3D models included, is byte-for-byte unchanged
 *   - every photograph on the site is the shop's own: a crop of an original on record that the shop itself
 *     published on profygsm.ro (no stock, nothing remote)
 *   - one 3D phone in one file, with four layers that come apart, and its cases: made from today's original by
 *     today's scripts, at most 750 KB each, standing on the ground
 *   - Three.js runs in one place, the hero. The map and the terminal are plain canvases without it
 *   - the hero's picture is a photograph of today's 3D phone, its one call line dials the shop, its acts keep their timing
 *   - the page is dark slate from end to end: every pair of ink and ground can be read, on glass over a white film too
 *   - video lives behind the glass card alone, each clip encoded from the original on record, muted, fetched late
 *   - every number that compares prices has a source and a day, and what is saved is worked out from them
 *   - the terminal is photographed from all round, and its live display lies exactly on every picture
 *   - on phones and tablets a swipe always moves the page
 *   - the story holds five years, each with a photograph of the shop, and no film; the floating menu is gone
 *   - the timeline has five stages, marks none as the visitor's own, and leads to the call
 *   - nothing on the page sounds like a draft, a demonstration or an excuse: what was taken out stays out
 *   - the terminal carries StartPay's name and no other, its former one is nowhere in the project, and its words can be read
 *   - the map is real, has every landmark, and is only fetched when Locație comes near
 *   - reviews are word for word what they were, and every highlight is part of one
 *   - the shop is open when it is open, in summer, in winter and on holidays
 *   - no names of staff, no cedilla letters; external links are the verified ones, their live status is reported
 *   - security: strict headers, a hash for every inline script of every page, no unknown file in public/
 *   - JavaScript, split into the site's own, Three.js, motion and the framework
 */
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { gzipSync } from "node:zlib";
import { journey, paymentPartner, paymentServices } from "../src/content/services.ts";
import { googleRating, reviews } from "../src/content/reviews.ts";
import { map, places, position } from "../src/content/iasi.generated.ts";
import { START_INK, START_LOGO, START_ORANGE, startpayPaths } from "../src/components/brand/startpay-paths.ts";
import { diplomas, history, story, trophy } from "../src/content/history.ts";
import { openNow } from "../src/lib/openNow.ts";
import { accessories, cases, casesNote, steps } from "../src/content/hero.ts";
import { front, SHEET, smallTurns, turns, VIEW } from "../src/content/turntable.generated.ts";
import { brandNew, devices, fees, repairs, saved, value } from "../src/content/value.ts";
import { PARTS } from "../src/three/layers.ts";
import { closedDates, links, moved, site, statusAppLive } from "../src/content/site.ts";
import { offered } from "../src/content/terminal.ts";
import { synced } from "../src/three/models.generated.ts";
import { clips as film, poster } from "../src/content/clips.generated.ts";
import { CLIP_OUT, clipBudget, clips, filmPoster, hero, logo, modelBudget, models, OUT_DIR, photos, RAW_DIRS, smallOutput, turntable } from "./assets.config.mjs";
import { builtPages, hashOf, inlineScripts } from "./csp.mjs";
import { findClips } from "./sync-clips.mjs";
import { checksum, findModels, inspect, readHeader, readRecord, recipeOf } from "./sync-models.mjs";
import { sumOfPictures, TURNTABLE } from "./sync-turntable.mjs";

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
const UPLOADS = "https://www.profygsm.ro/wp-content/uploads/";
const untraced = photos.filter(({ url }) => !url?.startsWith(UPLOADS));
check(untraced.length === 0, `all ${photos.length} photos are files the shop published on profygsm.ro`, untraced.map((p) => p.source).join(", "));

// The certificate must always be a direct crop of the recorded camera original.
const award = photos.find(({ output }) => output === "award-trophy.jpg");
const proof = await sharp(at(award.source)).rotate().extract(award.crop)
  .resize({ width: award.width, withoutEnlargement: true })
  .jpeg({ mozjpeg: true, ...award.jpeg }).toBuffer();
check(award.source === "raw_GSM/PROFYGSM Top 10k Trophy.jpg" &&
  proof.equals(await readFile(at(OUT_DIR, award.output))), "the award is a direct crop of the original shop photograph");

const approved = new Set([
  ...photos.flatMap((p) => [p.output, p.soft].filter(Boolean).map((f) => path.join(OUT_DIR, f))),
  hero.open,
  hero.apart,
  hero.die,
  filmPoster,
  "src/app/icon.svg",
  ...(await sumOfPictures()).files.map((file) => path.join(turntable.out, file)),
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

const record = await readRecord();
const sumOf = async (file) => checksum(await readFile(at(file)).catch(() => Buffer.alloc(0)));
const source = (file) => code.find(([f]) => f === file)?.[1] ?? "";
const [open, apart] = await Promise.all([hero.open, hero.apart].map(sumOf));
check(open === record.internals?.pictures?.hero && apart === record.internals?.pictures?.exploded, "the hero's two pictures are photographs of today's 3D phone", "npm run sync-assets");
{
  // A picture that is there but empty would pass every other check.
  const { data, info } = await sharp(at(hero.open)).resize({ width: 60 }).raw().toBuffer({ resolveWithObject: true });
  let solid = 0;
  const tones = new Set();
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i + 3] <= 200) continue;
    solid++;
    tones.add(`${data[i] >> 4},${data[i + 1] >> 4},${data[i + 2] >> 4}`);
  }
  check(solid / (info.width * info.height) > 0.85 && tones.size > 40, "and the first one really shows a phone", `${tones.size} different tones`);
}
const teardown = source("src/components/graphics/Teardown.tsx");
const heroControls = source("src/components/sections/opening/Acts.tsx");
check(!/<a\b/.test(teardown) && (heroControls.match(/<CallLink\b/g) ?? []).length === 1 && (source("src/components/CallLink.tsx").match(/data-call\b[^>]*href=\{site\.phone\.href\}/g) ?? []).length === 1 && site.phone.href === "tel:+40746277555", "one call link outside the rotating phone dials the shop", site.phone.href);

const css = code.filter(([f]) => /^src\/(components\/sections|app)\/.*\.css$/.test(f));
const KB = 1024;

// Film: one place only. The copies are encoded again, so they are never equal to the originals.
// What must hold is that each was made from the original on record, and is still what was made.
const FILM = "src/components/sections/valoare/Film.tsx";
const originals = new Map(recorded.map(([sum, file]) => [file, sum]));
const VIDEO = /\.(mp4|webm|mov|m4v|ogv)$/i;
const videoFiles = [...srcFiles, ...publicFiles].filter((f) => VIDEO.test(f));
const expected = clips.flatMap(({ output }) => [output, smallOutput(output)]).map((file) => path.join(CLIP_OUT, file));
const otherVideo = videoFiles.filter((f) => !expected.includes(f));
check(otherVideo.length === 0, "no video files but the three clips, each in two sizes", otherVideo.join(", "));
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
check(players.length === 1 && players[0] === FILM, "<video> behind the glass card alone: not in the hero, the story or at the terminal", players.join(", "));
const player = source(FILM);
const tags = player.match(/<video\b[\s\S]*?\/>/g) ?? [];
const guarded = tags.length > 0 && tags.every((tag) => /\bmuted\b/.test(tag) && /\bplaysInline\b/.test(tag) && /preload="none"/.test(tag) && !/autoPlay|\bloop\b/.test(tag));
check(guarded, "every <video> is muted, inline, fetched late and never starts by itself");
check(
  /usePresence\(/.test(player) && /\{loaded && \(/.test(player) && /set\(running && wanted && !hidden\)/.test(player) && /prefers-reduced-motion/.test(player),
  "the film exists only near the screen, plays only on it, and rests with less motion preferred",
);
check(/phone && small \? small\.url : url/.test(player), "phones get the small copies");
const presence = code.find(([f]) => f === "src/three/usePresence.ts")?.[1] ?? "";
check((presence.match(/new IntersectionObserver/g) ?? []).length === 3, "usePresence still watches the screen for it");
console.log("");

// Where Three.js runs, and which other canvases there are
const canvases = code.filter(([f, t]) => f.startsWith("src/components/") && /@\/three\/scenes\//.test(t)).map(([f]) => path.basename(f, ".tsx"));
const stages = code.flatMap(([f, t]) => (t.match(/<Stage\b/g) ?? []).map(() => f));
const threeScenes = code.filter(([f]) => f.startsWith("src/three/scenes/")).map(([f]) => path.basename(f, ".tsx"));
check(canvases.join() === "Opening" && stages.length === 1 && threeScenes.join() === "HeroPhone", "Three.js in one place only, on one stage: the hero's phone", `${canvases.join(", ")}, ${stages.length} stage`);
const heavy = code.filter(([f, t]) => f.startsWith("src/components/") && !/\/Opening\.tsx$/.test(f) && /from ["'](three|@react-three|@\/three\/(Stage|scenes|phone|cases|kit|paint|ModelViewer|loadGlb))/.test(t)).map(([f]) => f);
const drawnOn = code.filter(([f, t]) => f.startsWith("src/components/") && /<canvas\b|createElement\("canvas"\)/.test(t)).map(([f]) => path.basename(f, ".tsx")).sort();
const webgl = code.filter(([f, t]) => /getContext\("webgl/.test(t) && f !== "src/three/useStage.ts").map(([f]) => f);
check(heavy.length + webgl.length === 0 && drawnOn.join() === "CityMap,Turntable", "two plain canvases without it: the map and the terminal", [...heavy, ...webgl, ...drawnOn].join(", "));
const rig = source("src/three/phone.ts");
const frameOf = rig.slice(rig.indexOf("    step(pose, dt) {"), rig.indexOf("    knock: ()"));
check(frameOf.length > 400 && !/\bnew |\.clone\(|\.map\(|\.filter\(|\.\.\.|=> \{|\[\]/.test(frameOf) && /\.copy\(colour\)\.multiplyScalar/.test(frameOf), "taking the phone apart and lighting its layers leaves nothing behind in a frame");
const bakery = code.filter(([, t]) => /from ["']sharp["']|require\(["']sharp/.test(t)).map(([f]) => f);
check(bakery.length === 0, "sharp is used by scripts only, never by the site", bakery.join(", "));

// The hero's four acts. Their timing is part of the design, so a change here must be made on purpose.
const timeline = source("src/components/sections/opening/timeline.ts");
const acts = [...timeline.matchAll(/\{ id: "(\w+)", from: ([\d.]+), at: ([\d.]+) \}/g)].map(([, id, from, at_]) => ({ id, from: Number(from), at: Number(at_) }));
/** The page from top to bottom. */
const CHAPTERS = ["acasa", "servicii", "despre", "startpay", "premii", "status", "locatie", "marci", "recenzii", "contact"];
const places_ = [...CHAPTERS, ...acts.slice(1).map(({ id }) => id)];
check(
  acts.length === 6 && acts.slice(1).map(({ id }) => id).join() === [...steps, accessories].map(({ id }) => id).join() && acts.every(({ from, at: goal }, i) => goal >= from && goal < (acts[i + 1]?.from ?? 9)),
  "the hero plays six acts: the phone, its four layers, and its cases",
  acts.map(({ id }) => id).join(", "),
);
check(
  acts.map(({ from, at: goal }) => `${from}/${goal}`).join() === "0/0,0.5/1.35,1.95/2.6,3.2/3.85,4.4/5.05,5.75/6.45" && /RUN = 7\.6;/.test(timeline) && /--run: 7\.6;/.test(source("src/components/sections/Opening.module.css")) && /CASES = \[6\.2, 6\.56, 6\.9, 7\.24\]/.test(timeline),
  "the hero's acts and cases keep their timing",
);

// The first screen: a title on either side of the phone, the call above it, and nothing in the corners
const actsCss = source("src/components/sections/opening/Acts.module.css");
check(/writing-mode: vertical-rl/.test(actsCss) && /\{hero\.left\}/.test(heroControls) && /\{hero\.right\}/.test(heroControls) && heroControls.indexOf("<CallLink") < heroControls.indexOf("<h1") && !/<Logo\b|styles\.(brand|motto)/.test(heroControls), "the phone stands between two upright titles, with the call above it");
check(!srcFiles.some((f) => /nav\/Dial|useActiveSection/.test(f)) && !/position: fixed/.test(source("src/components/nav/Anchors.tsx")) && !/data-dial/.test(all), "no floating menu");

// What was there before v4 stays away
const gone = code.filter(([f, t]) => /[Rr]eparam\b|reparam-|Showcase|Platter|Carousel|DeviceDrawing|SwapDial|phoneScreens|terminalScreen|createDisplays/.test(`${f}${t}`)).map(([f]) => f);
const old = [...srcFiles, ...publicFiles].filter((f) => /reparam|\/(refine|DeviceDrawing|Kiosk|Ground)\.|procedural\/(?!smartphone)|models\/(smartphone|payment-terminal)\.glb/.test(f));
check(gone.length + old.length === 0 && !places_.some((id) => id in moved) && Object.values(moved).every((id) => places_.includes(id)) && ["decodari", "software", "specializari"].every((id) => id in moved), "nothing is left of the photo slideshow and the old displays, and links to them lead on", [...gone, ...old].join(", "));

// The card of glass: numbers with a source and a day, and nothing of ProfyGSM's that the shop has not confirmed
const card = `${source("src/components/sections/valoare/Card.tsx")}${source("src/components/sections/valoare/Valoare.tsx")}`;
const market = [...fees, brandNew, ...repairs.map(({ price }) => price)];
const DAY = /^20\d\d-\d\d-\d\d$/;
check(market.every(({ lei, url, read, what }) => lei > 0 && /^https:\/\/[\w.-]+\.ro\//.test(url) && DAY.test(read) && what), `all ${market.length} market prices have a page and a day`);
const newest = market.map(({ read }) => read).sort().at(-1);
const said = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${newest}T12:00:00Z`));
check(value.note.join(" ").includes(said) && /^Estimări din prețuri publice/.test(value.note[0]) && /Nu sunt prețurile ProfyGSM/.test(value.note[0]) && /animate pornind de la fotografii/.test(value.note[1]) && /value\.note\.map/.test(card), "the note says they are estimates, from when, and whose they are not", said);
const age = Math.round((Date.now() - Date.parse(newest)) / 86_400_000);
if (age > 90) console.log(`NOTE  The market prices in src/content/value.ts are ${age} days old: read them again.`);
check(repairs.every(({ price }, i) => saved(i).lei === brandNew.lei - price.lei && saved(i).share === Math.round((1 - price.lei / brandNew.lei) * 100)), "what is saved is worked out from them", repairs.map((_, i) => `${saved(i).lei} lei, ${saved(i).share}%`).join("; "));
check(value.views.map(({ id }) => id).join() === "diagnosticare,repari,garantie" && /role="tablist"/.test(card) && /ArrowRight/.test(card) && !/\d+\s*(luni|zile|ani)\b/i.test(JSON.stringify(value.care)), "three views, for keys and fingers, and no length of warranty that nobody has confirmed");
check(devices.join(" · ") === "Telefoane · Tablete · Laptopuri · PC · Console · Audio, TV & GPS", "one line names everything the shop repairs");
const spokenTo = [...steps, accessories].map(({ body }) => body).concat(value.title, value.text, value.note);
check(!/\b(voastr\w*|vostru|voi|dumneavoastră|dvs|\w+(ați|eți|iți))\b/i.test(spokenTo.join(" ")), "its words speak to one person, as the rest of the site does");
check(/height: calc\(\(var\(--run\) \* var\(--beat\) \+ 2\) \* 100svh\)/.test(source("src/components/sections/Opening.module.css")) && /margin-top: -100svh/.test(source("src/components/sections/valoare/Valoare.module.css")), "it rises over the hero, which is still held: no empty page between them");
// Phones and tablets: what a finger does, and what a browser's own bars take away
const sheetCss = source("src/components/sections/location/Location.module.css");
const upDown = /touch-action: pan-y pinch-zoom/;
check([source("src/components/sections/Opening.module.css"), source("src/components/sections/Partner.module.css"), sheetCss].every((text) => upDown.test(text)) && !/touch-action: none|overscroll-behavior: none/.test(all), "a swipe up or down over the phone, the terminal and the map belongs to the page");
const tallest = code.filter(([f, t]) => f.endsWith(".css") && t.split("\n").some((line, i, lines) => /\b100vh\b/.test(line) && !/\b100[ds]vh\b/.test(lines[i + 1] ?? ""))).map(([f]) => f);
check(tallest.length === 0, "no height counts on a screen without a browser's bars", tallest.join(", "));
check(/@media \(hover: none\) \{\s*\.intro \{\s*position: absolute/.test(source("src/components/intro/Intro.module.css")), "on touch screens the intro is not fixed, or Safari would keep its colour in its bars");
check(/links\.mapCredit/.test(source("src/components/sections/location/Location.tsx")) && !/\.note[^{}]*\{[^}]*display: none/.test(sheetCss.replace(/\.note span/g, "")), "the map names OpenStreetMap on every screen");
const looks = source("src/three/cases.ts");
check(cases.length === 4 && cases.every(({ id }) => new RegExp(`\\b${id}: \\{ color`).test(looks)) && !/Obsidian|Bleumarin|Fumuriu|Carbon/.test(casesNote) && /\{casesNote\}/.test(source("src/components/sections/opening/Acts.tsx")), "four cases, each with a look of its own, and a note that never says these four are for sale");
const early = source("src/three/early.ts");
check(!/from ["']three/.test(`${early}${timeline}${source("src/three/pose.ts")}${source("src/three/framing.ts")}${source("src/three/layers.ts")}`) && /whenIdle\(/.test(source("src/components/sections/Opening.tsx")), "the hero's models are fetched in the first quiet moment, by code without Three.js");
// Whole @keyframes blocks, each to its own closing brace: a still filter elsewhere in the file is fine
const moves = (text) => text.match(/@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g) ?? [];
const blurred = code.filter(([f, t]) => f.endsWith(".css") && (moves(t).some((block) => /filter:/.test(block)) || /transition[^;]*filter/.test(t))).map(([f]) => f);
check(blurred.length === 0, "filter is never animated", blurred.join(", "));
check(!/sessionStorage|localStorage/.test(all), "the intro remembers nothing, so it plays on every load");

// 3D models: raw_GSM is the source, public/models the result, models.generated.ts and built.json the record
const { found, unknown, loose } = await findModels();
check(unknown.length + loose.length === 0, "every 3D file in raw_GSM is known", [...unknown, ...loose].join(", "));
const slots = Object.entries(synced);
const stale = [];
console.log("\n3D models");
for (const [name, entry] of slots) {
  const original = found[models[name]?.source]?.[0];
  const [raw, result] = await Promise.all([readFile(at(original ?? "")).catch(() => Buffer.alloc(0)), readFile(at("public/models", `${name}.glb`)).catch(() => null)]);
  const made = record[name];
  if (!result || entry.source !== original || checksum(result) !== entry.sha256 || made?.sourceSha256 !== checksum(raw) || made.recipe !== (await recipeOf(models[name])) || made.sha256 !== entry.sha256) stale.push(name);
  if (!result) continue;
  const facts = inspect(result);
  const size = result.length / KB;
  console.log(`  ${name.padEnd(10)} ${size.toFixed(0).padStart(5)} KB  ${facts.triangles.toLocaleString("en").padStart(7)} triangles  ${facts.needs.map((n) => n.replace(/^(EXT|KHR)_/, "")).join(", ")}${size > modelBudget.warn ? `  WARN above ${modelBudget.warn} KB` : ""}`);
  if (size > modelBudget.limit) check(false, `${name}.glb is at most ${modelBudget.limit} KB`, `${size.toFixed(0)} KB`);
  if (Math.abs(facts.low) > facts.size[1] * 0.005) check(false, `${name}.glb stands on Y = 0`, `it starts at ${facts.low}`);
}
const triangles = slots.reduce((sum, [, entry]) => sum + entry.triangles, 0);
const weight = slots.reduce((sum, [, entry]) => sum + entry.bytes, 0) / KB;
console.log(`  ${"together".padEnd(10)} ${weight.toFixed(0).padStart(5)} KB  ${triangles.toLocaleString("en").padStart(7)} triangles\n`);
check(stale.length === 0 && slots.length === 2, "both models are made from today's original by today's scripts", stale.length ? `run npm run sync-assets: ${stale.join(", ")}` : "");
check(triangles < 70_000 && weight < 1000, "and are light enough for a phone");
// The map is a .bin too, and has a check of its own further down.
const extra = publicFiles.filter((f) => MODEL.test(f) && f !== "public/map/iasi.bin" && !slots.some(([slot, entry]) => entry && f === `public/models/${slot}.glb`));
check(extra.length === 0, "nothing else in public/models", extra.join(", "));

// What the phone is for: one file, every layer on a node of its own
const headerOf = async (name) => readHeader(await readFile(at("public/models", `${name}.glb`)));
const partsOf = async (name) => {
  const { nodes = [], meshes = [], materials = [] } = await headerOf(name);
  return nodes.flatMap(({ name: called, mesh }) => (meshes[mesh]?.primitives ?? []).map(({ attributes, material }) => ({ name: called, attributes, material: materials[material] ?? {} })));
};
const [phone, shell, { nodes }] = await Promise.all([partsOf("internals"), partsOf("case"), headerOf("internals")]);
const childrenOf = (name) => (nodes.find((node) => node.name === name)?.children ?? []).map((i) => nodes[i].name).sort().join();
check(
  childrenOf("LayerDisplay") === "Glass,Panel" && childrenOf("LayerCameras") === "Bodies,Optic1,Optic2,Optic3,Rings" && childrenOf("LayerBoard") === "Board,Die" && childrenOf("LayerPower") === "Cell,Coil,Foot" && Object.keys(PARTS).every((name) => nodes.some((node) => node.name === name)),
  "the phone comes apart into its four layers, and the page moves nothing that is not there",
);
check((source("src/three/models.ts").match(/synced\.\w+\.url/g) ?? []).join() === "synced.internals.url,synced.case.url", "one phone is fetched, once, and one case");
// Vertex colours are multiplied into the material, so an old silver one would dull the new finish.
const tinted = [...phone, ...shell].filter(({ attributes }) => "COLOR_0" in attributes);
check(tinted.length === 0, "no old vertex colours under the new finishes", [...new Set(tinted.map(({ name }) => name))].join(", "));
const coats = ["Main", "UltraWide", "Telephoto"].map((lens) => phone.find(({ material }) => material.name === `${lens}Front`)?.material.extensions?.KHR_materials_iridescence?.iridescenceThicknessMaximum);
check(coats.every(Boolean) && new Set(coats).size === 3, "the phone has three different rear lenses", coats.join(", "));
check(phone.some(({ material, attributes }) => material.name === "Screen" && "TEXCOORD_0" in attributes), "the phone has a display the page can draw on");
const lacking = ["Shell", "Lip", "Seat", "Logo", "Groove"].filter((name) => !shell.some((one) => one.name === name));
check(lacking.length === 0, "the case has every part the page works with", lacking.join(", "));
const metal = shell.find(({ material }) => material.name === "LogoFace")?.material.pbrMetallicRoughness ?? {};
check(metal.baseColorTexture && Math.abs(metal.metallicFactor - 0.62) < 0.01, "the logo in the cases is the brushed metal of the hero's processor");
// The terminal: photographs all round, each with a display that lies exactly on it
const { files: shots, sum: shotSum } = await sumOfPictures();
const placesText = await readFile(at(TURNTABLE), "utf8").catch(() => "");
const terminalRaw = await readFile(at(found[turntable.source]?.[0] ?? "")).catch(() => Buffer.alloc(0));
check(
  record.startpay?.pictures === shotSum && record.startpay.places === checksum(placesText) && record.startpay.sourceSha256 === checksum(terminalRaw) && record.startpay.recipe === `${await recipeOf(turntable)}-${checksum(JSON.stringify(turntable)).slice(0, 8)}`,
  "the terminal's pictures are made from today's original by today's script",
  "npm run sync-assets",
);
const weigh = async (list) => (await Promise.all(list.map(({ url }) => readFile(at("public", url.split("?")[0]))))).reduce((sum, { length }) => sum + length, 0) / KB;
const [allRound, forPhones, face] = await Promise.all([weigh(turns), weigh(smallTurns), weigh([{ url: front }])]);
check(turns.length === 48 && smallTurns.length === 24 && shots.length === 73 && allRound <= turntable.budget.all && forPhones <= turntable.budget.small && face <= turntable.budget.front, "48 pictures of it all round, 24 small ones for phones, one sharp front", `${allRound.toFixed(0)}, ${forPhones.toFixed(0)} and ${face.toFixed(0)} KB`);
const shapes = await Promise.all([turns[0].url, smallTurns[0].url, front].map(async (url) => sharp(at("public", url.split("?")[0])).metadata()));
check(shapes.every(({ width, height }) => Math.abs(width / height - VIEW.wide / VIEW.high) < 0.002) && turntable.size.wide === VIEW.wide && turntable.size.high === VIEW.high, "every picture has the shape of the camera's view, so nothing has to be fitted", shapes.map(({ width, height }) => `${width}x${height}`).join(", "));
const corner = ({ place: [a, b, c, d, e, f, g, h] }, x, y) => [(a * x + b * y + c) / (g * x + h * y + 1), (d * x + e * y + f) / (g * x + h * y + 1)];
const sheetAt = (turn) => [[0, 0], [SHEET.wide, 0], [SHEET.wide, SHEET.high], [0, SHEET.high]].map(([x, y]) => corner(turn, x, y));
const facing = turns.filter(({ angle }) => Math.abs(angle) < 70);
const strayed = facing.filter((turn) => sheetAt(turn).some(([x, y]) => x < 0 || y < 0 || x > VIEW.wide || y > VIEW.high * 0.4) || sheetAt(turn)[1][0] <= sheetAt(turn)[0][0]);
const straight = sheetAt(turns.find(({ angle }) => angle === 0));
check(strayed.length === 0 && Math.abs(straight[0][0] + straight[1][0] - VIEW.wide) < 1 && Math.abs(straight[0][1] - straight[1][1]) < 0.5, `the display lies inside all ${facing.length} pictures that show it, and level on the front`);
const table = source("src/components/sections/partner/Turntable.tsx");
const partnerCss = source("src/components/sections/Partner.module.css");
check(/const \[LEANS, LOST\] = \[58, 70\]/.test(table) && /visibility = lean >= LOST \? "hidden"/.test(table) && /pointerEvents = lean >= LEANS \? "none"/.test(table) && !/object-fit/.test(partnerCss), "turned away it can neither be seen nor pressed, and no picture is stretched to fit");
check(/<Image src=\{front\}/.test(table), "its front is an ordinary picture, there without any script");
{
  const { data } = await sharp(at("public", front.split("?")[0])).extract({ left: 260, top: 1500, width: 120, height: 120 }).resize(1, 1).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const [red, green, blue] = data;
  check(red > 190 && green > 70 && green < 150 && blue < 80, "a matte orange cabinet", `rgb ${red} ${green} ${blue}`);
}
const kiosk = await readFile(at("scripts/models/kiosk.py"), "utf8");
check(!/inlay|logo-paths/.test(kiosk) && !turntable.reads.some((file) => file.includes("logo-paths")) && /startpay-paths/.test(kiosk), "no PROFYGSM on the terminal, only StartPay");
const light = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
const display = source("src/components/sections/partner/Display.tsx");
check(/startpayPaths\.start/.test(display) && /startpayPaths\.pay/.test(display) && /\.head \{[^}]*background: var\(--start-ink\)/.test(partnerCss) && Object.values(startpayPaths).every((d) => /^M[MLHVCAZ\d .-]+Z$/.test(d)), "the display's header carries StartPay's own wordmark on its ink");
const pairs = [[START_INK, "#ffffff"], [START_INK, START_LOGO], [START_ORANGE, START_INK]].map(([a, b]) => contrast(a, b));
check(pairs.every((ratio) => ratio > 4.5), "and its words can be read", pairs.map((ratio) => `${ratio.toFixed(1)}:1`).join(", "));
// The company had another name until 2023. Spelled so that this line does not find itself.
const FORMER = /q[i]wi/i;
const everyFile = [...srcFiles, ...publicFiles, ...(await list("scripts"))];
const former = (await Promise.all(everyFile.map(async (f) => (FORMER.test(f) || FORMER.test((await readFile(at(f))).toString("latin1")) ? f : null)))).filter(Boolean);
check(former.length === 0 && paymentPartner.name === "StartPay" && paymentPartner.label === "Partener StartPay", "the terminal's former name is in no source, script, picture or model", former.join(", "));

// Dark slate from end to end, and everything on it can be read
const tokens = source("src/styles/tokens.css");
const token = (name) => tokens.match(new RegExp(`--${name}: (#[0-9a-f]{6});`))?.[1] ?? "#000000";
const grounds = ["ground-deep", "ground", "surface", "surface-high"];
const read = [
  ...grounds.flatMap((ground) => [["ink", ground, 7], ["ink-soft", ground, 4.5], ["ice", ground, 4.5], ["yellow", ground, 4.5]]),
  ["etched", "steel", 4.5], ["ground", "ink", 7], ["ground", "yellow", 7],
].map(([ink, ground, least]) => ({ ink, ground, least, ratio: contrast(token(ink), token(ground)) }));
const faint = read.filter(({ ratio, least }) => ratio < least);
check(faint.length === 0 && grounds.every((name) => light(token(name)) < 0.03), `dark slate, and all ${read.length} pairs of ink and ground can be read`, faint.map(({ ink, ground, ratio }) => `${ink} on ${ground} ${ratio.toFixed(1)}:1`).join(", ") || `the least is ${Math.min(...read.map(({ ratio }) => ratio)).toFixed(1)}:1`);
{
  // The worst that can lie under the glass is a white film: first darkened by the glass itself, then covered by its slate.
  const glassCss = source("src/components/sections/valoare/Valoare.module.css");
  const dims = [...glassCss.matchAll(/ {2}backdrop-filter: blur\((\d+)px\) saturate\([\d.]+\) brightness\(([\d.]+)\)/g)].map(([, blur, dim]) => ({ blur: Number(blur), dim: Number(dim) }));
  const panes = [...(glassCss.match(/\.card \{[^}]*?background: linear-gradient\(([^;]+)\);/)?.[1] ?? "").matchAll(/rgb\((\d+) (\d+) (\d+) \/ ([\d.]+)\)/g)].map((m) => m.slice(1).map(Number));
  const worst = dims.flatMap(({ dim }) => panes.map(([r, g, b, a]) => `#${[r, g, b].map((v) => Math.round(v * a + 255 * dim * (1 - a)).toString(16).padStart(2, "0")).join("")}`));
  const [big, small] = ["ink", "ink-glass"].map((ink) => Math.min(...worst.map((ground) => contrast(token(ink), ground))));
  check(worst.length >= 9 && big >= 7 && small >= 4.5, "on the glass too, even over a white film", `${big.toFixed(1)}:1 and ${small.toFixed(1)}:1`);
  check(dims.slice(1).length >= 2 && dims.slice(1).every(({ blur }) => blur >= 10 && blur <= 12) && /\.frame \{[^}]*isolation: isolate/.test(glassCss), "phones get a small blur, on a frame of its own", dims.map(({ blur }) => `${blur}px`).join(", "));
}
const layout = source("src/app/layout.tsx");
check(layout.includes(`themeColor: "${token("ground")}"`) && /color-scheme: dark/.test(source("src/app/globals.css")), "a phone browser's bars, and its scrollbars, are the page's own slate", token("ground"));
const LIGHT = /#f3f6f9|#212756|#171b40|#10143a|#4d547f|#0049b7|#eff3f8|#e8edf5|rgb\((33 39 86|23 27 64)|var\(--(navy|bench|white|navy-soft|navy-deep|sign)\)/i;
const pale = code.filter(([f, t]) => /\.(css|tsx?)$/.test(f) && !f.startsWith("src/three/procedural/") && f !== "src/three/paint.ts" && LIGHT.test(t)).map(([f]) => f);
check(pale.length === 0, "nothing is left of the light page's colours", pale.join(", "));

check(synced.case.bytes < 350 * KB, "the case weighs less than 350 KB", `${(synced.case.bytes / KB).toFixed(0)} KB`);
console.log("");

// Between the sections there is only air
const globals = source("src/app/globals.css");
const ruled = [
  /\.chapter\)?::(before|after)/.test(globals) && "globals.css",
  ...css.filter(([, t]) => /border-(block|top|bottom)[^;]*var\(--hair/.test(t.replace(/\.author \{[^}]*\}/, ""))).map(([f]) => f),
].filter(Boolean);
check(ruled.length === 0, "no divider lines between sections", ruled.join(", "));

// The order of the page
const page = source("src/app/page.tsx");
const order = ["<Opening", "<Valoare", "<Story", "<Partner", "<Awards", "<StatusFlow", "<Location", "<Brands", "<Reviews", "<Contact"].map((tag) => page.indexOf(tag));
const ids = CHAPTERS.filter((id) => new RegExp(`id="${id}"`).test(all));
check(order.every((at_, i) => at_ > (order[i - 1] ?? 0)) && ids.length === CHAPTERS.length, "ten chapters in one order, with the reviews right before the end");

const tale = source("src/components/sections/story/Story.tsx");
check(history.map(({ year }) => year).join() === "1998,2000,2012,2018,Azi" && !("note" in story) && /încercăm să fim cei mai Profy/.test(history.at(-1).text) && /history\.map/.test(tale) && !srcFiles.some((f) => /story\/(Ribbon|shape)/.test(f)), "the story holds five years, and ends with the shop's own words");
const told = [...tale.matchAll(/@\/assets\/shop\/(story-\w+\.jpg)/g)].map(([, file]) => photos.find(({ output }) => output === file));
check(told.length === 5 && told.every((photo) => photo && known.has(photo.source) && photo.url.startsWith(UPLOADS)) && new Set(told.map(({ source: from }) => from)).size === 5 && !/<video|Film|clips/.test(tale), "each with a photograph of the shop, five different ones, and no film");

const brands = `${source("src/components/sections/Brands.tsx")}${source("src/components/sections/Brands.module.css")}`;
check(!/<button|play-state|:hover|onPointer|paused/i.test(brands) && /infinite/.test(brands), "Mărci glides without a stop or a button");
const flow = source("src/components/sections/StatusFlow.tsx");
check(journey.map(({ name }) => name).join() === "Predare aparat,Diagnostic & Piese,În lucru,Verificare finală,Gata de ridicare" && /journey\.map/.test(flow) && /<CallLink/.test(flow), "all five stages are there to be read, with a direct call beside them");
check(!/<input|<form|fetch\(|StatusAction|links\.statusApp|aria-current/.test(flow), "the timeline looks nothing up, and marks no stage as the visitor's own");
const honours = source("src/components/sections/Awards.tsx");
check(trophy.place === "Locul 1 la nivel județean" && ["a VIII-a", "2016", "PROFYGSM TEAM SRL", "5 octombrie 2017"].every((value) => trophy.facts.some((fact) => fact.value === value)) && trophy.facts.some(({ value }) => value.startsWith("CAEN 9512")) && !/ani la rând|consecutiv|cel mai bun/i.test(JSON.stringify([trophy, diplomas])), "the award says what the certificate says, and no more");
check(diplomas.map(({ id }) => id).join() === "2015,2017" && !/\shidden=|aria-expanded/.test(honours) && /aria-label=\{trophy\.zoom\}/.test(honours), "both diplomas are always in sight, and the photo opens without a label on it");
const users = code.filter(([f, t]) => f !== "src/components/StatusAction.tsx" && /import .*StatusAction/.test(t)).map(([f]) => f);
check(existsSync(at("src/components/StatusAction.tsx")) && users.length === 0, "StatusAction is kept for later and shown nowhere", users.join(", "));

const where = source("src/components/sections/location/Location.tsx");
const cityMap = source("src/components/sections/location/CityMap.tsx");
const pin = where.match(/<a\b[^>]*styles\.shop[\s\S]*?>/)?.[0] ?? "";
check(/href=\{links\.googleListing\}/.test(pin) && /target="_blank"/.test(pin) && /rel="noopener noreferrer"/.test(pin), "the pin opens the shop's place on Google Maps in a new tab");
const mapFile = await readFile(at("public/map/iasi.bin")).catch(() => Buffer.alloc(0));
check(checksum(mapFile) === map.sha256 && map.url.endsWith(map.sha256.slice(0, 10)) && map.buildings > 5000, "the map is the stored city, building by building", `${map.buildings.toLocaleString("en")} buildings, ${(mapFile.length / KB).toFixed(0)} KB`);
const landmarks = ["Tg. Cucu", "Palas", "Podu Roș", "Podul Tudor", "Iulius Mall", "Campusul Tudor Vladimirescu", "Stația Bucșinescu"].filter((name) => !where.includes(name));
check(landmarks.length === 0 && Object.values(places).every(({ x, y }) => Math.abs(x) < 2200 && Math.abs(y) < 1400), "every landmark is on it, at its real place", landmarks.join(", "));
const spot = `${position.lat.toFixed(5)},${position.lon.toFixed(5)}`;
check(["directions", "waze", "appleMaps"].every((key) => new RegExp(`links\\.${key}\\b`).test(where)) && [links.waze, links.appleMaps].every((url) => decodeURIComponent(url).includes(spot)), "three ways to be led there, all to the same door", spot);
check((cityMap.match(/fetch\(/g) ?? []).length === 1 && /if \(!mounted \|\| city\.current\) return;/.test(cityMap) && !code.some(([f, t]) => f !== "src/components/sections/location/CityMap.tsx" && /map\.url/.test(t)), "the city is fetched once, and only when Locație comes near");
check(!/<iframe|maps\/embed|maps\.googleapis/.test(all), "no embedded map service");
const panel = source("src/components/sections/partner/Panel.tsx");
check(offered.length === 6 && offered.every(({ pays }) => pays.length > 0) && /onChoose\(i\)/.test(panel) && /offered\.map/.test(display) && /pays\.join/.test(display) && /data-tile=/.test(display), "six services, chosen on the terminal's screen or by ordinary buttons, with what each covers");
check(paymentServices.every((service) => !("steps" in service)) && !/receipt(Picture|s)|demonstrat/i.test(`${panel}${display}${source("src/components/sections/Partner.tsx")}`), "nobody is taught how to use a payment terminal");
const leaked = code.filter(([f, t]) => f !== "src/content/services.ts" && /needsConfirmation/.test(t)).map(([f]) => f);
check(leaked.length === 0, "notes about what is still to be confirmed never reach the page", leaked.join(", "));

// Reviews: other people's words. Their checksum is that of the reviews as they were copied from the listing.
const verbatim = checksum(JSON.stringify(reviews.map(({ author, stars, text }) => [author, stars, text])));
check(verbatim === "6ba534279d1d56c649dd02174c4aca9622828fcd6a2777168c87920570269c36", "the reviews are word for word as they were copied", verbatim.slice(0, 10));
check(reviews.every(({ text, marks }) => marks.length > 0 && marks.every((mark) => text.includes(mark))), "every highlight is part of its review, letter for letter");
check(googleRating.score === "4,6" && googleRating.count === 153 && /\{googleRating\.readOn\}/.test(source("src/components/sections/Reviews.tsx")) && /links\.googleListing/.test(source("src/components/sections/Reviews.tsx")) && /\[…\] arată unde am scurtat/.test(source("src/components/sections/Reviews.tsx")), "the score has its date, its source and the note about cuts");

// Open or closed, by the clock in Iași
const moments = [
  ["2027-01-11T07:00:00Z", true, "Monday 09:00 in winter"],
  ["2027-01-11T06:59:00Z", false, "Monday 08:59 in winter"],
  ["2027-07-12T06:00:00Z", true, "Monday 09:00 in summer"],
  ["2027-07-12T14:59:00Z", true, "Monday 17:59 in summer"],
  ["2027-07-12T15:00:00Z", false, "Monday 18:00 in summer"],
  ["2027-07-10T10:59:00Z", true, "Saturday 13:59"],
  ["2027-07-10T11:00:00Z", false, "Saturday 14:00"],
  ["2027-07-11T09:00:00Z", false, "Sunday noon"],
  ["2026-12-25T10:00:00Z", false, "Christmas, a Friday"],
  ["2026-12-01T10:00:00Z", false, "the National Day, a Tuesday"],
];
const misjudged = moments.filter(([moment, open]) => openNow(new Date(moment)).open !== open).map(([, , name]) => name);
check(misjudged.length === 0, `open or closed is right at ${moments.length} moments, on both sides of the clock change`, misjudged.join(", "));
check(openNow(new Date("2026-12-24T17:00:00Z")).next === "deschidem luni la 09:00" && openNow(new Date("2027-07-09T16:00:00Z")).next === "deschidem mâine la 09:00", "and it knows when the shop opens next, holidays included");
check(["01-01", "01-02", "05-01", "08-15", "11-30", "12-01", "12-25", "12-26"].every((date) => closedDates.includes(date)) && closedDates.every((date) => /^(\d{4}-)?\d{2}-\d{2}$/.test(date)), "the fixed legal holidays are in the list");
const end = source("src/components/sections/Contact.tsx");
check(/<OpenNow \/>/.test(end) && /<PhoneNumber \/>/.test(end) && /<CopyNumber \/>/.test(end) && /links\.privacy/.test(end) && /© 2026/.test(end) && /clipboard\.writeText\(site\.phone\.display\)/.test(source("src/components/sections/CopyNumber.tsx")), "the page ends with the number, a way to copy it, and whether anybody is there");

// What was taken out stays out: in the source, and further down in the finished page.
const BANNED = [
  "Exemplu", "Fotografiile arată", "Arată-mi cum merge", "Cum merge", "Înapoi la meniu", "Încă o dată", "Pasul ", "DEMO", "fără valoare", "Chitanța adevărată",
  "Mărește fotografia", "Ascunde diplomele", "Vezi și diplomele", "Vezi înainte", "Vezi după", "nu produse din stoc", "Ilustrații", "Trage ca să rotești, atinge", "Se încarcă",
  "nu merge momentan", "model 3D", "de probă", "orientativ", "simulare", "ilustrativ", "demonstrativ", "provizoriu", "în curând", "prima ei aniversare",
];
const banned = (text) => BANNED.filter((words) => text.includes(words));
// The words a visitor can meet are in strings and in the markup; comments and imports are not among them.
const spoken = code.filter(([f]) => /\.tsx?$/.test(f)).map(([f, t]) => [f, t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "").replace(/^\s*needsConfirmation:.*$/gm, "")]);
const relapsed = spoken.flatMap(([f, t]) => banned(t).map((words) => `${words} in ${f}`));
check(relapsed.length === 0, "nothing sounds like a draft, a demonstration or an excuse", relapsed.join(", "));

// Links
const VERIFIED = {
  statusApp: "https://www.profygsm.ro/client/start.html",
  facebook: "https://www.facebook.com/profygsm/",
  googleListing: "https://www.google.com/maps?cid=10145241194401000974",
};
for (const [key, url] of Object.entries(VERIFIED)) check(links[key] === url, `${key} link is the verified URL`);
const strayLinks = code.filter(([f, t]) => f !== "src/content/site.ts" && /href=["'{`]+https?:/.test(t)).map(([f]) => f);
check(strayLinks.length === 0, "external links only come from content/site.ts", strayLinks.join(", "));

// Security, as far as the source shows it
const sinks = code.filter(([f, t]) => f !== "src/components/intro/InlineScript.tsx" && /dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML|\beval\(|new Function\(/.test(t)).map(([f]) => f);
check(sinks.length === 0 && /<InlineScript html=\{script\}/.test(source("src/components/intro/Intro.tsx")), "no HTML is injected but the intro's own fixed script", sinks.join(", "));
const tabs = code.flatMap(([f, t]) => (t.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []).filter((tag) => !/rel="noopener noreferrer"/.test(tag)).map(() => f));
check(tabs.length === 0, "every link to a new tab is noopener and noreferrer", tabs.join(", "));
const chatty = code.filter(([, t]) => /console\.(log|debug|info)|debugger/.test(t)).map(([f]) => f);
const secrets = [...code, ["next.config.ts", await readFile(at("next.config.ts"), "utf8")]].filter(([, t]) => /(gh[pousr]_\w{20,}|sk-[\w-]{20,}|AKIA[0-9A-Z]{16}|AIza[\w-]{30,}|-----BEGIN)/.test(t)).map(([f]) => f);
check(chatty.length + secrets.length === 0, "no debug output and nothing that looks like a key", [...chatty, ...secrets].join(", "));
const PUBLIC = /^public\/(images\/(teardown|story)\/[\w-]+\.webp|images\/startpay\/(\d\d(-s)?|front)\.webp|models\/(internals|case)\.glb|videos\/story-[\w-]+\.mp4|map\/iasi\.bin|decoders\/.+)$/;
const odd = publicFiles.filter((f) => !PUBLIC.test(f));
check(odd.length === 0, "public/ holds only what the page shows", odd.join(", "));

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
  check(lost.length === 0 && places_.every((id) => goals.has(id)), "every link inside the page has somewhere to go", lost.join(", "));
  const first = new Set(
    [...html.matchAll(/<script[^>]+src="\/_next\/([^"?]+)[^>]*>/g)].filter((m) => !/nomodule/i.test(m[0])).map((m) => m[1]),
  );
  const chunks = (await list(".next/static/chunks")).filter((f) => f.endsWith(".js")).map((f) => path.relative(".next", f));
  const kinds = [
    // Strings that survive minification and belong to one library or to this project.
    ["Three.js", /THREE\.WebGLRenderer|R3F:|WebGLRenderer: |EXT_meshopt|DRACOLoader|KTX2Loader|MeshoptDecoder/],
    ["motion", /framer-motion|motionValue|useMotionValue/],
    ["own", /data-jumping|jumpend|Reparat corect costă|Ce vrei să plătești/],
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
  check(!html.includes("iasi.bin") && !/<link[^>]+(\.mp4|\.glb|startpay)/.test(html) && !/<video/.test(html), "neither the city, nor a clip, nor a model, nor the terminal is asked for by the first load");
  const words = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ");
  const scripts = await Promise.all(chunks.map((file) => readFile(at(".next", file), "utf8")));
  const back = [...banned(words), ...banned(scripts.filter((text) => kinds[2][1].test(text)).join("\n"))];
  check(back.length === 0, "none of the words taken out is in the finished page or its scripts", [...new Set(back)].join(", "));

  // The headers of the finished build, and whether each inline script of each page may run under them
  const manifest = JSON.parse(await readFile(at(".next/routes-manifest.json"), "utf8"));
  const everywhere = Object.fromEntries((manifest.headers.find(({ source: from }) => from === "/:path*")?.headers ?? []).map(({ key, value }) => [key, value]));
  const policy = everywhere["Content-Security-Policy"] ?? "";
  const rule = (name) => policy.match(new RegExp(`(?:^|; )${name} ([^;]+)`))?.[1] ?? "";
  check(
    /max-age=\d{8}/.test(everywhere["Strict-Transport-Security"] ?? "") && everywhere["X-Content-Type-Options"] === "nosniff" && everywhere["X-Frame-Options"] === "DENY" && rule("frame-ancestors") === "'none'" && everywhere["Referrer-Policy"] === "strict-origin-when-cross-origin" && /camera=\(\)/.test(everywhere["Permissions-Policy"] ?? ""),
    "every security header is in the build",
  );
  check(!/unsafe-inline|'unsafe-eval'/.test(rule("script-src")) && /'wasm-unsafe-eval'/.test(rule("script-src")) && rule("object-src") === "'none'" && rule("base-uri") === "'none'" && !/https?:|\*/.test(policy), "scripts run by their hash only: no 'unsafe-inline', no eval(), nobody else's address");
  const pagesBuilt = await builtPages();
  const barred = [];
  for (const file of pagesBuilt) for (const script of inlineScripts(await readFile(file, "utf8"))) if (!rule("script-src").includes(hashOf(script))) barred.push(path.basename(file));
  // The intro, looked up without the function above: once, a slip in it left out this very script.
  const intro = html.match(/<script[^>]*>(\(function\(\)\{\s*var root=document\.documentElement[\s\S]*?)<\/script>/)?.[1];
  check(Boolean(intro) && rule("script-src").includes(hashOf(intro ?? "")), "the intro may run");
  const everyTag = (html.match(/<script(?![^>]*\ssrc=)[^>]*>/g) ?? []).filter((tag) => !/type="(application\/(ld\+)?json|text\/plain|speculationrules)"/.test(tag)).length;
  check(everyTag === inlineScripts(html).length, "no inline script of the page is overlooked", `${everyTag} in all`);
  check(barred.length === 0 && pagesBuilt.length > 0, "every inline script of every built page has its hash", barred.length ? [...new Set(barred)].join(", ") : pagesBuilt.map((file) => path.basename(file)).join(", "));
} else {
  console.log("\nNo production build found, so the JavaScript report was skipped.");
}
console.log(failed ? `\n${failed} check(s) failed` : "\nAll checks passed");
process.exitCode = failed ? 1 : 0;

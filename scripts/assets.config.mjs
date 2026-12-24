/**
 * Single source of truth for photography, film and 3D models.
 *
 * Every image the site renders must appear here and trace to one of two folders
 * of originals. scripts/verify.mjs fails on anything else, so no stock photo
 * can slip in.
 *   raw_GSM   files handed over by the shop, clips and 3D models included
 *   raw_site  files the shop published on profygsm.ro; `url` records the page file
 */
export const RAW_DIRS = ["raw_GSM", "raw_site"];
export const OUT_DIR = "src/assets/shop";

export const photos = [
  // Premii
  {
    source: "raw_GSM/PROFYGSM Top 10k Trophy.jpg",
    output: "award-trophy.jpg",
    width: 2400,
    crop: { left: 200, top: 2860, width: 3440, height: 2580 },
  },
  {
    source: "raw_GSM/PROFYGSM TEAM SRL award.jpg",
    output: "award-2015.jpg",
    width: 1400,
    crop: { left: 806, top: 3320, width: 700, height: 560 },
  },
  {
    source: "raw_GSM/PROFYGSM TEAM SRL award.jpg",
    output: "award-2017.jpg",
    width: 1400,
    crop: { left: 1142, top: 2806, width: 650, height: 520 },
  },
];

/** Redrawn as vector in src/components/brand/logo-paths.ts, checked by scripts/check-logo.mjs. */
export const logo = { source: "raw_GSM/Logo.png", vector: "src/components/brand/logo-paths.ts" };

/**
 * The film in Povestea magazinului: three clips, in the order they play. An original belongs to
 * a clip when its name holds all of these words, whatever the case, spaces, dashes or underscores.
 *
 * `focus` is the object-position that keeps the work in view, for the web copy and for the
 * whole original. The second clip is upright (1080 x 1920). Its copy keeps a 4:5 part of it, from
 * the grip to below the chip: a phone shows all of that, a tablet a 4:3 part, a desktop 16:9.
 */
export const CLIP_RAW = "raw_GSM";
export const CLIP_OUT = "public/videos";
export const clips = [
  {
    id: "soldering",
    words: ["soldering", "iron"],
    output: "story-1-soldering.mp4",
    original: { width: 1920, height: 1080, seconds: 4 },
    quality: 24,
    focus: { web: "56% 50%", whole: "56% 50%" },
  },
  {
    id: "technician",
    words: ["technician", "solder"],
    output: "story-2-technician.mp4",
    original: { width: 1080, height: 1920, seconds: 4 },
    crop: { left: 0, top: 480, width: 1080, height: 1350 },
    // Shown larger than it is on a desktop, so it gets the most of the budget for its size.
    quality: 23,
    focus: { web: "50% 80%", whole: "50% 82%" },
  },
  {
    id: "tweezers",
    words: ["tweezers", "align"],
    output: "story-3-tweezers.mp4",
    original: { width: 1920, height: 1080, seconds: 4 },
    quality: 21,
    focus: { web: "48% 50%", whole: "48% 50%" },
  },
];
/** Kilobytes, for each clip, and for the copy of it that phones get. */
export const clipBudget = { limit: 1.2 * 1024, small: 560 };
/**
 * Phones get every clip a second time, with 720 instead of 1080 lines, cut and coloured exactly
 * alike and made from the same original. The upright one keeps its whole 4:5 part, so nothing is
 * lost above or below the work in a 4:5 or a 4:3 frame.
 */
export const smallClip = { share: 2 / 3, softer: 2, suffix: "-720" };
export const smallOutput = (output) => output.replace(/\.mp4$/, `${smallClip.suffix}.mp4`);
export const filmPoster = "public/images/story/film-poster.webp";

/**
 * The hero's two pictures, made by scripts/draw-teardown.mjs: the open phone and the processor's
 * face. `frame` is the metal and the cameras, photographed from the 3D phone by
 * scripts/models/smartphone.py. `dropIn` takes the drawing's place once such a file exists.
 */
export const hero = {
  frame: "scripts/models/phone-frame.webp",
  drawing: "public/images/teardown/phone.webp",
  die: "public/images/teardown/die.webp",
  dropIn: "public/images/hero-teardown.webp",
};

/**
 * The five night rooms of Reparăm, made by scripts/sync-scenes.mjs with Blender. `models` are the devices
 * that stand in them: the shop's originals, or what one of scripts/models makes of an original.
 * `focus` is the device: the part of the picture that every screen must show, however narrow.
 */
export const SCENE_OUT = "public/images/reparam";
export const SCENE_RECORD = "scripts/scenes/built.json";
export const sceneParts = ["scripts/scenes/room.py", "scripts/scenes/stins.py", "scripts/scenes/screens.mjs"];
export const sceneSizes = { large: { width: 2240, quality: 88 }, small: { width: 1280, quality: 82 } };
/** Kilobytes, for all of them. A visitor fetches one size only, and only the rooms close by. */
export const sceneBudget = 4096;
export const scenes = [
  { id: "telefon", focus: { x: 0.77, y: 0.55 }, models: { smartphone: { source: "raw_GSM/smartphone.glb", script: "scripts/models/smartphone.py" } } },
  { id: "tableta", focus: { x: 0.65, y: 0.46 }, models: { tablet: { source: "raw_GSM/tablet.glb" } } },
  { id: "consola", focus: { x: 0.6, y: 0.5 }, models: { console: { source: "raw_GSM/console.glb", script: "scripts/models/console.py" } } },
  { id: "laptop", focus: { x: 0.66, y: 0.52 }, models: { laptop: { source: "raw_GSM/laptop.glb" }, desktop: { source: "raw_GSM/desktop.glb" } } },
  { id: "audio", focus: { x: 0.58, y: 0.55 }, models: { audio: { source: "raw_GSM/audio.glb" } } },
];

/**
 * 3D models: put or replace the .glb files in raw_GSM (subfolders are fine) and run
 *   npm run sync-assets
 * A file belongs to a slot when its name, without case, spaces, dashes or digits at the
 * end, is the slot itself or one of these other names.
 */
export const MODEL_RAW = "raw_GSM";
export const MODEL_OUT = "public/models";
export const modelSlots = {
  smartphone: ["iphone", "phone", "telefon"],
  "payment-terminal": ["terminal", "kiosk", "qiwi", "qiwikiosk", "paymentkiosk", "qiwiterminal"],
  case: ["husa"],
};
/** Slots with no original of their own: the case is made to measure for the phone. */
export const borrowedModels = { case: "smartphone" };
/** Originals that are not shown in 3D. They stay in raw_GSM and are not copied; most stand in the rooms of Reparăm. */
export const unusedModels = {
  tablet: ["ipad", "tableta"],
  console: ["ps", "playstation", "consola"],
  desktop: ["pc", "gamingpc", "desktoppc", "desktopgaming"],
  laptop: ["macbook", "notebook"],
  audio: ["headphones", "airpodsmax", "casti"],
  "apple-tv": ["tv", "tvbox"],
};

/**
 * Slots whose file is not copied but made from the original, by a script that runs in Blender.
 * The original is only read. Needs Blender (in /Applications, on the PATH, or named by BLENDER)
 * when an original or a script has changed; until then the finished files are used as they are.
 * What each was made from is written down in scripts/models/built.json.
 */
export const rebuiltModels = {
  smartphone: "scripts/models/smartphone.py",
  "payment-terminal": "scripts/models/kiosk.py",
  case: "scripts/models/case.py",
};
/** What else a script reads. A change in any of these files makes its model again. */
export const modelParts = {
  "payment-terminal": ["scripts/models/logo.py", "src/components/brand/qiwi-paths.ts"],
  case: ["scripts/models/logo.py", "src/components/brand/logo-paths.ts"],
};
export const MODEL_KIT = "scripts/models/common.py";
export const MODEL_RECORD = "scripts/models/built.json";

/** Kilobytes. Above `warn` is reported, above `limit` fails the check. A rebuilt model may not pass `rebuilt`. */
export const modelBudget = { warn: 750, limit: 1.2 * 1024, rebuilt: 750 };
/** Slots whose file is still being optimised: over the limit they only warn. */
export const interimModels = [];

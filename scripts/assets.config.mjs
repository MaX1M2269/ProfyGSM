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
/** Kilobytes, for each clip. */
export const clipBudget = { limit: 1.2 * 1024 };
export const filmPoster = "public/images/story/film-poster.webp";

/** The hero drawing, made by scripts/draw-teardown.mjs, and the picture that replaces it once it exists. */
export const hero = {
  drawing: "public/images/teardown/phone.webp",
  dropIn: "public/images/hero-teardown.webp",
};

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
  tablet: ["ipad", "tableta"],
  laptop: ["macbook", "notebook"],
  console: ["ps", "playstation", "consola"],
  desktop: ["pc", "gamingpc", "desktoppc", "desktopgaming"],
  audio: ["headphones", "airpodsmax", "casti"],
  "apple-tv": ["tv", "tvbox"],
  "payment-terminal": ["terminal", "kiosk", "qiwi", "qiwikiosk", "paymentkiosk", "qiwiterminal"],
};

/** Kilobytes. Above `warn` is reported, above `limit` fails the check. */
export const modelBudget = { warn: 750, limit: 1.2 * 1024 };
/** Slots whose file is still being optimised: over the limit they only warn. */
export const interimModels = [];

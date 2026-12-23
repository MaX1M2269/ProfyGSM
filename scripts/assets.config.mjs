/**
 * Single source of truth for photography and 3D models.
 *
 * Every image the site renders must appear here and trace to one of two folders
 * of originals. scripts/verify.mjs fails on anything else, so no stock photo
 * can slip in.
 *   raw_GSM   files handed over by the shop, 3D models included
 *   raw_site  files the shop published on profygsm.ro; `url` records the page file
 */
export const RAW_DIRS = ["raw_GSM", "raw_site"];
export const OUT_DIR = "src/assets/shop";

const wp = "https://www.profygsm.ro/wp-content/uploads/2018/05";

export const photos = [
  // Povestea magazinului, one photo per year, all framed 4:3. `soft` is a small copy, blurred
  // here once, that the page fades the sharp photo over: nothing is blurred while scrolling.
  {
    source: "raw_GSM/R6019.jpg",
    output: "story-soldering.jpg",
    soft: "story-soldering-soft.jpg",
    width: 1800,
    crop: { left: 700, top: 300, width: 4000, height: 3000 },
  },
  {
    source: "raw_site/ADI_9387-min.jpg",
    url: `${wp}/ADI_9387-min.jpg`,
    output: "story-tweezers.jpg",
    soft: "story-tweezers-soft.jpg",
    width: 1800,
    crop: { left: 300, top: 1640, width: 2900, height: 2175 },
  },
  // Cropped before the badge, which carries today's name: this one stands beside 2012.
  {
    source: "raw_GSM/Person working on electronics.jpg",
    output: "story-bench.jpg",
    soft: "story-bench-soft.jpg",
    width: 1800,
    crop: { left: 0, top: 3010, width: 1960, height: 1470 },
  },
  // The sign on the wall, cropped before the framed diploma beside it.
  {
    source: "raw_GSM/PROFYGSM Top Afaceri award.jpg",
    output: "story-sign.jpg",
    soft: "story-sign-soft.jpg",
    width: 1800,
    crop: { left: 0, top: 790, width: 3580, height: 2685 },
  },
  {
    source: "raw_site/ADI_9366.jpg",
    url: `${wp}/ADI_9366.jpg`,
    output: "story-microscope.jpg",
    soft: "story-microscope-soft.jpg",
    width: 1800,
    crop: { left: 0, top: 0, width: 3044, height: 2283 },
  },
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

/** The hero drawing, made by scripts/draw-teardown.mjs, and the picture that replaces it once it exists. */
export const hero = {
  layers: ["chassis", "parts", "shields"].map((name) => `public/images/teardown/${name}.svg`),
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

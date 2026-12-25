/**
 * Single source of truth for photography, film and 3D models.
 *
 * Every shop photograph must appear here and trace to one of two folders
 * of originals. scripts/verify.mjs fails on anything else, so no stock photo
 * can slip in.
 *   raw_GSM   files handed over by the shop, clips and 3D models included
 *   raw_site  files the shop published on profygsm.ro
 * `url` is where the shop itself published that very file. Each was compared by checksum with
 * the copy fetched from the site on 23 December 2026, and scripts/originals.sha256 keeps the sum.
 */
const UPLOADS = "https://www.profygsm.ro/wp-content/uploads/";
/** One picture for each layer of the open phone, drawn by scripts/draw-teardown.mjs. */
export const ART = "scripts/models/art";
export const RAW_DIRS = ["raw_GSM", "raw_site"];
export const OUT_DIR = "src/assets/shop";

export const photos = [
  // Povestea magazinului: five frames of 4:5, the shape of the picture beside the years
  {
    source: "raw_GSM/Electronics.jpg",
    url: `${UPLOADS}2018/05/ADI_9446-min.jpg`,
    output: "story-rafturi.jpg",
    width: 1400,
    crop: { left: 1392, top: 30, width: 2960, height: 3700 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_GSM/Person working on electronics.jpg",
    url: `${UPLOADS}2018/05/ADI_9353-min.jpg`,
    output: "story-banc.jpg",
    width: 1400,
    crop: { left: 0, top: 640, width: 3840, height: 4800 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_GSM/Number 14.jpg",
    url: `${UPLOADS}2018/03/DSC_2022.jpg`,
    output: "story-tejghea.jpg",
    width: 1400,
    crop: { left: 1060, top: 0, width: 3200, height: 4000 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_GSM/Person working.jpg",
    url: `${UPLOADS}2018/05/ADI_9359-min.jpg`,
    output: "story-microscop.jpg",
    width: 1400,
    crop: { left: 0, top: 600, width: 3699, height: 4624 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/ADI_9411-min.jpg",
    url: `${UPLOADS}2018/05/ADI_9411-min.jpg`,
    output: "story-statie.jpg",
    width: 1400,
    crop: { left: 1050, top: 0, width: 3072, height: 3840 },
    jpeg: { quality: 82 },
  },
  // Premii
  {
    source: "raw_GSM/PROFYGSM Top 10k Trophy.jpg",
    url: `${UPLOADS}2018/05/ADI_9456-min.jpg`,
    output: "award-trophy.jpg",
    width: 3010,
    crop: { left: 400, top: 2870, width: 3010, height: 2660 },
    jpeg: { quality: 96, chromaSubsampling: "4:4:4" },
  },
  {
    source: "raw_GSM/PROFYGSM TEAM SRL award.jpg",
    url: `${UPLOADS}2018/05/ADI_9447-min.jpg`,
    output: "award-2015.jpg",
    width: 1400,
    crop: { left: 806, top: 3320, width: 700, height: 560 },
  },
  {
    source: "raw_GSM/PROFYGSM TEAM SRL award.jpg",
    url: `${UPLOADS}2018/05/ADI_9447-min.jpg`,
    output: "award-2017.jpg",
    width: 1400,
    crop: { left: 1142, top: 2806, width: 650, height: 520 },
  },
];

/** Redrawn as vector in src/components/brand/logo-paths.ts, checked by scripts/check-logo.mjs. */
export const logo = { source: "raw_GSM/Logo.png", vector: "src/components/brand/logo-paths.ts" };

/**
 * The film behind the glass card: three clips, in the order they play, each animated from one of the shop's own photographs. An original belongs to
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
 * The hero's pictures. `die` is the processor's face, drawn by scripts/draw-teardown.mjs. The other two are
 * photographed from the finished 3D phone by scripts/models/internals.py: `open` is what the page first
 * shows and the 3D phone then takes over from, `apart` stands in for it where there is no WebGL.
 */
export const hero = {
  die: "public/images/teardown/die.webp",
  open: "public/images/teardown/phone.webp",
  apart: "public/images/teardown/apart.webp",
};

/**
 * 3D originals: put or replace the .glb files in raw_GSM (subfolders are fine) and run
 *   npm run sync-assets
 * A file is one of these when its name, without case, spaces, dashes or digits at the end, is the key itself
 * or one of the other names.
 */
export const MODEL_RAW = "raw_GSM";
export const MODEL_OUT = "public/models";
export const modelSources = {
  smartphone: ["iphone", "phone", "telefon"],
  "payment-terminal": ["terminal", "kiosk", "startpay", "paymentkiosk"],
};
/** Originals that are not shown. They stay in raw_GSM and are not copied. */
export const unusedModels = {
  tablet: ["ipad", "tableta"],
  console: ["ps", "playstation", "consola"],
  desktop: ["pc", "gamingpc", "desktoppc", "desktopgaming"],
  laptop: ["macbook", "notebook"],
  audio: ["headphones", "airpodsmax", "casti"],
  "apple-tv": ["tv", "tvbox"],
};

/**
 * What the page loads in 3D: the phone with everything that is inside it, in one file, and the case it tries
 * on. Both are made from the original by a script that runs in Blender. The original is only read. Needs
 * Blender (in /Applications, on the PATH, or named by BLENDER) when an original or a script has changed; until
 * then the finished files are used as they are. What each was made from is written down in built.json.
 * `reads` is what else a script works from: a change in any of these files makes its result again.
 */
export const models = {
  internals: {
    source: "smartphone",
    script: "scripts/models/internals.py",
    reads: ["scripts/models/smartphone.py", "scripts/models/logo.py", "src/three/layers.ts", hero.die, `${ART}/parts.json`, ...["board", "cameras", "cell", "coil", "foot", "tray"].map((name) => `${ART}/${name}.webp`)],
    pictures: { hero: { file: hero.open, webp: { quality: 90, alphaQuality: 100 } }, exploded: { file: hero.apart, webp: { quality: 84, alphaQuality: 90 } } },
  },
  case: { source: "smartphone", script: "scripts/models/case.py", reads: ["scripts/models/logo.py", "src/components/brand/logo-paths.ts"] },
};

/**
 * The StartPay terminal, photographed from all round by a script in Blender. The page turns these pictures, so
 * nothing below the hero needs WebGL. Within 45 degrees of its front, where people look at it, a picture is
 * taken every 3.75 degrees, and further round every 11.25. Phones get every second one, and smaller.
 */
const NEAR = Array.from({ length: 25 }, (_, i) => -45 + i * 3.75);
const ROUND = Array.from({ length: 23 }, (_, i) => 56.25 + i * 11.25);
export const turntable = {
  source: "payment-terminal",
  script: "scripts/models/kiosk.py",
  reads: ["scripts/models/logo.py", "src/components/brand/startpay-paths.ts"],
  out: "public/images/startpay",
  angles: [...NEAR, ...ROUND],
  small: [...NEAR.keys()].filter((i) => i % 2 === 0).concat([...ROUND.keys()].filter((i) => i % 2 === 1).map((i) => i + NEAR.length)),
  /** Pixels. The shape of a picture is the shape of the camera that took it, and the page keeps to it. */
  size: { wide: 648, high: 1170, smallWide: 432 },
  webp: { quality: 66, alphaQuality: 80 },
  front: { quality: 78, alphaQuality: 85 },
  /** Kilobytes, for all pictures of a set together and for the sharp one of its front. */
  budget: { all: 1.3 * 1024, small: 450, front: 120 },
};
export const MODEL_KIT = ["scripts/models/common.py", "scripts/pack-glb.mjs"];
export const MODEL_RECORD = "scripts/models/built.json";

/** Kilobytes: above `warn` is reported, above `limit` a model fails. */
export const modelBudget = { warn: 680, limit: 750 };

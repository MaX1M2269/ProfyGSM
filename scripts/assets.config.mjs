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
export const RAW_DIRS = ["raw_GSM", "raw_site"];
export const OUT_DIR = "src/assets/shop";

export const photos = [
  // Povestea magazinului: four frames of 4:5, the shape of the picture beside the years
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
  // Ce reparăm: a before and an after for each of the five, 4:5. A better photo of the shop's own takes a
  // slot by changing its source here; nothing else has to change.
  {
    source: "raw_site/IMG_7604-01-min.jpeg",
    url: `${UPLOADS}2018/04/IMG_7604-01-min.jpeg`,
    // A shattered iPhone on the bench mat, as it came in
    output: "reparam-telefon-inainte.jpg",
    width: 1600,
    crop: { left: 16, top: 545, width: 2720, height: 3400 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/IMG_7630-01-min.jpeg",
    url: `${UPLOADS}2018/04/IMG_7630-01-min.jpeg`,
    // The same iPhone with new glass
    output: "reparam-telefon-dupa.jpg",
    width: 1600,
    crop: { left: 209, top: 334, width: 2644, height: 3305 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/IMG-20180226-WA0005-01-min.jpeg",
    url: `${UPLOADS}2018/04/IMG-20180226-WA0005-01-min.jpeg`,
    // An iPad with its lower corners smashed
    output: "reparam-tableta-inainte.jpg",
    width: 1600,
    crop: { left: 0, top: 0, width: 1200, height: 1500 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/IMG-20180226-WA0001-01-min.jpeg",
    url: `${UPLOADS}2018/04/IMG-20180226-WA0001-01-min.jpeg`,
    // The same iPad with a new touchscreen
    output: "reparam-tableta-dupa.jpg",
    width: 1600,
    crop: { left: 0, top: 75, width: 1200, height: 1500 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/ADI_9445-min.jpg",
    url: `${UPLOADS}2018/05/ADI_9445-min.jpg`,
    // The bench power supply, reading no current
    output: "reparam-consola-inainte.jpg",
    width: 1600,
    crop: { left: 740, top: 0, width: 3029, height: 3787 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/ADI_9366.jpg",
    url: `${UPLOADS}2018/05/ADI_9366.jpg`,
    // A technician at the microscope
    output: "reparam-consola-dupa.jpg",
    width: 1600,
    crop: { left: 540, top: 0, width: 1826, height: 2283 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/ADI_9411-min.jpg",
    url: `${UPLOADS}2018/05/ADI_9411-min.jpg`,
    // The soldering station, a red laptop open behind it
    output: "reparam-laptop-inainte.jpg",
    width: 1600,
    crop: { left: 1050, top: 0, width: 3072, height: 3840 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_site/LRM_EXPORT_20180330_154905.jpg",
    url: `${UPLOADS}2018/04/LRM_EXPORT_20180330_154905.jpg`,
    // A board under the microscope, live on the monitor
    output: "reparam-laptop-dupa.jpg",
    width: 1600,
    crop: { left: 300, top: 0, width: 960, height: 1200 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_GSM/R6019.jpg",
    url: `${UPLOADS}2018/05/ADI_9393-min.jpg`,
    // A soldering tip on the legs of a chip
    output: "reparam-audio-inainte.jpg",
    width: 1600,
    crop: { left: 1500, top: 0, width: 3072, height: 3840 },
    jpeg: { quality: 82 },
  },
  {
    source: "raw_GSM/Person.jpg",
    url: `${UPLOADS}2018/05/ADI_9396-min.jpg`,
    // A gloved hand soldering the same kind of board
    output: "reparam-audio-dupa.jpg",
    width: 1600,
    crop: { left: 0, top: 700, width: 3840, height: 4800 },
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
 * 3D models: put or replace the .glb files in raw_GSM (subfolders are fine) and run
 *   npm run sync-assets
 * A file belongs to a slot when its name, without case, spaces, dashes or digits at the
 * end, is the slot itself or one of these other names.
 */
export const MODEL_RAW = "raw_GSM";
export const MODEL_OUT = "public/models";
export const modelSlots = {
  smartphone: ["iphone", "phone", "telefon"],
  "payment-terminal": ["terminal", "kiosk", "startpay", "paymentkiosk"],
  case: ["husa"],
};
/** Slots with no original of their own: the case is made to measure for the phone. */
export const borrowedModels = { case: "smartphone" };
/** Originals that are not shown in 3D. They stay in raw_GSM and are not copied. */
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
  "payment-terminal": ["scripts/models/logo.py", "src/components/brand/startpay-paths.ts"],
  case: ["scripts/models/logo.py", "src/components/brand/logo-paths.ts"],
};
export const MODEL_KIT = "scripts/models/common.py";
export const MODEL_RECORD = "scripts/models/built.json";

/** Kilobytes. Above `warn` is reported, above `limit` fails the check. A rebuilt model may not pass `rebuilt`. */
export const modelBudget = { warn: 750, limit: 1.2 * 1024, rebuilt: 750 };
/** Slots whose file is still being optimised: over the limit they only warn. */
export const interimModels = [];

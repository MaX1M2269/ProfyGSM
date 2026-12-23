/**
 * Single source of truth for photography.
 *
 * Every image the site renders must appear here and trace to one of two folders
 * of originals. scripts/verify.mjs fails on anything else, so no stock photo
 * can slip in.
 *   raw_GSM   files handed over by the shop
 *   raw_site  files the shop published on profygsm.ro; `url` records the page file
 */
export const RAW_DIRS = ["raw_GSM", "raw_site"];
export const OUT_DIR = "src/assets/shop";

const wp = "https://www.profygsm.ro/wp-content/uploads/2018/05";

export const photos = [
  // Microlipire și hardware
  { source: "raw_site/ADI_9366.jpg", url: `${wp}/ADI_9366.jpg`, output: "microscope-night.jpg", width: 2880 },
  {
    source: "raw_GSM/R6019.jpg",
    output: "soldering-chip.jpg",
    width: 2000,
    crop: { left: 560, top: 260, width: 4340, height: 3100 },
  },
  {
    source: "raw_site/ADI_9387-min.jpg",
    url: `${wp}/ADI_9387-min.jpg`,
    output: "board-tweezers.jpg",
    width: 2000,
    crop: { left: 210, top: 1640, width: 3060, height: 2186 },
  },
  // Decodări
  {
    source: "raw_GSM/Person working on electronics.jpg",
    output: "unlock-bench.jpg",
    width: 2400,
    crop: { left: 0, top: 2900, width: 2900, height: 1813 },
  },
  // Software. The carrier logo on the station's screen was cropped out of the copy in raw_site.
  {
    source: "raw_site/ADI_9414-min.cropped.jpg",
    url: `${wp}/ADI_9414-min.jpg`,
    output: "software-station.jpg",
    width: 2000,
  },
  // Accesorii: the two middle cabinets, which mirror each other
  {
    source: "raw_GSM/Electronics.jpg",
    output: "accessory-wall.jpg",
    width: 2000,
    crop: { left: 1589, top: 0, width: 2563, height: 1831 },
  },
  // Premii, all three framed 5:4
  {
    source: "raw_GSM/PROFYGSM TEAM SRL award.jpg",
    output: "award-2015.jpg",
    width: 1400,
    crop: { left: 806, top: 3320, width: 700, height: 560 },
  },
  {
    source: "raw_GSM/PROFYGSM Top 10k Trophy.jpg",
    output: "award-2016.jpg",
    width: 1400,
    crop: { left: 380, top: 3010, width: 2900, height: 2320 },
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

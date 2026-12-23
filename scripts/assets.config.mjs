/**
 * Single source of truth for photography.
 * Every image the site renders must appear here, and every `source` must be a
 * file in raw_GSM. scripts/verify.mjs fails on anything else.
 */
export const RAW_DIR = "raw_GSM";
export const OUT_DIR = "src/assets/shop";

export const photos = [
  { source: "Person at desk.jpg", output: "board-macro.jpg", width: 2880 },
  { source: "R6019.jpg", output: "soldering-chip.jpg", width: 2880 },
  { source: "Electronics.jpg", output: "accessory-wall.jpg", width: 2880 },
  { source: "Person working.jpg", output: "microscope-bench.jpg", width: 1920 },
  { source: "Person working on electronics.jpg", output: "technician-desk.jpg", width: 1920 },
  { source: "Person.jpg", output: "soldering-glove.jpg", width: 1920 },
  { source: "PROFYGSM Top 10k Trophy.jpg", output: "award-top10k.jpg", width: 1920 },
  {
    source: "PROFYGSM TEAM SRL award.jpg",
    output: "award-diplomas.jpg",
    width: 1920,
    // Closer on the sign and the two diplomas, so they can be read.
    crop: { left: 0, top: 1420, width: 2140, height: 2675 },
  },
  { source: "PROFYGSM Top Afaceri award.jpg", output: "wall-sign.jpg", width: 2400 },
  { source: "Number 14.jpg", output: "business-cards.jpg", width: 2400 },
];

export const terminal = {
  source: "Plateste cu cardul.gif",
  output: "terminal.webp",
  poster: "terminal-poster.webp",
};

/** Redrawn as vector in src/components/brand/logo-paths.ts, checked by scripts/check-logo.mjs. */
export const logo = { source: "Logo.png", vector: "src/components/brand/logo-paths.ts" };

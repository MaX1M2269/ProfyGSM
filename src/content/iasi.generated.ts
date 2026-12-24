/* Written by `npm run sync-map` from scripts/map/iasi.json. Do not edit by hand.
 * Map data © OpenStreetMap contributors, ODbL 1.0, as of 2026-12-24T22:46:01Z. */

export const map = {
  "url": "/map/iasi.bin?v=7c86a829a2",
  "sha256": "7c86a829a26cdfeefe15372f1deaf9fc63283f4ecc29b74ca4ffec492aa2530b",
  "bytes": 206925,
  "buildings": 8147
} as const;

/** The door of number 95, for the services that show the way. */
export const position = { lat: 47.158610, lon: 27.601624 } as const;

/** Metres to the right of and below the middle of the map, and from the shop as the crow flies. */
export const places = {
  "shop": {
    "x": 237,
    "y": -23,
    "away": 0
  },
  "bucsinescu": {
    "x": 161,
    "y": -122,
    "away": 120
  },
  "podulTudor": {
    "x": 421,
    "y": 478,
    "away": 530
  },
  "campus": {
    "x": 619,
    "y": 293,
    "away": 500
  },
  "tgCucu": {
    "x": -574,
    "y": -646,
    "away": 1020
  },
  "iulius": {
    "x": 548,
    "y": 354,
    "away": 490
  },
  "palas": {
    "x": -653,
    "y": 137,
    "away": 900
  },
  "poduRos": {
    "x": -836,
    "y": 795,
    "away": 1350
  }
} as const;

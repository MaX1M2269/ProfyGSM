import { offered } from "../content/terminal.ts";

/** Where things are on the terminal's display. No three.js in this file: the page looks its keys up here too. */

/** A place on the display that can be pressed, in its own units. */
export type Spot = { x: number; y: number; w: number; h: number };

/** The display is 4:3. Everything on it is laid out in these units. */
export const [WIDE, TALL] = [1120, 840];
export const HEAD = 104;
export const EDGE = 44;

const GAP = 24;
const TILES = { top: 220, w: (WIDE - EDGE * 2 - GAP * 2) / 3, h: (TALL - 220 - EDGE + 4 - GAP) / 2 };
export const tiles: Spot[] = offered.map((_, i) => ({
  x: EDGE + (i % 3) * (TILES.w + GAP),
  y: TILES.top + Math.floor(i / 3) * (TILES.h + GAP),
  w: TILES.w,
  h: TILES.h,
}));
export const backSpot: Spot = { x: EDGE, y: 130, w: 316, h: 68 };
export const showSpot: Spot = { x: 500, y: 712, w: WIDE - 500 - EDGE, h: 84 };

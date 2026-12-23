/**
 * The shape of one band. It comes in at `from`, bends sideways between `bend[0]` and `bend[1]`,
 * runs straight down to `end` and closes in a half circle. Both edges are the same curve moved
 * sideways, so a level cut through it is exactly `width` wide wherever it is made: that is what
 * lets a round head sit on the cut at any moment.
 */
export type Band = { from: number; to: number; bend: [number, number]; end: number; width: number };

type Point = { x: number; y: number; slope: number };

const n = (value: number) => Number(value.toFixed(2));
/** How long each end of the bend stays upright, as a share of its height. */
const HOLD = 0.46;

const curve = ({ from, to, bend: [top, low] }: Band, side: number) =>
  `C${n(from + side)} ${n(top + (low - top) * HOLD)} ${n(to + side)} ${n(low - (low - top) * HOLD)} ${n(to + side)} ${n(low)}`;
const back = ({ from, to, bend: [top, low] }: Band, side: number) =>
  `C${n(to + side)} ${n(low - (low - top) * HOLD)} ${n(from + side)} ${n(top + (low - top) * HOLD)} ${n(from + side)} ${n(top)}`;

export function outline(band: Band) {
  const { from, to, bend, end, width } = band;
  const half = width / 2;
  return `M${n(from - half)} ${n(bend[0])}${curve(band, -half)}V${n(end)}A${n(half)} ${n(half)} 0 0 0 ${n(to + half)} ${n(end)}V${n(bend[1])}${back(band, half)}Z`;
}

/** The middle of the bend, for the track. */
export const middle = (band: Band) => `M${n(band.from)} ${n(band.bend[0])}${curve(band, 0)}`;

/** Where the middle of the band is at a height, and how far sideways it moves for each pixel down. */
export function middleAt({ from, to, bend: [top, low] }: Band, y: number): Point {
  if (y <= top) return { x: from, y, slope: 0 };
  if (y >= low) return { x: to, y, slope: 0 };
  const share = (y - top) / (low - top);
  const down = (t: number) => 3 * HOLD * t * (1 - t) ** 2 + 3 * (1 - HOLD) * t * t * (1 - t) + t ** 3;
  // The height only ever grows with t, so halving the gap always finds it.
  let [a, b] = [0, 1];
  for (let i = 0; i < 22; i++) {
    const half = (a + b) / 2;
    if (down(half) < share) a = half;
    else b = half;
  }
  const t = (a + b) / 2;
  const across = 6 * t * (1 - t) * (to - from);
  const fall = (3 * HOLD * (1 - t) * (1 - 3 * t) + 3 * (1 - HOLD) * t * (2 - 3 * t) + 3 * t * t) * (low - top);
  return { x: from + (to - from) * (3 * t * t - 2 * t ** 3), y, slope: across / fall };
}

/** `count` points on the track between two heights, the same distance apart along the line itself. */
export function beads(band: Band, from: number, to: number, count: number) {
  const steps = 96;
  const line = Array.from({ length: steps + 1 }, (_, i) => middleAt(band, from + ((to - from) * i) / steps));
  const far = [0];
  for (let i = 1; i <= steps; i++) far.push(far[i - 1]! + Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.y - line[i - 1]!.y));
  return Array.from({ length: count }, (_, i) => {
    const goal = (far[steps]! * (i + 1)) / (count + 1);
    return line[far.findIndex((length) => length >= goal)]!;
  });
}

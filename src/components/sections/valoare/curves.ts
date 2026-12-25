/** How many points each curve is drawn through. The same for all of them, so that any one can turn into any other. */
export const POINTS = 49;
/** The drawing's own units, and the room above and below the curves. */
export const BOX = { wide: 560, high: 300, top: 22, foot: 278 };

type Shape = (t: number) => number;
const line = (shape: Shape) => Float32Array.from({ length: POINTS }, (_, i) => shape(i / (POINTS - 1)));
const ease = (t: number) => t * t * (3 - 2 * t);
/** Slow at first and steeper towards the end, as a price adds up. */
const climb = (to: number) => line((t) => 0.03 + (to - 0.03) * t ** 2.1);

/**
 * Two curves to a view: ours first, then what it is compared with. Heights from 0 to 1. Only where a curve ends
 * is a number, and that number is written beside it; the way there is drawn.
 */
export const diagnosis = [line(() => 0.03), line((t) => 0.03 + 0.85 * ease(Math.min(1, Math.max(0, (t - 0.2) / 0.42))))] as const;
export const repair = (share: number) => [climb(Math.max(0.05, share * 0.95)), climb(0.95)] as const;
/** Three steps up, one for each thing that is seen to. The second curve lies under the first: there is nothing to compare. */
const stairs = line((t) => {
  const at = t * 3;
  const step = Math.min(2, Math.floor(at));
  return 0.16 + 0.3 * (step + ease(Math.min(1, Math.max(0, (at - step - 0.62) / 0.38))) * (step < 2 ? 1 : 0));
});
export const care = [stairs, stairs] as const;
/** Where on the way the three steps have their marks. */
export const STEPS = [0.16, 0.5, 0.84] as const;

export const height = (at: number) => BOX.foot - (BOX.foot - BOX.top) * at;
export const across = (i: number) => (i / (POINTS - 1)) * BOX.wide;

/** One smooth path through all points. */
export function pathOf(points: Float32Array) {
  let d = `M0 ${height(points[0]!).toFixed(1)}`;
  for (let i = 1; i < POINTS; i++) d += `L${across(i).toFixed(1)} ${height(points[i]!).toFixed(1)}`;
  return d;
}
/** The room between two curves: what stays in the pocket. */
export function between(upper: Float32Array, lower: Float32Array) {
  let d = pathOf(upper);
  for (let i = POINTS - 1; i >= 0; i--) d += `L${across(i).toFixed(1)} ${height(lower[i]!).toFixed(1)}`;
  return `${d}Z`;
}

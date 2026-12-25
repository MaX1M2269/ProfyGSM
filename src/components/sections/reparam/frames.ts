/** In screens: how long the promise stands, from one photo to the next, and how long the last one is held. The CSS gets the same numbers. */
export const [INTRO, STEP, LAST] = [0.6, 0.78, 0.56];
/** Two photos for each of the five things the shop repairs. */
export const COUNT = 10;
/** The share of a step for which a photo is simply held: a little over half a screen. */
export const HELD = 0.65;

/** Which photo is on screen: 1.5 is the third one drawn halfway up over the second. Whole numbers are held. */
export function frameAt(screens: number) {
  const at = Math.min(COUNT - 1, Math.max(0, (screens - INTRO) / STEP));
  const from = Math.floor(at);
  return from + Math.max(0, (at - from - HELD) / (1 - HELD));
}

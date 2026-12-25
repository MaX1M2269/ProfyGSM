import { clamp } from "@/lib/spring";
import { mix, smooth, span } from "@/lib/scrub";

/**
 * What the hero plays, by how far the page has moved. One beat is one screen on a desktop and a little less
 * on a phone or tablet (`--beat` in Opening.module.css). After RUN beats the phone stands still in its last
 * case, and the next section rises over it.
 *
 * Plain numbers and no state, so the way back is the way there, and a jump may start anywhere.
 */
export const RUN = 7.6;

/** `from` is where an act takes over, `at` where a jump to it lands: its finished picture. */
export const ACTS = [
  { id: "service", from: 0, at: 0 },
  { id: "ecran", from: 0.5, at: 1.35 },
  { id: "camere", from: 1.95, at: 2.6 },
  { id: "placa", from: 3.2, at: 3.85 },
  { id: "baterie", from: 4.4, at: 5.05 },
  { id: "accesorii", from: 5.75, at: 6.45 },
] as const;
/** Where the phone comes back together, and the last act begins. */
export const LAST = ACTS.length - 1;

export const actAt = (beat: number) => ACTS.reduce((now, { from }, i) => (beat >= from ? i : now), 0);

/** Before it moves at all, the 3D phone takes the picture's place: solid first, and only then does the picture go. */
export const SWAP = { inFrom: 0.03, inTo: 0.09, outFrom: 0.08, outTo: 0.14 };

/** Slow at both ends and never in a hurry between them. */
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** 0 is the phone in one piece, 1 all of it apart. It opens while it turns and is whole again before its cases come. */
export const openAt = (beat: number) => ease(span(beat, 0.42, 1.3)) * (1 - ease(span(beat, 5.32, 5.98)));

/** How far each of the four layers stands out from the others, in the order of ACTS. */
const FOCUS = [
  [0.75, 1.3, 1.6, 2.1],
  [1.85, 2.5, 2.85, 3.35],
  [3.1, 3.75, 4.1, 4.55],
  [4.3, 4.95, 5.2, 5.6],
] as const;
/** Written into `into`, so that a scrolled frame leaves nothing behind. */
export function focusAt(beat: number, into: number[]) {
  FOCUS.forEach(([from, on, off, to], i) => (into[i] = smooth(span(beat, from, on)) * (1 - smooth(span(beat, off, to)))));
}

/** The rear glass comes home last. */
export const backAt = (beat: number) => ease(span(beat, 5.5, 6.08));

/**
 * Degrees from the open back, the way CSS turns: 180 is the display. It turns far enough to show the display
 * at an angle, swings back to stand open from behind, and ends with its back to the visitor.
 */
export function turnAt(beat: number) {
  const front = mix(136, 148, span(beat, 1.1, 1.9));
  const open = mix(41, 31, span(beat, 2.2, 5.3));
  const rear = mix(-15, 15, span(beat, 6.1, RUN));
  const there = ease(span(beat, 0.16, 1.28));
  const back = ease(span(beat, 1.62, 2.42));
  const home = ease(span(beat, 5.3, 6.16));
  return mix(mix(front * there, open, back), rear, home);
}
/** 1 while it stands open from behind: its layers then reach out to the right, and need room there. */
export const reachAt = (beat: number) => ease(span(beat, 1.62, 2.42)) * openAt(beat);
/** Seen a little from above while it is apart, so that every layer shows its face. */
export const pitchAt = (beat: number) => 11 * ease(span(beat, 0.3, 1.2)) * (1 - ease(span(beat, 5.35, 6.1)));

/** Where each case takes over from the one before it. */
const CASES = [6.2, 6.56, 6.9, 7.24];
/** Before a change the edge of the case already comes loose a little, like a drawer against its catch. */
const LOOSE = 0.09;
export const caseAt = (beat: number) => CASES.reduce((now, from, i) => (beat >= from ? i : now), -1);
export const looseAt = (beat: number) => CASES.reduce((most, from, i) => (i && beat < from ? Math.max(most, span(beat, from - LOOSE, from)) : most), 0);

/** The hand may turn the phone while it wears a case. */
export const freeAt = (beat: number) => smooth(span(beat, 6.18, 6.28));

/** From the first picture to where the phone stands beside the words. */
export const asideAt = (beat: number) => ease(span(beat, 0.18, 1));
/** From apart to dressed: it is one piece again and may stand larger. */
export const wholeAt = (beat: number) => ease(span(beat, 5.4, 6.12));

/** Without motion there are still pictures, one for each act, and one fades into the next. */
export function stillAt(beat: number) {
  const act = actAt(beat);
  let near = 1;
  for (let i = 1; i < ACTS.length; i++) near = Math.min(near, Math.abs(beat - ACTS[i]!.from) / 0.09);
  return { act, at: act === LAST ? 6.85 : ACTS[act]!.at, shown: clamp(near, 0, 1) };
}

import { clamp } from "@/lib/spring";
import { mix, smooth, span } from "@/lib/scrub";
import { PHONE } from "@/three/framing";

/**
 * What the hero plays, by how far the page has moved. One beat is one screen on a desktop and a
 * little less on a phone or tablet (`--beat` in Opening.module.css). After RUN beats the hero lets
 * go, and within one more screen the phone stands on its dial in Reparăm.
 *
 * Plain numbers and no state, so the way back is the way there, and a jump may start anywhere.
 */
export const RUN = 4.2;

/** `from` is where an act takes over, `at` where a jump to it lands: its finished picture. */
export const ACTS = [
  { id: "service", name: "Service", from: 0, at: 0 },
  { id: "decodari", name: "Decodări", from: 0.52, at: 1.4 },
  { id: "software", name: "Software", from: 1.66, at: 2.36 },
  { id: "accesorii", name: "Accesorii", from: 2.6, at: 3.06 },
] as const;

export const actAt = (beat: number) => ACTS.reduce((now, { from }, i) => (beat >= from ? i : now), 0);

/** Where each case takes over from the one before it. The last leaves as the hero lets go. */
const CASES = [2.84, 3.22, 3.55, 3.88];
const CASE_OFF = 0.05;
/** Before a change the edge of the case already comes loose a little, like a drawer against its catch. */
const LOOSE = 0.09;

export function caseAt(beat: number, leave: number) {
  if (leave > CASE_OFF) return -1;
  return CASES.reduce((now, from, i) => (beat >= from ? i : now), -1);
}
export const looseAt = (beat: number, leave: number) =>
  Math.max(span(leave, 0, CASE_OFF), ...CASES.slice(1).map((from) => (beat < from ? span(beat, from - LOOSE, from) : 0)));

/** Degrees from the open back, the way CSS turns: 180 is the display, 360 the back again. */
export const REST = 360 + 180 + PHONE.yaw;
const FLIPS = [
  [0.24, 0.76],
  [2.44, 2.86],
] as const;

/** Quick through the edge, soft at both ends. */
const flip = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function turnAt(beat: number, leave: number) {
  const [there, back] = FLIPS.map(([from, to]) => flip(span(beat, from, to))) as [number, number];
  // Never quite still while it is held: the page itself sways it, so its glass and metal keep catching the light.
  const front = mix(9, -9, span(beat, 0.62, 2.5)) * smooth(span(beat, 0.6, 0.86)) * (1 - smooth(span(beat, 2.36, 2.6)));
  const rear = mix(-15, 15, span(beat, 2.8, RUN)) * smooth(span(beat, 2.76, 2.96)) * (1 - smooth(span(leave, 0, 0.3)));
  return 180 * there + 180 * back + (REST - 360) * smooth(span(leave, 0.08, 0.96)) + front + rear;
}

/** How deep in one of the two turns it is: it steps back a little, to clear its own corners. */
export const midTurn = (beat: number) => Math.max(...FLIPS.map(([from, to]) => Math.sin(Math.PI * span(beat, from, to))));

/** Without motion there are still pictures, and one fades into the next. */
export function stillAt(beat: number, leave: number) {
  const act = actAt(beat);
  const edges = [...ACTS.slice(1).map(({ from }) => Math.abs(beat - from) / 0.09), Math.abs(leave - 0.5) / 0.2];
  return { act, turn: leave > 0.5 ? REST : [0, 180, 180, 360 - 14][act]!, shown: clamp(Math.min(...edges), 0, 1) };
}

/** The signal in the open phone: it leaves the modem and the baseband chip and is gone before the edge shows. */
export const pulseAt = (beat: number) => span(beat, 0.03, 0.46);

/** What the display does. */
export const displayAt = (beat: number) => ({
  /** The hero's own pictures, or the wallpaper it has in Reparăm. It changes while nobody sees it. */
  on: beat > 0 && beat < 2.7 ? 1 : 0,
  /** The frosted pane rises and takes the lock with it. */
  open: smooth(span(beat, 0.84, 1.2)),
  tests: smooth(span(beat, 1.6, 1.78)),
  clock: span(beat, 1.74, 2.32),
});
export const trayAt = (beat: number) => smooth(span(beat, 1.08, 1.3)) * (1 - smooth(span(beat, 1.56, 1.7)));

/** The hand may turn the phone while it wears a case. */
export const freeAt = (beat: number, leave: number) => smooth(span(beat, 2.82, 2.92)) * (1 - smooth(span(leave, 0, 0.2)));

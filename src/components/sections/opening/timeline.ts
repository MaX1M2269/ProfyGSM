import { revealVersion } from "@/content/reveal.generated";
import { clamp } from "@/lib/spring";
import { smooth, span } from "@/lib/scrub";

// Frame numbers match scripts/models/reveal.py. Each stop has a short reading pause.
export const STRIDE = 24;
/** The phone whole again. */
export const LAST = 8 * STRIDE;
/** That same picture in each case. They count on from LAST, so 193 is case-1. */
export const CASES = 4;

/** Where the last stop begins. The first case is on by then, and the others take its place there. */
const HOME = 8;
const WHOLE = 7.84;
/** From one case to the next, and how much of that is the blend. The rest is a rest. */
const STEP = 0.62;
const BLEND = 0.2;
export const RUN = HOME + CASES * STEP;

export const frameUrl = (frame: number, small = false) => {
  const name = frame > LAST ? `case-${frame - LAST}` : String(frame).padStart(3, "0");
  return `/images/reveal/${name}${small ? "-s" : ""}.webp?v=${revealVersion}`;
};

export const windowAt = (t: number, from: number, to: number) => smooth(span(t, from, to));

/** How many cases have gone on: 0 is the bare phone, 1.5 is halfway from the first to the second. */
function wornAt(beat: number) {
  let worn = windowAt(beat, WHOLE, HOME);
  for (let i = 1; i < CASES; i++) worn += windowAt(beat, HOME + i * STEP - BLEND, HOME + i * STEP);
  return worn;
}

/** Whole numbers are pictures. Past LAST, a fraction is a blend of the two either side of it. */
export function frameAt(beat: number, still: boolean) {
  if (still && beat < HOME - 0.5) return Math.round(beat) * STRIDE;
  const worn = wornAt(beat);
  if (still) return LAST + Math.max(1, Math.round(worn));
  if (worn) return LAST + worn;
  const shot = clamp(beat, 0, HOME);
  const start = Math.floor(shot);
  const fraction = shot - start;
  const lead = start >= 2 && start <= 6 ? 0.13 : 0;
  const end = start === HOME - 1 ? WHOLE - start : start >= 1 && start <= 5 ? 0.87 : 1;
  return Math.min(LAST, (start + span(fraction, lead, end)) * STRIDE);
}

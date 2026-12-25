import { clamp } from "@/lib/spring";
import { smooth, span } from "@/lib/scrub";

// Frame numbers match scripts/models/reveal.py. Each stop has a short reading pause.
export const STRIDE = 24;
export const LAST = 8 * STRIDE;
export const RUN = 8.28;
export const frameUrl = (frame: number, small = false) =>
  `/images/reveal/${String(frame).padStart(3, "0")}${small ? "-s" : ""}.webp`;

export function frameAt(beat: number, still: boolean) {
  const shot = clamp(beat, 0, 8);
  if (still) return Math.round(shot) * STRIDE;
  const start = Math.floor(shot);
  const fraction = shot - start;
  const lead = start >= 2 && start <= 6 ? 0.13 : 0;
  const end = start >= 1 && start <= 5 ? 0.87 : 1;
  return (start + span(fraction, lead, end)) * STRIDE;
}

export const windowAt = (t: number, from: number, to: number) => smooth(span(t, from, to));

import { smooth, span } from "@/lib/scrub";

/** Screens each year is held for, and the air after the last one. The same numbers go into the CSS. */
export const [EACH, REST] = [0.82, 0.4];
/** When, in the time of one year, it gives way to the next. */
const [LEAVES, GONE] = [0.4, 0.96];

/** Which year stands on screen: 1.5 is halfway between the second and the third. Whole numbers are held. */
export function yearAt(screens: number, count: number) {
  const at = Math.min(count - 1, Math.max(0, screens / EACH));
  const from = Math.floor(at);
  return from + span(at - from, LEAVES, GONE);
}

/** One wheel of the counter: its figures from top to bottom, and which of them each year needs. */
export type Wheel = { figures: string[]; stops: number[] };

/**
 * The counter's four wheels. A figure that stays the same from one year to the next does not turn, and
 * a word instead of a year leaves all of them on an empty place.
 */
export function wheels(years: readonly string[]): Wheel[] {
  return [0, 1, 2, 3].map((place) => {
    const figures: string[] = [];
    const stops = years.map((year) => {
      const figure = /^\d{4}$/.test(year) ? year[place]! : "";
      if (!figures.length || figures.at(-1) !== figure) figures.push(figure);
      return figures.length - 1;
    });
    return { figures, stops };
  });
}

/** Where a wheel stands. The last one leads and the others follow, as in any counter. */
export function turnOf({ stops }: Wheel, at: number, place: number) {
  const from = Math.min(stops.length - 1, Math.floor(at));
  const to = Math.min(stops.length - 1, from + 1);
  const lag = (3 - place) * 0.09;
  return stops[from]! + (stops[to]! - stops[from]!) * smooth(span(at - from, lag, 0.73 + lag));
}

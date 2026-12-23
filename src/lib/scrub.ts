import { elapsed, follow } from "./spring";

export type Scrub = { refresh: () => void; destroy: () => void };

type Options = {
  /** How quickly the picture catches up with the page. Higher is tighter. */
  speed?: number;
  /** Reads the layout. Runs before the first frame and after every resize, never while scrolling. */
  measure?: () => void;
  /** Parts whose size `measure` depends on and that can change alone, as when the font arrives. */
  watch?: Element[];
};

/**
 * Ties a picture to the scroll position. `draw` receives how many pixels the page has moved
 * past the top of `track`, smoothed a little so wheel steps never show, and should write
 * only transform and opacity. It returns true while something of its own is still moving.
 *
 * Works outside React, sleeps when the track is off screen, and follows exactly, without
 * smoothing, when less motion is preferred.
 */
export function createScrub(track: HTMLElement, draw: (px: number, dt: number) => boolean | void, options: Options = {}): Scrub {
  const { speed = 15, measure, watch = [] } = options;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let top = 0;
  let at = 0;
  let last = 0;
  let frame = 0;
  let near = false;
  let fresh = true;

  const step = (now: number) => {
    const goal = scrollY - top;
    const dt = elapsed(now, last);
    last = now;
    // The first frame, and one after a long absence, starts where the page already is.
    at = fresh || still.matches || Math.abs(goal - at) < 0.25 ? goal : follow(at, goal, speed, dt);
    fresh = false;
    const moving = draw(at, dt);
    frame = near && (moving || at !== goal) ? requestAnimationFrame(step) : 0;
  };
  const wake = () => {
    if (frame || !near) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const read = () => {
    top = track.getBoundingClientRect().top + scrollY;
    measure?.();
    if (near) wake();
    else draw(scrollY - top, 0);
  };

  const size = new ResizeObserver(read);
  size.observe(track);
  // Something above may have grown and pushed this track down.
  size.observe(document.body);
  for (const element of watch) size.observe(element);
  const seen = new IntersectionObserver(
    ([entry]) => {
      near = Boolean(entry?.isIntersecting);
      if (near) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
        fresh = true;
        // Leave it finished on the side the page went to.
        draw(scrollY - top, 0);
      }
    },
    { rootMargin: "10% 0px" },
  );
  seen.observe(track);
  addEventListener("scroll", wake, { passive: true });

  return {
    refresh: wake,
    destroy() {
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      removeEventListener("scroll", wake);
    },
  };
}

/** Where `value` is between two points, from 0 to 1. */
export const span = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));
export const mix = (from: number, to: number, t: number) => from + (to - from) * t;
/** Slow at both ends. */
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Quick start, soft landing. */
export const land = (t: number) => 1 - (1 - t) ** 3;

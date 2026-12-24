import { clearance } from "./clearance";

/**
 * Every in-page jump on the site. The browser's own smooth scrolling was the
 * reason the dial felt unreliable: on a long page it can take a second to start,
 * and any leftover trackpad movement cancels it on the way.
 *
 * This one starts at once, never lasts longer than 0.9s, measures the goal again
 * on every frame, and checks the landing. While it runs, <html data-jumping> is
 * set, so scroll-driven parts can sit still. A deliberate scroll still wins.
 */
const LONGEST = 900;
/** Ignore what is left of the scroll that came before the click. */
const LEFTOVER = 260;
const DELIBERATE = 80;

const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);

let stop: (() => void) | null = null;

export function jumpTo(measure: () => number, onLand?: () => void) {
  stop?.();
  const root = document.documentElement;
  const goal = () => Math.max(0, Math.min(root.scrollHeight - innerHeight, Math.round(measure())));
  const from = scrollY;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const length = still ? 0 : Math.min(LONGEST, 420 + Math.abs(goal() - from) * 0.09);
  const start = performance.now();
  let frame = 0;
  let settled = 0;
  let pushed = 0;

  const clear = () => {
    cancelAnimationFrame(frame);
    removeEventListener("wheel", onWheel);
    removeEventListener("touchmove", end);
    stop = null;
  };
  const end = () => {
    clear();
    delete root.dataset.jumping;
    dispatchEvent(new Event("jumpend"));
  };
  const onWheel = (event: WheelEvent) => {
    if (performance.now() - start < LEFTOVER) return;
    pushed += Math.abs(event.deltaY);
    if (pushed > DELIBERATE) end();
  };
  const step = (now: number) => {
    const t = length ? Math.min(1, Math.max(0, now - start) / length) : 1;
    const to = goal();
    scrollTo({ top: from + (to - from) * ease(t), behavior: "instant" });
    if (t === 1) settled = Math.abs(scrollY - to) < 1 ? settled + 1 : 0;
    // Three quiet frames: nothing above the goal is still changing size.
    if (settled < 3 && now - start < length + 600) {
      frame = requestAnimationFrame(step);
      return;
    }
    end();
    onLand?.();
  };

  root.dataset.jumping = "";
  addEventListener("wheel", onWheel, { passive: true });
  addEventListener("touchmove", end, { passive: true });
  // A newer jump takes over quietly: nothing has landed yet.
  stop = clear;
  step(start);
}

export function jumpToSection(id: string) {
  const target = document.getElementById(id);
  if (!target) return false;
  // A pinned section says with scroll-margin where it is best entered.
  const entry = () => {
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    return target.getBoundingClientRect().top + scrollY - margin;
  };
  const aside = clearance(target, entry());
  jumpTo(
    () => entry() + aside,
    () => {
      history.replaceState(history.state, "", `#${id}`);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    },
  );
  return true;
}

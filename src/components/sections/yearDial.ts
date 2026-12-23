import { history } from "@/content/history";
import { clamp, elapsed, type Glide, glide } from "@/lib/spring";

export const FIRST = history[0].year;
export const LAST = history[history.length - 1]!.year;
/** Degrees per year. The scale is true to time, with a gap between today and 1998. */
export const PER = 300 / (LAST - FIRST);

const nearest = (year: number) =>
  history.reduce((best, item, i) => (Math.abs(item.year - year) < Math.abs(history[best]!.year - year) ? i : best), 0);

/**
 * Moves the ring of years: drag with momentum, then rest on a milestone. It
 * writes straight to the elements and reports only when the milestone changes.
 */
export function createYearDial(ring: HTMLElement, onChange: (index: number) => void) {
  const dial = ring.querySelector<SVGElement>("[data-dial]")!;
  const counter = ring.querySelector<HTMLElement>("[data-counter]")!;
  const ticks = [...ring.querySelectorAll<SVGElement>("[data-year]")];
  const labels = [...ring.querySelectorAll<HTMLElement>("[data-label]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const year: Glide = { at: FIRST, speed: 0 };
  let goal = FIRST as number;
  let frame = 0;
  let last = 0;
  let index = 0;
  let hand: { x: number; angle: number; time: number; pace: number } | null = null;

  const draw = () => {
    dial.style.transform = `rotate(${((FIRST - year.at) * PER).toFixed(2)}deg)`;
    const shown = String(clamp(Math.round(year.at), FIRST, LAST));
    if (counter.textContent !== shown) {
      counter.textContent = shown;
      for (const tick of ticks) tick.dataset.past = String(Number(tick.dataset.year) <= Number(shown));
    }
    for (const label of labels) {
      const angle = (Number(label.dataset.label) - year.at) * PER;
      label.style.setProperty("--a", angle.toFixed(2));
      // At the sides a name needs more room, since it is wider than it is tall.
      label.style.setProperty("--side", Math.abs(Math.sin((angle * Math.PI) / 180)).toFixed(3));
      // Names only near the top; the rest of the ring stays quiet.
      const away = Math.abs(((angle + 540) % 360) - 180);
      label.style.opacity = String(clamp((118 - away) / 30, 0, 1));
      label.style.visibility = away > 116 ? "hidden" : "visible";
    }
  };
  const report = (to: number) => {
    if (to !== index) onChange((index = to));
  };
  const step = (now: number) => {
    const moving = glide(year, goal, 7, elapsed(now, last));
    last = now;
    draw();
    frame = moving ? requestAnimationFrame(step) : 0;
  };
  const go = (to: number) => {
    const at = clamp(to, 0, history.length - 1);
    report(at);
    goal = history[at]!.year;
    cancelAnimationFrame(frame);
    if (still.matches) {
      Object.assign(year, { at: goal, speed: 0 });
      draw();
    } else {
      last = performance.now();
      frame = requestAnimationFrame(step);
    }
  };

  const angleOf = (event: PointerEvent) => {
    const box = ring.getBoundingClientRect();
    return (Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180) / Math.PI;
  };
  const onDown = (event: PointerEvent) => {
    if (event.button || (event.target as Element).closest("button")) return;
    ring.setPointerCapture(event.pointerId);
    cancelAnimationFrame(frame);
    hand = { x: event.clientX, angle: angleOf(event), time: performance.now(), pace: 0 };
  };
  const onMove = (event: PointerEvent) => {
    if (!hand) return;
    const now = performance.now();
    const angle = angleOf(event);
    // A finger swipes sideways and leaves up and down to the page. A mouse can go all the way round.
    const swept =
      event.pointerType === "touch"
        ? ((event.clientX - hand.x) / (ring.clientWidth / 2)) * 57.3
        : ((angle - hand.angle + 540) % 360) - 180;
    const before = year.at;
    const beyond = before - swept / PER < FIRST || before - swept / PER > LAST;
    year.at = clamp(before - swept / PER / (beyond ? 4 : 1), FIRST - 1.2, LAST + 1.2);
    const dt = Math.max(0.008, (now - hand.time) / 1000);
    hand = { x: event.clientX, angle, time: now, pace: hand.pace * 0.6 + ((year.at - before) / dt) * 0.4 };
    draw();
    report(nearest(year.at));
  };
  const onUp = () => {
    if (!hand) return;
    // A pause before letting go means "leave it here".
    year.speed = performance.now() - hand.time > 90 ? 0 : hand.pace;
    hand = null;
    go(nearest(year.at + year.speed * 0.22));
  };

  draw();
  ring.addEventListener("pointerdown", onDown);
  ring.addEventListener("pointermove", onMove);
  ring.addEventListener("pointerup", onUp);
  ring.addEventListener("pointercancel", onUp);
  return {
    go,
    destroy() {
      cancelAnimationFrame(frame);
      ring.removeEventListener("pointerdown", onDown);
      ring.removeEventListener("pointermove", onMove);
      ring.removeEventListener("pointerup", onUp);
      ring.removeEventListener("pointercancel", onUp);
    },
  };
}

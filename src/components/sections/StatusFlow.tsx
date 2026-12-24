"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { journey } from "@/content/services";
import { createScrub, smooth, span } from "@/lib/scrub";
import styles from "./StatusFlow.module.css";

/** The line, on a sheet of 1200 by 390 units: level at every stop, at 45 degrees between two. */
const SHEET = { width: 1200, height: 390 };
const [LOW, HIGH] = [265, 125];
const stops = journey.map((stop, i) => ({ ...stop, x: 120 + i * 240, y: i % 2 ? HIGH : LOW, up: i % 2 === 1 }));
/** Rounded where it turns. It comes in from beyond the left edge and ends at the last stop. */
const LINE = stops.slice(1).reduce((d, { x, y }, i) => {
  const from = stops[i]!;
  const [a, b] = [from.x + 50, x - 50];
  const step = y > from.y ? 1 : -1;
  return `${d}H${a - 18}Q${a} ${from.y} ${a + 13} ${from.y + 13 * step}L${b - 13} ${y - 13 * step}Q${b} ${y} ${b + 18} ${y}`;
}, `M-900 ${LOW}`) + `H${stops.at(-1)!.x}`;

const icons: Record<(typeof journey)[number]["id"], string> = {
  predare: "M8.5 3.5h7A1.5 1.5 0 0 1 17 5v8.5M7 13.5V5a1.5 1.5 0 0 1 1.5-1.5M4 17.5h16M12 8.5v5M9.8 11.5 12 13.7l2.2-2.2",
  diagnostic: "M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM15 15l5 5M7.7 10.7h1.6l1.2-2.4 1.3 4 .9-1.6h.8",
  lucru: "M14.7 6.3a4 4 0 0 0-5.2 5.2L4 17v3h3l5.5-5.5a4 4 0 0 0 5.2-5.2L15 12l-3-3Z",
  verificare: "M12 3.5 19 6v5.5c0 4.3-2.9 7.4-7 9-4.1-1.6-7-4.7-7-9V6ZM8.8 11.8l2.3 2.3 4.2-4.5",
  gata: "M6 8.5h12l1 11.5H5ZM9 8.5V7a3 3 0 0 1 6 0v1.5M9.5 14l1.8 1.8 3.3-3.5",
};

/** How far the page scrolls while the line runs, in screens. The same number is in the CSS. */
const RUN = 1.6;
/** Part of the way between two stops, after which the line rests at the next one. */
const MOVE = 0.78;

/**
 * The way of a repair, from the counter and back. The only control is the scroll: the line runs
 * from left to right through five stops, and each lights up as it is reached. Where five stops
 * do not fit side by side, the sheet slides along under the line's head.
 *
 * Without JavaScript, and with less motion preferred, the whole way is lit from the start.
 */
export function StatusFlow() {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = sheet.current!;
    const line = root.querySelector<SVGPathElement>("[data-line]")!;
    const head = root.querySelector<SVGGElement>("[data-head]")!;
    const items = [...root.querySelectorAll<HTMLElement>("li")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const total = line.getTotalLength();
    // The line only ever moves to the right, so halving finds how long it is at each stop.
    const reach = stops.map(({ x }) => {
      let [a, b] = [0, total];
      for (let i = 0; i < 24; i++) {
        const half = (a + b) / 2;
        if (line.getPointAtLength(half).x < x) a = half;
        else b = half;
      }
      return b;
    });
    /** Where the line comes into view: on a wide screen that is left of the sheet itself. */
    let enter = 0;
    let screen = 1;
    let run = 1;
    let wide = 1;
    let view = 1;
    root.dataset.live = "";

    const measure = () => {
      screen = innerHeight;
      run = Math.max(1, track.current!.offsetHeight - pin.current!.offsetHeight);
      view = pin.current!.clientWidth;
      wide = root.offsetWidth;
      const margin = Math.max(0, (view - wide) / 2) * (SHEET.width / wide);
      enter = Math.max(0, 900 - margin - 40);
    };
    const draw = (px: number) => {
      const quiet = still.matches;
      // The first stop is reached just as the section locks into place, the last a little before it lets go.
      const arrive = span(px, screen * -0.42, screen * 0.04);
      const along = span(px, screen * 0.04, run * 0.95) * (stops.length - 1);
      const from = Math.min(stops.length - 2, Math.floor(along));
      const between = smooth(Math.min(1, (along - from) / MOVE));
      const length = quiet ? total : along > 0 ? reach[from]! + (reach[from + 1]! - reach[from]!) * between : enter + (reach[0]! - enter) * smooth(arrive);
      const point = line.getPointAtLength(length);
      line.style.strokeDasharray = `${length.toFixed(1)} ${total.toFixed(1)}`;
      head.style.transform = `translate(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px)`;
      const lit = reach.filter((at) => at <= length + 0.5).length;
      items.forEach((item, i) => {
        const state = quiet || i < lit - 1 ? "done" : i === lit - 1 ? "now" : "next";
        if (item.dataset.state !== state) item.dataset.state = state;
      });
      if (wide > view) {
        const goal = quiet ? 0 : (point.x / SHEET.width) * wide - view * 0.46;
        root.style.transform = `translate3d(${(-Math.min(wide - view, Math.max(0, goal))).toFixed(1)}px, 0, 0)`;
      } else root.style.transform = "";
    };
    return createScrub(track.current!, draw, { measure, watch: [pin.current!] }).destroy;
  }, []);

  return (
    <section id="status" ref={track} className={styles.track} style={{ "--run": RUN } as CSSProperties} aria-label="Statusul reparației">
      <div ref={pin} className={styles.pin}>
        <div className="wrap intro">
          <h2>Poți verifica statusul reparației în timp real</h2>
        </div>
        <div className={styles.view}>
          <div ref={sheet} className={styles.sheet}>
            <svg viewBox={`0 0 ${SHEET.width} ${SHEET.height}`} aria-hidden="true">
              <path className={styles.rail} d={LINE} />
              <path data-line className={styles.line} d={LINE} />
              <g data-head className={styles.head}>
                <circle r="13" />
                <circle r="6" />
              </g>
            </svg>
            <ol>
              {stops.map(({ id, name, text, x, y, up }, i) => (
                <li key={id} data-up={up} style={{ left: `${(x / SHEET.width) * 100}%`, top: `${(y / SHEET.height) * 100}%` }}>
                  <span className={styles.stop} aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d={icons[id]} />
                    </svg>
                  </span>
                  <div className={styles.words}>
                    <span className="mono" aria-hidden="true">
                      {i + 1}/{stops.length}
                    </span>
                    <h3>{name}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

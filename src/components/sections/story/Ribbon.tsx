"use client";

import { useEffect, useRef } from "react";
import { history } from "@/content/history";
import { jumpTo } from "@/lib/jump";
import { createScrub } from "@/lib/scrub";
import { type Band, beads, middle, middleAt, outline } from "./shape";
import styles from "./Story.module.css";

/** The three bands from top to bottom of the page, and how many of the years each one carries. */
const bands = [
  { id: "yellow", years: 2 },
  { id: "blue", years: 2 },
  { id: "black", years: 1 },
] as const;
const bandOf = bands.flatMap(({ years }, i) => Array.from({ length: years }, () => i));

/** Where on the screen the ribbons have grown to, from the top. */
const HEAD = 0.76;

/**
 * The shop's years on three ribbons that grow out of the film as the page moves: 1998 and 2000
 * on yellow, 2012 and 2018 on blue, today on black. Each one slides out from under the last.
 * One track runs through all of them, with a dot for every year in between.
 *
 * One height decides everything: the bands are uncovered down to it (clip-path), a round head
 * rides on the cut and leans with the curve (transform), and the texts are uncovered with their
 * band, so ink never lies on the bare page. Without JavaScript the years stand on plain blocks,
 * and with less motion preferred the ribbons are complete from the start.
 */
export function Ribbon() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = box.current!;
    const items = [...root.querySelectorAll<HTMLElement>("li")];
    const parts = [...root.querySelectorAll<HTMLElement>("[data-band]")].map((element) => ({
      element,
      drawing: element.querySelector("svg")!,
      shape: element.querySelectorAll<SVGPathElement>("[data-shape]"),
      track: element.querySelector<SVGPathElement>("[data-track]")!,
      dots: element.querySelector<SVGPathElement>("[data-dots]")!,
      head: element.querySelector<HTMLElement>("[data-head]")!,
      band: null as Band | null,
    }));
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let rows: { top: number; node: number; low: number }[] = [];
    let tall = 0;
    let light = 0;
    root.dataset.live = "";

    const measure = () => {
      light = innerHeight * HEAD;
      tall = root.offsetHeight;
      const width = items[0]!.offsetWidth;
      rows = items.map((item) => {
        const node = item.querySelector<HTMLElement>("button")!;
        return { top: item.offsetTop, node: node.offsetTop + node.offsetHeight / 2, low: item.offsetTop + item.offsetHeight };
      });
      const lane = (i: number) => items[i]!.offsetLeft + width / 2;

      // Each band starts where the last text of the one before it ends, hidden underneath it.
      let first = 0;
      parts.forEach((part, i) => {
        const last = first + bands[i]!.years - 1;
        part.band = {
          from: i ? lane(first - 1) : root.offsetWidth / 2,
          to: lane(first),
          bend: [i ? rows[first - 1]!.low : 0, rows[first]!.top],
          end: rows[last]!.low,
          width,
        };
        first = last + 1;
      });

      // One track for all three, drawn on each band in that band's colour and cut to its shape.
      const now = new Date().getFullYear();
      const year = (i: number) => Number(history[i]!.year) || now;
      const line: string[] = [];
      const marks: string[] = [];
      rows.forEach((row, i) => {
        const band = parts[bandOf[i]!]!.band!;
        const opens = i === 0 || bandOf[i] !== bandOf[i - 1];
        const above = i ? rows[i - 1]!.low : 0;
        line.push(opens ? `${middle(band)}V${row.node}` : `M${band.to} ${above}V${row.node}`);
        if (!i) return;
        for (const { x, y } of beads(band, above, row.node - 28, year(i) - year(i - 1) - 1)) {
          marks.push(`M${x.toFixed(1)} ${y.toFixed(1)}h0`);
        }
      });
      for (const { drawing, shape, track, dots, band } of parts) {
        drawing.setAttribute("viewBox", `0 0 ${root.offsetWidth} ${tall}`);
        for (const path of shape) path.setAttribute("d", outline(band!));
        track.setAttribute("d", line.join(""));
        dots.setAttribute("d", marks.join(""));
      }
    };

    const draw = (px: number) => {
      const at = still.matches ? Infinity : px + light;
      for (const { element, drawing, head, band } of parts) {
        if (!band) continue;
        const [top, half] = [band.bend[0], band.width / 2];
        const seen = at > top;
        element.style.visibility = seen ? "visible" : "hidden";
        if (!seen) continue;
        // The last half circle belongs to the drawing too, so the track shows on it.
        drawing.style.clipPath = `inset(0 0 ${Math.max(0, tall - Math.min(at, band.end + half)).toFixed(1)}px 0)`;
        const { x, y, slope } = middleAt(band, Math.min(at, band.end));
        head.style.transform = `translate3d(${(x - half).toFixed(1)}px, ${y.toFixed(1)}px, 0) skewX(${Math.atan(slope).toFixed(4)}rad)`;
      }
      rows.forEach(({ node, low }, i) => {
        const item = items[i]!;
        const lit = String(at > node);
        if (item.dataset.lit !== lit) item.dataset.lit = lit;
        const covered = Math.max(0, low - at);
        item.style.clipPath = covered ? `inset(-1rem -1rem ${covered.toFixed(1)}px)` : "none";
      });
    };

    return createScrub(root, draw, { measure }).destroy;
  }, []);

  const centre = (item: HTMLElement) =>
    jumpTo(() => {
      const { top, height } = item.getBoundingClientRect();
      return top + scrollY - (innerHeight - height) / 2;
    });

  return (
    <div className={styles.flow}>
      <div ref={box} className={styles.ribbon}>
        {/* The first band lies on top, so each next one comes out from under it. */}
        {bands.map(({ id }) => (
          <div key={id} data-band={id} className={styles.band} aria-hidden="true">
            <div data-head className={styles.head} />
            <svg>
              <defs>
                <clipPath id={`ribbon-${id}`}>
                  <path data-shape />
                </clipPath>
              </defs>
              <path data-shape className={styles.fill} />
              <g clipPath={`url(#ribbon-${id})`}>
                <path data-track className={styles.track} />
                <path data-dots className={styles.dots} />
              </g>
            </svg>
          </div>
        ))}
        <ol className={styles.years}>
          {history.map(({ year, title, text }, i) => (
            <li key={year} data-keep data-on={bands[bandOf[i]!]!.id} data-first={i === 0 || bandOf[i] !== bandOf[i - 1]}>
              <button type="button" className={styles.node} aria-label={`Adu în mijloc: ${year}, ${title}`} onClick={(event) => centre(event.currentTarget.closest("li")!)}>
                <i />
              </button>
              <h3 className="mono">
                <span>{year}</span>
              </h3>
              <div className={styles.text}>
                <h4>{title}</h4>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

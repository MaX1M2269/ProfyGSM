"use client";

import { type KeyboardEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { brandNew, fees, repairs, saved, value, written } from "@/content/value";
import { elapsed, follow } from "@/lib/spring";
import { across, between, BOX, care, diagnosis, height, pathOf, POINTS, repair, STEPS } from "./curves";
import { Roll } from "./Roll";
import styles from "./Valoare.module.css";

const [low, high] = [Math.min(...fees.map(({ lei }) => lei)), Math.max(...fees.map(({ lei }) => lei))];

/** The two curves, moved from one view to the next outside React: sixty times a second, only their paths change. */
function Curves({ view, chosen }: { view: number; chosen: number }) {
  const drawing = useRef<SVGSVGElement>(null);
  const goal = useRef<readonly [Float32Array, Float32Array]>(diagnosis);
  const now = useRef<[Float32Array, Float32Array] | null>(null);
  const run = useRef<() => void>(() => {});

  useEffect(() => {
    const svg = drawing.current!;
    const [room, theirs, ours] = ["[data-room]", "[data-theirs]", "[data-ours]"].map((name) => svg.querySelector<SVGPathElement>(name)!) as [SVGPathElement, SVGPathElement, SVGPathElement];
    const ends = [...svg.querySelectorAll<SVGCircleElement>("[data-end]")];
    now.current ??= [Float32Array.from(goal.current[0]), Float32Array.from(goal.current[1])];
    const [mine, other] = now.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    const paint = () => {
      ours.setAttribute("d", pathOf(mine));
      theirs.setAttribute("d", pathOf(other));
      room.setAttribute("d", between(other, mine));
      [mine, other].forEach((points, i) => ends[i]!.setAttribute("cy", height(points[POINTS - 1]!).toFixed(1)));
    };
    const step = (time: number) => {
      const dt = still.matches ? 1 : elapsed(time, last);
      last = time;
      let far = 0;
      for (let k = 0; k < 2; k++) {
        const [at, to] = [now.current![k]!, goal.current[k]!];
        for (let i = 0; i < POINTS; i++) {
          // The left end leads a little, so the change runs along the line.
          at[i] = still.matches ? to[i]! : follow(at[i]!, to[i]!, 9 - (i / POINTS) * 3, dt);
          far = Math.max(far, Math.abs(at[i]! - to[i]!));
        }
      }
      paint();
      frame = far > 0.0006 ? requestAnimationFrame(step) : 0;
    };
    run.current = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    paint();
    // The curves are drawn the first time they are seen, from left to right.
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        svg.dataset.seen = "";
        seen.disconnect();
      },
      { threshold: 0.4 },
    );
    seen.observe(svg);
    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    goal.current = view === 0 ? diagnosis : view === 1 ? repair(repairs[chosen]!.price.lei / brandNew.lei) : care;
    run.current();
  }, [chosen, view]);

  return (
    <svg ref={drawing} className={styles.curves} viewBox={`-6 0 ${BOX.wide + 14} ${BOX.high}`} data-view={view} aria-hidden="true">
      <defs>
        <linearGradient id="kept" x1="0" x2="1">
          <stop offset="0.1" stopColor="#6cc8f2" stopOpacity="0" />
          <stop offset="1" stopColor="#6cc8f2" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path data-room fill="url(#kept)" />
      <path data-theirs pathLength="1" />
      <path data-ours pathLength="1" />
      <circle data-end data-ours-end cx={BOX.wide} r="4.5" />
      <circle data-end data-theirs-end cx={BOX.wide} r="4.5" />
      {STEPS.map((at) => {
        const i = Math.round(at * (POINTS - 1));
        return <circle key={at} data-step cx={across(i)} cy={height(care[0][i]!)} r="5.5" />;
      })}
    </svg>
  );
}

/**
 * The card of glass: three ways to look at what a repair is worth. Two numbers, two curves in the same colours, and
 * a line for each that says what it is. Where the numbers come from is behind the (i), in one sentence.
 */
export function Card() {
  const [view, setView] = useState(0);
  const [chosen, setChosen] = useState(0);
  const [told, setTold] = useState(false);
  const tabs = useRef<HTMLDivElement>(null);
  const info = useRef<HTMLButtonElement>(null);
  const id = useId();

  // The light that marks the chosen view slides to it.
  useLayoutEffect(() => {
    const list = tabs.current!;
    const place = () => {
      const tab = list.querySelector<HTMLElement>('[aria-selected="true"]')!;
      list.style.setProperty("--from", `${tab.offsetLeft}px`);
      list.style.setProperty("--wide", `${tab.offsetWidth}px`);
    };
    place();
    const size = new ResizeObserver(place);
    size.observe(list);
    for (const tab of list.children) size.observe(tab);
    return () => size.disconnect();
  }, [view]);

  const onKeys = (event: KeyboardEvent) => {
    const to = { ArrowRight: (view + 1) % 3, ArrowLeft: (view + 2) % 3, Home: 0, End: 2 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setView(to);
    tabs.current!.querySelectorAll<HTMLElement>("[role=tab]")[to]!.focus();
  };

  const one = repairs[chosen]!;
  const kept = saved(chosen);
  const figures = [
    { big: "0", unit: "lei", about: value.diagnosis.ours, other: `${low}–${high}`, otherUnit: "lei", otherAbout: value.diagnosis.theirs },
    { big: written(kept.lei), unit: "lei", about: `${value.repair.ours}, adică ${kept.share}%`, other: written(brandNew.lei), otherUnit: "lei", otherAbout: value.repair.theirs },
    { big: "1998", unit: "", about: value.care.since, other: "2", otherUnit: "", otherAbout: value.care.tests },
  ][view]!;

  return (
    <div className={styles.card} data-view={view} onKeyDown={(event) => {
      if (event.key !== "Escape" || !told) return;
      setTold(false);
      info.current?.focus();
    }}>
      <div className={styles.bar}>
        <div ref={tabs} role="tablist" aria-label="Cât valorează o reparație" className={styles.tabs} onKeyDown={onKeys}>
          {value.views.map((one, i) => (
            <button key={one.id} type="button" role="tab" id={`${id}-tab-${i}`} aria-selected={i === view} aria-controls={`${id}-view`} tabIndex={i === view ? 0 : -1} onClick={() => setView(i)}>
              {one.tab}
              {"more" in one && <span> {one.more}</span>}
            </button>
          ))}
        </div>
        <button ref={info} type="button" className={styles.info} aria-expanded={told} aria-controls={`${id}-note`} aria-label="De unde sunt cifrele" onClick={() => setTold(!told)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5.2M12 7.7h.01" />
          </svg>
        </button>
      </div>

      <div id={`${id}-view`} role="tabpanel" aria-labelledby={`${id}-tab-${view}`} className={styles.panel}>
        <Curves view={view} chosen={chosen} />
        <dl className={styles.figures}>
          <div data-ours>
            <dd>
              {view === 2 && <small>din</small>}
              <Roll>{figures.big}</Roll>
              {figures.unit && <small>{figures.unit}</small>}
            </dd>
            <dt>{figures.about}</dt>
          </div>
          <div>
            <dd>
              <Roll>{figures.other}</Roll>
              {figures.otherUnit && <small>{figures.otherUnit}</small>}
            </dd>
            <dt>{figures.otherAbout}</dt>
          </div>
        </dl>
        <div className={styles.foot}>
          {view === 0 && (
            <ul className={styles.legend}>
              <li data-ours>Diagnosticare la ProfyGSM: 0 lei</li>
              <li>
                Taxă uzuală: {low}–{high} lei
              </li>
            </ul>
          )}
          {view === 1 && (
            <>
              <ul className={styles.legend}>
                <li data-ours>
                  iPhone 15, {one.detail}: {written(one.price.lei)} lei
                </li>
                <li>iPhone 15 nou, 128 GB: {written(brandNew.lei)} lei</li>
              </ul>
              <div className={styles.kinds} role="group" aria-label="Ce se repară">
                {repairs.map(({ id: kind, name }, i) => (
                  <button key={kind} type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
                    {name}
                  </button>
                ))}
              </div>
            </>
          )}
          {view === 2 && (
            <ol className={styles.points}>
              {value.care.points.map(({ name, text }) => (
                <li key={name}>
                  <strong>{name}</strong> {text}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div id={`${id}-note`} className={styles.note} role="note" hidden={!told}>
        {value.note.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}

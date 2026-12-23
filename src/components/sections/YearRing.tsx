"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { history } from "@/content/history";
import { createYearDial, FIRST, LAST, PER } from "./yearDial";
import styles from "./YearRing.module.css";

const years = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
const milestones = new Set<number>(history.map(({ year }) => year));

/**
 * The logo's ring as a scale of years. Turning it runs the counter in the middle
 * and it always comes to rest on a milestone. The motion lives in yearDial.ts.
 */
export function YearRing() {
  const [index, setIndex] = useState(0);
  const ring = useRef<HTMLDivElement>(null);
  const dial = useRef<ReturnType<typeof createYearDial> | null>(null);
  const go = (to: number) => dial.current?.go(to);

  useEffect(() => {
    const current = createYearDial(ring.current!, setIndex);
    dial.current = current;
    return () => current.destroy();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    const to = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: history.length - 1,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    go(to);
  };

  const chosen = history[index]!;
  return (
    <div ref={ring} className={styles.ring}>
      <svg data-dial className={styles.dial} viewBox="-500 -500 1000 1000" aria-hidden="true">
        {/* The logo's two halves, broken where the logo breaks */}
        <path className={styles.yellow} d="M389.4 -139.8A413.7 413.7 0 1 0 -219.7 350.6" />
        <path className={styles.blue} d="M393.4 -128A413.7 413.7 0 0 1 -207.5 357.9" />
        {years.map((value) => (
          <line
            key={value}
            data-year={value}
            data-past={value === FIRST}
            className={milestones.has(value) ? styles.long : styles.tick}
            y1={milestones.has(value) ? -494 : -478}
            y2={-446}
            transform={`rotate(${(value - FIRST) * PER})`}
          />
        ))}
      </svg>
      <span className={styles.mark} aria-hidden="true" />

      {history.map(({ year: value, label }, i) => (
        <button
          key={value}
          type="button"
          data-label={value}
          className={styles.label}
          aria-pressed={i === index}
          style={{ "--a": (value - FIRST) * PER } as React.CSSProperties}
          onClick={() => go(i)}
        >
          {label}
        </button>
      ))}

      <div
        className={styles.middle}
        role="slider"
        tabIndex={0}
        aria-label="Povestea magazinului, pe ani"
        aria-valuemin={FIRST}
        aria-valuemax={LAST}
        aria-valuenow={chosen.year}
        aria-valuetext={`${chosen.label}: ${chosen.title}. ${chosen.text}`}
        onKeyDown={onKeyDown}
      >
        <span data-counter className={styles.counter}>
          {FIRST}
        </span>
        <div className={styles.texts}>
          {history.map(({ year: value, title, text }, i) => (
            <div key={value} data-on={i === index} aria-hidden={i !== index}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.steps}>
        <button type="button" aria-label="Înapoi în timp" disabled={index === 0} onClick={() => go(index - 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M14.5 5.5 8 12l6.5 6.5" />
          </svg>
        </button>
        <button type="button" aria-label="Înainte în timp" disabled={index === history.length - 1} onClick={() => go(index + 1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9.5 5.5 16 12l-6.5 6.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

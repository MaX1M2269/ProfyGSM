"use client";

import { useEffect, useState } from "react";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./RepairStatus.module.css";

const states = ["În lucru", "Piesa a ajuns", "Reparat"];
/** How long each state stays, including its move. */
const HOLD = 3400;

/** Three equal arcs, clockwise from the top. */
const arcs = [
  "M513 20.2A480 480 0 0 1 924 725",
  "M908 753A480 480 0 0 1 92 753",
  "M76 725A480 480 0 0 1 487 20.2",
];

/**
 * A repair in three states: the phone is open and a part is missing, the part
 * arrives, the phone closes and turns to face you. The names are buttons, and
 * choosing one stops the loop.
 */
export function RepairStatus({ className }: { className?: string }) {
  const [ref, inView] = useInView<HTMLElement>();
  const reduced = useReducedMotion();
  // Counts up forever, so the marker always turns clockwise.
  const [count, setCount] = useState(1);
  const [auto, setAuto] = useState(true);
  const step = count % states.length;

  useEffect(() => {
    if (!inView || !auto || reduced) return;
    const timer = setInterval(() => {
      if (!document.hidden) setCount((value) => value + 1);
    }, HOLD);
    return () => clearInterval(timer);
  }, [inView, auto, reduced]);

  return (
    <figure ref={ref} className={[styles.figure, className].filter(Boolean).join(" ")}>
      <div className={styles.dial} data-step={step} aria-hidden="true">
        <svg className={styles.ring} viewBox="0 0 1000 1000">
          {arcs.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
        <svg className={styles.marker} viewBox="0 0 1000 1000" style={{ transform: `rotate(${count * 120}deg)` }}>
          <path d={arcs[0]} />
        </svg>
        <div className={styles.phone}>
          <svg className={styles.layer} data-layer="case" viewBox="0 0 160 320">
            <rect className={styles.case} x="2" y="2" width="156" height="316" rx="26" />
            <rect className={styles.outline} x="16" y="16" width="56" height="56" rx="16" />
            <circle className={styles.outline} cx="35" cy="35" r="9" />
            <circle className={styles.outline} cx="53" cy="54" r="9" />
          </svg>
          <svg className={styles.layer} data-layer="battery" viewBox="0 0 160 320">
            <rect className={styles.outline} x="2" y="2" width="156" height="316" rx="26" />
            <rect className={styles.battery} x="20" y="136" width="120" height="150" rx="8" />
            <path className={styles.outline} d="M38 160h84M38 178h50" />
          </svg>
          <svg className={styles.layer} data-layer="board" viewBox="0 0 160 320">
            <rect className={styles.outline} x="2" y="2" width="156" height="316" rx="26" />
            <path className={styles.board} d="M18 20h124v100H92v164H52V120H18z" />
            <rect className={styles.socket} x="34" y="36" width="42" height="42" />
            <path
              className={styles.chips}
              d="M90 36h36v14H90zM90 60h22v18H90zM34 92h30v14H34zM62 134h20v34H62zM62 184h20v14H62zM60 262h24v12H60z"
            />
          </svg>
          <svg className={styles.layer} data-layer="part" viewBox="0 0 160 320">
            <rect className={styles.part} x="34" y="36" width="42" height="42" />
          </svg>
          <svg className={styles.layer} data-layer="screen" viewBox="0 0 160 320">
            <rect className={styles.screen} x="2" y="2" width="156" height="316" rx="26" />
            <rect className={styles.outline} x="12" y="12" width="136" height="296" rx="18" />
            <rect className={styles.speaker} x="58" y="20" width="44" height="9" rx="4.5" />
          </svg>
          <svg className={styles.layer} data-layer="display" viewBox="0 0 160 320">
            <rect className={styles.display} x="12" y="12" width="136" height="296" rx="18" />
            <path className={styles.done} d="M50 162l22 22 40-46" />
            <rect className={styles.camera} x="58" y="20" width="44" height="9" rx="4.5" />
          </svg>
        </div>
      </div>
      <figcaption>
        <ul className={styles.states}>
          {states.map((state, index) => (
            <li key={state}>
              <button
                type="button"
                data-label={state}
                aria-pressed={index === step}
                onClick={() => {
                  setAuto(false);
                  setCount(count + ((index - step + states.length) % states.length));
                }}
              >
                {state}
              </button>
            </li>
          ))}
        </ul>
        <p>Ilustrație, nu un status real.</p>
      </figcaption>
    </figure>
  );
}

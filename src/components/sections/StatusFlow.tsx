"use client";

import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { CallLink } from "@/components/CallLink";
import { journey, sample } from "@/content/services";
import { readIntent } from "@/lib/intent";
import styles from "./StatusFlow.module.css";

const last = journey.length - 1;

/**
 * The way of a repair through the shop, on one axis. The stage it is at stands in the middle in very
 * large words, with the ones before and after it running off to the sides; under it are the five stops,
 * what happens at this one, and the call that answers the question for a real repair. On a phone the
 * stops are a list down the middle, and the one that is chosen opens where it stands.
 */
export function StatusFlow() {
  const [stage, setStage] = useState(2);
  const row = useRef<HTMLDivElement>(null);
  /** Where a finger or the mouse took hold of the large words. */
  const from = useRef<{ x: number; y: number } | null>(null);
  const current = journey[stage]!;

  // Puts the middle of the chosen words in the middle of the screen, also once the font is here.
  useEffect(() => {
    const track = row.current!;
    const settle = () => {
      const word = track.children[stage] as HTMLElement;
      track.style.setProperty("--at", `${-(word.offsetLeft + word.offsetWidth / 2)}px`);
    };
    settle();
    const size = new ResizeObserver(settle);
    size.observe(track);
    const frame = requestAnimationFrame(() => (track.dataset.live = ""));
    return () => {
      size.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [stage]);

  const navigate = (event: KeyboardEvent<HTMLButtonElement>) => {
    const keys: Record<string, number> = {
      Home: 0, End: last,
      ArrowRight: stage + 1, ArrowDown: stage + 1,
      ArrowLeft: stage - 1, ArrowUp: stage - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + journey.length) % journey.length;
    setStage(index);
    document.getElementById(`etapa-${journey[index]!.id}`)?.focus({ preventScroll: true });
  };

  const onUp = (event: PointerEvent) => {
    const start = from.current;
    from.current = null;
    if (!start) return;
    const [dx, dy] = [event.clientX - start.x, event.clientY - start.y];
    if (readIntent(dx, dy) === "drag" && Math.abs(dx) > 36) return setStage(Math.min(last, Math.max(0, stage - Math.sign(dx))));
    const word = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-word]");
    if (word && Math.hypot(dx, dy) < 9) setStage(Number(word.dataset.word));
  };

  return (
    <section id="status" className={`chapter ${styles.status}`} aria-labelledby="status-title">
      <div className={`wrap ${styles.head}`}>
        <h2 id="status-title">În ce etapă e reparația ta?</h2>
        <p className={styles.caption}>
          <b>{sample.mark}</b> {sample.device}
        </p>
      </div>

      {/* The same names are buttons right below, so readers and keys need not hear of these. */}
      <div
        className={styles.reel}
        aria-hidden="true"
        onPointerDown={(event) => {
          if (event.isPrimary && !event.button) from.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={onUp}
        onPointerCancel={() => (from.current = null)}
      >
        <div ref={row} className={styles.row}>
          {journey.map(({ id, name }, i) => (
            <span key={id} data-word={i} data-on={i === stage}>
              {name}
            </span>
          ))}
        </div>
      </div>

      <ol className={`wrap ${styles.steps}`} style={{ "--progress": stage / last } as CSSProperties}>
        {journey.map(({ id, name, text }, i) => (
          <li key={id} data-on={i === stage} data-complete={i < stage}>
            <button type="button" id={`etapa-${id}`} aria-current={i === stage ? "step" : undefined} onClick={() => setStage(i)} onKeyDown={navigate}>
              <i aria-hidden="true" />
              <span>{name}</span>
            </button>
            <div className={styles.text}>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="hidden" aria-live="polite">
        {current.name}: {current.text}
      </p>

      <div className={`wrap ${styles.call}`}>
        <p>Ai bonul de service la îndemână? Sună-ne și îți spunem unde am ajuns cu reparația ta.</p>
        <CallLink />
      </div>
    </section>
  );
}

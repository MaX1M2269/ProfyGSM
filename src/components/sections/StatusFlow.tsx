"use client";

import { type CSSProperties, type KeyboardEvent, useState } from "react";
import { CallLink } from "@/components/CallLink";
import { journey, sample } from "@/content/services";
import styles from "./StatusFlow.module.css";

const last = journey.length - 1;

export function StatusFlow() {
  const [stage, setStage] = useState(2);
  const current = journey[stage]!;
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

  return (
    <section id="status" className={`chapter wrap ${styles.status}`} aria-labelledby="status-title">
      <div className={styles.head}>
        <h2 id="status-title">În ce etapă e reparația ta?</h2>
        <div className={styles.call}>
          <p>Sună-ne cu bonul de service la îndemână. Îți spunem unde am ajuns cu reparația.</p>
          <CallLink />
        </div>
      </div>
      <div className={styles.example}>
        <p className={styles.caption}><b>{sample.mark}</b> {sample.device}</p>
        <div className={styles.steps} role="group" aria-label="Etapele reparației" style={{ "--progress": stage / last } as CSSProperties}>
          {journey.map(({ id, name }, i) => (
            <button type="button" key={id} id={`etapa-${id}`} aria-pressed={i === stage}
              aria-controls="stage-detail" data-complete={i < stage} onClick={() => setStage(i)} onKeyDown={navigate}>
              <i aria-hidden="true" />{name}
            </button>
          ))}
        </div>
        <div id="stage-detail" className={styles.detail} aria-live="polite" aria-atomic="true">
          <span aria-hidden="true">0{stage + 1}</span>
          <div key={current.id}>
            <h3>{current.name}</h3>
            <p>{current.text}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

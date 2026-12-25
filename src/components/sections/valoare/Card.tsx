"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import { diagnosticFees, parts, value } from "@/content/value";
import styles from "./Valoare.module.css";

const fees = diagnosticFees.map(({ lei }) => lei);
const low = Math.min(...fees);
const high = Math.max(...fees);

const tabs = [
  { id: "diagnosticare", name: `${value.diagnosis} ${value.price}` },
  { id: "piese", name: parts.title },
] as const;

function Diagnosis() {
  return (
    <>
      <h3>{value.diagnosis}</h3>
      <strong>{value.price}</strong>
      <p>{value.note}</p>
      <figure className={styles.chart}>
        <figcaption>Diagnosticare fără reparație</figcaption>
        <div className={styles.row}>ProfyGSM <b>{value.price}</b></div>
        <div className={styles.track} aria-hidden="true"><i /></div>
        <div className={styles.row}>Alte service-uri <b>≈ {low}–{high} lei</b></div>
        <div className={styles.track} aria-hidden="true">
          <span style={{ left: `${100 * low / high}%` }} />
        </div>
        <div className={styles.scale} aria-hidden="true">
          {[0, .25, .5, .75, 1].map((share) => <span key={share}>{high * share}</span>)}
        </div>
      </figure>
      <p className={styles.sources}>
        Exemple de tarife pentru telefoane
        {diagnosticFees.map(({ source, url }, i) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer" aria-label={`Sursa ${i+1}, ${source}`}>[{i+1}]</a>
        ))}
      </p>
    </>
  );
}

/** Steps, not amounts: each grade costs more than the one above it, and nothing here says how much. */
function Parts() {
  return (
    <>
      <h3>{parts.title}</h3>
      <p>{parts.text}</p>
      <ol className={styles.tiers}>
        {parts.tiers.map(({ name, about }, i) => (
          <li key={name}>
            <b>{name}</b>
            <span>{about}</span>
            <div aria-hidden="true">
              {parts.tiers.map((tier, step) => <i key={tier.name} data-on={step <= i || undefined} />)}
            </div>
            <span className="hidden">{parts.scale}: {i + 1} din {parts.tiers.length}</span>
          </li>
        ))}
      </ol>
      <p className={styles.sources}>{parts.note}</p>
    </>
  );
}

/** Both views lie in the same place, so the glass keeps its size and the film behind it never jumps. */
export function Card() {
  const [shown, setShown] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    const next = { ArrowRight: shown + 1, ArrowLeft: shown - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + tabs.length) % tabs.length;
    setShown(index);
    list.current!.querySelectorAll("button")[index]!.focus();
  };

  return (
    <div className={styles.card}>
      <div ref={list} role="tablist" aria-label="Costuri" className={styles.tabs} onKeyDown={onKeyDown}>
        {tabs.map(({ id, name }, i) => (
          <button key={id} type="button" role="tab" id={`tab-${id}`} aria-controls={`panel-${id}`} aria-selected={shown === i} tabIndex={shown === i ? 0 : -1} onClick={() => setShown(i)}>
            {name}
          </button>
        ))}
      </div>
      <div className={styles.panels}>
        {tabs.map(({ id }, i) => (
          <div key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} data-shown={shown === i || undefined}>
            {i ? <Parts /> : <Diagnosis />}
          </div>
        ))}
      </div>
    </div>
  );
}

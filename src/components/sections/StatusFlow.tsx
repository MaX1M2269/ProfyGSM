"use client";

import { useEffect, useRef, useState } from "react";
import { journey, journeyWords } from "@/content/services";
import styles from "./StatusFlow.module.css";

/** Highlight the stage nearest the middle of the viewport, independent of any repair ticket. */
export function StatusFlow() {
  const list = useRef<HTMLOListElement>(null);
  const [near, setNear] = useState(0);

  useEffect(() => {
    const steps = [...list.current!.children];
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) if (isIntersecting) setNear(steps.indexOf(target));
      },
      // A band one pixel high across the middle of the screen: only one stage can be in it.
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const step of steps) seen.observe(step);
    return () => seen.disconnect();
  }, []);

  return (
    <section id="status" className={`chapter ${styles.status}`} aria-labelledby="status-title">
      <div className={`wrap ${styles.layout}`}>
        <div className={styles.side}>
          <div className={styles.head}>
            <h2 id="status-title">Cum decurge reparația?</h2>
            <p>{journeyWords.intro}</p>
          </div>
          <div className={styles.call}>
            <p>{journeyWords.call}</p>
          </div>
        </div>
        <ol ref={list} className={styles.steps}>
          {journey.map(({ id, name, text }, i) => (
            <li key={id} data-on={i === near}>
              <h3>{name}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

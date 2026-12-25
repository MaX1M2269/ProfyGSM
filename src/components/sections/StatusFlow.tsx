"use client";

import { useEffect, useRef, useState } from "react";
import { CallLink } from "@/components/CallLink";
import { journey, journeyWords } from "@/content/services";
import styles from "./StatusFlow.module.css";

/**
 * The way of a repair through the shop: five stages down one line, all of them there to be read. The one
 * nearest the middle of the screen stands in full ink, and the page itself moves that on. Which stage a
 * visitor's own repair is at the page cannot know, so none is marked as theirs: the call answers that,
 * and stays in sight beside the list on a wide screen.
 */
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
            <h2 id="status-title">În ce etapă e reparația ta?</h2>
            <p>{journeyWords.intro}</p>
          </div>
          <div className={styles.call}>
            <p>{journeyWords.call}</p>
            <CallLink />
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

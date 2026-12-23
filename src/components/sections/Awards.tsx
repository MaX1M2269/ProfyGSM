"use client";

import type { StaticImageData } from "next/image";
import { useState } from "react";
import { Frame } from "@/components/Frame";
import { awards } from "@/content/history";
import styles from "./Awards.module.css";

/** Three equal frames in date order. The chosen one steps forward, the others wait beside it. */
export function Awards({ photos }: { photos: StaticImageData[] }) {
  const [index, setIndex] = useState(1);
  return (
    <div className={styles.awards}>
      <ul className={styles.row}>
        {awards.map(({ id, title, alt }, i) => (
          <li key={id} data-side={Math.sign(i - index)}>
            <button type="button" aria-pressed={i === index} aria-label={title} onClick={() => setIndex(i)}>
              <Frame src={photos[i]!} alt={alt} sizes="(max-width: 1320px) 34vw, 440px" ratio="5 / 4" />
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.captions} aria-live="polite">
        {awards.map(({ id, title, text }, i) => (
          <div key={id} data-on={i === index} aria-hidden={i !== index}>
            <h3>{title}</h3>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

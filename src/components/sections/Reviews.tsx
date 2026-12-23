"use client";

import { useState } from "react";
import action from "@/components/Action.module.css";
import { googleRating, reviews } from "@/content/reviews";
import { links } from "@/content/site";
import styles from "./Reviews.module.css";

/** One review at a time, chosen by name. All of them share one cell, so nothing moves. */
export function Reviews() {
  const [index, setIndex] = useState(0);
  return (
    <div className={styles.reviews}>
      <h3>
        {googleRating.score} din 5 pe Google, din {googleRating.count} de recenzii
      </h3>
      <div className={styles.quotes} aria-live="polite">
        {reviews.map(({ author, text }, i) => (
          <blockquote key={author} data-on={i === index} aria-hidden={i !== index}>
            <p>{text}</p>
          </blockquote>
        ))}
      </div>
      <ul className={styles.names}>
        {reviews.map(({ author, stars }, i) => (
          <li key={author}>
            <button type="button" aria-pressed={i === index} aria-label={`${author}, ${stars} stele`} onClick={() => setIndex(i)}>
              {author}
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.source}>
        <a className={`${action.action} ${action.quiet}`} href={links.googleListing} target="_blank" rel="noopener">
          Citește recenziile pe Google Maps
        </a>
        <span>Redate cum au fost scrise; […] arată unde am scurtat. Nota e din {googleRating.readOn}.</span>
      </p>
    </div>
  );
}

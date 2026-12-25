"use client";

import { Fragment, useEffect, useRef } from "react";
import { googleRating, type Review, reviews } from "@/content/reviews";
import { links } from "@/content/site";
import styles from "./Reviews.module.css";

const STAR = "m10 1.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 15l-5.2 2.8 1-5.9L1.5 7.8l5.9-.8z";
/** 4,6 of 5: the last star is lit for six tenths, no more. */
const SCORE = Number(googleRating.score.replace(",", "."));
/** The shortest and strongest word comes first. The words themselves are never touched. */
const voices = [...reviews].sort((a, b) => a.text.length - b.text.length);

function Stars({ score, name }: { score: number; name: string }) {
  return (
    <svg className={styles.stars} viewBox="0 0 108 20" aria-hidden="true">
      <defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <clipPath key={i} id={`${name}-${i}`}>
            <rect width={20 * Math.min(1, Math.max(0, score - i))} height="20" />
          </clipPath>
        ))}
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={`translate(${i * 22} 0)`}>
          <path data-rest d={STAR} />
          <path d={STAR} clipPath={`url(#${name}-${i})`} />
        </g>
      ))}
    </svg>
  );
}

/** The review as it was written, with a highlighter over its marks. */
function Words({ text, marks }: Review) {
  let rest = text;
  const parts: { words: string; marked: boolean }[] = [];
  for (const mark of marks) {
    const at = rest.indexOf(mark);
    if (at < 0) continue;
    parts.push({ words: rest.slice(0, at), marked: false }, { words: mark, marked: true });
    rest = rest.slice(at + mark.length);
  }
  parts.push({ words: rest, marked: false });
  return parts.map(({ words, marked }, i) => <Fragment key={i}>{marked ? <mark>{words}</mark> : words}</Fragment>);
}

/**
 * What customers wrote, set like a page in a magazine. The score stands still, large, while four voices
 * pass beside it. Each one lights up as it comes to the middle of the screen, and a highlighter runs over
 * the words that matter to somebody who has never been here. Nothing to press, nothing to wait for.
 */
export function Reviews() {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) (target as HTMLElement).dataset.read = "true";
      },
      { rootMargin: "0px 0px -28% 0px", threshold: 0.35 },
    );
    const root = list.current!;
    // Without this script every word is simply there.
    root.dataset.live = "true";
    for (const item of root.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="recenzii" className={styles.reviews} aria-label="Recenzii">
      <div className={styles.score}>
        <h2>
          <span className="hidden">Recenzii Google: </span>
          <span className={styles.number}>{googleRating.score}</span>
          <span className="hidden"> din 5 stele, </span>
          <Stars score={SCORE} name="score" />
          <span className={styles.count}>{googleRating.count} recenzii Google</span>
        </h2>
        <p>
          Verificat la {googleRating.readOn}.
          <br />
          <a href={links.googleListing} target="_blank" rel="noopener noreferrer">
            Toate recenziile pe Google Maps
          </a>
        </p>
      </div>

      <div className={styles.voices}>
        <ul ref={list}>
          {voices.map((review, i) => (
            <li key={review.author} data-size={review.text.length < 100 ? "large" : "normal"}>
              <blockquote>
                <p>
                  <Words {...review} />
                </p>
              </blockquote>
              <p className={styles.author}>
                <strong>{review.author}</strong>
                <span className="hidden">, {review.stars} stele</span>
                <Stars score={review.stars} name={`voice-${i}`} />
              </p>
            </li>
          ))}
        </ul>
        <p className={styles.note}>Am păstrat formulările clienților. Semnul […] indică un fragment omis.</p>
      </div>
    </section>
  );
}

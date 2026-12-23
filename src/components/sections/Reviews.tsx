"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import { googleRating, reviews } from "@/content/reviews";
import { links } from "@/content/site";
import styles from "./Reviews.module.css";

const COUNT = reviews.length;
const wrap = (value: number) => ((value % COUNT) + COUNT) % COUNT;
/** Pixels, momentum included, after which a card leaves instead of coming back. */
const FAR = 120;

const Star = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="m10 1.6 2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 15l-5.2 2.8 1-5.9L1.5 7.8l5.9-.8z" />
  </svg>
);

/**
 * The reviews as a stack of cards. The top one can be thrown to either side and goes to the
 * back; the ones behind move up while it is pulled. Buttons and arrow keys do the same.
 */
export function Reviews() {
  const [top, setTop] = useState(0);
  const stack = useRef<HTMLUListElement>(null);
  const hand = useRef<{ x: number; at: number; time: number; pace: number } | null>(null);

  const card = (index: number) => stack.current!.children[index] as HTMLElement;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pull = (x: number) => stack.current!.style.setProperty("--pull", String(Math.min(1, Math.abs(x) / 260)));
  const thrown = (x: number) => `translate3d(${x}px, ${Math.abs(x) * 0.04}px, 0) rotate(${x * 0.022}deg)`;

  /** Sends the top card off to one side and lets the next one step up. */
  const next = (side: 1 | -1 = -1, from = 0, pace = 0) => {
    const element = card(top);
    element.style.transform = "";
    pull(0);
    if (!calm()) {
      const out = side * Math.max(520, element.offsetWidth * 0.95);
      const duration = Math.max(220, Math.min(460, (Math.abs(out - from) / Math.max(900, Math.abs(pace))) * 1000));
      element.animate(
        [
          { transform: thrown(from), opacity: 1, zIndex: 9 },
          { transform: thrown(out), opacity: 0, zIndex: 9 },
        ],
        { duration, easing: "cubic-bezier(0.25, 0.6, 0.4, 1)" },
      );
    }
    setTop(wrap(top + 1));
  };
  /** Brings the last card back from the side it left to. */
  const previous = () => {
    const index = wrap(top - 1);
    if (!calm()) {
      const element = card(index);
      element.animate(
        [
          { transform: thrown(-Math.max(520, element.offsetWidth * 0.95)), opacity: 0, zIndex: 9 },
          { transform: "none", opacity: 1, zIndex: 9 },
        ],
        { duration: 460, easing: "cubic-bezier(0.2, 0.9, 0.25, 1)" },
      );
    }
    setTop(index);
  };

  const onDown = (event: PointerEvent<HTMLUListElement>) => {
    if (event.button || !card(top).contains(event.target as Node)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    hand.current = { x: event.clientX, at: 0, time: performance.now(), pace: 0 };
    card(top).dataset.held = "true";
  };
  const onMove = (event: PointerEvent<HTMLUListElement>) => {
    const now = hand.current;
    if (!now) return;
    const time = performance.now();
    const at = event.clientX - now.x;
    now.pace = now.pace * 0.6 + ((at - now.at) / Math.max(8, time - now.time)) * 1000 * 0.4;
    now.at = at;
    now.time = time;
    card(top).style.transform = thrown(at);
    pull(at);
  };
  const onUp = () => {
    const now = hand.current;
    if (!now) return;
    hand.current = null;
    const element = card(top);
    delete element.dataset.held;
    // A pause before letting go means "leave it here".
    const pace = performance.now() - now.time > 90 ? 0 : now.pace;
    const reach = now.at + pace * 0.18;
    if (Math.abs(reach) > FAR) next(reach > 0 ? 1 : -1, now.at, pace);
    else {
      element.style.transform = "";
      pull(0);
    }
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") next();
    else if (event.key === "ArrowLeft") previous();
    else return;
    event.preventDefault();
  };

  return (
    <section id="recenzii" className="chapter" aria-label="Recenzii">
      <div className="wrap intro">
        <h2 className={styles.rating}>
          <span>
            {googleRating.score}
            <Star />
            <span className="hidden"> din 5 stele</span>
          </span>{" "}
          <span>{googleRating.count} recenzii Google</span>
        </h2>
        <p>
          Verificat la {googleRating.readOn}.{" "}
          <a href={links.googleListing} target="_blank" rel="noopener">
            Vezi pe Google Maps
          </a>
        </p>
      </div>

      <div className={styles.deck} role="group" aria-roledescription="carusel" aria-label="Recenzii Google" tabIndex={0} onKeyDown={onKey}>
        <ul ref={stack} className={styles.stack} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {reviews.map(({ author, stars, text }, i) => {
            const place = wrap(i - top);
            return (
              <li
                key={author}
                data-place={Math.min(place, 3)}
                aria-hidden={place !== 0}
                style={{ zIndex: COUNT - place }}
                onClick={() => place === 1 && next()}
              >
                <p className={styles.stars}>
                  <span className="hidden">{stars} stele</span>
                  {Array.from({ length: stars }, (_, star) => (
                    <Star key={star} />
                  ))}
                </p>
                <blockquote>
                  <p>{text}</p>
                </blockquote>
                <p className={styles.author}>
                  <strong>{author}</strong>
                  <span className="mono">Google</span>
                </p>
              </li>
            );
          })}
        </ul>
        <div className={styles.controls}>
          <button type="button" aria-label="Recenzia dinainte" onClick={previous}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M14.5 6l-6 6 6 6" />
            </svg>
          </button>
          <span className="mono" aria-live="polite">
            <span className="hidden">Recenzia </span>
            {top + 1} / {COUNT}
          </span>
          <button type="button" aria-label="Recenzia următoare" onClick={() => next()}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9.5 6 6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
      <p className={styles.note}>Redate cum au fost scrise; […] arată unde am scurtat.</p>
    </section>
  );
}

"use client";

import Image, { type StaticImageData } from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import bench from "@/assets/shop/story-banc.jpg";
import station from "@/assets/shop/story-statie.jpg";
import counter from "@/assets/shop/story-tejghea.jpg";
import microscope from "@/assets/shop/story-microscop.jpg";
import shelves from "@/assets/shop/story-rafturi.jpg";
import { history, story, today } from "@/content/history";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, smooth, span } from "@/lib/scrub";
import styles from "./Story.module.css";
import { EACH, REST, turnOf, wheels, yearAt } from "./years";

/** The same as in Story.module.css: a screen wide and high enough to hold a year still. */
const HELD = "(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)";
const SIZES = "(min-width: 900px) 40vw, (min-width: 641px) 46vw, 92vw";

/** Photographs from the shop, none of them older than the shop at number 95. So each says what is to be seen, and never a year. */
const photos: Record<(typeof history)[number]["year"], { src: StaticImageData; alt: string }> = {
  "1998": { src: station, alt: "O stație de lipit din atelierul ProfyGSM, cu un laptop roșu desfăcut în spate" },
  "2000": { src: shelves, alt: "Rafturile cu huse și accesorii din magazin" },
  "2012": { src: bench, alt: "Un tehnician în vestă ProfyGSM lucrează la banc" },
  "2018": { src: counter, alt: "Cărți de vizită ProfyGSM pe tejgheaua magazinului" },
  Azi: { src: microscope, alt: "Un tehnician ProfyGSM lucrează sub microscop" },
};

const years = history.map(({ year }) => year);
const counterWheels = wheels(years);
const last = history.length - 1;

/** The scale runs from the first year to this one, with every year in its true place. */
const FIRST = Number(years[0]);
const LONG = today - FIRST;
const placeOf = (year: string) => ((Number(year) || today) - FIRST) / LONG;

/**
 * The shop's story. On a wide screen one year is held at a time: a counter as tall as half the screen
 * turns from one to the next while a new picture draws up over the old one, and a scale at the foot
 * says how far apart the years really are. On a phone, a low screen, or with less motion preferred,
 * the same five chapters simply follow each other down the page.
 */
export function Story() {
  const track = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const box = track.current!;
    const pin = box.firstElementChild as HTMLElement;
    const pictures = [...box.querySelectorAll<HTMLElement>("[data-picture]")];
    const strips = [...box.querySelectorAll<HTMLElement>("[data-wheel]")];
    const counter = strips[0]!.parentElement!;
    const word = box.querySelector<HTMLElement>("[data-word]")!;
    const mark = box.querySelector<HTMLElement>("[data-mark]")!;
    const past = box.querySelector<HTMLElement>("[data-run]")!;
    const query = matchMedia(HELD);
    let screen = 1;
    let still = true;
    /** How wide each figure of each wheel is, and how wide all four may be together. */
    let widths: number[][] = [];
    let room = 1;

    const draw = (px: number) => {
      if (still) return;
      const at = yearAt(px / screen, history.length);
      // Each wheel stands where the figures before it end, whatever these are at the moment.
      let left = 0;
      strips.forEach((strip, place) => {
        const wheel = counterWheels[place]!;
        const turn = turnOf(wheel, at, place);
        strip.style.transform = `translate3d(${left.toFixed(1)}px, ${((-turn * 100) / wheel.figures.length).toFixed(3)}%, 0)`;
        const wide = widths[place]!;
        left += mix(wide[Math.floor(turn)]!, wide[Math.ceil(turn)]!, turn % 1);
      });
      // Three round zeros are wider than any other year. Only while it does not fit is the counter drawn smaller.
      counter.style.transform = left > room ? `scale(${(room / left).toFixed(4)})` : "none";
      word.style.transform = `translate3d(0, ${((1 - smooth(span(at, last - 0.8, last))) * 105).toFixed(2)}%, 0)`;
      pictures.forEach((picture, i) => {
        // Each picture draws up over the one before it, which gives way a little as it is covered.
        const up = i ? smooth(span(at, i - 1, i)) : 1;
        const over = smooth(span(at, i, i + 1));
        picture.style.clipPath = up < 1 ? `inset(${((1 - up) * 100).toFixed(2)}% 0 0)` : "none";
        picture.style.visibility = up > 0 && over < 1 ? "visible" : "hidden";
        (picture.firstElementChild as HTMLElement).style.transform = `translate3d(0, ${mix(14, 0, up) - over * 9}%, 0) scale(1.02)`;
      });
      const [from, to] = [Math.floor(at), Math.min(last, Math.floor(at) + 1)];
      const share = mix(placeOf(years[from]!), placeOf(years[to]!), smooth(at - from));
      mark.style.transform = `translate3d(${(share * 100).toFixed(3)}%, 0, 0)`;
      past.style.transform = `scaleX(${share.toFixed(4)})`;
      setNow(Math.round(at));
    };
    const measure = () => {
      screen = pin.offsetHeight;
      still = !query.matches;
      widths = strips.map((strip) => ([...strip.children] as HTMLElement[]).map((figure) => figure.offsetWidth));
      // Its own column, and a little of the air before the picture.
      room = counter.offsetWidth + (Number.parseFloat(getComputedStyle(pin).columnGap) || 0) * 0.3;
      if (!still) return;
      for (const picture of pictures) {
        picture.removeAttribute("style");
        picture.firstElementChild!.removeAttribute("style");
      }
    };
    const current = createScrub(box, draw, { measure, watch: strips });
    // In the flow of the page each chapter comes in once, as it is reached.
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) if (isIntersecting) (target as HTMLElement).dataset.seen = "";
      },
      { rootMargin: "0px 0px -18% 0px" },
    );
    for (const item of box.querySelectorAll("li[data-chapter]")) seen.observe(item);
    box.dataset.live = "";
    return () => {
      current.destroy();
      seen.disconnect();
    };
  }, []);

  const go = (to: number) => jumpTo(() => track.current!.getBoundingClientRect().top + scrollY + to * EACH * (track.current!.firstElementChild as HTMLElement).offsetHeight + 1);

  return (
    <section
      id="despre"
      ref={track}
      className={styles.story}
      style={{ "--each": EACH, "--rest": REST, "--count": history.length } as CSSProperties}
      aria-labelledby="povestea"
    >
      <div className={styles.pin}>
        <header className={styles.head}>
          <h2 id="povestea">{story.title}</h2>
          <p>{story.text}</p>
        </header>

        <div className={styles.counter} aria-hidden="true">
          {counterWheels.map(({ figures }, place) => (
            <span key={place} data-wheel className={styles.wheel}>
              {figures.map((figure, i) => (
                <b key={i}>{figure}</b>
              ))}
            </span>
          ))}
          <span data-word className={styles.word}>
            <b>{years[last]}</b>
          </span>
        </div>

        <ol className={styles.chapters}>
          {history.map(({ year, title, text }, i) => (
            <li key={year} data-chapter data-keep data-on={i === now} data-past={i < now}>
              <figure data-picture className={styles.picture}>
                <div>
                  <Image src={photos[year].src} alt={photos[year].alt} fill sizes={SIZES} placeholder="blur" />
                </div>
              </figure>
              <div className={styles.words}>
                <h3>
                  <span className={styles.when}>{year}</span> <span>{title}</span>
                </h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className={styles.scale}>
          <i className={styles.line} />
          <i data-run className={`${styles.line} ${styles.past}`} />
          <ul className={styles.ticks} aria-hidden="true">
            {Array.from({ length: LONG + 1 }, (_, i) => (
              <li key={i} style={{ left: `${(i / LONG) * 100}%` }} />
            ))}
          </ul>
          <div data-mark className={styles.mark} aria-hidden="true">
            <i />
          </div>
          <ul className={styles.stops} aria-label="Anii din poveste">
            {years.map((year, i) => (
              <li key={year} style={{ left: `${placeOf(year) * 100}%` }}>
                <button type="button" aria-current={i === now ? "step" : undefined} onClick={() => go(i)}>
                  {year}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

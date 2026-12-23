"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef } from "react";
import bench from "@/assets/shop/story-bench.jpg";
import benchSoft from "@/assets/shop/story-bench-soft.jpg";
import microscope from "@/assets/shop/story-microscope.jpg";
import microscopeSoft from "@/assets/shop/story-microscope-soft.jpg";
import sign from "@/assets/shop/story-sign.jpg";
import signSoft from "@/assets/shop/story-sign-soft.jpg";
import soldering from "@/assets/shop/story-soldering.jpg";
import solderingSoft from "@/assets/shop/story-soldering-soft.jpg";
import tweezers from "@/assets/shop/story-tweezers.jpg";
import tweezersSoft from "@/assets/shop/story-tweezers-soft.jpg";
import { history } from "@/content/history";
import { createScrub, smooth, span } from "@/lib/scrub";
import styles from "./Story.module.css";

type Photo = { sharp: StaticImageData; soft: StaticImageData; alt: string };

const photos: Record<(typeof history)[number]["year"], Photo> = {
  "1998": { sharp: soldering, soft: solderingSoft, alt: "Vârful unui ciocan de lipit pe pinii unui circuit integrat" },
  "2000": { sharp: tweezers, soft: tweezersSoft, alt: "O pensetă deasupra componentelor de pe placa unui telefon" },
  "2012": { sharp: bench, soft: benchSoft, alt: "Mâinile unui tehnician la bancul de lucru, printre unelte și plăci" },
  "2018": { sharp: sign, soft: signSoft, alt: "Sigla ProfyGSM montată pe peretele magazinului" },
  Azi: { sharp: microscope, soft: microscopeSoft, alt: "Tehnician ProfyGSM lipind o componentă la lumina microscopului" },
};

/** A pad on the trace, with two short tracks that leave it at 45 degrees. */
function Pad() {
  const tracks = "M150 40H118L96 18H34M170 40H202L224 62H286";
  return (
    <svg className={styles.pad} viewBox="0 0 320 80" aria-hidden="true">
      <path className={styles.track} d={tracks} />
      <g className={styles.live}>
        <path d={tracks} />
        <circle cx="29" cy="18" r="4" />
        <circle cx="291" cy="62" r="4" />
      </g>
      <circle className={styles.ring} cx="160" cy="40" r="10" />
      <circle className={styles.core} cx="160" cy="40" r="4.5" />
    </svg>
  );
}

/**
 * The shop's years on one copper trace. The light runs down it with the page; each year it
 * reaches switches on, and its photo comes into focus: the sharp picture fades in over a
 * small copy that was blurred beforehand. Only transform and opacity change.
 */
export function Story() {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const track = list.current!;
    const pieces = (name: string) =>
      [...track.querySelectorAll<HTMLElement>(`[data-${name}]`)].map((element) => ({ element, top: 0, height: 1 }));
    const [wires, pads, sharp] = [pieces("wire"), pieces("pad"), pieces("sharp")];
    let light = 0;
    return createScrub(
      track,
      (px) => {
        const head = px + light;
        for (const { element, top, height } of wires) element.style.transform = `scaleY(${span(head, top, top + height).toFixed(4)})`;
        for (const { element, top } of pads) {
          const lit = String(head > top + 12);
          if (element.dataset.lit !== lit) element.dataset.lit = lit;
        }
        for (const { element, top, height } of sharp) {
          element.style.opacity = smooth(span(head, top - height * 0.12, top + height * 0.42)).toFixed(3);
        }
      },
      {
        measure: () => {
          light = innerHeight * 0.68;
          const from = track.getBoundingClientRect().top;
          for (const piece of [...wires, ...pads, ...sharp]) {
            // The parent's box: the piece itself may be scaled to nothing.
            const box = piece.element.parentElement!.getBoundingClientRect();
            piece.top = box.top - from;
            piece.height = box.height;
          }
        },
      },
    ).destroy;
  }, []);

  return (
    <section id="despre" className={`chapter ${styles.story}`} aria-label="Povestea magazinului">
      <div className="wrap intro">
        <h2>Reparăm în Iași din 1998.</h2>
        <p>Povestea magazinului, de la primul banc de lucru până azi.</p>
      </div>
      <ol ref={list} className={styles.years}>
        {history.map(({ year, title, text }) => {
          const { sharp, soft, alt } = photos[year];
          return (
            <li key={year}>
              <div className={styles.wire}>
                <span data-wire />
              </div>
              <div className={styles.node}>
                <div data-pad data-lit="false" className={styles.stop}>
                  <Pad />
                  <h3 className="mono">{year}</h3>
                </div>
              </div>
              <div className={`${styles.wire} ${styles.short}`}>
                <span data-wire />
              </div>
              <div className={styles.photo}>
                <Image src={soft} alt="" fill sizes="480px" loading="eager" />
                <div data-sharp className={styles.sharp}>
                  <Image src={sharp} alt={alt} fill sizes="(max-width: 800px) 92vw, 736px" />
                </div>
              </div>
              <div className={styles.text}>
                <h4>{title}</h4>
                <p>{text}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={styles.note}>Fotografiile sunt din atelierul și magazinul de acum.</p>
    </section>
  );
}

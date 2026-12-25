"use client";

import Image from "next/image";
import { type MouseEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";
import award2015 from "@/assets/shop/award-2015.jpg";
import award2017 from "@/assets/shop/award-2017.jpg";
import trophyPhoto from "@/assets/shop/award-trophy.jpg";
import { diplomas, since, trophy } from "@/content/history";
import styles from "./Awards.module.css";

const photos = { "2015": award2015, "2017": award2017 };
/** Phones and tablets: the opened photo is first seen whole, and a tap brings that part of it close. */
const COMPACT = "(max-width: 1279px)";

/**
 * The certificate and the trophy as they stand in the shop, and beside them what the certificate says, so
 * that every word can be checked against the photo. A press on the photo opens it large enough to read.
 */
export function Awards() {
  const viewer = useRef<HTMLDialogElement>(null);
  const pane = useRef<HTMLDivElement>(null);
  const [enlarged, setEnlarged] = useState(false);
  const [compact, setCompact] = useState(false);
  const [near, setNear] = useState(false);

  /** Nearer, with the place that was pressed in the middle, or back to the whole photo. */
  const zoom = (x = 0.36, y = 0.5) => {
    flushSync(() => setNear(!near));
    const image = pane.current!.querySelector("img")!;
    if (!near) pane.current!.scrollTo(image.offsetWidth * x - pane.current!.clientWidth / 2, image.offsetHeight * y - pane.current!.clientHeight / 2);
  };
  const onTap = (event: MouseEvent<HTMLDivElement>) => {
    if (!compact) return;
    const { target, clientX, clientY } = event;
    // Beside the photo, a tap closes it, as it does everywhere around it.
    if (!(target instanceof HTMLImageElement)) return viewer.current?.close();
    const box = target.getBoundingClientRect();
    zoom((clientX - box.left) / box.width, (clientY - box.top) / box.height);
  };
  return (
    <section id="premii" className="chapter" aria-labelledby="premii-titlu">
      <div className={styles.award}>
        <button
          type="button"
          className={styles.photo}
          aria-haspopup="dialog"
          aria-label={trophy.zoom}
          onClick={() => {
            const small = matchMedia(COMPACT).matches;
            setCompact(small);
            setNear(false);
            setEnlarged(true);
            viewer.current?.showModal();
            // Opened with a finger, no button should look as if it had been chosen. Tab still starts with them.
            if (small) viewer.current?.focus();
          }}
        >
          <Image src={trophyPhoto} alt={trophy.alt} sizes="(max-width: 899px) 94vw, 56vw" placeholder="blur" />
        </button>
        <div className={styles.words}>
          <h2 id="premii-titlu">{trophy.place}</h2>
          <p className={styles.name}>{trophy.title}</p>
          <dl>
            {trophy.facts.map(({ name, value }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.basis}>{trophy.basis}</p>
        </div>
      </div>

      <div className={styles.wall}>
        <ul>
          {diplomas.map(({ id, title, text, alt }) => (
            <li key={id}>
              <Image src={photos[id]} alt={alt} sizes="(max-width: 640px) 34vw, 200px" placeholder="blur" />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p>{since}</p>
      </div>

      <dialog
        ref={viewer}
        tabIndex={-1}
        aria-label={trophy.title}
        className={styles.viewer}
        onClose={() => setEnlarged(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) viewer.current?.close();
        }}
      >
        <button type="button" className={styles.close} onClick={() => viewer.current?.close()}>
          Închide <span aria-hidden="true">×</span>
        </button>
        <button type="button" className={styles.nearer} onClick={() => zoom()}>
          <span aria-hidden="true">{near ? "−" : "+"}</span> {near ? "Vezi tot" : "Apropie"}
        </button>
        {enlarged && (
          <div ref={pane} className={styles.full} data-near={near} tabIndex={0} role="region" aria-label={trophy.title} onClick={onTap}>
            <Image
              src={trophyPhoto}
              alt={trophy.alt}
              // A phone gets the photo as sharp as it can show it, a desktop the file itself.
              unoptimized={!compact}
              sizes="240vw"
              loading="eager"
              onLoad={({ currentTarget: image }) => {
                // Open on the certificate text, with the physical trophy to its right.
                const frame = image.parentElement!;
                if (!compact) frame.scrollTo(image.width * 0.39 - frame.clientWidth / 2, image.height * 0.53 - frame.clientHeight / 2);
              }}
            />
          </div>
        )}
      </dialog>
    </section>
  );
}

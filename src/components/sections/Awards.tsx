"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import award2015 from "@/assets/shop/award-2015.jpg";
import award2017 from "@/assets/shop/award-2017.jpg";
import trophyPhoto from "@/assets/shop/award-trophy.jpg";
import action from "@/components/Action.module.css";
import { diplomas, trophy } from "@/content/history";
import styles from "./Awards.module.css";

const photos = { "2015": award2015, "2017": award2017 };

/** The trophy, large and alone. The two older diplomas stay behind a quiet button. */
export function Awards() {
  const viewer = useRef<HTMLDialogElement>(null);
  const [enlarged, setEnlarged] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <section id="premii" className="chapter" aria-label="Premii">
      <div className="wrap intro">
        <h2>{trophy.title}</h2>
        <p className={styles.place}>{trophy.place}</p>
      </div>
      <figure className={styles.trophy}>
        <button type="button" className={styles.enlarge} aria-haspopup="dialog" onClick={() => {
          setEnlarged(true);
          viewer.current?.showModal();
        }}>
          <Image src={trophyPhoto} alt={trophy.alt} sizes="(max-width: 899px) 94vw, 840px" placeholder="blur" />
          <span>Mărește fotografia <b aria-hidden="true">↗</b></span>
        </button>
        <figcaption className="mono">{trophy.detail}</figcaption>
      </figure>
      <dialog ref={viewer} aria-label={trophy.title} className={styles.viewer}
        onClose={() => setEnlarged(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) viewer.current?.close();
        }}
      >
        <button type="button" onClick={() => viewer.current?.close()}>Închide <span aria-hidden="true">×</span></button>
        {enlarged && (
          <div className={styles.full} tabIndex={0} role="region" aria-label="Fotografia mărită">
            <Image
              src={trophyPhoto}
              alt={trophy.alt}
              unoptimized
              loading="eager"
              onLoad={({ currentTarget: image }) => {
                // Open on the certificate text, with the physical trophy to its right.
                const pane = image.parentElement!;
                pane.scrollTo(image.width * 0.39 - pane.clientWidth / 2, image.height * 0.53 - pane.clientHeight / 2);
              }}
            />
          </div>
        )}
      </dialog>
      <div className={styles.more}>
        <button
          type="button"
          className={`${action.action} ${action.quiet}`}
          aria-expanded={open}
          aria-controls="diplome"
          onClick={() => setOpen(!open)}
        >
          {open ? "Ascunde diplomele" : "Vezi și diplomele Top Afaceri 2015 și 2017"}
        </button>
        <ul id="diplome" className={styles.diplomas} hidden={!open}>
          {diplomas.map(({ id, title, text, alt }) => (
            <li key={id}>
              <Image src={photos[id]} alt={alt} sizes="280px" placeholder="blur" />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

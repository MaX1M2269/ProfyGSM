"use client";

import Image from "next/image";
import { useState } from "react";
import award2015 from "@/assets/shop/award-2015.jpg";
import award2017 from "@/assets/shop/award-2017.jpg";
import trophyPhoto from "@/assets/shop/award-trophy.jpg";
import action from "@/components/Action.module.css";
import { diplomas, trophy } from "@/content/history";
import styles from "./Awards.module.css";

const photos = { "2015": award2015, "2017": award2017 };

/** The trophy, large and alone. The two older diplomas stay behind a quiet button. */
export function Awards() {
  const [open, setOpen] = useState(false);
  return (
    <section id="premii" className="chapter" aria-label="Premii">
      <div className="wrap intro">
        <h2>{trophy.title}</h2>
        <p className={styles.place}>{trophy.place}</p>
      </div>
      <figure className={styles.trophy}>
        <Image src={trophyPhoto} alt={trophy.alt} sizes="(max-width: 1040px) 94vw, 960px" placeholder="blur" />
        <figcaption className="mono">{trophy.detail}</figcaption>
      </figure>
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

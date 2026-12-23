"use client";

import { useState } from "react";
import { brands } from "@/content/services";
import styles from "./Brands.module.css";

const rows = [
  { label: "Telefoane și tablete", names: brands.phones },
  { label: "Laptopuri, PC-uri și console", names: brands.computers },
];

/** Two rows of names passing in opposite directions. The copy that closes the loop is hidden from readers. */
export function Brands() {
  const [paused, setPaused] = useState(false);
  return (
    <section id="marci" className={`chapter ${styles.brands}`} aria-label="Mărci">
      <div className="wrap intro">
        <h2>Mărcile pe care le reparăm</h2>
      </div>
      <div className={styles.rows} data-paused={paused}>
        {rows.map(({ label, names }) => (
          <div key={label} className={styles.row}>
            {[false, true].map((copy) => (
              <ul key={String(copy)} aria-label={label} aria-hidden={copy}>
                {names.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
      <button type="button" className={styles.pause} aria-pressed={paused} onClick={() => setPaused(!paused)}>
        {paused ? "Pornește mișcarea" : "Oprește mișcarea"}
      </button>
    </section>
  );
}

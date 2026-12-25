import type { CSSProperties } from "react";
import styles from "./Valoare.module.css";

const FIGURES = "0123456789".split("");

/** A number whose figures turn to the next one, each in its own place, as in a counter. Readers get it as plain text. */
export function Roll({ children: text }: { children: string }) {
  const signs = [...text];
  return (
    <span className={styles.roll}>
      <span className="hidden">{text}</span>
      <span aria-hidden="true">
        {signs.map((sign, i) => {
          // Counted from the right, so that the units stay the units when a figure joins on the left.
          const key = signs.length - i;
          const figure = FIGURES.indexOf(sign);
          return figure < 0 ? (
            <i key={`${key}${sign}`}>{sign}</i>
          ) : (
            <b key={key} style={{ "--at": figure } as CSSProperties}>
              <span>
                {FIGURES.map((one) => (
                  <em key={one}>{one}</em>
                ))}
              </span>
            </b>
          );
        })}
      </span>
    </span>
  );
}

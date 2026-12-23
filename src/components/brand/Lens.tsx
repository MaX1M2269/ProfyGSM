import type { ReactNode } from "react";
import styles from "./Lens.module.css";

/**
 * The logo's ring used as a microscope lens. The two halves break where the
 * logo's do: just above the horizontal axis on the right, and lower left.
 */
type Props = {
  children: ReactNode;
  className?: string;
  /** Swaps the yellow half for navy, so yellow stays rare on the page. */
  quiet?: boolean;
  /** Turns the ring to this angle, like focusing a microscope. */
  turn?: number;
};

export function Lens({ children, className, quiet, turn }: Props) {
  return (
    <div data-quiet={quiet} className={[styles.lens, className].filter(Boolean).join(" ")}>
      <div className={styles.glass}>{children}</div>
      <svg
        className={styles.ring}
        viewBox="0 0 1000 1000"
        aria-hidden="true"
        data-lens-ring
        style={turn === undefined ? undefined : { transform: `rotate(${turn}deg)` }}
      >
        <path className={styles.yellow} d="M960.9 330.6A491 491 0 1 0 240.4 917.2" pathLength={1} />
        <path className={styles.blue} d="M966.5 346.6A491 491 0 0 1 255.1 926" pathLength={1} />
      </svg>
    </div>
  );
}

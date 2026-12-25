import type { FocusEvent } from "react";
import { paymentPartner } from "@/content/services";
import { offered } from "@/content/terminal";
import styles from "../Partner.module.css";
import { Icon } from "./Display";

type Props = {
  /** The chosen service, by its place among those on offer. */
  at: number;
  onChoose: (at: number) => void;
  /** Which service is pointed at or has the focus, so that the display can mark it. */
  onSpot: (at: number | null) => void;
};

/** The six services as ordinary buttons, and what there is to know about the chosen one. */
export function Panel({ at, onChoose, onSpot }: Props) {
  const service = offered[at]!;
  return (
    <>
      <ul className={styles.index} aria-label="Servicii la terminal">
        {offered.map(({ id, name }, i) => (
          <li key={id}>
            <button
              type="button"
              aria-controls="optiune-startpay"
              aria-pressed={i === at}
              onClick={() => onChoose(i)}
              onPointerEnter={() => onSpot(i)}
              onPointerLeave={() => onSpot(null)}
              onFocus={(event: FocusEvent) => event.target.matches(":focus-visible") && onSpot(i)}
              onBlur={() => onSpot(null)}
            >
              <Icon id={id} />
              {name}
            </button>
          </li>
        ))}
      </ul>
      <div id="optiune-startpay" className={styles.about} aria-live="polite" aria-atomic="true">
        <div key={service.id}>
          <h3>{service.name}</h3>
          <p>{service.detail}</p>
          <ul>{service.pays.map((one) => <li key={one}>{one}</li>)}</ul>
        </div>
        <small>{paymentPartner.note}</small>
      </div>
    </>
  );
}

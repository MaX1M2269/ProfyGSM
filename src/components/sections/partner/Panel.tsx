import type { FocusEvent } from "react";
import { paymentPartner, type PaymentService } from "@/content/services";
import { offered } from "@/content/terminal";
import { Hours } from "../Hours";
import { useOpenNow } from "../OpenNow";
import styles from "../Partner.module.css";
import { Icon } from "./Display";

/** What the chosen service covers, how it can be paid, and when somebody is there to open the door. */
function About({ service }: { service: PaymentService }) {
  const { open, now, next } = useOpenNow();
  return (
    <div className={styles.about}>
      <div className={styles.covered} aria-live="polite" aria-atomic="true">
        <h3>{service.name}</h3>
        <ul>
          {service.pays.map((one) => (
            <li key={one}>{one}</li>
          ))}
        </ul>
      </div>
      <p className={styles.means}>{paymentPartner.means}</p>
      <div className={styles.when}>
        <p data-open={open || undefined}>
          <i aria-hidden="true" />
          <strong>{now || "Program"}</strong>
          {next && `, ${next}`}
        </p>
        <Hours />
      </div>
    </div>
  );
}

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
    <div className={styles.guide}>
      <ul className={styles.index} aria-label="Servicii la terminal">
        {offered.map(({ id, name }, i) => (
          <li key={id}>
            <button
              type="button"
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
      <About service={service} />
    </div>
  );
}

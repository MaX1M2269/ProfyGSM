import type { FocusEvent } from "react";
import { startpayPaths } from "@/components/brand/startpay-paths";
import { paymentPartner, type PaymentService } from "@/content/services";
import { offered, serviceIcons, terminalWords as say } from "@/content/terminal";
import { Hours } from "../Hours";
import { useOpenNow } from "../OpenNow";
import styles from "../Partner.module.css";

const Icon = ({ id }: { id: PaymentService["id"] }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-dots={id === "altele"}>
    <path d={serviceIcons[id]} />
  </svg>
);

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
  clock: string;
  onChoose: (at: number) => void;
  /** The 3D terminal stands between the two columns. Without WebGL a flat one takes its place. */
  interactive: boolean;
  /** Which service is pointed at or has the focus, so that the display can mark it. */
  onSpot: (at: number | null) => void;
};

/** The six services as ordinary buttons, and what there is to know about the chosen one. */
export function Panel({ at, clock, onChoose, interactive, onSpot }: Props) {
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
      {!interactive && <Flat at={at} clock={clock} onChoose={onChoose} />}
      <About service={service} />
    </div>
  );
}

/**
 * The terminal without WebGL, or while the 3D one is still on its way: the same cabinet and display, drawn
 * flat. Its keys answer a press too. For the keyboard and screen readers there are the buttons beside it.
 */
export function Flat({ at, clock, onChoose }: { at: number; clock: string; onChoose: (at: number) => void }) {
  return (
    <div className={styles.kiosk} aria-hidden="true">
      <div className={styles.sign}>{say.sign}</div>
      <div className={styles.screen}>
        <div className={styles.bar}>
          <svg viewBox="0 0 490.4 97">
            <path d={startpayPaths.start} />
            <path d={startpayPaths.pay} />
          </svg>
          <span className="mono">{clock}</span>
        </div>
        <p>{say.question}</p>
        <ul>
          {offered.map(({ id, name }, i) => (
            <li key={id} data-chosen={i === at} onClick={() => onChoose(i)}>
              <Icon id={id} />
              {name}
            </li>
          ))}
        </ul>
        <div className={styles.covers}>{offered[at]!.pays.join(" · ")}</div>
      </div>
      <div className={styles.deck}>
        {["Bancnote", "Card", "Chitanță"].map((slot) => (
          <div key={slot}>
            <i />
            {slot}
          </div>
        ))}
      </div>
    </div>
  );
}

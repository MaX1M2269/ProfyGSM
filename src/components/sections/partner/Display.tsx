import { START_INK, START_LOGO, startpayPaths } from "@/components/brand/startpay-paths";
import type { PaymentService } from "@/content/services";
import { offered, serviceIcons, terminalWords as say } from "@/content/terminal";
import styles from "../Partner.module.css";

export const Icon = ({ id }: { id: PaymentService["id"] }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-dots={id === "altele"}>
    <path d={serviceIcons[id]} />
  </svg>
);

/**
 * What the terminal shows: the lit sign, and under it the live display with its six keys. Laid out as one flat
 * sheet and bent onto the pictures by Turntable.tsx. A press on a key is looked up there by where it lands. For
 * the keyboard and screen readers there are the ordinary buttons beside the terminal, so all of this is hidden
 * from them.
 */
export function Display({ at, clock }: { at: number; clock: string }) {
  return (
    <>
      <div className={styles.sign}>{say.sign}</div>
      <div className={styles.screen} style={{ "--start-ink": START_INK } as React.CSSProperties}>
        <div className={styles.head}>
          <svg viewBox="0 0 490.4 97">
            <path fill="#fff" d={startpayPaths.start} />
            <path fill={START_LOGO} d={startpayPaths.pay} />
          </svg>
          <span className="mono">{clock}</span>
        </div>
        <p>{say.question}</p>
        <ul>
          {offered.map(({ id, name }, i) => (
            <li key={id} data-tile={i} data-chosen={i === at}>
              <Icon id={id} />
              <span>{name}</span>
            </li>
          ))}
        </ul>
        <div className={styles.covers}>
          <b>{offered[at]!.name}</b>
          {offered[at]!.pays.slice(0, 3).join(" · ")}
        </div>
      </div>
    </>
  );
}

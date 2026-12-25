import type { FocusEvent, RefObject } from "react";
import { qiwiPaths } from "@/components/brand/qiwi-paths";
import { paymentPartner, type PaymentService } from "@/content/services";
import { offered, serviceIcons, terminalWords as say } from "@/content/terminal";
import action from "@/components/Action.module.css";
import styles from "../Partner.module.css";

const Icon = ({ id }: { id: PaymentService["id"] }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-dots={id === "altele"}>
    <path d={serviceIcons[id]} />
  </svg>
);

export type Page = {
  open: boolean;
  /** Stays when the page closes, so it does not empty itself while it slides away. */
  at: number;
  /** The demonstration: 0 before it, 1 to 3 its steps, 4 once it is over. */
  step: number;
};

type Props = {
  page: Page;
  clock: string;
  onOpen: (at: number) => void;
  onClose: () => void;
  onShow: () => void;
  interactive: boolean;
  /** Which key has the focus, by its place among those that can be pressed now. */
  onSpot: (key: number | null) => void;
  box: RefObject<HTMLDivElement | null>;
};

/** The terminal's screen as ordinary buttons and text. Without WebGL it is all there is, in a cabinet of its own. */
export function Panel({ page, clock, onOpen, onClose, onShow, interactive, onSpot, box }: Props) {
  const service = offered[page.at]!;
  const focus = (key: number) => ({
    onFocus: (event: FocusEvent) => event.target.matches(":focus-visible") && onSpot(key),
    onBlur: () => onSpot(null),
  });
  if (interactive) {
    const running = page.step > 0 && page.step < 4;
    return (
      <div ref={box} className={styles.guide} onKeyDown={(event) => event.key === "Escape" && page.open && onClose()}>
        <ul className={styles.index} aria-label="Servicii la terminal">
          {offered.map(({ id, name }, i) => (
            <li key={id}>
              <button
                type="button"
                data-tile
                aria-pressed={i === page.at}
                onClick={() => onOpen(i)}
                onPointerEnter={() => !page.open && onSpot(i)}
                onPointerLeave={() => onSpot(null)}
                {...(!page.open ? focus(i) : {})}
              >
                <Icon id={id} />
                {name}
                <span aria-hidden="true">↗</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.instructions}>
          <div aria-live="polite" aria-atomic="true">
            <h3>{service.name}</h3>
            <p>{service.pays.join(" · ")}</p>
          </div>
          <ol>
            {service.steps.map((step, i) => (
              <li key={step} data-done={page.step > i + 1} aria-current={page.step === i + 1 ? "step" : undefined}>
                <span aria-hidden="true">{page.step > i + 1 ? "✓" : i + 1}</span>{step}
              </li>
            ))}
          </ol>
          <div className={styles.buttons}>
            <button type="button" className={`${action.action} ${action.navy}`} aria-disabled={running} onClick={onShow} {...(page.open ? focus(1) : {})}>
              {page.step === 4 ? say.again : running ? `Pasul ${page.step} din 3` : say.show}
            </button>
            {page.open && <button type="button" data-back onClick={onClose} {...focus(0)}>{say.back}</button>}
          </div>
          <p aria-live="polite" className={page.step === 4 ? styles.demo : "hidden"}>
            {page.step === 4 ? `${say.demo} · ${say.demoLines[0]}` : service.steps[page.step - 1]}
          </p>
        </div>
      </div>
    );
  }
  const screen = (
    <div
      ref={box}
      className={styles.screen}
      role="group"
      aria-label={`Ecranul terminalului ${paymentPartner.name}`}
      onKeyDown={(event) => event.key === "Escape" && page.open && onClose()}
    >
      <div className={styles.bar} aria-hidden="true">
        <strong>
          <svg viewBox="150 0 760 720">
            <path d={qiwiPaths.ring} />
            <path d={qiwiPaths.tail} />
          </svg>
          {paymentPartner.name}
        </strong>
        <span>{say.kind}</span>
        <svg viewBox="0 0 44 16">
          <path d="M1 14v-3M6 14V8M11 14V5M16 14V2" />
          <path d="M26 6.4a10 10 0 0 1 14 0M29 10a5.6 5.6 0 0 1 8 0M33 13.7h.01" />
        </svg>
        <span className="mono">{clock}</span>
      </div>
      <div className={styles.pages} data-open={page.open}>
        <div className={styles.menu} inert={page.open}>
          <h3>{say.question}</h3>
          <ul>
            {offered.map(({ id, name, detail }, i) => (
              <li key={id}>
                <button type="button" data-tile onClick={() => onOpen(i)} {...focus(i)}>
                  <Icon id={id} />
                  <span>{name}</span>
                  <small>{detail}</small>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className={styles.detail} inert={!page.open}>
          <button type="button" data-back className={styles.back} onClick={onClose} {...focus(0)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M19 12H5.5M11 6l-6 6 6 6" />
            </svg>
            {say.back}
          </button>
          <div className={styles.about}>
            <Icon id={service.id} />
            <h3>{service.name}</h3>
            <p>{service.detail}</p>
          </div>
          <div className={styles.how}>
            <h4>{say.pays}</h4>
            <ul>
              {service.pays.map((one) => (
                <li key={one}>{one}</li>
              ))}
            </ul>
            <h4>{say.how}</h4>
            <ol>
              {service.steps.map((step, i) => (
                <li key={step} data-now={page.step === i + 1}>
                  {step}
                </li>
              ))}
            </ol>
            <button type="button" className={styles.show} aria-disabled={page.step > 0 && page.step < 4} onClick={onShow} {...focus(1)}>
              {page.step === 4 ? say.again : say.show}
            </button>
          </div>
        </div>
      </div>
      <p className="hidden" aria-live="polite">
        {page.open && page.step > 0 && (page.step < 4 ? `Pasul ${page.step} din 3: ${service.steps[page.step - 1]}` : say.demoLines[0])}
      </p>
    </div>
  );
  return (
    <div className={styles.kiosk}>
      <div className={styles.sign} aria-hidden="true">
        <span>{say.sign}</span>
      </div>
      {screen}
      <div className={styles.deck} aria-hidden="true">
        <div data-slot="cash">
          <i />
          <span>Bancnote</span>
        </div>
        <div data-slot="card">
          <svg viewBox="0 0 24 24">
            <path d="M8 9.5a5 5 0 0 1 0 5M11.2 7.4a9 9 0 0 1 0 9.2M14.4 5.3a13 13 0 0 1 0 13.4" />
          </svg>
          <i />
          <span>Card</span>
        </div>
        <div data-slot="receipt">
          <i />
          <span>Chitanță</span>
        </div>
      </div>
      <div className={styles.foot} aria-hidden="true" />
    </div>
  );
}

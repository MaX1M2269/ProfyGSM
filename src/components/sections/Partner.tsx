"use client";

import { type KeyboardEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { paymentPartner, type PaymentService, paymentServices } from "@/content/services";
import { createScrub, smooth, span } from "@/lib/scrub";
import styles from "./Partner.module.css";

const services = paymentServices.filter((service) => service.enabled);

const icons: Record<PaymentService["id"], string> = {
  credit: "M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5ZM12 14.5V8.8M9.6 11 12 8.6l2.4 2.4M10.6 17.7h2.8",
  facturi: "M6 3.5h12v17l-2.4-1.6-1.8 1.6-1.8-1.6-1.8 1.6-1.8-1.6L6 20.5ZM9 8h6M9 11.3h6M9 14.6h3.4",
  auto: "M4 16.5v-3.4l1.9-5a2 2 0 0 1 1.9-1.3h8.4a2 2 0 0 1 1.9 1.3l1.9 5v3.4ZM4.6 12.6h14.8M7 16.5v1.9H5v-1.9M19 16.5v1.9h-2v-1.9M7.3 14.6h1.2M15.5 14.6h1.2",
  paysafecard: "M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6ZM10.2 11.2h3.6a.8.8 0 0 1 .8.8v2.2a.8.8 0 0 1-.8.8h-3.6a.8.8 0 0 1-.8-.8V12a.8.8 0 0 1 .8-.8ZM10.7 11.2v-.9a1.3 1.3 0 0 1 2.6 0v.9",
  jocuri: "M8 7.5h8c3 0 4.7 2.6 5 6.2.2 2.5-.8 3.8-2.2 3.8-1.8 0-2.5-2.7-4-2.7H9.2c-1.5 0-2.2 2.7-4 2.7-1.4 0-2.4-1.3-2.2-3.8.3-3.6 2-6.2 5-6.2ZM8.5 9.7v3M7 11.2h3M15.3 10.2h.01M17 12h.01",
  altele: "M6.5 6.5h.01M12 6.5h.01M17.5 6.5h.01M6.5 12h.01M12 12h.01M17.5 12h.01M6.5 17.5h.01M12 17.5h.01M17.5 17.5h.01",
};
const Icon = ({ id }: { id: PaymentService["id"] }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" data-dots={id === "altele"}>
    <path d={icons[id]} />
  </svg>
);

const everyMoment = (change: () => void) => {
  const timer = setInterval(change, 5000);
  return () => clearInterval(timer);
};
/** The shop's own time, whatever the visitor's zone. */
const time = () => new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format();

/**
 * The shop's payment terminal, drawn in HTML: no 3D. Its screen works. A service opens on it like
 * on the real one, with what can be paid and how it goes, and "Înapoi la meniu" or Escape leads back.
 * The whole terminal rises from below as the page brings it in.
 */
export function Partner() {
  const stage = useRef<HTMLDivElement>(null);
  const kiosk = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const tiles = useRef<HTMLUListElement>(null);
  /** `at` stays when the page closes, so it does not empty itself while it slides away. */
  const [page, setPage] = useState({ open: false, at: 0 });
  const used = useRef(false);
  const clock = useSyncExternalStore(everyMoment, time, () => "--:--");
  const service = services[page.at]!;

  // Focus follows the screen: into the page that opens, and back to the tile it came from.
  useEffect(() => {
    if (!used.current) return;
    const goal = page.open ? back.current : tiles.current?.querySelectorAll("button")[page.at];
    goal?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let screen = 1;
    return createScrub(
      stage.current!,
      (px) => {
        const up = still.matches ? 1 : smooth(span(px, screen * -0.98, screen * -0.24));
        kiosk.current!.style.transform = up < 1 ? `translate3d(0, ${((1 - up) * 46).toFixed(2)}%, 0) scale(${(0.93 + up * 0.07).toFixed(4)})` : "none";
      },
      {
        measure: () => {
          screen = innerHeight;
        },
      },
    ).destroy;
  }, []);

  const open = (at: number) => {
    used.current = true;
    setPage({ open: true, at });
  };
  const close = () => setPage((now) => ({ ...now, open: false }));
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && page.open) close();
  };

  return (
    <section id="qiwi" className={`chapter ${styles.partner}`} aria-label={paymentPartner.label}>
      <div className="wrap intro">
        <h2>{paymentPartner.label}</h2>
        <p>{paymentPartner.intro}</p>
      </div>
      <div ref={stage} className={styles.stage}>
        <div ref={kiosk} data-rises className={styles.kiosk}>
          <div className={styles.sign} aria-hidden="true">
            <span>Plăți și reîncărcări</span>
          </div>
          <div data-whole className={styles.screen} role="group" aria-label={`Ecranul terminalului ${paymentPartner.name}`} onKeyDown={onKeyDown}>
            <div className={styles.bar} aria-hidden="true">
              <strong>{paymentPartner.name}</strong>
              <span>Terminal de plată</span>
              <svg viewBox="0 0 44 16">
                <path d="M1 14v-3M6 14V8M11 14V5M16 14V2" />
                <path d="M26 6.4a10 10 0 0 1 14 0M29 10a5.6 5.6 0 0 1 8 0M33 13.7h.01" />
              </svg>
              <span className="mono">{clock}</span>
            </div>
            <div className={styles.pages} data-open={page.open}>
              <div className={styles.menu} inert={page.open}>
                <h3>Ce vrei să plătești?</h3>
                <ul ref={tiles}>
                  {services.map(({ id, name, detail }, i) => (
                    <li key={id}>
                      <button type="button" onClick={() => open(i)}>
                        <Icon id={id} />
                        <span>{name}</span>
                        <small>{detail}</small>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={styles.detail} inert={!page.open}>
                <button ref={back} type="button" className={styles.back} onClick={close}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19 12H5.5M11 6l-6 6 6 6" />
                  </svg>
                  Înapoi la meniu
                </button>
                <div className={styles.about}>
                  <Icon id={service.id} />
                  <h3>{service.name}</h3>
                  <p>{service.detail}</p>
                </div>
                <div className={styles.how}>
                  <h4>Ce poți plăti</h4>
                  <ul>
                    {service.pays.map((one) => (
                      <li key={one}>{one}</li>
                    ))}
                  </ul>
                  <h4>Cum merge</h4>
                  <ol>
                    {service.steps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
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
      </div>
    </section>
  );
}

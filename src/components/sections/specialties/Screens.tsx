import { Logo } from "@/components/brand/Logo";
import styles from "./Screens.module.css";

const steps = ["Citire aparat", "Verificare IMEI", "Verificare rețea", "Cod de decodare"];

const Check = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="m5 10.4 3.4 3.3L15 6.800" />
  </svg>
);

/**
 * The unlocking program. Nothing in it runs by itself: the page moves the parts marked
 * data-step, data-fill, data-reel and data-done as it scrolls.
 */
export function DecodeScreen() {
  return (
    <div className={styles.decode}>
      <div className={styles.bar}>
        <Logo className={styles.logo} wordmark={false} />
        <strong>Decodare</strong>
        <span className={styles.pill}>
          <i /> Conectat
        </span>
      </div>
      <div className={styles.panel}>
        <div className={styles.device}>
          <svg viewBox="0 0 60 120" aria-hidden="true">
            <rect x="2" y="2" width="56" height="116" rx="11" />
            <path d="M23 9h14" />
            <g data-done="out">
              <path d="M21 58v-7a9 9 0 0 1 18 0v7" />
              <rect x="17" y="58" width="26" height="20" rx="4" />
            </g>
            <g data-done="in">
              <path d="M21 58v-9a9 9 0 0 1 17.5-3" />
              <rect x="17" y="58" width="26" height="20" rx="4" />
            </g>
          </svg>
          <dl>
            <div>
              <dt>Aparat</dt>
              <dd>iPhone</dd>
            </div>
            <div>
              <dt>IMEI</dt>
              <dd className="mono">35 ••••••••• 95</dd>
            </div>
            <div>
              <dt>Rețea</dt>
              <dd className={styles.swap}>
                <span data-done="out">Blocat</span>
                <span data-done="in">Orice rețea</span>
              </dd>
            </div>
          </dl>
        </div>
        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step}>
              <i>
                <b data-step>
                  <Check />
                </b>
              </i>
              {step}
            </li>
          ))}
        </ol>
      </div>
      <div className={styles.progress}>
        <div className={styles.labels}>
          <span className={styles.swap}>
            <span data-done="out">Se decodează</span>
            <strong data-done="in">Decodare finalizată</strong>
          </span>
          <span className={`mono ${styles.window}`}>
            <span data-reel>
              {Array.from({ length: 21 }, (_, i) => (
                <span key={i}>{i * 5}%</span>
              ))}
            </span>
          </span>
        </div>
        <div className={styles.rail}>
          <span data-fill />
        </div>
      </div>
    </div>
  );
}

/** `k` marks the kind of line: a command, a result, or the last word. */
const code: { k: "run" | "out" | "end"; text: string; tail?: string }[] = [
  { k: "run", text: "diagnostic --aparat conectat" },
  { k: "out", text: "baterie, senzori, memorie", tail: "ok" },
  { k: "out", text: "versiune firmware", tail: "citită" },
  { k: "run", text: "backup --verifică" },
  { k: "out", text: "contacte și mesaje", tail: "salvate" },
  { k: "out", text: "fotografii", tail: "salvate" },
  { k: "out", text: "integritate copie", tail: "100%" },
  { k: "run", text: "restore --păstrează-datele" },
  { k: "out", text: "sistem", tail: "reinstalat" },
  { k: "out", text: "date", tail: "recuperate" },
  { k: "end", text: "Fără erori. Aparatul e gata." },
];
export const LINES = code.length;

/** Live diagnostics. Each line hides under a cover that slides off one letter at a time. */
export function CodeScreen() {
  return (
    <div className={styles.code}>
      <div className={styles.tabs}>
        <i />
        <i />
        <i />
        <span>service.log</span>
      </div>
      <ol className="mono">
        {code.map(({ k, text, tail }, i) => (
          <li key={text} data-kind={k}>
            <span className={styles.number}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.words}>
              {k === "run" && <b>$ </b>}
              {k === "end" && <b>✓ </b>}
              {text}
              {tail && <em>{tail}</em>}
              <span data-cover className={styles.cover} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

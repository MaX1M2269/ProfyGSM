"use client";

import { useEffect, useRef, useState } from "react";
import action from "@/components/Action.module.css";
import { Logo } from "@/components/brand/Logo";
import { StatusAction } from "@/components/StatusAction";
import { links, site } from "@/content/site";
import styles from "./ServicePass.module.css";

/** `stop` is the point on the line, `fill` how far the line has come. The middle point has two states. */
const states = [
  { name: "Recepționat", text: "Telefonul e la noi, cu numărul de pe bon.", stop: 0, fill: 0 },
  { name: "În lucru", text: "Tehnicianul lucrează la el.", stop: 1, fill: 0.5 },
  { name: "Piesă comandată", text: "Am comandat piesa. Continuăm când ajunge.", stop: 1, fill: 0.5 },
  { name: "Gata de ridicare", text: "E reparat. Vii și îl ridici.", stop: 2, fill: 1 },
] as const;
const HOLD = 1500;

/** A repair ticket as a wallet pass: what each state of a repair looks like. */
export function ServicePass() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearInterval(timer.current), []);
  const stop = () => {
    clearInterval(timer.current);
    setPlaying(false);
  };
  const choose = (at: number) => {
    stop();
    setIndex(at);
  };
  const play = () => {
    clearInterval(timer.current);
    setPlaying(true);
    setIndex(0);
    let step = 0;
    timer.current = window.setInterval(() => {
      step++;
      setIndex(step);
      if (step === states.length - 1) stop();
    }, HOLD);
  };

  const state = states[index]!;
  return (
    <section id="status" className="chapter" aria-label="Statusul reparației">
      <div className="wrap intro">
        <h2>Poți verifica statusul reparației în timp real</h2>
      </div>

      <div className={styles.pass}>
        <header>
          <Logo className={styles.logo} wordmark={false} />
          <p>
            Bon de Service
            <br />
            Digital
          </p>
          <p className="mono">
            <span>Nr.</span> 0000
          </p>
        </header>
        <dl className={styles.facts}>
          <div>
            <dt>Aparat</dt>
            <dd>iPhone</dd>
          </div>
          <div>
            <dt>Lucrare</dt>
            <dd>Ecran</dd>
          </div>
          <div>
            <dt>Magazin</dt>
            <dd>Iași</dd>
          </div>
        </dl>
        <div className={styles.tear} aria-hidden="true" />
        <div className={styles.now} aria-live="polite">
          {states.map(({ name, text }, i) => (
            <div key={name} data-on={i === index} aria-hidden={i !== index}>
              <h3>{name}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <div className={styles.line} aria-hidden="true">
          <span style={{ transform: `scaleX(${state.fill})` }} />
          {[0, 1, 2].map((point) => (
            <i key={point} data-reached={point <= state.stop} data-current={point === state.stop} />
          ))}
        </div>
        <ul className={styles.states}>
          {states.map(({ name, stop: point }, i) => (
            <li key={name} data-stop={point}>
              <button type="button" aria-pressed={i === index} onClick={() => choose(i)}>
                {name}
              </button>
            </li>
          ))}
        </ul>
        <footer>
          <button type="button" className={`${action.action} ${action.line}`} onClick={play} disabled={playing}>
            Vezi exemplu
          </button>
          <p>Ilustrație, nu un status real</p>
        </footer>
      </div>

      <div className={styles.actions}>
        <p>
          Ai nevoie de numărul bonului și de telefonul tău. Sau sună la <a href={site.phone.href}>{site.phone.display}</a>.
        </p>
        <StatusAction />
        <a className={`${action.action} ${action.quiet}`} href={links.facebook} target="_blank" rel="noopener">
          Noutăți pe Facebook
        </a>
      </div>
    </section>
  );
}

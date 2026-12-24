"use client";

import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/Logo";
import { journey, sample } from "@/content/services";
import { site } from "@/content/site";
import { jumpTo } from "@/lib/jump";
import { createScrub, smooth, span } from "@/lib/scrub";
import styles from "./StatusFlow.module.css";

/** How far the page scrolls while the ticket is printed, in screens. The same number is in the CSS. */
const RUN = 2.4;
/** Part of a stage's time in which its lines are printed. Then they can be read. */
const PRINT = 0.42;
/** The ticket starts printing a little before the section is in place, and is whole a little before it lets go. */
const [FROM, TO] = [-0.3, 0.9];
const LAST = journey.length - 1;

/**
 * A repair, as the ticket that comes with it. A small printer stands at the foot of the screen, and the
 * paper rises out of it stage by stage, a line at a time, the way such a printer feeds. After the last
 * one it is torn off and stamped. The scroll prints it; a press on a stage scrolls there.
 *
 * It is an example, and is marked as one: nothing here looks up a real repair.
 */
export function StatusFlow() {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState(-1);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const [box, held, sheet] = [track.current!, pin.current!, paper.current!];
    const rows = [...sheet.querySelectorAll<HTMLElement>("[data-row]")];
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let [screen, run, tall, line] = [1, 1, 1, 1];
    /** How much paper is out once each stage has been printed. */
    let ends: number[] = [];

    const measure = () => {
      screen = held.offsetHeight;
      run = Math.max(1, box.offsetHeight - screen);
      tall = sheet.offsetHeight;
      ends = rows.map((row) => row.offsetTop + row.offsetHeight);
      // Every feed of the printer moves the paper by a fifth of a row.
      line = Math.max(4, rows[0]!.offsetHeight / 5);
    };
    const draw = (px: number) => {
      const along = span(px, FROM * screen, run * TO) * journey.length;
      const at = Math.min(LAST, Math.floor(along));
      const part = Math.min(1, (along - at) / PRINT);
      const from = at ? ends[at - 1]! : 0;
      const last = at === LAST;
      const goal = last ? tall : ends[at]!;
      const out = from + (goal - from) * part;
      const feeds = out / line;
      const jerky = still.matches || part >= 1 ? out : Math.min(goal, (Math.floor(feeds) + smooth(span(feeds % 1, 0.2, 0.85))) * line);
      sheet.style.transform = `translate3d(0, ${(tall - jerky).toFixed(1)}px, 0)`;
      setStage(along > 0.02 ? (part > 0.55 ? at : at - 1) : -1);
      setDone(last && part >= 1);
    };
    return createScrub(box, draw, { measure, watch: [sheet, held] }).destroy;
  }, []);

  const go = useCallback((index: number) => {
    jumpTo(() => {
      const [box, screen] = [track.current!, pin.current!.offsetHeight];
      const [from, to] = [FROM * screen, (box.offsetHeight - screen) * TO];
      // Where its lines have just been printed.
      return box.getBoundingClientRect().top + scrollY + from + ((index + 0.78) / journey.length) * (to - from);
    });
  }, []);

  const now = Math.max(0, stage);
  return (
    <section id="status" ref={track} data-held className={styles.track} style={{ "--run": RUN } as CSSProperties} aria-label="Statusul reparației">
      <div ref={pin} className={styles.pin}>
        <div className={styles.side}>
          <h2>Poți verifica statusul reparației în timp real</h2>
          <ol className={styles.stages}>
            {journey.map(({ id, name, text }, i) => (
              <li key={id} data-state={i < stage || done ? "done" : i === stage ? "now" : "next"}>
                <button type="button" aria-current={i === stage ? "step" : undefined} onClick={() => go(i)}>
                  <i aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path d="m7 12.5 3.4 3.4L17.2 8.8" />
                    </svg>
                  </i>
                  <span>
                    <strong>{name}</strong>
                    <span>{text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className={styles.note}>
            {sample.note[0]} <a href={site.phone.href}>{site.phone.display}</a> {sample.note[1]}
          </p>
        </div>

        {/* A picture of what the list says, so a screen reader is not told everything twice. */}
        <div className={styles.desk} data-done={done} aria-hidden="true">
          <div className={styles.mouth}>
            <div ref={paper} className={styles.paper}>
              <div className={styles.head}>
                <Logo wordmark={false} />
                <div>
                  <strong>{site.name}</strong>
                  <span>{sample.kind}</span>
                </div>
                <b>{sample.mark}</b>
              </div>
              <div className={styles.device}>
                <span>Aparat</span>
                <strong>{sample.device}</strong>
              </div>
              <div className={styles.rows}>
                {journey.map(({ id, name, print, stamp }, i) => (
                  <div key={id} data-row data-on={i <= stage}>
                    <span>{stamp}</span>
                    <strong>{name}</strong>
                    <span>{print}</span>
                    <svg viewBox="0 0 24 24">
                      <path d="m5.5 12.7 4.2 4.2L18.6 7.6" />
                    </svg>
                  </div>
                ))}
              </div>
              <div className={styles.foot}>
                <i />
                <span>
                  {site.address.street.replace("Bulevardul", "Bd.")}, {site.address.city.replace(/^\d+ /, "")}
                </span>
                <span>Exemplu, fără valoare</span>
              </div>
              <div className={styles.stamp}>
                <span>{sample.done}</span>
              </div>
            </div>
          </div>
          <div className={styles.printer} data-busy={stage >= 0 && !done}>
            <div className={styles.slot} />
            <div className={styles.panel}>
              <div className={styles.screen}>
                <span>
                  {now + 1}/{journey.length}
                </span>
                <span>{journey[now]!.name}</span>
              </div>
              <div className={styles.lamps}>
                {journey.map(({ id }, i) => (
                  <i key={id} data-on={i <= stage} data-now={i === stage && !done} />
                ))}
              </div>
              <div className={styles.key} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

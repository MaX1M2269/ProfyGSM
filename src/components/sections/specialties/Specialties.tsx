"use client";

import { useEffect, useRef, useState } from "react";
import { specialties } from "@/content/services";
import { jumpTo } from "@/lib/jump";
import { createScrub, land, mix, type Scrub, smooth, span } from "@/lib/scrub";
import { CaseBack, finishes, type FinishId, Materials, PhoneBack, phones } from "./phones";
import { CodeScreen, DecodeScreen, LINES } from "./Screens";
import styles from "./Specialties.module.css";

/** Where a jump to each chapter lands, as a share of the pinned stretch: its finished picture. */
const STOPS = [0.255, 0.535, 0.97];
/** The chapter changes just as its picture starts to. */
const TURNS = [0.29, 0.6];

/**
 * On a phone the chosen case stands large in the row and the other three step aside for it. How far
 * number `i` moves from its even place while `chosen` is the large one, in hundredths of the stage.
 */
const aside = (i: number, chosen: number) => (i < chosen ? -2 : i === chosen ? 6 : 14) - 4 * i;

const all = (root: HTMLElement, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-${name}]`)];

/**
 * Decodări, Software and Accesorii as one pinned scene of plain 2D: the laptop unlocks a
 * phone, runs diagnostics on the same screen, closes its lid and makes room for four phones
 * and their cases. The scroll position drives everything; only transform and opacity change.
 */
export function Specialties() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const [chosen, setChosen] = useState(0);
  /** The case on each phone. `turn` counts the changes, so only a new case plays its arrival. */
  const [worn, setWorn] = useState<{ finish: FinishId; turn: number }[]>(() =>
    (["silicon", "antisoc", "piele", "transparent"] as const).map((finish) => ({ finish, turn: 0 })),
  );

  useEffect(() => {
    const box = stage.current!;
    const one = (name: string) => box.querySelector<HTMLElement>(`[data-${name}]`)!;
    const [mac, lid, dim, edge] = [one("mac"), one("lid"), one("dim"), one("edge")];
    const [code, floor, shelf, tools] = [one("code"), one("floor"), one("shelf"), one("tools")];
    const [steps, covers, after, before] = [all(box, "step"), all(box, "cover"), all(box, 'done="in"'), all(box, 'done="out"')];
    const [fill, reel] = [one("fill"), one("reel")];
    const stands = all(box, "phone").map((element) => ({ element, away: 0 }));
    const firstCase = stands[0]!.element.querySelector<HTMLElement>("[data-case]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let length = 1;
    let wide = 1;
    /** On a phone the laptop is drawn larger than the screen, to be read; closed, it steps back until all of it fits. */
    let whole = 1;
    /** How much larger the first phone stands while it is alone. On a phone screen it is drawn large to begin with. */
    let alone = 1.13;

    const draw = (px: number) => {
      const raw = px / length;
      const at = raw < TURNS[0]! ? 0 : raw < TURNS[1]! ? 1 : 2;
      if (!("jumping" in document.documentElement.dataset)) setChapter(at);
      // Without motion there are three still pictures.
      const p = still.matches ? [STOPS[0]!, STOPS[1]!, 1][at]! : raw;

      // A. The laptop arrives with the section itself and unlocks the phone.
      const come = still.matches ? 1 : land(span(p, -0.3, 0.01));
      const work = span(p, 0.02, 0.225);
      steps.forEach((step, i) => {
        const done = span(work, (i + 0.72) / 4.4, (i + 1) / 4.4);
        step.style.opacity = done.toFixed(3);
        step.style.transform = `scale(${mix(0.4, 1, land(done)).toFixed(3)})`;
      });
      fill.style.transform = `translateX(${(-100 + work * 100).toFixed(2)}%)`;
      reel.style.transform = `translateY(${((-Math.round(work * 20) / 21) * 100).toFixed(3)}%)`;
      const done = span(work, 0.94, 1);
      for (const element of after) element.style.opacity = done.toFixed(3);
      for (const element of before) element.style.opacity = (1 - done).toFixed(3);

      // B. The same screen turns into the log, and the lines type themselves.
      code.style.opacity = smooth(span(p, 0.285, 0.335)).toFixed(3);
      const typed = span(p, 0.325, 0.515) * LINES;
      covers.forEach((cover, i) => {
        const share = span(typed, i, i + 1);
        cover.style.transform = `translateX(${(Math.round(share * 34) / 34) * 100}%)`;
        const typing = String(share > 0 && share < 1);
        if (cover.dataset.typing !== typing) cover.dataset.typing = typing;
      });

      // C. The lid comes down, the closed laptop sinks away.
      const shut = smooth(span(p, 0.57, 0.68));
      const sink = smooth(span(p, 0.665, 0.74));
      lid.style.transform = `rotateX(${(-90 * shut).toFixed(3)}deg)`;
      lid.style.visibility = shut > 0.995 ? "hidden" : "visible";
      dim.style.opacity = (shut * 0.75).toFixed(3);
      edge.style.opacity = span(shut, 0.93, 1).toFixed(3);
      mac.style.transform = `translate3d(0, ${((1 - come) * 12 + sink * 22).toFixed(2)}%, 0) scale(${((mix(0.94, 1, come) - sink * 0.16) * mix(1, whole, shut)).toFixed(4)})`;
      mac.style.opacity = Math.min(span(come, 0, 0.6), 1 - span(sink, 0.35, 1)).toFixed(3);
      mac.style.visibility = sink > 0.995 ? "hidden" : "visible";
      floor.style.opacity = (span(come, 0.4, 1) * (1 - sink)).toFixed(3);

      // D. One phone, one case, then the four of them side by side.
      const enter = land(span(p, 0.672, 0.77));
      const snap = span(p, 0.735, 0.822);
      const spread = smooth(span(p, 0.835, 0.93));
      shelf.style.visibility = enter > 0 ? "visible" : "hidden";
      stands.forEach(({ element, away }, i) => {
        if (i === 0) {
          const grown = mix(alone, 1, spread);
          // The moment the case clicks on.
          const click = Math.sin(Math.PI * span(snap, 0.8, 1)) * 0.028;
          element.style.transform = `translate3d(${(mix(-wide * 0.42, 0, enter) + away * (1 - spread)).toFixed(1)}px, 0, 0) scale(${(grown + click).toFixed(4)})`;
          element.style.opacity = span(enter, 0, 0.55).toFixed(3);
          return;
        }
        const own = land(span(p, 0.835 + i * 0.014, 0.915 + i * 0.014));
        element.style.transform = `translate3d(${((1 - own) * wide * 0.3).toFixed(1)}px, 0, 0) scale(${mix(0.92, 1, own).toFixed(4)})`;
        element.style.opacity = own.toFixed(3);
      });
      const fit = 1 - (1 - span(snap, 0, 0.82)) ** 2.4;
      firstCase.style.transform = `translate3d(${((1 - fit) * 135).toFixed(2)}%, 0, 0) rotate(${((1 - fit) * 7).toFixed(2)}deg)`;
      firstCase.style.opacity = span(snap, 0, 0.3).toFixed(3);
      const ready = span(p, 0.925, 0.96);
      tools.style.opacity = ready.toFixed(3);
      tools.style.transform = `translate3d(0, ${((1 - ready) * 12).toFixed(1)}px, 0)`;
      shelf.dataset.live = String(ready > 0.5);
    };

    const scrub: Scrub = createScrub(track.current!, draw, {
      watch: [box],
      measure: () => {
        length = track.current!.offsetHeight - track.current!.firstElementChild!.clientHeight;
        wide = box.clientWidth;
        const share = (wide * 0.93) / mac.offsetWidth;
        whole = share < 0.985 ? share : 1;
        // Specialties.module.css says whether this is the phone's row, where the first one already stands aside.
        const large = getComputedStyle(shelf).getPropertyValue("--large").trim() === "1";
        alone = large ? 1 : 1.13;
        for (const stand of stands) stand.away = wide / 2 - (stand.element.offsetLeft + stand.element.offsetWidth / 2);
        if (large) stands[0]!.away -= (aside(0, 0) / 100) * wide;
      },
    });
    addEventListener("jumpend", scrub.refresh);
    return () => {
      scrub.destroy();
      removeEventListener("jumpend", scrub.refresh);
    };
  }, []);

  const go = (at: number) => {
    setChapter(at);
    jumpTo(() => {
      const box = track.current!;
      return box.getBoundingClientRect().top + scrollY + STOPS[at]! * (box.offsetHeight - box.firstElementChild!.clientHeight);
    });
  };
  const wear = (finish: FinishId) =>
    setWorn((now) => now.map((old, i) => (i === chosen && old.finish !== finish ? { finish, turn: old.turn + 1 } : old)));

  return (
    <section id="specializari" ref={track} className={styles.track} aria-label="Decodări, software și accesorii">
      <div className={styles.pin}>
        <div className={styles.words} aria-live="polite">
          {specialties.map(({ id, title, body }, i) => (
            <div key={id} data-on={i === chapter} aria-hidden={i !== chapter}>
              <h2>{title}</h2>
              <p>{body}</p>
            </div>
          ))}
        </div>

        <div ref={stage} className={styles.stage}>
          <div data-floor className={styles.floor} />
          <div data-mac className={styles.mac} aria-hidden="true">
            <div data-lid className={styles.lid}>
              <div className={styles.screen}>
                <DecodeScreen />
                <div data-code className={styles.layer}>
                  <CodeScreen />
                </div>
                <div data-dim className={styles.dim} />
              </div>
              <i className={styles.notch} />
            </div>
            <div data-edge className={styles.edge} />
            <div className={styles.base} />
          </div>

          <Materials />
          <div data-shelf data-live="false" className={styles.shelf}>
            <ul>
              {phones.map((phone, i) => {
                const { finish, turn } = worn[i]!;
                return (
                  <li key={phone.id} data-phone style={{ "--ratio": phone.width / phone.height, "--tall": phone.height / 162.8, "--aside": aside(i, chosen), "--start": aside(i, 0) } as React.CSSProperties}>
                    <button
                      type="button"
                      aria-pressed={i === chosen}
                      aria-label={`${phone.name}, husă ${finishes.find(({ id }) => id === finish)!.name.toLowerCase()}`}
                      onClick={() => setChosen(i)}
                      onPointerEnter={(event) => event.pointerType === "mouse" && setChosen(i)}
                    >
                      <span className={styles.phone}>
                        <PhoneBack phone={phone} className={styles.back} />
                        <span data-case className={styles.case}>
                          <CaseBack key={turn} phone={phone} finish={finish} className={turn ? `${styles.back} ${styles.snap}` : styles.back} />
                        </span>
                      </span>
                      <span className={styles.name}>{phone.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div data-tools className={styles.tools} role="group" aria-label={`Husa pentru ${phones[chosen]!.name}`}>
              {finishes.map(({ id, name }) => (
                <button key={id} type="button" data-finish={id} aria-pressed={worn[chosen]!.finish === id} onClick={() => wear(id)}>
                  <i />
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ul className={styles.chapters}>
          {specialties.map(({ id, title }, i) => (
            <li key={id}>
              <button type="button" aria-pressed={i === chapter} onClick={() => go(i)}>
                {title}
              </button>
            </li>
          ))}
        </ul>
        <p className={styles.note}>Ilustrații, nu produse din stoc.</p>
      </div>
    </section>
  );
}

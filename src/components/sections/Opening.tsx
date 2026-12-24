"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { DeviceDrawing } from "@/components/graphics/DeviceDrawing";
import { Teardown } from "@/components/graphics/Teardown";
import { hero } from "@/content/hero";
import { devices } from "@/content/services";
import { site } from "@/content/site";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, type Scrub, smooth, span } from "@/lib/scrub";
import { follow } from "@/lib/spring";
import { PHONE, PHONE_DEPTH, phoneOnStage } from "@/three/framing";
import type { Entry } from "@/three/scenes/Showcase";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import styles from "./Opening.module.css";

const Scene = dynamic(() => import("@/three/scenes/Showcase"), { ssr: false });

/** In screens: how long the phone takes to land once the showcase is pinned. Same number in the CSS. */
const LANDING = 0.7;
/** The turn that brings the back of the open phone round to the 3D phone's resting angle. */
const TURN = 180 + PHONE.yaw;
/** Degrees already turned when the showcase locks into place and the 3D phone may take over. */
const AT_LOCK = 77;
/** The two phones overlap here, always at the same angle. The 3D one is solid before the drawing thins out. */
const SWAP = { inFrom: 78, inTo: 86, outFrom: 84, outTo: 95 };
const RAD = Math.PI / 180;

/**
 * The hero and Reparăm, as one movement.
 *
 * The hero's phone is pinned to the screen, in one solid piece. As the page moves it sinks,
 * turns and shrinks to where the 3D phone stands, and between 78 and 95 degrees, when mostly its metal edge
 * shows, it fades into the 3D one, which turns with it. The rest of the turn, the dial and
 * the other devices belong to the 3D scene. If that is late or cannot run, the drawing
 * simply finishes the turn and shows its display.
 *
 * Further down, the scroll position is the only state: choosing a device just scrolls to
 * its place, so names, text and model can never disagree.
 */
export function Opening({ picture, die }: { picture: string; die: string }) {
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  const { show, supported, running, life, onLost } = useStage(track, true);
  const wake = useWake();
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const [spin, drag] = useDrag(wake, useCallback(() => setTouched(true), []));
  /** The hero's phone has arrived once, so the devices beside it are worth loading. */
  const [landed, setLanded] = useState(false);
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const entry = useRef<Entry>({ turn: (AT_LOCK - TURN) * RAD, others: 0 });
  const phoneReady = useRef(false);
  const scrub = useRef<Scrub | null>(null);

  const onReady = useCallback((at: number) => {
    setReady((now) => new Set(now).add(at));
    if (at !== 0) return;
    phoneReady.current = true;
    scrub.current?.refresh();
  }, []);
  // A canvas that went away takes its models with it.
  useEffect(() => {
    if (show) return;
    phoneReady.current = false;
    return () => setReady(new Set());
  }, [show]);

  useEffect(() => {
    const [box, pinned, place, phone] = [root.current!, track.current!, stage.current!, body.current!];
    const call = phone.querySelector<HTMLElement>("[data-call]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
    let screen = 1;
    let length = 1;
    let tall = 1;
    let goal = { y: 0, scale: 1, pitch: 0 };
    let solid = 0;

    const measure = () => {
      screen = pinned.offsetTop;
      length = pinned.offsetHeight - pinned.firstElementChild!.clientHeight;
      tall = phone.offsetHeight;
      const on = phoneOnStage(place.clientWidth, place.clientHeight);
      const middle = place.offsetTop + place.clientHeight / 2;
      goal = { y: middle + on.offset, scale: on.height / tall, pitch: on.pitch };
      view.current!.style.perspective = `${on.focal.toFixed(1)}px`;
      view.current!.style.perspectiveOrigin = `50% ${middle.toFixed(1)}px`;
    };

    const draw = (px: number, dt: number) => {
      const s = Math.max(0, px);
      const quiet = still.matches;
      const sink = span(s, screen * 0.04, screen);
      const rise = span(s, screen, screen * (1 + LANDING));
      const turned = AT_LOCK * sink ** 1.55 + (TURN - AT_LOCK) * (1 - (1 - rise) ** 1.5);
      const angle = quiet ? 0 : turned;

      // How solid the 3D phone may be: a short fade of its own if it arrives late.
      const wanted = phoneReady.current ? 1 : 0;
      solid = dt ? solid + Math.min(dt / 0.3, Math.abs(wanted - solid)) * Math.sign(wanted - solid) : wanted;
      const inside = quiet ? span(s, screen * 0.5, screen * 0.9) : span(turned, SWAP.inFrom, SWAP.inTo);
      const outside = quiet ? span(s, screen * 0.3, screen * 0.7) : solid * span(turned, SWAP.outFrom, SWAP.outTo);
      canvas.current!.style.opacity = (solid * inside).toFixed(3);
      const seen = 1 - outside;
      view.current!.style.opacity = seen.toFixed(3);
      view.current!.style.visibility = seen < 0.004 ? "hidden" : "visible";

      // Calling is for the phone at rest. Once it turns, neither a click nor the Tab key finds the line.
      const callable = quiet ? outside < 0.5 : turned < 0.5;
      if (call.inert === callable) {
        call.inert = !callable;
        call.style.pointerEvents = callable ? "" : "none";
        call.tabIndex = callable ? 0 : -1;
      }

      // A little life under the pointer, gone as soon as the phone starts to leave.
      tilt.x = follow(tilt.x, tilt.toX, 7, dt);
      tilt.y = follow(tilt.y, tilt.toY, 7, dt);
      const swaying = Math.abs(tilt.x - tilt.toX) + Math.abs(tilt.y - tilt.toY) > 0.01;
      const loose = 1 - span(sink, 0, 0.35);

      if (seen > 0.004) {
        const settle = quiet ? 0 : smooth(sink);
        const y = mix(screen / 2, goal.y, settle) + Math.sin(sink * Math.PI) * screen * (quiet ? 0 : 0.035);
        const scale = mix(1, goal.scale, settle);
        // In the hero the chip lies exactly in the screen's plane, where the intro left it.
        const base = -PHONE_DEPTH.back * tall * (1 - settle);
        phone.style.transform =
          `translate3d(0, ${y.toFixed(2)}px, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)}) ` +
          `rotateX(${(tilt.x * loose - goal.pitch * settle).toFixed(3)}deg) rotateY(${(angle + tilt.y * loose).toFixed(3)}deg) ` +
          `translateZ(${base.toFixed(2)}px)`;
        shade.current!.style.opacity = (1 - span(sink, 0, 0.42)).toFixed(3);
      }

      const others = quiet ? 1 : span(rise, 0.5, 1);
      if (rise >= 1 && !("jumping" in document.documentElement.dataset)) setLanded(true);
      const turn = quiet ? 0 : (Math.max(turned, AT_LOCK) - TURN) * RAD;
      if (turn !== entry.current.turn || others !== entry.current.others) {
        entry.current.turn = turn;
        entry.current.others = others;
        wake.ask();
      }
      // Drawn over the phone's way in, so the words wait until it has passed.
      const reading = span(s, screen * (quiet ? 0.55 : 1), screen * 1.3);
      for (const part of [...words.current!.children] as HTMLElement[]) {
        part.style.opacity = reading.toFixed(3);
        part.style.pointerEvents = reading < 0.5 ? "none" : "";
      }

      if (!("jumping" in document.documentElement.dataset)) {
        const start = screen * (1 + LANDING);
        const progress = Math.min(0.9999, span(s, start, screen + length));
        setIndex(Math.floor(progress * devices.length));
      }
      return swaying || solid !== wanted;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches || "intro" in document.documentElement.dataset) return;
      if (scrollY > screen * 0.4) return;
      tilt.toY = (event.clientX / innerWidth - 0.5) * 9;
      tilt.toX = (0.5 - event.clientY / innerHeight) * 6;
      scrub.current?.refresh();
    };
    const current = createScrub(box, draw, { measure, watch: [place] });
    scrub.current = current;
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("jumpend", current.refresh);
    return () => {
      current.destroy();
      scrub.current = null;
      removeEventListener("pointermove", onMove);
      removeEventListener("jumpend", current.refresh);
    };
  }, [wake]);

  const choose = (at: number) => {
    setIndex(at);
    jumpTo(() => {
      const box = track.current!;
      const screen = box.firstElementChild!.clientHeight;
      const run = box.offsetHeight - screen * (1 + LANDING);
      return box.getBoundingClientRect().top + scrollY + screen * LANDING + ((at + 0.5) / devices.length) * run;
    });
  };

  const device = devices[index]!;
  return (
    <div ref={root} className={styles.opening}>
      <section id="acasa" className={styles.hero} aria-label="Acasă">
        <h1 className={styles.titles}>
          <span className="hidden">{site.name}: </span>
          <span className={styles.side}>
            <span>{hero.left}</span>
          </span>
          <span className={styles.side} lang="en">
            <span>{hero.right}</span>
          </span>
        </h1>
      </section>

      {/* Over everything, untouchable but for its call line, and gone once the 3D phone stands in its place. */}
      <div className={styles.way}>
        <div ref={view} className={styles.view}>
          <div ref={shade} className={styles.shade} />
          <div ref={body} className={styles.body}>
            <Teardown picture={picture} die={die} />
          </div>
        </div>
      </div>

      <section id="servicii" ref={track} className={styles.track} aria-label="Reparăm">
        <div className={styles.pin}>
          <div ref={words} className={styles.words}>
            <div className={styles.title}>
              <h2>Reparăm</h2>
              {supported && (
                <p className="mono" data-hidden={ready.has(index) && touched} aria-hidden="true">
                  {ready.has(index) ? "Trage ca să rotești" : "Se încarcă modelul"}
                </p>
              )}
            </div>
            <div className={styles.text} aria-live="polite">
              {devices.map(({ id, name, repairs }, i) => (
                <div key={id} data-on={i === index} aria-hidden={i !== index}>
                  <h3>{name}</h3>
                  <p>{repairs}</p>
                </div>
              ))}
            </div>
            <ul className={styles.names}>
              {devices.map(({ id, short, tiny }, i) => (
                <li key={id}>
                  <button type="button" aria-pressed={i === index} onClick={() => choose(i)}>
                    {tiny ? (
                      <>
                        <span className={styles.short}>{short}</span>
                        <span className={styles.tiny}>{tiny}</span>
                      </>
                    ) : (
                      short
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {/* For thumbs: shown only where there is no mouse. */}
            <div className={styles.turns}>
              <button type="button" aria-label="Aparatul dinainte" disabled={index === 0} onClick={() => choose(index - 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14.5 6l-6 6 6 6" />
                </svg>
              </button>
              <button type="button" aria-label="Aparatul următor" disabled={index === devices.length - 1} onClick={() => choose(index + 1)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m9.5 6 6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
          <div
            ref={stage}
            className={styles.stage}
            role="group"
            tabIndex={0}
            aria-label={`Model 3D: ${device.name}. Se rotește cu săgețile stânga și dreapta.`}
            onKeyDownCapture={() => setTouched(true)}
            {...drag}
          >
            <div ref={canvas} className={styles.canvas}>
              {show && (
                <Scene key={life} index={index} landed={landed} spin={spin} entry={entry} onReady={onReady} wake={wake} running={running} onLost={onLost} />
              )}
            </div>
            {!supported && index > 0 && <DeviceDrawing id={device.id} className={styles.drawing} />}
          </div>
        </div>
      </section>
    </div>
  );
}

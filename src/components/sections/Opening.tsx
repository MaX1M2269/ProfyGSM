"use client";

import dynamic from "next/dynamic";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { DeviceDrawing } from "@/components/graphics/DeviceDrawing";
import { Teardown } from "@/components/graphics/Teardown";
import { cases } from "@/content/hero";
import { devices } from "@/content/services";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, type Scrub, smooth, span } from "@/lib/scrub";
import { follow } from "@/lib/spring";
import { isFrugal, whenIdle } from "@/three/budget";
import { fetchEarly } from "@/three/early";
import { PHONE_DEPTH, phoneOnStage } from "@/three/framing";
import { createPose, type Frame } from "@/three/pose";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import { Acts } from "./opening/Acts";
import { actAt, ACTS, caseAt, displayAt, freeAt, looseAt, midTurn, pulseAt, RUN, stillAt, trayAt, turnAt } from "./opening/timeline";
import styles from "./Opening.module.css";

const loadScene = () => import("@/three/scenes/Showcase");
const Scene = dynamic(loadScene, { ssr: false });

/** In screens: how long Reparăm stands before its first device gives way. Same number in the CSS. */
const LANDING = 0.15;
/** The two phones overlap here, always at the same angle. The 3D one is solid before the drawing thins out. */
const SWAP = { inFrom: 78, inTo: 86, outFrom: 84, outTo: 95 };
const RAD = Math.PI / 180;
const fract = (value: number) => value - Math.floor(value);
const jumping = () => "jumping" in document.documentElement.dataset;

/**
 * The hero and Reparăm, as one movement of one phone.
 *
 * The hero's first act is a picture: the open phone, in one solid piece. As the page moves it turns
 * round, and between 78 and 95 degrees, when mostly its metal edge shows, it fades into the 3D one,
 * which stands at the same place, size and angle and turns on with it. That one is unlocked, tested,
 * turned back and dressed in four cases, and lands on the dial of Reparăm. If the 3D is late or
 * cannot run, the picture simply goes on and shows a display of its own.
 *
 * Every number comes from opening/timeline.ts, by the scroll position alone. Further down it is the
 * same: choosing a device just scrolls to its place, so names, text and model can never disagree.
 *
 * `warm` are the models the hero plays with. They, and the 3D itself, are fetched as soon as the
 * first screen stands and the browser has a quiet moment, so the first turn never waits for them.
 */
export function Opening({ picture, die, warm }: { picture: string; die: string; warm: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const scrub = useRef<Scrub | null>(null);

  const { show, supported, running, life, onLost } = useStage(root, true);
  const wake = useWake();
  const [act, setAct] = useState(0);
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const [turned, setTurned] = useState(false);
  const [spin, drag] = useDrag(wake, useCallback(() => setTouched(true), []));
  const [heroSpin, heroDrag] = useDrag(
    wake,
    useCallback(() => {
      setTurned(true);
      // The shadow behind the phone turns with it, and that is the page's to draw.
      scrub.current?.refresh();
    }, []),
  );
  /** The case the scroll asks for, and the one a visitor chose instead. The choice holds until the scroll asks for another. */
  const [worn, setWorn] = useState(-1);
  const [picked, setPicked] = useState<number | null>(null);
  /** The hero's phone has arrived once, so the devices beside it are worth loading. */
  const [landed, setLanded] = useState(false);
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  /** Where Reparăm's stage lies on the screen. The 3D camera is set up for that part of it. */
  const [frame, setFrame] = useState<Frame | null>(null);
  const pose = useRef(createPose());
  const choice = useRef<number | null>(null);
  const phoneReady = useRef(false);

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

  // The files come first, while the intro still plays: only the network works on them.
  useEffect(() => {
    if (isFrugal() || !supported) return;
    return whenIdle(() => {
      warm.forEach(fetchEarly);
      void loadScene();
    });
  }, [supported, warm]);

  useEffect(() => {
    const [box, held, pinned, place, phone] = [root.current!, scene.current!, track.current!, stage.current!, body.current!];
    const call = phone.querySelector<HTMLElement>("[data-call]")!;
    const signals = [...phone.querySelectorAll<HTMLElement>("[data-signal]")].map((chip) => [chip, ...chip.children] as HTMLElement[]);
    const rail = held.querySelector<HTMLElement>("[data-rail]")!;
    const fills = [...rail.querySelectorAll<HTMLElement>("[data-fill]")];
    const [names, copies] = ["[data-name]", "[data-copy]"].map((part) => [...held.querySelectorAll<HTMLElement>(part)]) as [HTMLElement[], HTMLElement[]];
    const grip = held.querySelector<HTMLElement>("[data-grip]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
    let screen = 1;
    let beat = 1;
    let run = 1;
    let length = 1;
    let tall = 1;
    let acts = { scale: 1, middle: 0.5 };
    let goal = { y: 0, scale: 1, pitch: 0, middle: 0 };
    let solid = 0;
    let asked = -1;

    const measure = () => {
      const css = getComputedStyle(box);
      const number = (name: string) => Number.parseFloat(css.getPropertyValue(name));
      screen = held.offsetHeight;
      beat = number("--beat") * screen;
      run = RUN * beat;
      acts = { scale: number("--act-scale"), middle: number("--act-middle") };
      tall = phone.offsetHeight;
      // With the title above it and the words below, the phone gets the room that is really between them:
      // a browser's own bars take a good part of a small screen.
      const stacked = number("--act-stacked") === 1;
      if (stacked) {
        const from = Math.max(...names.map((name) => name.offsetTop + name.offsetHeight)) + screen * 0.012;
        const to = Math.min(...copies.map((copy) => copy.offsetTop)) - screen * 0.018;
        // In its case, and seen at an angle, it is a little larger than itself.
        acts = { scale: Math.min(acts.scale, (to - from) / (tall * 1.055)), middle: (from + to) / 2 / screen };
        Object.assign(grip.style, { top: `${from.toFixed(0)}px`, height: `${(to - from).toFixed(0)}px` });
      } else Object.assign(grip.style, { top: "", height: "" });
      length = pinned.offsetHeight - pinned.firstElementChild!.clientHeight;
      const on = phoneOnStage(place.clientWidth, place.clientHeight);
      const middle = place.offsetTop + place.clientHeight / 2;
      goal = { y: middle + on.offset, scale: on.height / tall, pitch: on.pitch, middle };
      view.current!.style.perspective = `${on.focal.toFixed(1)}px`;
      view.current!.style.perspectiveOrigin = `50% ${middle.toFixed(1)}px`;
      canvas.current!.style.setProperty("--stage-top", `${place.offsetTop}px`);
      canvas.current!.style.setProperty("--stage-tall", `${place.clientHeight}px`);
      const next = { left: place.offsetLeft, top: place.offsetTop, width: place.clientWidth, height: place.clientHeight };
      setFrame((now) => (now && Object.entries(next).every(([key, value]) => now[key as keyof Frame] === value) ? now : next));
    };

    /** The signal in the open phone: each chip lights up, and two rings leave it one after the other. */
    const signal = (pulse: number) =>
      signals.forEach(([chip, face, ...rings], i) => {
        const own = span(pulse, i * 0.12, 0.88 + i * 0.12);
        chip!.style.opacity = own > 0 && own < 1 ? "1" : "0";
        face!.style.opacity = (Math.sin(Math.PI * own) * (0.72 + 0.28 * Math.cos(own * 26))).toFixed(3);
        rings.forEach((ring, k) => {
          const way = Math.max(0, own * 2.1 - k * 0.5);
          const t = fract(way);
          ring.style.transform = `scale(${(0.18 + 0.82 * t).toFixed(3)})`;
          ring.style.opacity = (Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - span(own, 0.8, 1))).toFixed(3);
        });
      });

    const draw = (px: number, dt: number) => {
      const s = Math.max(0, px);
      const quiet = still.matches;
      const at = Math.min(RUN, s / beat);
      const leave = span(s, run, run + screen);
      /** Screens since Reparăm is pinned. */
      const after = (s - run) / screen - 1;
      const poster = stillAt(at, leave);
      const angle = quiet ? poster.turn : turnAt(at, leave);
      const settle = quiet ? Number(leave > 0.5) : smooth(leave);
      const later = quiet ? Number(poster.act > 0) : smooth(span(at, 0.24, 0.72));

      // How solid the 3D phone may be: a short fade of its own if it arrives late.
      const wanted = phoneReady.current ? 1 : 0;
      solid = dt ? solid + Math.min(dt / 0.3, Math.abs(wanted - solid)) * Math.sign(wanted - solid) : wanted;
      // It covers the drawing completely before that one goes, so at no moment does the page show through.
      const [covers, alone] = [span(solid, 0, 0.6), span(solid, 0.6, 1)];
      const inside = quiet ? (poster.act ? poster.shown : 0) : span(angle, SWAP.inFrom, SWAP.inTo);
      const outside = quiet ? (poster.act ? alone : 1 - poster.shown) : alone * span(angle, SWAP.outFrom, SWAP.outTo);
      canvas.current!.style.opacity = (covers * inside).toFixed(3);
      canvas.current!.dataset.stage = String(leave > 0.97);
      // Where there is no 3D at all, the picture makes room once another device is in front.
      const seen = (1 - outside) * (1 - span(after, LANDING + 0.2, LANDING + 0.36));
      view.current!.style.opacity = seen.toFixed(3);
      view.current!.style.visibility = seen < 0.004 ? "hidden" : "visible";

      // Calling is for the phone at rest. Once it turns, neither a click nor the Tab key finds the line.
      const callable = quiet ? poster.act === 0 : angle < 0.5;
      if (call.inert === callable) {
        call.inert = !callable;
        call.style.pointerEvents = callable ? "" : "none";
        call.tabIndex = callable ? 0 : -1;
      }

      // A little life under the pointer, less once the phone plays its part, and none when it lands.
      tilt.x = follow(tilt.x, tilt.toX, 7, dt);
      tilt.y = follow(tilt.y, tilt.toY, 7, dt);
      const swaying = Math.abs(tilt.x - tilt.toX) + Math.abs(tilt.y - tilt.toY) > 0.01;
      const loose = quiet ? 0 : mix(1, 0.6, later) * (1 - span(leave, 0, 0.35));

      const y = mix(mix(screen / 2, acts.middle * screen, later), goal.y, settle) + (quiet ? 0 : Math.sin(leave * Math.PI) * screen * 0.03);
      const scale = mix(mix(1, acts.scale, later) * (quiet ? 1 : 1 - 0.045 * midTurn(at)), goal.scale, settle);
      const pitch = goal.pitch * settle - tilt.x * loose;
      if (seen > 0.004) {
        // At rest the chip lies exactly in the screen's plane, where the intro left it.
        const base = -PHONE_DEPTH.back * tall * (1 - smooth(span(angle, 0, 60)));
        phone.style.transform =
          `translate3d(0, ${y.toFixed(2)}px, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)}) ` +
          `rotateX(${(-pitch).toFixed(3)}deg) rotateY(${(angle + tilt.y * loose).toFixed(3)}deg) translateZ(${base.toFixed(2)}px)`;
      }
      const free = freeAt(at, leave);
      const hand = heroSpin.current;
      const broad = Math.max(0.24, Math.abs(Math.cos(angle * RAD + (free ? hand.angle * free : 0))));
      shade.current!.style.opacity = (mix(1, 0.8, later) * (1 - span(leave, 0, 0.42)) * (quiet ? poster.shown : 1)).toFixed(3);
      shade.current!.style.transform = `translate3d(0, ${(y - screen / 2).toFixed(2)}px, 0) scale(${(scale * broad).toFixed(4)}, ${scale.toFixed(4)})`;
      signal(quiet ? 0 : pulseAt(at));

      // What the 3D phone is told: the very same place, size and angle.
      const now = pose.current;
      now.live = leave < 1;
      now.still = quiet;
      now.y = y - goal.middle;
      now.tall = tall * scale;
      now.yaw = (angle - 180 + tilt.y * loose) * RAD;
      now.pitch = pitch * RAD;
      now.free = free;
      now.others = quiet ? Number(leave > 0.5) : span(leave, 0.7, 1);
      now.ground = smooth(span(leave, 0.45, 1));
      Object.assign(now, displayAt(quiet && poster.act < 3 ? ACTS[poster.act]!.at : at));
      now.tray = quiet ? 0 : trayAt(at);
      const wants = caseAt(at, leave);
      if (wants !== asked) {
        asked = wants;
        choice.current = null;
        setPicked(null);
        setWorn(wants);
      }
      now.wear = wants < 0 ? -1 : (choice.current ?? wants);
      now.loose = choice.current === null ? looseAt(at, leave) : 0;
      wake.ask();

      rail.style.opacity = (span(at, 0.1, 0.34) * (1 - span(leave, 0, 0.3))).toFixed(3);
      rail.inert = at < 0.1 || leave > 0.3;
      fills.forEach((fill, i) => {
        fill.style.transform = `scaleX(${span(at, ACTS[i]!.from, ACTS[i + 1]?.from ?? RUN).toFixed(4)})`;
      });

      // Drawn over the phone's way in, so the words wait until it has passed.
      const reading = span(after, quiet ? -0.2 : -0.02, LANDING);
      for (const part of [...words.current!.children] as HTMLElement[]) {
        part.style.opacity = reading.toFixed(3);
        part.style.pointerEvents = reading < 0.5 ? "none" : "";
      }
      if (!jumping()) {
        setAct(actAt(at));
        if (after >= LANDING / 2) setLanded(true);
        const progress = Math.min(0.9999, span(s, run + screen * (1 + LANDING), run + screen + length));
        setIndex(Math.floor(progress * devices.length));
      }
      return swaying || solid !== wanted || (free > 0 && (hand.held || hand.speed !== 0));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches || "intro" in document.documentElement.dataset) return;
      if (scrollY > run + screen * 0.35) return;
      tilt.toY = (event.clientX / innerWidth - 0.5) * 9;
      tilt.toX = (0.5 - event.clientY / innerHeight) * 6;
      scrub.current?.refresh();
    };
    const current = createScrub(box, draw, { measure, watch: [place, ...copies] });
    scrub.current = current;
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("jumpend", current.refresh);
    return () => {
      current.destroy();
      scrub.current = null;
      removeEventListener("pointermove", onMove);
      removeEventListener("jumpend", current.refresh);
    };
  }, [heroSpin, wake]);

  const choose = (at: number) => {
    setIndex(at);
    jumpTo(() => {
      const box = track.current!;
      const screen = box.firstElementChild!.clientHeight;
      const run = box.offsetHeight - screen * (1 + LANDING);
      return box.getBoundingClientRect().top + scrollY + screen * LANDING + ((at + 0.5) / devices.length) * run;
    });
  };
  const go = (to: number) => {
    setAct(to);
    jumpTo(() => {
      const beat = Number.parseFloat(getComputedStyle(root.current!).getPropertyValue("--beat")) * scene.current!.offsetHeight;
      return root.current!.getBoundingClientRect().top + scrollY + ACTS[to]!.at * beat;
    });
  };
  const wear = (at: number) => {
    choice.current = at;
    setPicked(at);
    scrub.current?.refresh();
  };

  const device = devices[index]!;
  const wearing = worn < 0 ? -1 : (picked ?? worn);
  const inHand = act === 3 && supported;
  return (
    <div ref={root} className={styles.opening}>
      <section id="acasa" className={styles.hero} aria-label="Acasă">
        {ACTS.slice(1).map(({ id, from, at }, i) => (
          <span key={id} id={id} data-keep className={styles.place} style={{ "--from": from, "--at": at, "--to": ACTS[i + 2]?.from ?? RUN } as CSSProperties} />
        ))}
        <div ref={scene} className={styles.scene}>
          <Acts act={act} wearing={wearing} onWear={wear} onGo={go} hint={!turned} dressed={supported} />
          <div
            data-grip
            className={styles.grip}
            data-on={inHand}
            role="group"
            tabIndex={inHand ? 0 : -1}
            aria-label={`Telefonul în husa ${cases[Math.max(0, wearing)]!.name}. Se rotește cu săgețile stânga și dreapta.`}
            onKeyDownCapture={() => scrub.current?.refresh()}
            {...heroDrag}
          />
        </div>
      </section>

      {/* Over everything, untouchable but for its call line. */}
      <div className={styles.way}>
        <div className={styles.layer}>
          <div ref={shade} className={styles.shade} />
          <div ref={view} className={styles.view}>
            <div ref={body} className={styles.body}>
              <Teardown picture={picture} die={die} />
            </div>
          </div>
          <div ref={canvas} className={styles.canvas}>
            {show && frame && (
              <Scene
                key={life}
                index={index}
                soon={act === 3}
                landed={landed}
                spin={spin}
                heroSpin={heroSpin}
                pose={pose}
                frame={frame}
                onReady={onReady}
                wake={wake}
                running={running}
                onLost={onLost}
              />
            )}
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
                <div key={id} data-on={i === index} data-long={repairs.length > 100} aria-hidden={i !== index}>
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
            {!supported && index > 0 && <DeviceDrawing id={device.id} className={styles.drawing} />}
          </div>
        </div>
      </section>
    </div>
  );
}

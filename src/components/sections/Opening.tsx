"use client";

import dynamic from "next/dynamic";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Teardown } from "@/components/graphics/Teardown";
import { cases } from "@/content/hero";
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
import { actAt, ACTS, caseAt, displayAt, freeAt, LAST_TURN, looseAt, midTurn, pulseAt, RUN, stillAt, trayAt, turnAt } from "./opening/timeline";
import styles from "./Opening.module.css";

const loadScene = () => import("@/three/scenes/HeroPhone");
const Scene = dynamic(loadScene, { ssr: false });

/** The two phones overlap here, always at the same angle. The 3D one is solid before the drawing thins out. */
const SWAP = { inFrom: 78, inTo: 86, outFrom: 84, outTo: 95 };
const RAD = Math.PI / 180;
const fract = (value: number) => value - Math.floor(value);
const jumping = () => "jumping" in document.documentElement.dataset;

/**
 * The hero: four acts of one phone.
 *
 * The first act is a picture: the open phone, in one solid piece. As the page moves it turns round,
 * and between 78 and 95 degrees, when mostly its metal edge shows, it fades into the 3D one, which
 * stands at the same place, size and angle and turns on with it. That one is unlocked, tested, turned
 * back and dressed in four cases. Then it stands still, and Reparăm rises over it. If the 3D is late
 * or cannot run, the picture simply goes on and shows a display of its own.
 *
 * Every number comes from opening/timeline.ts, by the scroll position alone.
 *
 * `warm` are the models the hero plays with. They, and the 3D itself, are fetched as soon as the
 * first screen stands and the browser has a quiet moment, so the first turn never waits for them.
 */
export function Opening({ picture, die, warm }: { picture: string; die: string; warm: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const scrub = useRef<Scrub | null>(null);

  const { show, supported, running, life, onLost } = useStage(root, true);
  const wake = useWake();
  const [act, setAct] = useState(0);
  const [turned, setTurned] = useState(false);
  const [spin, drag] = useDrag(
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
  /** The part of the screen the 3D camera is set up for. */
  const [frame, setFrame] = useState<Frame | null>(null);
  const pose = useRef(createPose());
  const choice = useRef<number | null>(null);
  const phoneReady = useRef(false);

  const onReady = useCallback(() => {
    phoneReady.current = true;
    scrub.current?.refresh();
  }, []);
  // A canvas that went away takes its models with it.
  useEffect(() => {
    if (!show) phoneReady.current = false;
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
    const [box, held, place, phone] = [root.current!, scene.current!, stage.current!, body.current!];
    const signals = [...phone.querySelectorAll<HTMLElement>("[data-signal]")].map((chip) => [chip, ...chip.children] as HTMLElement[]);
    const rail = held.querySelector<HTMLElement>("[data-rail]")!;
    const fills = [...rail.querySelectorAll<HTMLElement>("[data-fill]")];
    const [names, copies] = ["[data-name]", "[data-copy]"].map((part) => [...held.querySelectorAll<HTMLElement>(part)]) as [HTMLElement[], HTMLElement[]];
    const grip = held.querySelector<HTMLElement>("[data-grip]")!;
    const front = phone.querySelector<SVGElement>("[data-front]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
    let screen = 1;
    let beat = 1;
    let tall = 1;
    /** Where the phone stands in the second and third act, and in the last one, which has more to say under it. */
    let acts = { scale: 1, middle: 0.5 };
    let dressed = acts;
    let middle = 0;
    let solid = 0;
    let asked = -1;

    const measure = () => {
      const css = getComputedStyle(box);
      const number = (name: string) => Number.parseFloat(css.getPropertyValue(name));
      screen = held.offsetHeight;
      beat = number("--beat") * screen;
      acts = dressed = { scale: number("--act-scale"), middle: number("--act-middle") };
      tall = phone.offsetHeight;
      // With the title above it and the words below, the phone gets the room that is really between them:
      // a browser's own bars take a good part of a small screen.
      const stacked = number("--act-stacked") === 1;
      if (stacked) {
        const from = Math.max(...names.map((name) => name.offsetTop + name.offsetHeight)) + screen * 0.012;
        const most = acts.scale;
        const room = (...under: HTMLElement[]) => {
          const to = Math.min(...under.map((copy) => copy.offsetTop)) - screen * 0.018;
          // In its case, and seen at an angle, it is a little larger than itself.
          return { to, scale: Math.min(most, (to - from) / (tall * 1.055)), middle: (from + to) / 2 / screen };
        };
        // The display is there to be read, so it is as large as the few words under it allow. The cases need more
        // room, and the phone gives way to them while it turns.
        acts = room(...copies.slice(0, -1));
        const last = room(copies.at(-1)!);
        dressed = last;
        Object.assign(grip.style, { top: `${from.toFixed(0)}px`, height: `${(last.to - from).toFixed(0)}px` });
      } else Object.assign(grip.style, { top: "", height: "" });
      middle = place.offsetTop + place.clientHeight / 2;
      view.current!.style.perspective = `${phoneOnStage(place.clientWidth, place.clientHeight).focal.toFixed(1)}px`;
      view.current!.style.perspectiveOrigin = `50% ${middle.toFixed(1)}px`;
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
      const quiet = still.matches;
      const at = Math.min(RUN, Math.max(0, px) / beat);
      const poster = stillAt(at);
      const angle = quiet ? poster.turn : turnAt(at);
      const later = quiet ? Number(poster.act > 0) : smooth(span(at, 0.24, 0.72));

      // How solid the 3D phone may be: a short fade of its own if it arrives late.
      const wanted = phoneReady.current ? 1 : 0;
      solid = dt ? solid + Math.min(dt / 0.3, Math.abs(wanted - solid)) * Math.sign(wanted - solid) : wanted;
      // It covers the drawing completely before that one goes, so at no moment does the page show through.
      const [covers, alone] = [span(solid, 0, 0.6), span(solid, 0.6, 1)];
      const inside = quiet ? (poster.act ? poster.shown : 0) : span(angle, SWAP.inFrom, SWAP.inTo);
      const outside = quiet ? (poster.act ? alone : 1 - poster.shown) : alone * span(angle, SWAP.outFrom, SWAP.outTo);
      canvas.current!.style.opacity = (covers * inside).toFixed(3);
      const seen = 1 - outside;
      view.current!.style.opacity = seen.toFixed(3);
      view.current!.style.visibility = seen < 0.004 ? "hidden" : "visible";

      // A little life under the pointer, less once the phone plays its part.
      tilt.x = follow(tilt.x, tilt.toX, 7, dt);
      tilt.y = follow(tilt.y, tilt.toY, 7, dt);
      const swaying = Math.abs(tilt.x - tilt.toX) + Math.abs(tilt.y - tilt.toY) > 0.01;
      const loose = quiet ? 0 : mix(1, 0.6, later);

      const ends = quiet ? Number(poster.act === 3) : smooth(span(at, ...LAST_TURN));
      const y = mix(screen / 2, mix(acts.middle, dressed.middle, ends) * screen, later);
      const scale = mix(1, mix(acts.scale, dressed.scale, ends), later) * (quiet ? 1 : 1 - 0.045 * midTurn(at));
      if (swaying) phone.style.setProperty("--glint", `${(52 + tilt.y * 6).toFixed(1)}%`);
      const pitch = -tilt.x * loose;
      front.style.visibility = seen > 0.004 && Math.cos(angle * RAD) < 0 ? "visible" : "hidden";
      if (seen > 0.004) {
        // At rest the chip lies exactly in the screen's plane, where the intro left it.
        const base = -PHONE_DEPTH.back * tall * (1 - smooth(span(angle, 0, 60)));
        phone.style.transform =
          `translate3d(0, ${y.toFixed(2)}px, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)}) ` +
          `rotateX(${(-pitch).toFixed(3)}deg) rotateY(${(angle + tilt.y * loose).toFixed(3)}deg) translateZ(${base.toFixed(2)}px)`;
      }
      const free = freeAt(at);
      const hand = spin.current;
      const broad = Math.max(0.24, Math.abs(Math.cos(angle * RAD + (free ? hand.angle * free : 0))));
      shade.current!.style.opacity = (mix(1, 0.8, later) * (quiet ? poster.shown : 1)).toFixed(3);
      shade.current!.style.transform = `translate3d(0, ${(y - screen / 2).toFixed(2)}px, 0) scale(${(scale * broad).toFixed(4)}, ${scale.toFixed(4)})`;
      signal(quiet ? 0 : pulseAt(at));

      // What the 3D phone is told: the very same place, size and angle.
      const now = pose.current;
      now.still = quiet;
      now.y = y - middle;
      now.tall = tall * scale;
      now.yaw = (angle - 180 + tilt.y * loose) * RAD;
      now.pitch = pitch * RAD;
      now.free = free;
      Object.assign(now, displayAt(quiet && poster.act < 3 ? ACTS[poster.act]!.at : at));
      now.tray = quiet ? 0 : trayAt(at);
      const wants = caseAt(at);
      if (wants !== asked) {
        asked = wants;
        choice.current = null;
        setPicked(null);
        setWorn(wants);
      }
      now.wear = wants < 0 ? -1 : (choice.current ?? wants);
      now.loose = choice.current === null ? looseAt(at) : 0;
      wake.ask();

      fills.forEach((fill, i) => {
        fill.style.transform = `scaleX(${span(at, ACTS[i]!.from, ACTS[i + 1]?.from ?? RUN).toFixed(4)})`;
      });

      if (!jumping()) setAct(actAt(at));
      return swaying || solid !== wanted || (free > 0 && (hand.held || hand.speed !== 0));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches || "intro" in document.documentElement.dataset) return;
      if (scrollY > RUN * beat + screen) return;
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
  }, [spin, wake]);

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

  const wearing = worn < 0 ? -1 : (picked ?? worn);
  const inHand = act === 3 && supported;
  return (
    <div ref={root} className={styles.opening}>
      <section id="acasa" className={styles.hero} aria-label="Acasă">
        {ACTS.slice(1).map(({ id, from, at }, i) => (
          <span key={id} id={id} data-keep className={styles.place} style={{ "--from": from, "--at": at, "--to": ACTS[i + 2]?.from ?? RUN } as CSSProperties} />
        ))}
        <div ref={scene} className={styles.scene}>
          {/* Nothing to see: the part of the screen the camera looks at, so the phone keeps its perspective. */}
          <div ref={stage} className={styles.stage} aria-hidden="true" />
          <Acts act={act} wearing={wearing} onWear={wear} onGo={go} hint={!turned} dressed={supported} />
          <div
            data-grip
            className={styles.grip}
            data-on={inHand}
            role="group"
            tabIndex={inHand ? 0 : -1}
            aria-label={`Telefonul în husa ${cases[Math.max(0, wearing)]!.name}. Se rotește cu săgețile stânga și dreapta.`}
            onKeyDownCapture={() => scrub.current?.refresh()}
            {...drag}
          />
        </div>
      </section>

      {/* The rotating layers leave the controls clickable. */}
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
              <Scene key={life} spin={spin} pose={pose} frame={frame} onReady={onReady} wake={wake} running={running} onLost={onLost} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

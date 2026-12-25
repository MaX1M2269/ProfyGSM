"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { Teardown } from "@/components/graphics/Teardown";
import { cases } from "@/content/hero";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, type Scrub, span } from "@/lib/scrub";
import { follow } from "@/lib/spring";
import { isFrugal, whenIdle } from "@/three/budget";
import { fetchEarly } from "@/three/early";
import { PHONE_DEPTH, phoneOnStage } from "@/three/framing";
import { createPose, type Frame } from "@/three/pose";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import { Acts } from "./opening/Acts";
import { actAt, ACTS, asideAt, backAt, caseAt, focusAt, freeAt, LAST, looseAt, openAt, pitchAt, reachAt, RUN, stillAt, SWAP, turnAt, wholeAt } from "./opening/timeline";
import styles from "./Opening.module.css";

const loadScene = () => import("@/three/scenes/HeroPhone");
const Scene = dynamic(loadScene, { ssr: false });

const RAD = Math.PI / 180;
/** Apart and seen at an angle, the phone takes this much of its own height, up and down and across. */
const APART = { tall: 1.17, wide: 0.91 };
/** The picture is flat: turned further than this it would show it. */
const FLAT = 10;
const jumping = () => "jumping" in document.documentElement.dataset;

/**
 * The hero: one phone, taken apart and put back together.
 *
 * It begins as a picture, photographed from the 3D phone itself. Before anything moves the 3D one has taken
 * its place, at the same size and angle. The page then turns it, draws its layers apart, brings out one of the
 * four after another, closes it again and tries four cases on it. Then it stands still and the next section
 * rises over it. If the 3D is late the picture simply stays; where it cannot run a second picture shows the
 * layers.
 *
 * Every number comes from opening/timeline.ts, by the scroll position alone.
 *
 * `warm` are the models the hero plays with. They, and the 3D itself, are fetched as soon as the first screen
 * stands and the browser has a quiet moment, so the first turn never waits for them.
 */
export function Opening({ picture, apart, die, warm }: { picture: string; apart: string; die: string; warm: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const glow = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const scrub = useRef<Scrub | null>(null);

  const { show, supported, running, life, onLost } = useStage(root, true);
  const wake = useWake();
  const [act, setAct] = useState(0);
  const [turned, setTurned] = useState(false);
  const [spin, drag] = useDrag(
    wake,
    useCallback(() => setTurned(true), []),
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
    const fills = [...held.querySelectorAll<HTMLElement>("[data-fill]")];
    const copies = [...held.querySelectorAll<HTMLElement>("[data-copy]")];
    const call = held.querySelector<HTMLElement>("[data-top]")!;
    const grip = held.querySelector<HTMLElement>("[data-grip]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const tilt = { x: 0, y: 0, toX: 0, toY: 0 };
    let screen = 1;
    let wide = 1;
    let beat = 1;
    let tall = 1;
    /** Where the phone stands beside the words: while it is apart, and in its cases. */
    let apart = { scale: 1, middle: 0.5 };
    let dressed = apart;
    let aside = 0;
    let lean = 0;
    let middle = 0;
    let solid = 0;
    let asked = -1;

    const measure = () => {
      const css = getComputedStyle(box);
      const number = (name: string) => Number.parseFloat(css.getPropertyValue(name));
      screen = held.offsetHeight;
      wide = held.offsetWidth;
      beat = number("--beat") * screen;
      tall = phone.offsetHeight;
      aside = number("--act-aside") * wide;
      lean = number("--act-lean");
      apart = { scale: number("--apart-scale"), middle: number("--act-middle") };
      dressed = { scale: number("--act-scale"), middle: number("--act-middle") };
      if (number("--act-stacked") === 1) {
        // The words stand below, so the phone gets the room that is really left over them: a browser's own bars
        // take a good part of a small screen, and no two phones have the same letters.
        const from = call.offsetTop + call.offsetHeight + screen * 0.012;
        const room = (most: number, under: HTMLElement[], high: number, broad: number) => {
          const to = Math.min(...under.map((copy) => copy.offsetTop)) - screen * 0.016;
          return { to, scale: Math.min(most, (to - from) / (tall * high), (wide * 0.97) / (tall * broad)), middle: (from + to) / 2 / screen };
        };
        apart = room(apart.scale, copies.slice(0, -1), APART.tall, APART.wide);
        const last = room(dressed.scale, copies.slice(-1), 1.055, 0.5);
        dressed = last;
        Object.assign(grip.style, { top: `${from.toFixed(0)}px`, height: `${(last.to - from).toFixed(0)}px`, left: "" });
      } else Object.assign(grip.style, { top: "", height: "", left: `calc(50% + ${aside.toFixed(0)}px - var(--phone-width) * 0.62)` });
      middle = place.offsetTop + place.clientHeight / 2;
      view.current!.style.perspective = `${phoneOnStage(place.clientWidth, place.clientHeight).focal.toFixed(1)}px`;
      view.current!.style.perspectiveOrigin = `50% ${middle.toFixed(1)}px`;
      const next = { left: place.offsetLeft, top: place.offsetTop, width: place.clientWidth, height: place.clientHeight };
      setFrame((now) => (now && now.left === next.left && now.top === next.top && now.width === next.width && now.height === next.height ? now : next));
    };

    const draw = (px: number, dt: number) => {
      const quiet = still.matches;
      const way = Math.min(RUN, Math.max(0, px) / beat);
      const poster = stillAt(way);
      const at = quiet ? poster.at : way;
      const angle = turnAt(at);
      const beside = asideAt(at);
      const whole = wholeAt(at);

      // How solid the 3D phone may be: a short fade of its own if it arrives late.
      const wanted = phoneReady.current ? 1 : 0;
      solid = dt ? solid + Math.min(dt / 0.3, Math.abs(wanted - solid)) * Math.sign(wanted - solid) : wanted;
      // It covers the picture completely before that one goes, so at no moment does the page show through.
      const [covers, alone] = [span(solid, 0, 0.6), span(solid, 0.6, 1)];
      const inside = quiet ? (poster.act ? poster.shown : 0) : span(way, SWAP.inFrom, SWAP.inTo);
      const outside = quiet ? (poster.act ? alone : 1 - poster.shown) : alone * span(way, SWAP.outFrom, SWAP.outTo);
      canvas.current!.style.opacity = (covers * inside).toFixed(3);
      // Without 3D, a picture of the phone apart stands in for the four acts that need it.
      const other = flat.current ? asideAt(at) * (1 - whole) : 0;
      if (flat.current) flat.current.style.opacity = other.toFixed(3);
      const seen = (1 - outside) * (1 - other);
      view.current!.style.opacity = seen.toFixed(3);
      view.current!.style.visibility = seen < 0.004 ? "hidden" : "visible";

      // A little life under the pointer, less once the phone plays its part.
      tilt.x = follow(tilt.x, tilt.toX, 7, dt);
      tilt.y = follow(tilt.y, tilt.toY, 7, dt);
      const swaying = Math.abs(tilt.x - tilt.toX) + Math.abs(tilt.y - tilt.toY) > 0.01;
      const loose = quiet ? 0 : mix(1, 0.5, beside);

      const y = mix(screen / 2, mix(apart.middle, dressed.middle, whole) * screen, beside);
      const scale = mix(1, mix(apart.scale, dressed.scale, whole), beside);
      const x = aside * beside - lean * reachAt(at) * tall * scale;
      if (swaying) phone.style.setProperty("--glint", `${(52 + tilt.y * 6).toFixed(1)}%`);
      const pitch = -tilt.x * loose + pitchAt(at);
      if (seen > 0.004) {
        // At rest the chip lies exactly in the screen's plane, where the intro left it.
        const base = -PHONE_DEPTH.back * tall * (1 - span(way, 0, 0.6));
        phone.style.transform =
          `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, ${scale.toFixed(4)}) ` +
          `rotateX(${(tilt.x * loose).toFixed(3)}deg) rotateY(${(Math.min(angle, FLAT) * (1 - whole) + tilt.y * loose).toFixed(3)}deg) translateZ(${base.toFixed(2)}px)`;
      }
      const free = freeAt(at);
      const open = openAt(at);
      const hand = spin.current;
      shade.current!.style.opacity = ((1 - 0.7 * open) * (quiet ? poster.shown : 1)).toFixed(3);
      shade.current!.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - screen / 2).toFixed(1)}px, 0) scale(${(scale * mix(Math.max(0.4, Math.abs(Math.cos(angle * RAD))), 1, 1 - beside)).toFixed(4)}, ${scale.toFixed(4)})`;
      glow.current!.style.transform = `translate3d(${x.toFixed(1)}px, ${(y - screen / 2).toFixed(1)}px, 0)`;

      // What the 3D phone is told: the very same place, size and angle.
      const now = pose.current;
      now.still = quiet;
      now.x = x;
      now.y = y - middle;
      now.tall = tall * scale;
      now.yaw = (angle - 180 + tilt.y * loose) * RAD;
      now.pitch = pitch * RAD;
      now.free = free;
      now.open = open;
      now.back = backAt(at);
      focusAt(at, now.focus);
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

      for (let i = 0; i < fills.length; i++) fills[i]!.style.transform = `scaleX(${span(way, ACTS[i + 1]!.from, ACTS[i + 2]?.from ?? RUN).toFixed(4)})`;

      if (!jumping()) setAct(actAt(way));
      return swaying || solid !== wanted || (free > 0 && (hand.held || hand.speed !== 0));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches || "intro" in document.documentElement.dataset) return;
      if (scrollY > RUN * beat + screen) return;
      tilt.toY = (event.clientX / innerWidth - 0.5) * 9;
      tilt.toX = (0.5 - event.clientY / innerHeight) * 6;
      scrub.current?.refresh();
    };
    const current = createScrub(box, draw, { measure, watch: [place, call, ...copies] });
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
  const inHand = act === LAST && supported;
  return (
    <div ref={root} className={styles.opening}>
      <section id="acasa" className={styles.hero} aria-label="Acasă">
        {ACTS.slice(1).map(({ id, from, at }, i) => (
          <span key={id} id={id} data-keep className={styles.place} style={{ "--from": from, "--at": at, "--to": ACTS[i + 2]?.from ?? RUN } as CSSProperties} />
        ))}
        <div ref={scene} className={styles.scene}>
          <div ref={glow} className={styles.glow} aria-hidden="true" />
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
          {!supported && (
            <div ref={flat} className={styles.flat}>
              <Image src={apart} alt="Telefonul desfăcut în straturi: camere, placă de bază, baterie, ecran" fill sizes="(max-width: 899px) 100vw, 60vw" />
            </div>
          )}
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

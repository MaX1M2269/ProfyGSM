"use client";

import Image from "next/image";
import { type PointerEvent, type RefObject, useEffect, useRef, useSyncExternalStore } from "react";
import { front, SHEET, smallTurns, type Turn, turns, VIEW } from "@/content/turntable.generated";
import { land, mix, smooth, span } from "@/lib/scrub";
import { elapsed, follow } from "@/lib/spring";
import { isFrugal, whenIdle } from "@/three/budget";
import { coast, type Spin, steer } from "@/three/useDrag";
import type { Wake } from "@/three/wake";
import styles from "../Partner.module.css";
import { Display } from "./Display";

const DEG = 180 / Math.PI;
/** From here on the display leans away too far to be read or pressed, and past LOST it is out of sight altogether. */
const [LEANS, LOST] = [58, 70];
/** Let go within this much of its front, it settles there by itself. */
const HOME = 22;
/** Pictures that are kept ready to be drawn, on either side of the one that shows. A phone has no room for all. */
const AHEAD = 5;

/** What the page tells the terminal. */
export type Stand = {
  /** 0 to 1: how far the page has brought it in, from three-quarter view to its front. */
  come: number;
  still: boolean;
  /** Counts how often it has been asked to face the visitor again, however far it was turned. */
  home: number;
};

const onPhone = () => Math.min(screen.width, screen.height) <= 540;
const never = () => () => {};
const round = (angle: number) => angle - 360 * Math.round(angle / 360);

/**
 * The pictures of one set. They are fetched once as files, the ones near the front first, and turned into
 * something that can be drawn only a few at a time.
 */
function createPictures(set: readonly Turn[], onReady: () => void) {
  const files = new Map<number, Blob>();
  const ready = new Map<number, ImageBitmap>();
  const busy = new Set<number>();
  let open = true;
  let middle = 0;
  const away = (i: number) => {
    const far = Math.abs(i - middle);
    return Math.min(far, set.length - far);
  };
  const decode = (i: number) => {
    const file = files.get(i);
    if (!file || ready.has(i) || busy.has(i)) return;
    busy.add(i);
    createImageBitmap(file).then(
      (bitmap) => {
        busy.delete(i);
        if (!open || away(i) > AHEAD + 2) return bitmap.close();
        ready.set(i, bitmap);
        onReady();
      },
      () => busy.delete(i),
    );
  };
  // Four at a time, so that nothing else on the page has to wait for them.
  const queue = set.map((_, i) => i).sort((a, b) => Math.abs(round(set[a]!.angle)) - Math.abs(round(set[b]!.angle)));
  const next = async (): Promise<void> => {
    const i = queue.shift();
    if (i === undefined || !open) return;
    try {
      const response = await fetch(set[i]!.url, { priority: "low" });
      if (response.ok) files.set(i, await response.blob());
      if (open && away(i) <= AHEAD) decode(i);
    } catch {
      // One picture less: the nearest one that is there stands in for it.
    }
    return next();
  };
  for (let k = 0; k < 4; k++) void next();

  return {
    /** The wanted picture, or the nearest one that can be drawn at once. */
    find(i: number) {
      if (i !== middle) {
        middle = i;
        for (const [k, bitmap] of ready) {
          if (away(k) <= AHEAD + 2) continue;
          bitmap.close();
          ready.delete(k);
        }
      }
      for (let k = 0; k <= AHEAD; k++) for (const j of [i + k, i - k]) decode((j + set.length) % set.length);
      let best = -1;
      for (const k of ready.keys()) if (best < 0 || away(k) < away(best)) best = k;
      return best < 0 ? null : { index: best, bitmap: ready.get(best)! };
    },
    close() {
      open = false;
      for (const bitmap of ready.values()) bitmap.close();
      ready.clear();
      files.clear();
    },
  };
}

type Props = {
  at: number;
  clock: string;
  stand: RefObject<Stand>;
  spin: RefObject<Spin>;
  wake: Wake;
  /** Fetches the pictures, and lets them turn. */
  mounted: boolean;
  running: boolean;
  /** The nearest key to a place on the screen, or -1 beside the display. Handed to the page, which owns the presses. */
  onProbe: (find: ((x: number, y: number, exact: boolean) => { key: number; on: boolean }) | null) => void;
};

/**
 * The terminal, turned: one picture for each angle, all taken by the same camera. The wrapper has the exact shape
 * of that camera's view, the pictures fill it one to one, and the display is bent in the wrapper's own units by the
 * matrix that Blender worked out for the very picture that shows. So the two can never part.
 *
 * Its front is an ordinary, sharper picture that is there from the start, without any of this.
 */
export function Turntable({ at, clock, stand, spin, wake, mounted, running, onProbe }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const small = useSyncExternalStore(never, onPhone, () => false);
  const set = small ? smallTurns : turns;
  const pictures = useRef<ReturnType<typeof createPictures> | null>(null);

  useEffect(() => {
    if (!mounted) return;
    let made: ReturnType<typeof createPictures> | null = null;
    const start = () => {
      made = pictures.current = createPictures(set, () => wake.ask());
    };
    // With data saving on, the front is all there is.
    const callOff = isFrugal() ? () => {} : whenIdle(start);
    return () => {
      callOff();
      made?.close();
      pictures.current = null;
    };
  }, [mounted, set, wake]);

  useEffect(() => {
    onProbe((x, y, exact) => {
      const display = sheet.current!;
      if (getComputedStyle(display).pointerEvents === "none") return { key: -1, on: false };
      // The browser knows where a bent element is, so nothing has to be worked out backwards.
      const hit = document.elementsFromPoint(x, y).find((element) => display.contains(element));
      if (!hit) return { key: -1, on: false };
      const tile = hit.closest<HTMLElement>("[data-tile]");
      if (tile) return { key: Number(tile.dataset.tile), on: true };
      if (exact) return { key: -1, on: true };
      // A fingertip covers a whole key: wherever on the display it lands, it means the nearest one.
      const tiles = [...display.querySelectorAll<HTMLElement>("[data-tile]")];
      const away = tiles.map((one) => {
        const { left, right, top, bottom } = one.getBoundingClientRect();
        return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
      });
      return { key: away.indexOf(Math.min(...away)), on: true };
    });
    return () => onProbe(null);
  }, [onProbe]);

  useEffect(() => {
    if (!running) return;
    const [stage, wrapper, flat, turned, display] = [box.current!, view.current!, face.current!, canvas.current!, sheet.current!];
    const pen = turned.getContext("2d")!;
    const wide = matchMedia("(min-width: 1280px)");
    let frame = 0;
    let last = 0;
    let fit = 1;
    let close = 0;
    let home = stand.current.home;
    let asked = false;
    let shown = -2;

    const measure = () => {
      fit = stage.clientHeight / VIEW.high;
      draw();
    };
    const draw = () => {
      const now = stand.current;
      const angle = round((now.still ? 0 : mix(-50, 0, land(span(now.come, 0, 0.92)))) + spin.current.angle * DEG);
      // Close up only while its front can be read; to be turned, it steps back until all of it is in view.
      const zoom = wide.matches ? mix(0.94, 1.42, close) : 1;
      wrapper.style.transform = `translate3d(-50%, ${(wide.matches ? mix(0, -0.035, close) * VIEW.high * fit : 0).toFixed(1)}px, 0) scale(${(fit * zoom).toFixed(4)})`;

      let best = 0;
      for (let i = 1; i < set.length; i++) if (Math.abs(round(set[i]!.angle - angle)) < Math.abs(round(set[best]!.angle - angle))) best = i;
      const found = Math.abs(set[best]!.angle) < 0.01 ? null : pictures.current?.find(best);
      // Its front comes from the sharp picture, and so does everything until the others have arrived.
      const index = found ? found.index : -1;
      if (index !== shown) {
        shown = index;
        if (found) {
          if (turned.width !== found.bitmap.width) Object.assign(turned, { width: found.bitmap.width, height: found.bitmap.height });
          pen.clearRect(0, 0, turned.width, turned.height);
          pen.drawImage(found.bitmap, 0, 0);
        }
        turned.style.visibility = found ? "visible" : "hidden";
        flat.style.visibility = found ? "hidden" : "visible";
        const turn = found ? set[index]! : set.find(({ angle: one }) => Math.abs(one) < 0.01)!;
        const [a, b, c, d, e, f, g, h] = turn.place as [number, number, number, number, number, number, number, number];
        display.style.transform = `matrix3d(${a}, ${d}, 0, ${g}, ${b}, ${e}, 0, ${h}, 0, 0, 1, 0, ${c}, ${f}, 0, 1)`;
        const lean = Math.abs(round(turn.angle));
        const seen = 1 - smooth(span(lean, LEANS, LOST));
        display.style.opacity = seen.toFixed(3);
        display.style.visibility = lean >= LOST ? "hidden" : "visible";
        display.style.pointerEvents = lean >= LEANS ? "none" : "auto";
        display.style.setProperty("--glare", `${(round(turn.angle) * 1.6).toFixed(1)}%`);
      }
    };
    const step = (time: number) => {
      const dt = elapsed(time, last);
      last = time;
      const now = stand.current;
      const hand = spin.current;
      let moving = coast(hand, dt);
      const off = round(hand.angle * DEG);
      if (hand.held || (home === now.home && Math.abs(off) < 0.1)) asked = false;
      if (home !== now.home) asked = !hand.held;
      home = now.home;
      if (!hand.held && Math.abs(off) > 0.03 && (asked || (Math.abs(off) < HOME && Math.abs(hand.speed) < 0.6))) {
        steer(hand, hand.angle - off / DEG, now.still ? 60 : asked ? 5 : 3.4, dt);
        moving = true;
      }
      const wanted = now.still ? 1 : smooth(span(now.come, 0.5, 0.96)) * (1 - smooth(span(Math.abs(off), HOME, 48)));
      const before = close;
      close = now.still ? wanted : follow(close, wanted, 6, dt);
      if (Math.abs(close - wanted) < 0.001) close = wanted;
      draw();
      frame = moving || close !== before ? requestAnimationFrame(step) : 0;
    };
    const ask = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const forget = wake.listen(ask);
    const size = new ResizeObserver(measure);
    size.observe(stage);
    ask();
    return () => {
      cancelAnimationFrame(frame);
      forget();
      size.disconnect();
    };
  }, [running, set, spin, stand, wake]);

  return (
    <div ref={box} className={styles.table}>
      <div ref={view} className={styles.view} style={{ width: VIEW.wide, height: VIEW.high }}>
        <div ref={face} className={styles.face}>
          <Image src={front} alt="" width={VIEW.wide} height={VIEW.high} sizes="(max-width: 899px) 60vw, 34vw" />
        </div>
        <canvas ref={canvas} aria-hidden="true" />
        <div ref={sheet} className={styles.sheet} style={{ width: SHEET.wide, height: SHEET.high }} aria-hidden="true">
          <Display at={at} clock={clock} />
        </div>
      </div>
    </div>
  );
}

export type Probe = Parameters<Props["onProbe"]>[0];
export type StagePointer = PointerEvent<HTMLElement>;

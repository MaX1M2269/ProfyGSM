"use client";

import Image from "next/image";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import { scenes } from "@/content/scenes.generated";
import { devices, promise } from "@/content/services";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, type Scrub, smooth, span } from "@/lib/scrub";
import { follow } from "@/lib/spring";
import { isLean } from "@/three/budget";
import { useStage } from "@/three/useStage";
import { createLight, type Light } from "./light";
import styles from "./Reparam.module.css";

/** In screens: how long the promise stands, and how long each room is held. The same numbers go into the CSS. */
const [INTRO, EACH] = [0.6, 0.92];
/** When, in the time of one room, its light comes on, and where a jump lands: just after. */
const [WAKES, AWAKE, LANDS] = [0.24, 0.68, 0.8];
/** The words follow once the display is on and the light has begun to spread. */
const TOLD = 0.5;
const rooms = devices.map(({ scene }) => scenes.find(({ id }) => id === scene)!);
const jumping = () => "jumping" in document.documentElement.dataset;

/**
 * Reparăm, as five evenings. In each one a device is dead, in a dark room that somebody lives in. Then
 * its display catches, and the light goes from it through the room. A mouse carries a small lamp of its
 * own, and finds what is there before that.
 *
 * The section rises over the hero, which is still held under it, so there is no empty page between the
 * two. All of it is decided by the scroll position; choosing a name just scrolls there. The rooms are
 * pictures from scripts/scenes, and light.ts lets the light into them. Without WebGL, the lit picture
 * fades in over the dark one, and with less motion preferred it is simply one or the other.
 */
export function Reparam() {
  const track = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<Light | null>(null);
  const scrub = useRef<Scrub | null>(null);
  const { show, supported, life, onLost } = useStage(track);
  const [now, setNow] = useState({ index: -1, told: false });
  const [warmed, setWarmed] = useState(false);

  useEffect(() => {
    if (!show) return;
    const made = createLight(canvas.current!, rooms, isLean(), () => scrub.current?.refresh(), onLost);
    light.current = made;
    made?.want(0);
    scrub.current?.refresh();
    return () => {
      light.current = null;
      made?.destroy();
    };
  }, [life, onLost, show]);

  useEffect(() => {
    const box = track.current!;
    const held = pin.current!;
    const fills = [...held.querySelectorAll<HTMLElement>("[data-fill]")];
    const title = held.querySelector<HTMLElement>("[data-title]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const eye = { x: 0, y: 0, toX: 0, toY: 0 };
    const hand = { x: 0.3, y: 0.5, toX: 0.3, toY: 0.5, strength: 0, on: 0 };
    let screen = 1;
    let shown = -1;
    /** How far a room that has just been fetched has come in. */
    let arrived = 0;

    const draw = (px: number, dt: number) => {
      const quiet = still.matches;
      const at = px / screen - INTRO;
      const index = Math.min(rooms.length - 1, Math.max(0, Math.floor(at / EACH)));
      const time = Math.min(1, Math.max(0, at / EACH - index));
      const last = index === rooms.length - 1;

      // It comes up over the hero with rounded shoulders, and fills the screen as it arrives.
      const rise = quiet ? 1 : span(px, -screen, 0);
      held.style.clipPath = rise < 1 ? `inset(0 round ${mix(3.5, 0, smooth(rise)).toFixed(2)}rem ${mix(3.5, 0, smooth(rise)).toFixed(2)}rem 0 0)` : "none";
      const gone = span(at, -0.22, 0.02);
      title.style.opacity = (1 - gone).toFixed(3);
      title.style.transform = quiet ? "none" : `translate3d(0, ${(-gone * 3.5).toFixed(2)}rem, 0)`;
      title.style.visibility = gone === 1 ? "hidden" : "visible";

      for (const one of [eye, hand]) {
        one.x = follow(one.x, one.toX, one === eye ? 3.2 : 7, dt);
        one.y = follow(one.y, one.toY, one === eye ? 3.2 : 7, dt);
      }
      hand.strength = quiet ? 0 : follow(hand.strength, hand.on, 5, dt);
      const swaying = Math.abs(eye.x - eye.toX) + Math.abs(eye.y - eye.toY) + Math.abs(hand.x - hand.toX) + Math.abs(hand.y - hand.toY) + Math.abs(hand.strength - hand.on) > 0.003;

      const room = light.current;
      const ready = Boolean(room?.has(index));
      if (index !== shown) {
        shown = index;
        arrived = 0;
      }
      if (room && !jumping()) room.want(index);
      arrived = ready ? (quiet || !dt ? 1 : Math.min(1, arrived + dt / 0.9)) : 0;
      const on = quiet ? Number(time > 0.45) : smooth(span(time, WAKES, AWAKE)) * smooth(arrived);
      if (ready) {
        // Between two rooms the power is out for a moment.
        const dusk = (index ? span(time, 0, 0.075) : 1) * (last ? 1 : 1 - span(time, 0.95, 0.998));
        room!.draw({ index, light: on, fade: quiet ? 1 : dusk * smooth(Math.min(1, arrived * 2.4)), push: quiet ? 0.97 : mix(0.97, 0.915, time), eye, hand });
      }
      canvas.current!.dataset.ready = String(ready);

      fills.forEach((fill, i) => {
        fill.style.transform = `scaleX(${(i < index ? 1 : i > index ? 0 : span(time, 0, 0.96)).toFixed(4)})`;
      });
      if (!jumping()) {
        const next = { index: at < -0.06 ? -1 : index, told: on > TOLD || (!room && time > (WAKES + AWAKE) / 2) };
        setNow((old) => (old.index === next.index && old.told === next.told ? old : next));
      }
      return swaying || (ready && arrived < 1);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches) return;
      const { left, top, width, height } = canvas.current!.getBoundingClientRect();
      if (event.clientY > top + height) return onLeave();
      [hand.toX, hand.toY] = [(event.clientX - left) / width, (event.clientY - top) / height];
      // The first touch of the lamp lights up where the mouse is, instead of flying in.
      if (hand.strength < 0.05) [hand.x, hand.y] = [hand.toX, hand.toY];
      [eye.toX, eye.toY, hand.on] = [hand.toX * 2 - 1, hand.toY * 2 - 1, 1];
      setWarmed(true);
      scrub.current?.refresh();
    };
    const onLeave = () => {
      [eye.toX, eye.toY, hand.on] = [0, 0, 0];
      scrub.current?.refresh();
    };
    const current = createScrub(box, draw, {
      measure: () => {
        screen = held.offsetHeight;
        light.current?.resize();
      },
    });
    scrub.current = current;
    held.addEventListener("pointermove", onMove, { passive: true });
    held.addEventListener("pointerleave", onLeave);
    addEventListener("jumpend", current.refresh);
    return () => {
      current.destroy();
      scrub.current = null;
      held.removeEventListener("pointermove", onMove);
      held.removeEventListener("pointerleave", onLeave);
      removeEventListener("jumpend", current.refresh);
    };
  }, []);

  const choose = useCallback((index: number, time = LANDS) => {
    jumpTo(() => track.current!.getBoundingClientRect().top + scrollY + (INTRO + (index + time) * EACH) * pin.current!.offsetHeight);
  }, []);

  const flat = !supported;
  return (
    <section id="servicii" ref={track} data-held className={styles.track} style={{ "--intro": INTRO, "--each": EACH, "--rooms": rooms.length } as CSSProperties} aria-label="Reparăm">
      <div ref={pin} className={styles.pin} data-told={now.told} data-intro={now.index < 0}>
        <div className={styles.rooms} aria-hidden="true">
          {rooms.map(({ id, stins, salvat, focus, blur }, i) => (flat || i === Math.max(0, now.index)) && (
            <div key={id} data-on={i === Math.max(0, now.index)}>
              <Image src={stins.large} alt="" fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" placeholder="blur" blurDataURL={blur} style={{ objectPosition: `${Math.min(100, (focus.x * 2 - 0.5) * 100)}% ${focus.y * 100}%` }} />
              {flat && <Image data-lit src={salvat.large} alt="" fill sizes="(max-aspect-ratio: 16/9) 178vh, 100vw" style={{ objectPosition: `${Math.min(100, (focus.x * 2 - 0.5) * 100)}% ${focus.y * 100}%` }} />}
            </div>
          ))}
          <canvas key={life} ref={canvas} className={styles.canvas} />
        </div>
        <div className={styles.shade} />

        <h2 data-title className={styles.title}>
          <span className="hidden">Reparăm. </span>
          {promise.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </h2>

        <div className={styles.stories}>
          {devices.map(({ id, name, before, after, sight, repairs }, i) => (
            <article key={id} data-on={i === now.index}>
              <h3>{name}</h3>
              <p className="hidden">{sight}</p>
              <p className={styles.before}>{before}</p>
              <p className={styles.after}>{after}</p>
              <p className={styles.repairs}>{repairs}</p>
            </article>
          ))}
        </div>

        {now.index >= 0 && (
          <button type="button" className={styles.state} onClick={() => choose(now.index, now.told ? 0.15 : LANDS)}>
            <i aria-hidden="true" />
            {now.told ? "Vezi înainte" : "Vezi după reparație"}
            <span aria-hidden="true">↔</span>
          </button>
        )}

        {supported && (
          <p className={`mono ${styles.hint}`} data-hidden={warmed && now.index >= 0} aria-hidden="true">
            Mișcă mouse-ul ca să luminezi
          </p>
        )}

        <ul className={styles.names} aria-label="Ce reparăm">
          {devices.map(({ id, name, tiny }, i) => (
            <li key={id}>
              <button type="button" aria-current={i === now.index ? "step" : undefined} onClick={() => choose(i)}>
                <span className={styles.full}>{name}</span>
                <span className={styles.tiny} aria-hidden="true">
                  {tiny ?? name}
                </span>
                <i>
                  <b data-fill />
                </i>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

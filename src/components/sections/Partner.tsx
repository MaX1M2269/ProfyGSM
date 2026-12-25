"use client";

import { type PointerEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { paymentPartner } from "@/content/services";
import { createScrub, span } from "@/lib/scrub";
import { useDrag } from "@/three/useDrag";
import { usePresence } from "@/three/usePresence";
import { useWake } from "@/three/wake";
import { Panel } from "./partner/Panel";
import { type Probe, type Stand, Turntable } from "./partner/Turntable";
import styles from "./Partner.module.css";

const everyMoment = (change: () => void) => {
  const timer = setInterval(change, 5000);
  return () => clearInterval(timer);
};
/** The shop's own time, whatever the visitor's zone. */
const time = () => new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format();

/** A press may wander this far and last this long before it is a drag. */
const PRESS = { reach: 7, time: 600 };

/**
 * The payment terminal, between its six services and what there is to know about the chosen one. The page
 * turns it to its front as it comes in, and a hand turns it all the way round. Its display is live: a press on
 * it is looked up there and chooses the same service as the button beside it, which is what the keyboard and
 * screen readers use.
 *
 * It is a set of photographs of a model, not the model: see partner/Turntable.tsx. Only the hero runs in 3D.
 */
export function Partner() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { mounted, running } = usePresence(track);
  const wake = useWake();
  const [spin, drag] = useDrag(wake);
  const [at, setAt] = useState(0);
  const clock = useSyncExternalStore(everyMoment, time, () => "--:--");
  const stand = useRef<Stand>({ come: 0, still: false, home: 0 });
  const probe = useRef<Probe>(null);
  const press = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  const onProbe = useCallback((next: Probe) => {
    probe.current = next;
  }, []);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let screen = 1;
    let run = 1;
    return createScrub(
      track.current!,
      (px) => {
        stand.current.still = still.matches;
        stand.current.come = span(px, screen * -0.62, run * 0.94);
        wake.ask();
      },
      {
        measure: () => {
          const pin = track.current!.firstElementChild as HTMLElement;
          screen = Math.min(innerHeight, pin.offsetHeight);
          run = Math.max(1, track.current!.offsetHeight - pin.offsetHeight);
        },
      },
    ).destroy;
  }, [wake]);

  /** The key under the pointer or the focus gets a line round it. Written past React: it follows every move. */
  const mark = (index: number) => {
    const display = stage.current!;
    if (display.dataset.mark === String(index)) return;
    display.dataset.mark = String(index);
    display.querySelectorAll<HTMLElement>("[data-tile]").forEach((tile, i) => tile.toggleAttribute("data-marked", i === index));
  };
  const choose = (index: number) => {
    // Whatever is chosen is meant to be seen, however the terminal was turned.
    stand.current.home += 1;
    setAt(index);
    wake.ask();
  };
  const onPress = (event: PointerEvent) => {
    const { key, on } = probe.current?.(event.clientX, event.clientY, event.pointerType === "mouse") ?? { key: -1, on: false };
    if (key >= 0) return choose(key);
    // Beside the display, a press brings a turned terminal back to its front.
    if (!on) stand.current.home += 1;
    wake.ask();
  };

  const hands = drag as Record<string, (event: PointerEvent<HTMLElement>) => void>;
  return (
    <section id="startpay" ref={track} className={styles.partner} aria-label={paymentPartner.label}>
      <div className={styles.pin}>
        <div className={`wrap intro ${styles.words}`}>
          <h2>{paymentPartner.label}</h2>
          <p>{paymentPartner.intro}</p>
        </div>
        <div
          ref={stage}
          className={styles.stage}
          role="group"
          tabIndex={0}
          aria-label={`Terminalul ${paymentPartner.name}. Se rotește cu săgețile stânga și dreapta.`}
          {...hands}
          onPointerDown={(event) => {
            if (event.isPrimary && !event.button) press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
            hands.onPointerDown!(event);
          }}
          onPointerMove={(event) => {
            hands.onPointerMove!(event);
            if (event.pointerType !== "mouse" || spin.current.held) return;
            const { key } = probe.current?.(event.clientX, event.clientY, true) ?? { key: -1 };
            mark(key);
            stage.current!.dataset.hot = String(key >= 0);
          }}
          onPointerUp={(event) => {
            hands.onPointerUp!(event);
            const from = press.current;
            press.current = null;
            if (from?.id !== event.pointerId || performance.now() - from.time > PRESS.time) return;
            if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < PRESS.reach) onPress(event);
          }}
          onPointerLeave={() => mark(-1)}
        >
          <Turntable at={at} clock={clock} stand={stand} spin={spin} wake={wake} mounted={mounted} running={running} onProbe={onProbe} />
        </div>
        <Panel at={at} onChoose={choose} onSpot={(index) => mark(index ?? -1)} />
      </div>
    </section>
  );
}

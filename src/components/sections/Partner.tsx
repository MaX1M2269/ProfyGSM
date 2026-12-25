"use client";

import dynamic from "next/dynamic";
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { paymentPartner } from "@/content/services";
import { createScrub, span } from "@/lib/scrub";
import type { KioskState, Probe } from "@/three/scenes/Kiosk";
import { type Spot, tiles } from "@/three/terminalLayout";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import { Flat, Panel } from "./partner/Panel";
import styles from "./Partner.module.css";

const Scene = dynamic(() => import("@/three/scenes/Kiosk"), { ssr: false });

const everyMoment = (change: () => void) => {
  const timer = setInterval(change, 5000);
  return () => clearInterval(timer);
};
/** The shop's own time, whatever the visitor's zone. */
const time = () => new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format();

/** A press may wander this far and last this long before it is a drag. */
const PRESS = { reach: 7, time: 600 };
/** If the 3D terminal is not there after this long, a flat one stands in its place until it is. */
const LATE = 2200;

const within = ({ x, y }: { x: number; y: number }, spot: Spot) => x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h;
/** A fingertip covers a whole key: wherever on the display it lands, it means the nearest one. */
const nearest = ({ x, y }: { x: number; y: number }) => {
  const away = tiles.map((spot) => Math.hypot(Math.max(spot.x - x, 0, x - spot.x - spot.w), Math.max(spot.y - y, 0, y - spot.y - spot.h)));
  return away.indexOf(Math.min(...away));
};

/**
 * The payment terminal, between its six services and what there is to know about the chosen one. The page
 * brings it in from the side and up close; a hand turns it all the way round, and then the whole of it is
 * in view. Its display is live: a press on it is looked up there and chooses the same service as the
 * button beside it, which is what the keyboard and screen readers use.
 */
export function Partner() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { show, supported, running, life, onLost } = useStage(track);
  const wake = useWake();
  const [spin, drag] = useDrag(wake);
  const [ready, setReady] = useState(false);
  const [late, setLate] = useState(false);
  const [at, setAt] = useState(0);
  const clock = useSyncExternalStore(everyMoment, time, () => "--:--");
  const state = useRef<KioskState>({ come: 0, still: false, home: 0, spot: null, touch: { x: 0, y: 0, id: 0 } });
  const probe = useRef<Probe | null>(null);
  const press = useRef<{ id: number; x: number; y: number; time: number } | null>(null);

  const onReady = useCallback(() => setReady(true), []);
  const onProbe = useCallback((next: Probe | null) => {
    probe.current = next;
  }, []);
  useEffect(() => {
    if (!show) return () => {};
    return () => setReady(false);
  }, [show]);
  // A slow line, or a canvas the browser took back: the place in the middle is never empty for long.
  useEffect(() => {
    if (!show || ready) return;
    const timer = setTimeout(() => setLate(true), LATE);
    return () => clearTimeout(timer);
  }, [ready, show]);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let screen = 1;
    let run = 1;
    return createScrub(
      track.current!,
      (px) => {
        state.current.still = still.matches;
        state.current.come = span(px, screen * -0.62, run * 0.94);
        wake.ask();
      },
      {
        measure: () => {
          const pin = track.current!.firstElementChild as HTMLElement;
          screen = pin.offsetHeight;
          run = Math.max(1, track.current!.offsetHeight - screen);
        },
      },
    ).destroy;
  }, [wake]);

  const light = (spot: Spot | null) => {
    if (state.current.spot === spot) return;
    state.current.spot = spot;
    wake.ask();
  };
  const choose = (index: number, place?: { x: number; y: number }) => {
    const spot = tiles[index]!;
    const { x, y } = place ?? { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
    state.current.touch = { x, y, id: state.current.touch.id + 1 };
    // Whatever is chosen is meant to be seen, however the terminal was turned.
    state.current.home += 1;
    setAt(index);
    wake.ask();
  };
  const find = (event: PointerEvent) => {
    const place = probe.current?.(event.clientX, event.clientY) ?? null;
    if (!place) return { place, key: -1 };
    return { place, key: event.pointerType === "mouse" ? tiles.findIndex((spot) => within(place, spot)) : nearest(place) };
  };
  const onPress = (event: PointerEvent) => {
    const { place, key } = find(event);
    if (place && key >= 0) return choose(key, place);
    // Beside the screen, a press brings a turned terminal back to its front.
    if (!place) state.current.home += 1;
    wake.ask();
  };

  const words = useMemo(() => ({ clock, at }), [clock, at]);
  const hands = drag as Record<string, (event: PointerEvent<HTMLElement>) => void>;
  return (
    <section id="startpay" ref={track} className={styles.partner} data-flat={!supported} aria-label={paymentPartner.label}>
      <div className={styles.pin}>
        <div className={`wrap intro ${styles.words}`}>
          <h2>{paymentPartner.label}</h2>
          <p>{paymentPartner.intro}</p>
        </div>
        {supported ? (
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
              const { key } = find(event);
              light(key < 0 ? null : tiles[key]!);
              stage.current!.dataset.hot = String(key >= 0);
            }}
            onPointerUp={(event) => {
              hands.onPointerUp!(event);
              const from = press.current;
              press.current = null;
              if (from?.id !== event.pointerId || performance.now() - from.time > PRESS.time) return;
              if (Math.hypot(event.clientX - from.x, event.clientY - from.y) < PRESS.reach) onPress(event);
            }}
            onPointerLeave={() => light(null)}
          >
            {late && (
              <div className={styles.standIn} data-gone={ready}>
                <Flat at={at} clock={clock} onChoose={choose} />
              </div>
            )}
            <div className={styles.canvas} data-ready={ready}>
              {show && (
                <Scene key={life} state={state} words={words} spin={spin} onProbe={onProbe} onReady={onReady} wake={wake} running={running} onLost={onLost} />
              )}
            </div>
          </div>
        ) : null}
        <Panel
          at={at}
          clock={clock}
          interactive={supported}
          onChoose={choose}
          onSpot={(index) => light(index === null ? null : tiles[index]!)}
        />
      </div>
    </section>
  );
}

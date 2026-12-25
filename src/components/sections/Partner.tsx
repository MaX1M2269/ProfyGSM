"use client";

import dynamic from "next/dynamic";
import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { paymentPartner } from "@/content/services";
import { createScrub, span } from "@/lib/scrub";
import type { KioskState, Probe } from "@/three/scenes/Kiosk";
import { backSpot, showSpot, type Spot, tiles } from "@/three/terminalLayout";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import { type Page, Panel } from "./partner/Panel";
import styles from "./Partner.module.css";

const Scene = dynamic(() => import("@/three/scenes/Kiosk"), { ssr: false });

const everyMoment = (change: () => void) => {
  const timer = setInterval(change, 5000);
  return () => clearInterval(timer);
};
/** The shop's own time, whatever the visitor's zone. */
const time = () => new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" }).format();

/** How long each step of the demonstration is shown, in milliseconds. The last one is the paper coming out. */
const PACE = [1700, 2300, 2100];
/** A press may wander this far and last this long before it is a drag. */
const PRESS = { reach: 7, time: 600 };

const within = ({ x, y }: { x: number; y: number }, spot: Spot) => x >= spot.x && x <= spot.x + spot.w && y >= spot.y && y <= spot.y + spot.h;

/**
 * The payment terminal, standing in the room. The page brings it in from the side and up close;
 * a hand turns it all the way round, and then the whole of it is in view. Its screen is live: a
 * press on it is looked up on the display itself, and the same six services are there as ordinary
 * buttons for the keyboard and for screen readers. "Arată-mi cum merge" walks through one of them
 * on the real slots and prints a paper that says it is not a receipt.
 */
export function Partner() {
  const track = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const keys = useRef<HTMLDivElement>(null);
  const { show, supported, running, life, onLost } = useStage(track);
  const wake = useWake();
  const [touched, setTouched] = useState(false);
  const [spin, drag] = useDrag(wake, useCallback(() => setTouched(true), []));
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState<Page>({ open: false, at: 0, step: 0 });
  const clock = useSyncExternalStore(everyMoment, time, () => "--:--");
  const state = useRef<KioskState>({ come: 0, still: false, open: false, step: 0, home: 0, spot: null, touch: { x: 0, y: 0, id: 0 } });
  const probe = useRef<Probe | null>(null);
  const press = useRef<{ id: number; x: number; y: number; time: number } | null>(null);
  /** A key was used last, so the focus has to follow what it did. */
  const byKey = useRef(false);

  const onReady = useCallback(() => setReady(true), []);
  const onProbe = useCallback((next: Probe | null) => {
    probe.current = next;
  }, []);
  useEffect(() => {
    if (!show) return () => {};
    return () => setReady(false);
  }, [show]);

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

  useEffect(() => {
    Object.assign(state.current, { open: page.open, step: page.step });
    wake.ask();
  }, [page, wake]);

  // The demonstration goes on by itself, one step after the other.
  useEffect(() => {
    if (!page.open || page.step < 1 || page.step > 3) return;
    const timer = setTimeout(() => setPage((now) => ({ ...now, step: now.step + 1 })), PACE[page.step - 1]);
    return () => clearTimeout(timer);
  }, [page.open, page.step]);

  // Focus follows the screen: into the page that opens, and back to the tile it came from.
  const { open: opened, at } = page;
  useEffect(() => {
    if (!byKey.current) return;
    byKey.current = false;
    const goal = opened ? keys.current?.querySelector<HTMLElement>("[data-back]") : keys.current?.querySelectorAll<HTMLElement>("[data-tile]")[at];
    goal?.focus({ preventScroll: true });
  }, [at, opened]);

  const light = (spot: Spot | null) => {
    if (state.current.spot === spot) return;
    state.current.spot = spot;
    wake.ask();
  };
  const mark = (spot: Spot, x = spot.x + spot.w / 2, y = spot.y + spot.h / 2) => {
    state.current.touch = { x, y, id: state.current.touch.id + 1 };
    // Whatever is pressed is meant to be read.
    state.current.home += 1;
  };
  const open = (index: number) => {
    light(null);
    mark(tiles[index]!);
    setPage({ open: true, at: index, step: 0 });
  };
  const close = () => {
    light(null);
    mark(backSpot);
    setPage((now) => ({ ...now, open: false, step: 0 }));
  };
  const demonstrate = () => {
    mark(showSpot);
    setPage((now) => (now.step > 0 && now.step < 4 ? now : { ...now, open: true, step: 1 }));
  };

  const spots = page.open ? [backSpot, showSpot] : tiles;
  const find = (event: PointerEvent) => {
    const place = probe.current?.(event.clientX, event.clientY) ?? null;
    return { place, key: place ? spots.findIndex((spot) => within(place, spot)) : -1 };
  };
  const onPress = (event: PointerEvent) => {
    const { place, key } = find(event);
    setTouched(true);
    // Beside the screen, a press brings a turned terminal back to its front.
    if (!place) state.current.home += 1;
    if (!place || key < 0) return wake.ask();
    light(null);
    if (!page.open) open(key);
    else if (key === 0) close();
    else demonstrate();
    state.current.touch = { ...place, id: state.current.touch.id };
  };

  const words = useMemo(() => ({ clock, at: page.at, step: page.step }), [clock, page.at, page.step]);
  const hands = drag as Record<string, (event: PointerEvent<HTMLElement>) => void>;
  return (
    <section id="qiwi" ref={track} data-held={supported ? "" : undefined} className={styles.partner} data-flat={!supported} aria-label={paymentPartner.label}>
      <div className={styles.pin} data-open={page.open}>
        <div className={`wrap intro ${styles.words}`}>
          <h2>{paymentPartner.label}</h2>
          <p>{paymentPartner.intro}</p>
          {supported && (
            <p className={`mono ${styles.hint}`} data-hidden={ready && touched} aria-hidden="true">
              {ready ? "Trage ca să rotești, atinge ecranul" : "Se încarcă terminalul"}
            </p>
          )}
        </div>
        {supported ? (
          <div
            ref={stage}
            className={styles.stage}
            role="group"
            tabIndex={0}
            aria-label={`Terminalul ${paymentPartner.name}, model 3D. Se rotește cu săgețile stânga și dreapta.`}
            {...hands}
            onPointerDown={(event) => {
              if (event.isPrimary && !event.button) press.current = { id: event.pointerId, x: event.clientX, y: event.clientY, time: performance.now() };
              hands.onPointerDown!(event);
            }}
            onPointerMove={(event) => {
              hands.onPointerMove!(event);
              if (event.pointerType !== "mouse" || spin.current.held) return;
              const { key } = find(event);
              light(key < 0 ? null : spots[key]!);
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
            <div className={styles.canvas} data-ready={ready}>
              {show && (
                <Scene key={life} state={state} words={words} spin={spin} onProbe={onProbe} onReady={onReady} wake={wake} running={running} onLost={onLost} />
              )}
            </div>
          </div>
        ) : null}
        <Panel
          box={keys}
          page={page}
          clock={clock}
          interactive={supported}
          onOpen={(index) => {
            byKey.current = !supported;
            open(index);
          }}
          onClose={() => {
            byKey.current = true;
            close();
          }}
          onShow={demonstrate}
          onSpot={(key) => {
            // A key that has the focus must be in sight, however the terminal was turned.
            if (key !== null) state.current.home += 1;
            light(key === null ? null : spots[key] ?? null);
          }}
        />
      </div>
    </section>
  );
}

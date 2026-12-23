"use client";

import dynamic from "next/dynamic";
import { type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { DeviceDrawing } from "@/components/graphics/DeviceDrawing";
import { clamp } from "@/lib/spring";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import styles from "./RepairStatus.module.css";

const Scene = dynamic(() => import("@/three/scenes/RepairStatus"), { ssr: false });

/** The three states the shop's own app reports, and how much of the phone is finished in each. */
const states = [
  { name: "În lucru", at: 0.24, text: "Tehnicianul lucrează la el." },
  { name: "Piesa a ajuns", at: 0.6, text: "Piesa comandată e în atelier." },
  { name: "Reparat", at: 1, text: "Vii și îl ridici." },
] as const;
/** The short tour that plays once, the first time the section is seen. */
const HOLD = 2200;

const closest = (value: number) =>
  states.reduce((best, { at }, i) => (Math.abs(at - value) < Math.abs(states[best]!.at - value) ? i : best), 0);

export function RepairStatus() {
  const box = useRef<HTMLDivElement>(null);
  const { show, supported, running, life, onLost } = useStage(box);
  const wake = useWake();
  const [spin, drag] = useDrag(wake);
  const [index, setIndex] = useState(0);
  const progress = useRef(0);
  const grip = useRef<HTMLButtonElement>(null);
  const held = useRef<{ y: number; from: number } | null>(null);
  const tour = useRef<"waiting" | "playing" | "over">("waiting");

  const set = useCallback(
    (at: number) => {
      setIndex(at);
      progress.current = states[at]!.at;
      wake.ask();
    },
    [wake],
  );
  const onRing = useCallback((x: number, y: number) => {
    if (grip.current) grip.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  }, []);
  const choose = (at: number) => {
    tour.current = "over";
    set(clamp(at, 0, states.length - 1));
  };

  useEffect(() => {
    if (!running || !show || tour.current !== "waiting") return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let step = 0;
    const next = () => {
      if (tour.current === "over") return clearInterval(timer);
      tour.current = "playing";
      set(step);
      step++;
      if (step === states.length || still) {
        tour.current = "over";
        clearInterval(timer);
      }
    };
    const timer = setInterval(next, HOLD);
    const first = setTimeout(next, 500);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
      if (tour.current === "playing") tour.current = "over";
    };
  }, [running, set, show]);

  const onGripDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { y: event.clientY, from: progress.current };
    tour.current = "over";
  };
  const onGripMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!held.current) return;
    event.stopPropagation();
    // The phone fills about 74% of the stage's height.
    const height = box.current!.clientHeight * 0.74;
    progress.current = clamp(held.current.from - (event.clientY - held.current.y) / height, 0.02, 1);
    setIndex(closest(progress.current));
    wake.ask();
  };
  const onGripUp = (event: PointerEvent<HTMLButtonElement>) => {
    if (!held.current) return;
    event.stopPropagation();
    held.current = null;
    set(closest(progress.current));
  };

  return (
    <div className={styles.status}>
      <div
        ref={box}
        className={styles.stage}
        role="group"
        tabIndex={0}
        aria-label="Model 3D al unui telefon în reparație. Se rotește cu săgețile stânga și dreapta."
        {...drag}
      >
        {show && (
          <Scene
            key={life}
            progress={progress}
            spin={spin}
            onRing={onRing}
            wake={wake}
            running={running}
            onLost={onLost}
          />
        )}
        {supported ? (
          <button
            ref={grip}
            type="button"
            className={styles.grip}
            data-ready={show}
            tabIndex={-1}
            aria-hidden="true"
            onPointerDown={onGripDown}
            onPointerMove={onGripMove}
            onPointerUp={onGripUp}
            onPointerCancel={onGripUp}
          >
            <svg viewBox="0 0 24 24">
              <path d="m7 9.5 5-5 5 5M7 14.5l5 5 5-5" />
            </svg>
          </button>
        ) : (
          <DeviceDrawing id="smartphone" className={styles.drawing} />
        )}
      </div>

      <ol className={styles.states}>
        {states.map(({ name, text }, i) => (
          <li key={name} data-reached={i <= index}>
            <button type="button" aria-pressed={i === index} onClick={() => choose(i)}>
              <span>{name}</span>
              <small>{text}</small>
            </button>
          </li>
        ))}
      </ol>
      <p className={styles.note}>Ilustrație, nu un status real.</p>
    </div>
  );
}

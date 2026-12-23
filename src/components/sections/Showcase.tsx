"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { DeviceDrawing } from "@/components/graphics/DeviceDrawing";
import { devices } from "@/content/services";
import { jumpTo } from "@/lib/jump";
import { clamp } from "@/lib/spring";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import styles from "./Showcase.module.css";

const Scene = dynamic(() => import("@/three/scenes/Showcase"), { ssr: false });

/**
 * Six devices on a turntable. The section stays pinned while the page moves
 * through them. The scroll position is the only state: choosing a name just
 * scrolls to its place, so names, text and model can never disagree.
 */
export function Showcase() {
  const track = useRef<HTMLDivElement>(null);
  const { show, supported, running, life, onLost } = useStage(track);
  const wake = useWake();
  const [spin, drag] = useDrag(wake);
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    const read = () => {
      if ("jumping" in document.documentElement.dataset) return;
      const box = track.current!.getBoundingClientRect();
      const progress = clamp(-box.top / (box.height - innerHeight), 0, 0.9999);
      setIndex(Math.floor(progress * devices.length));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    addEventListener("jumpend", read);
    return () => {
      removeEventListener("scroll", read);
      removeEventListener("jumpend", read);
    };
  }, []);

  const choose = (at: number) => {
    setIndex(at);
    jumpTo(() => {
      const box = track.current!.getBoundingClientRect();
      return box.top + scrollY + ((at + 0.5) / devices.length) * (box.height - innerHeight);
    });
  };

  const device = devices[index]!;
  return (
    <div ref={track} className={styles.track}>
      <div className={styles.pin}>
        <h2 className={styles.title}>Nu doar telefoane.</h2>

        <div
          className={styles.stage}
          role="group"
          tabIndex={0}
          aria-label={`Model 3D: ${device.name}. Se rotește cu săgețile stânga și dreapta.`}
          onKeyDownCapture={() => setTouched(true)}
          onPointerDownCapture={() => setTouched(true)}
          {...drag}
        >
          {show && <Scene key={life} index={index} spin={spin} wake={wake} running={running} onLost={onLost} />}
          {!supported && <DeviceDrawing id={device.id} className={styles.drawing} />}
          {supported && (
            <p className={styles.hint} data-hidden={touched} aria-hidden="true">
              Trage ca să rotești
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
          {devices.map(({ id, name }, i) => (
            <li key={id}>
              <button type="button" aria-pressed={i === index} onClick={() => choose(i)}>
                {name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

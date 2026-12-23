"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { paymentPartner, paymentServices } from "@/content/services";
import { useDrag } from "@/three/useDrag";
import { useStage } from "@/three/useStage";
import { useWake } from "@/three/wake";
import styles from "./Partner.module.css";

const Scene = dynamic(() => import("@/three/scenes/Terminal"), { ssr: false });
const services = paymentServices.filter((service) => service.enabled);
const two = (value: number) => String(value).padStart(2, "0");

/** The shop's payment terminal, with its services on both sides. Choosing one lights it on the display. */
export function Partner() {
  const box = useRef<HTMLDivElement>(null);
  const { show, running, life, onLost } = useStage(box);
  const wake = useWake();
  const [spin, drag] = useDrag(wake);
  const [chosen, setChosen] = useState(0);
  const { name, detail } = services[chosen]!;

  return (
    <section id="qiwi" className="chapter" aria-label={paymentPartner.label}>
      <div className="wrap intro">
        <h2>{paymentPartner.label}</h2>
        <p>{paymentPartner.intro}</p>
      </div>
      <div className={`wrap ${styles.layout}`}>
        <div
          ref={box}
          className={styles.stage}
          role="group"
          tabIndex={0}
          aria-label="Model 3D al terminalului de plată. Se rotește cu săgețile stânga și dreapta."
          {...drag}
        >
          {show && (
            <Scene key={life} services={services} chosen={chosen} spin={spin} wake={wake} running={running} onLost={onLost} />
          )}
        </div>
        <ul className={styles.services}>
          {services.map((service, i) => (
            <li key={service.name}>
              <button
                type="button"
                aria-pressed={i === chosen}
                onClick={() => setChosen(i)}
                onPointerEnter={(event) => event.pointerType === "mouse" && setChosen(i)}
              >
                <span>{service.name}</span>
                <small>{service.detail}</small>
              </button>
            </li>
          ))}
        </ul>
        <p className={`mono ${styles.readout}`} aria-live="polite">
          <span>
            {two(chosen + 1)}/{two(services.length)}
          </span>
          <span key={chosen}>
            {name}: {detail}
          </span>
        </p>
      </div>
    </section>
  );
}

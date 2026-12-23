"use client";

import Image from "next/image";
import { useState } from "react";
import poster from "@/assets/shop/terminal-poster.webp";
import terminal from "@/assets/shop/terminal.webp";
import { paymentPartner, paymentServices } from "@/content/services";
import { useEntrance } from "@/hooks/useEntrance";
import { useInView } from "@/hooks/useInView";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import styles from "./Partner.module.css";

const services = paymentServices.filter((service) => service.enabled);

/** The terminal behind glass, and the receipt it prints once when you reach it. */
export function Kiosk() {
  const [windowRef, inView] = useInView<HTMLButtonElement>(0.2);
  const [receiptRef, phase] = useEntrance<HTMLDivElement>(0.5);
  const reduced = useReducedMotion();
  const [stopped, setStopped] = useState(false);
  const turning = inView && !reduced && !stopped;

  return (
    <div className={styles.kiosk}>
      <div className={styles.body}>
        <button
          ref={windowRef}
          type="button"
          className={styles.window}
          aria-label={stopped ? "Pornește rotirea terminalului" : "Oprește rotirea terminalului"}
          onClick={() => setStopped(!stopped)}
        >
          {/* Native size: the source is 178x320 and would blur if enlarged. */}
          <Image src={turning ? terminal : poster} alt="Terminalul de plată din magazin" unoptimized />
        </button>
        <span className={styles.slot} />
      </div>
      <div ref={receiptRef} className={styles.printer} data-phase={phase}>
        <div className={styles.receipt}>
          <p className={styles.receiptHead}>{paymentPartner.receiptName}</p>
          <ul>
            {services.map(({ name, detail }) => (
              <li key={name}>
                <span className={styles.service}>{name}</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createScrub, span } from "@/lib/scrub";
import styles from "./Contact.module.css";

/** How much of the page's own movement the content holds back while it is uncovered: 1 would be a page that lies perfectly still. */
const HOLD = 0.18;

/** The light page above lifts off, and what is under it hardly moves until it lies open. */
export function Curtain({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = inner.current!;
    const box = element.parentElement!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let screen = 1;
    let distance = 1;
    return createScrub(
      box,
      (px) => {
        const covered = still.matches ? 0 : 1 - span(px, -screen, distance - screen);
        element.style.transform = covered ? `translate3d(0, ${(-covered * HOLD * distance).toFixed(1)}px, 0)` : "none";
      },
      {
        measure: () => {
          screen = innerHeight;
          distance = Math.min(screen, box.offsetHeight);
        },
      },
    ).destroy;
  }, []);
  return (
    <div ref={inner} className={styles.inner}>
      {children}
    </div>
  );
}

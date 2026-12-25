"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { elapsed, follow } from "@/lib/spring";
import styles from "./PhoneNumber.module.css";

/**
 * The number, lit by the pointer. Two soft lights follow at different speeds, so
 * the colour shifts while they move apart and settles as they meet.
 *
 * They sit over the digits with `mix-blend-mode: darken`, which keeps the darker of
 * the two colours per channel. Every colour in the lights is lighter than the slate
 * behind, so the page cannot change at all: only the pale digits can.
 * The element is measured once on entry; after that only `transform` changes.
 */
export function PhoneNumber() {
  const link = useRef<HTMLAnchorElement>(null);
  const quick = useRef<HTMLSpanElement>(null);
  const slow = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = link.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lights = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    const [near, far] = lights as [{ x: number; y: number }, { x: number; y: number }];
    let left = 0;
    let top = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    let last = 0;
    let on = false;

    const paint = () => {
      quick.current!.style.transform = `translate3d(${near.x.toFixed(1)}px, ${near.y.toFixed(1)}px, 0)`;
      slow.current!.style.transform = `translate3d(${far.x.toFixed(1)}px, ${far.y.toFixed(1)}px, 0)`;
    };
    const step = (now: number) => {
      const dt = elapsed(now, last);
      last = now;
      near.x = follow(near.x, x, 11, dt);
      near.y = follow(near.y, y, 11, dt);
      far.x = follow(far.x, x, 4.2, dt);
      far.y = follow(far.y, y, 4.2, dt);
      paint();
      const still = Math.abs(far.x - x) + Math.abs(far.y - y) < 0.3;
      frame = still ? 0 : requestAnimationFrame(step);
    };
    const onMove = (event: PointerEvent) => {
      if (!on) return;
      x = event.pageX - left;
      y = event.pageY - top;
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };
    const onEnter = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = element.getBoundingClientRect();
      left = box.left + scrollX;
      top = box.top + scrollY;
      x = event.pageX - left;
      y = event.pageY - top;
      if (!on) {
        // Light up in place instead of flying in from the last visit.
        for (const light of lights) Object.assign(light, { x, y });
        paint();
      }
      on = true;
      element.dataset.lit = "true";
    };
    const onLeave = () => {
      on = false;
      delete element.dataset.lit;
    };
    element.addEventListener("pointerenter", onEnter);
    element.addEventListener("pointermove", onMove);
    element.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("pointerenter", onEnter);
      element.removeEventListener("pointermove", onMove);
      element.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <a ref={link} className={styles.phone} href={site.phone.href}>
      <span data-number>{site.phone.display}</span>
      <span ref={slow} className={`${styles.light} ${styles.slow}`} aria-hidden="true" />
      <span ref={quick} className={`${styles.light} ${styles.quick}`} aria-hidden="true" />
    </a>
  );
}

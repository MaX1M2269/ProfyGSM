"use client";

import { type RefObject, useEffect, useState } from "react";
import { isFrugal, isLean, whenIdle } from "./budget";

/** How long a canvas may stay out of reach before its GPU memory is handed back. */
const KEEP = 8000;
/** How long a phone or tablet may rest on the first screen before the 3D is fetched anyway. */
const PATIENCE = 3000;
const SIGNS = ["touchstart", "pointerdown", "keydown", "wheel", "scroll"] as const;

/**
 * Decides when a canvas exists and when it draws:
 *   mounted  from one screen away, released after 8s beyond two screens
 *   running  only while part of it is on screen
 * Nothing is mounted during the intro, so it never competes for the first frames,
 * nor on the way of a jump across the page, only where it lands.
 *
 * `patient` is for what lies right below the first screen. On a phone or tablet it then waits for
 * the first touch or scroll, or for a quiet moment, so a visit that ends on the first screen never
 * pays for it. With data saving on, or on a very slow line, only the visitor can start it.
 */
export function usePresence(ref: RefObject<Element | null>, patient = false) {
  const [mounted, setMounted] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let near = false;
    let timer = 0;
    let awake = !patient || !isLean() || scrollY > 4;
    let resting = 0;
    let callOff = () => {};
    const settle = () => {
      const { dataset } = document.documentElement;
      if (near && awake && !("jumping" in dataset) && !("intro" in dataset)) setMounted(true);
    };
    const close = new IntersectionObserver(
      ([entry]) => {
        near = Boolean(entry?.isIntersecting);
        settle();
      },
      { rootMargin: "100% 0px" },
    );
    const far = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry?.isIntersecting) timer = window.setTimeout(() => setMounted(false), KEEP);
      },
      { rootMargin: "200% 0px" },
    );
    // One pixel in: a section that only touches the edge of the screen counts as visible otherwise.
    const seen = new IntersectionObserver(([entry]) => setRunning(Boolean(entry?.isIntersecting)), {
      rootMargin: "-1px 0px",
    });
    close.observe(element);
    far.observe(element);
    seen.observe(element);
    const rouse = () => {
      awake = true;
      calm();
      settle();
    };
    // The intro puts the page back to its top, and that scroll is not the visitor's.
    const onSign = (event: Event) => {
      if (event.type !== "scroll" || scrollY > 4) rouse();
    };
    const wait = () => {
      if (awake || isFrugal()) return;
      clearTimeout(resting);
      resting = window.setTimeout(() => {
        callOff = whenIdle(rouse);
      }, PATIENCE);
    };
    const calm = () => {
      clearTimeout(resting);
      callOff();
      for (const sign of SIGNS) removeEventListener(sign, onSign);
      removeEventListener("introend", wait);
    };
    if (!awake) {
      for (const sign of SIGNS) addEventListener(sign, onSign, { passive: true });
      if ("intro" in document.documentElement.dataset) addEventListener("introend", wait);
      else wait();
    }
    addEventListener("jumpend", settle);
    addEventListener("introend", settle);
    return () => {
      calm();
      clearTimeout(timer);
      close.disconnect();
      far.disconnect();
      seen.disconnect();
      removeEventListener("jumpend", settle);
      removeEventListener("introend", settle);
    };
  }, [patient, ref]);

  return { mounted, running };
}

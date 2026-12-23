"use client";

import { type RefObject, useEffect, useState } from "react";

/** How long a canvas may stay out of reach before its GPU memory is handed back. */
const KEEP = 8000;

/**
 * Decides when a canvas exists and when it draws:
 *   mounted  from one screen away, released after 8s beyond two screens
 *   running  only while part of it is on screen
 * Nothing is mounted during the intro, so it never competes for the first frames,
 * nor on the way of a jump across the page, only where it lands.
 */
export function usePresence(ref: RefObject<Element | null>) {
  const [mounted, setMounted] = useState(false);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let near = false;
    let timer = 0;
    const settle = () => {
      const { dataset } = document.documentElement;
      if (near && !("jumping" in dataset) && !("intro" in dataset)) setMounted(true);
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
    addEventListener("jumpend", settle);
    addEventListener("introend", settle);
    return () => {
      clearTimeout(timer);
      close.disconnect();
      far.disconnect();
      seen.disconnect();
      removeEventListener("jumpend", settle);
      removeEventListener("introend", settle);
    };
  }, [ref]);

  return { mounted, running };
}

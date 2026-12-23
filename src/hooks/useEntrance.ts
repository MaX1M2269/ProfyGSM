"use client";

import { useEffect, useRef, useState } from "react";

/**
 * For a one-time entrance. `rest` is the finished look, and what the server
 * sends, so nothing is ever hidden without JavaScript. An element that starts
 * off screen becomes `armed`, then `run` when it scrolls into view.
 */
export function useEntrance<T extends Element>(amount = 0.45) {
  const ref = useRef<T>(null);
  const [phase, setPhase] = useState<"rest" | "armed" | "run">("rest");

  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          if (!first) setPhase("run");
          observer.disconnect();
        } else if (first) {
          setPhase("armed");
        }
        first = false;
      },
      { threshold: amount },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [amount]);

  return [ref, phase] as const;
}

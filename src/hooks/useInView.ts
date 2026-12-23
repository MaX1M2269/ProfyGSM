"use client";

import { useEffect, useRef, useState } from "react";

/** True while at least `amount` of the element is on screen. */
export function useInView<T extends Element>(amount = 0.35) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: amount,
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [amount]);

  return [ref, inView] as const;
}

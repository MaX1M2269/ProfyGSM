"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { createScrub, land, span } from "@/lib/scrub";

/**
 * Draws the streets inside it with the scroll. Each one knows when it starts and for how long;
 * the pin drops once the boulevard has reached it. Without JavaScript, or with less motion
 * preferred, the plan is simply there.
 */
export function Plan({ className, children }: { className: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = box.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const lines = [...root.querySelectorAll<SVGPathElement>("path[data-from]")].map((path) => ({
      path,
      from: Number(path.dataset.from),
      long: Number(path.dataset.for),
      shown: -1,
    }));
    let screen = 1;
    const draw = (px: number) => {
      const at = still.matches ? 1 : span(px, screen * -0.86, screen * -0.16);
      for (const line of lines) {
        const shown = land(span(at, line.from, Math.min(1, line.from + line.long)));
        if (shown === line.shown) continue;
        line.shown = shown;
        const { style } = line.path;
        // A stroke of no length would still leave the dot of its round end.
        style.visibility = shown ? "visible" : "hidden";
        style.strokeDasharray = shown < 1 ? "1 2" : "none";
        style.strokeDashoffset = shown < 1 ? (1 - shown).toFixed(4) : "0";
      }
      const here = String(at > 0.62);
      if (root.dataset.here !== here) root.dataset.here = here;
    };
    return createScrub(root, draw, {
      measure: () => {
        screen = innerHeight;
      },
    }).destroy;
  }, []);

  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}

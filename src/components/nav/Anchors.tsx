"use client";

import { useEffect } from "react";
import { moved } from "@/content/site";
import { jumpToSection } from "@/lib/jump";
import { keepPlace } from "@/lib/keepPlace";

/** One listener sends every "#section" link on the page through lib/jump.ts, and turning a phone keeps its place. */
export function Anchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link) return;
      const id = link.hash.slice(1);
      if (jumpToSection(moved[id] ?? id)) event.preventDefault();
    };
    document.addEventListener("click", onClick);
    const letGo = keepPlace();
    const now = moved[location.hash.slice(1)];
    if (now) history.replaceState(history.state, "", `#${now}`);
    // A shared link: the browser lands before the font arrives, so land again after it.
    if (location.hash) {
      document.fonts.ready.then(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }));
    }
    return () => {
      letGo();
      document.removeEventListener("click", onClick);
    };
  }, []);
  return null;
}

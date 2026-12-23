"use client";

import { useEffect } from "react";
import { jumpToSection } from "@/lib/jump";

/** One listener sends every "#section" link on the page through lib/jump.ts. */
export function Anchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
      if (link && jumpToSection(link.hash.slice(1))) event.preventDefault();
    };
    document.addEventListener("click", onClick);
    // A shared link: the browser lands before the font arrives, so land again after it.
    if (location.hash) {
      document.fonts.ready.then(() => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" }));
    }
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}

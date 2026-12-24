"use client";

import { useEffect, useState } from "react";
import { sections } from "@/content/site";

/** The section crossing the middle of the screen, or the part of it that has a name of its own. */
export function useActiveSection(): string {
  const [active, setActive] = useState("acasa");

  useEffect(() => {
    const crossing = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) crossing[isIntersecting ? "add" : "delete"](target.id);
        // A part comes after what it is part of, so the last one is the closest description.
        const last = sections.findLast(({ id }) => crossing.has(id));
        if (last) setActive(last.id);
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const { id } of sections) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);

  return active;
}

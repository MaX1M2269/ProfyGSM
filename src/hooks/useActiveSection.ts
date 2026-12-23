"use client";

import { useEffect, useState } from "react";
import { sections, type SectionId } from "@/content/site";

/** The section crossing the middle of the screen. */
export function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>("acasa");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id as SectionId);
        }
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

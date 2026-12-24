"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import styles from "./Contact.module.css";

/** Copies the number, and says so. Where the browser does not allow it, the number is selected instead, ready to be copied by hand. */
export function CopyNumber() {
  const [done, setDone] = useState<"copied" | "selected" | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let next: "copied" | "selected" = "copied";
    try {
      await navigator.clipboard.writeText(site.phone.display);
    } catch {
      next = "selected";
      const number = document.querySelector("[data-number]");
      if (number) getSelection()?.selectAllChildren(number);
    }
    setDone(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(null), 2200);
  };

  return (
    <button type="button" className={styles.copy} data-done={done ?? undefined} onClick={copy}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {done === "copied" ? <path d="m5.5 12.7 4.2 4.2L18.6 7.6" /> : <path d="M9 8.5h9.5v11H9zM15 8.5v-4H5.5v11H9" />}
      </svg>
      <span aria-live="polite">{done === "copied" ? "Numărul e copiat" : done === "selected" ? "Numărul e selectat" : "Copiază numărul"}</span>
    </button>
  );
}

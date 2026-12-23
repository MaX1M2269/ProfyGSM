"use client";

import { useEffect, useRef, useState } from "react";
import { sections } from "@/content/site";
import { useActiveSection } from "@/hooks/useActiveSection";
import styles from "./Dial.module.css";

const COUNT = sections.length;

/** Equal arcs on a circle of radius 40, with a gap between them. */
const segment = (index: number) => {
  const point = (degrees: number) => {
    const radians = ((degrees - 90) * Math.PI) / 180;
    return `${(50 + 40 * Math.cos(radians)).toFixed(2)} ${(50 + 40 * Math.sin(radians)).toFixed(2)}`;
  };
  const start = index * (360 / COUNT) + 5;
  return `M${point(start)}A40 40 0 0 1 ${point(start + 360 / COUNT - 10)}`;
};

/** Labels sit on evenly spaced lines and start where the dial's inner arc meets each line. */
const labelPosition = (index: number) => {
  const y = 0.83 - index * 0.155;
  return { "--i": index, "--x": Math.sqrt(0.9 ** 2 - y ** 2).toFixed(3), "--y": y.toFixed(2) } as React.CSSProperties;
};

export function Dial() {
  const active = useActiveSection();
  const activeIndex = sections.findIndex(({ id }) => id === active);
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const leaving = useRef(0);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <nav
      ref={nav}
      className={styles.dial}
      data-open={open}
      aria-label="Secțiuni"
      onPointerEnter={(event) => {
        clearTimeout(leaving.current);
        if (event.pointerType === "mouse") setOpen(true);
      }}
      // A short grace, so clipping the disc's edge on the way to a label does not close it.
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") leaving.current = window.setTimeout(() => setOpen(false), 220);
      }}
      // Only when focus really moves elsewhere. Safari does not focus a clicked link, so
      // an empty relatedTarget would close the dial under the pointer.
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <ul id="dial-list" className={styles.list}>
        {sections.map(({ id, label }, index) => (
          <li key={id} style={labelPosition(index)}>
            <a href={`#${id}`} aria-current={id === active ? "true" : undefined} onClick={() => setOpen(false)}>
              {label}
            </a>
          </li>
        ))}
      </ul>
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls="dial-list"
        // A mouse already opened it on the way in, so its click must not close it again.
        onClick={(event) => setOpen((event.nativeEvent as PointerEvent).pointerType === "mouse" ? true : !open)}
      >
        <span className={styles.current}>
          <span className={styles.hidden}>Navigare, ești la </span>
          {/* The key restarts the short slide each time the section changes. */}
          <span key={active} className={styles.label}>
            {sections[activeIndex]?.label}
          </span>
        </span>
        {/* The ring turns until the current section reaches the mark at the top right. */}
        <svg
          className={styles.ring}
          viewBox="0 0 100 100"
          aria-hidden="true"
          style={{ transform: `rotate(${activeIndex * (-360 / COUNT)}deg)` }}
        >
          {sections.map(({ id }, index) => (
            <path key={id} d={segment(index)} data-active={id === active} />
          ))}
        </svg>
      </button>
    </nav>
  );
}

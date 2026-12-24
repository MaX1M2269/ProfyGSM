"use client";

import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { sections } from "@/content/site";
import { useActiveSection } from "@/hooks/useActiveSection";
import styles from "./Dial.module.css";

const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;
/** Where the page is dark, the dial gets a rim of light, or it would sink into it. */
const DARK = new Set(["servicii", "contact"]);
const numbered = sections.filter(({ within }) => !within).map(({ id }) => id);

/**
 * Cadranul: a ring that fills with the page, and the site's only menu. A mouse opens it by
 * coming near, a finger or a key by pressing it. Arrow keys, Home and End walk through the
 * list; Escape closes it and gives focus back to the ring.
 */
export function Dial() {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const leaving = useRef(0);

  useEffect(() => {
    let frame = 0;
    const paint = () => {
      frame = 0;
      const room = document.documentElement.scrollHeight - innerHeight;
      const share = room > 0 ? Math.min(1, Math.max(0, scrollY / room)) : 0;
      ring.current!.style.strokeDashoffset = (LENGTH * (1 - share)).toFixed(1);
    };
    const ask = () => {
      frame ||= requestAnimationFrame(paint);
    };
    paint();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: globalThis.PointerEvent) => {
      if (!nav.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  const links = () => [...list.current!.querySelectorAll("a")];
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      setOpen(false);
      button.current?.focus();
      return;
    }
    const all = links();
    const at = all.indexOf(document.activeElement as HTMLAnchorElement);
    const current = sections.findIndex(({ id }) => id === active);
    const to = {
      ArrowDown: at < 0 ? current : (at + 1) % all.length,
      ArrowUp: at < 0 ? current : (at - 1 + all.length) % all.length,
      Home: 0,
      End: all.length - 1,
    }[event.key];
    if (to === undefined || (!open && !event.key.startsWith("Arrow"))) return;
    event.preventDefault();
    setOpen(true);
    // The list is hidden until this update is on the page, and hidden links take no focus.
    requestAnimationFrame(() => all[to]?.focus());
  };

  return (
    <nav
      ref={nav}
      className={styles.dial}
      data-open={open}
      data-dark={DARK.has(active)}
      aria-label="Secțiuni"
      onKeyDown={onKeyDown}
      onPointerEnter={(event) => {
        clearTimeout(leaving.current);
        if (event.pointerType === "mouse") setOpen(true);
      }}
      // A short grace, so cutting a corner on the way to a row does not close it.
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") leaving.current = window.setTimeout(() => setOpen(false), 240);
      }}
      // Only when focus really moves elsewhere. Safari does not focus a clicked link, so
      // an empty relatedTarget would close the menu under the pointer.
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <div className={styles.menu}>
        <ul ref={list} id="dial-list">
          {sections.map(({ id, label, within }) => (
            <li key={id}>
              <a href={`#${id}`} data-within={Boolean(within)} aria-current={id === active ? "true" : undefined} onClick={() => setOpen(false)}>
                <span className="mono" aria-hidden="true">
                  {within ? "" : String(numbered.indexOf(id) + 1).padStart(2, "0")}
                </span>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <button
        ref={button}
        data-dial
        type="button"
        className={styles.button}
        aria-expanded={open}
        aria-controls="dial-list"
        aria-label={`Meniu, ești la ${sections.find(({ id }) => id === active)!.label}`}
        // A mouse already opened it on the way in, so its click must not close it again.
        onClick={(event) => setOpen((event.nativeEvent as globalThis.PointerEvent).pointerType === "mouse" ? true : !open)}
      >
        <svg viewBox="0 0 88 88" aria-hidden="true">
          <circle className={styles.rail} cx="44" cy="44" r={RADIUS} />
          <circle ref={ring} className={styles.ring} cx="44" cy="44" r={RADIUS} strokeDasharray={LENGTH} strokeDashoffset={LENGTH} />
          <path className={styles.bar} d="M33 39.5h22" />
          <path className={styles.bar} d="M33 48.5h22" />
        </svg>
      </button>
    </nav>
  );
}

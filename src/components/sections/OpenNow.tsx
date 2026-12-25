"use client";

import { useSyncExternalStore } from "react";
import { openNow } from "@/lib/openNow";
import styles from "./Contact.module.css";

const everyMoment = (change: () => void) => {
  const timer = setInterval(change, 15_000);
  // A tab that has slept says what is true now, not what was.
  document.addEventListener("visibilitychange", change);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", change);
  };
};
/** As one string, so that it only changes when the words do. */
const read = () => {
  const { open, now, next } = openNow();
  return `${open}|${now}|${next}`;
};

/** Whether somebody is at the counter at this moment, by the clock in Iași. Empty until the browser knows: the page is static. */
export function useOpenNow() {
  const [open, now, next] = useSyncExternalStore(everyMoment, read, () => "||").split("|") as [string, string, string];
  return { open: open === "true", now, next };
}

export function OpenNow() {
  const { open, now, next } = useOpenNow();
  return (
    <p className={styles.status} data-open={now ? open : undefined} role="status">
      <i aria-hidden="true" />
      <strong>{now || "Program"}</strong>
      <span>{next || "luni – vineri 09:00 – 18:00"}</span>
    </p>
  );
}

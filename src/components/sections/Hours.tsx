"use client";

import { useSyncExternalStore } from "react";
import { hours } from "@/content/site";
import styles from "./Hours.module.css";

const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const subscribe = () => () => {};
/** The weekday in Iași, whatever the visitor's time zone. */
const todayInIasi = () =>
  names.indexOf(new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Europe/Bucharest" }).format());

export function Hours() {
  // -1 on the server: the page is static, so the day is only known in the browser.
  const today = useSyncExternalStore(subscribe, todayInIasi, () => -1);
  return (
    <dl className={styles.hours}>
      {hours.map(({ label, days, open, close }) => {
        const isToday = (days as readonly number[]).includes(today);
        return (
          <div key={label} data-today={isToday} aria-current={isToday ? "date" : undefined}>
            <dt>{label}</dt>
            <dd>{open ? `${open} – ${close}` : "Închis"}</dd>
          </div>
        );
      })}
    </dl>
  );
}

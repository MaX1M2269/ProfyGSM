"use client";

import { useSyncExternalStore } from "react";
import { hours } from "@/content/site";
import { todayInIasi } from "@/lib/openNow";
import styles from "./Hours.module.css";

const subscribe = () => () => {};
const today_ = () => todayInIasi();

export function Hours() {
  // -1 on the server: the page is static, so the day is only known in the browser.
  const today = useSyncExternalStore(subscribe, today_, () => -1);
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

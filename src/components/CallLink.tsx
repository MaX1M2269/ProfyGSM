import { site } from "@/content/site";
import styles from "./Action.module.css";

export function CallLink() {
  return (
    <a data-call href={site.phone.href} className={`${styles.action} ${styles.navy} ${styles.call}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M3 5a2 2 0 0 1 2-2h2.4a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.55 1.8L8 10.6a15 15 0 0 0 5.4 5.4l1.3-1.35a2 2 0 0 1 1.8-.55l2.8.5a2 2 0 0 1 1.7 2V19a2 2 0 0 1-2 2C10.8 20.4 3.6 13.2 3 5Z" />
      </svg>
      Sună-ne acum <span>{site.phone.display}</span>
    </a>
  );
}

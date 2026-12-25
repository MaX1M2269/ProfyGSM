import { value } from "@/content/value";
import styles from "./Valoare.module.css";

export function Card() {
  return (
    <div className={styles.card}>
      <h3>{value.diagnosis}</h3>
      <strong>{value.price}</strong>
      <svg viewBox="0 0 360 44" aria-hidden="true">
        <path d="M0 22H112L122 16L132 31L143 3L156 41L167 14L175 22H354" />
        <circle cx="354" cy="22" r="5" />
      </svg>
      <p>{value.note}</p>
    </div>
  );
}

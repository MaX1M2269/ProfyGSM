import { devices, value } from "@/content/value";
import { Card } from "./Card";
import { Film } from "./Film";
import styles from "./Valoare.module.css";

export function Valoare() {
  return (
    <section id="servicii" className={styles.value} aria-labelledby="valoare">
      <div className={styles.frame}>
        <Film />
        <div className={styles.words}>
          <h2 id="valoare">{value.title}</h2>
          <p>{value.text}</p>
        </div>
        <Card />
      </div>
      <ul className={styles.scope} aria-label="Ce reparăm">
        {devices.map((name) => <li key={name}>{name}</li>)}
      </ul>
    </section>
  );
}

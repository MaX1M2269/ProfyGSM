import { CallLink } from "@/components/CallLink";
import { devices, value } from "@/content/value";
import { Card } from "./Card";
import { Film } from "./Film";
import styles from "./Valoare.module.css";

/**
 * What a repair is worth. The three clips from the bench fill one large frame, set into the page by an even
 * margin. On them lie a few words and a card of glass with the numbers. This is the only video on the site.
 *
 * It rises over the hero, which is still held under it, so there is no empty page between the two.
 */
export function Valoare() {
  return (
    <section id="servicii" className={styles.value} aria-labelledby="valoare">
      <div className={styles.frame}>
        <Film />
        <div className={styles.over}>
          <div className={styles.words}>
            <h2 id="valoare">{value.title}</h2>
            <p>{value.text}</p>
            <CallLink />
          </div>
          <Card />
        </div>
      </div>
      <ul className={styles.scope} aria-label="Ce reparăm">
        {devices.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </section>
  );
}

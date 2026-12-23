import { Film } from "./Film";
import { Ribbon } from "./Ribbon";
import styles from "./Story.module.css";

/** The shop's story: the bench, on film, and the years that ribbons carry down from it. */
export function Story() {
  return (
    <section id="despre" className={`chapter ${styles.story}`} aria-label="Povestea magazinului">
      <div className="wrap intro">
        <h2>Reparăm în Iași din 1998.</h2>
        <p>Povestea magazinului, de la primul banc de lucru până azi.</p>
      </div>
      <Film />
      <Ribbon />
    </section>
  );
}

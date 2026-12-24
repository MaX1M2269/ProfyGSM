import { story } from "@/content/history";
import { Film } from "./Film";
import { Ribbon } from "./Ribbon";
import styles from "./Story.module.css";

/** The shop's story: its title written over the bench, on film, and the years that ribbons carry down from it. */
export function Story() {
  return (
    <section id="despre" className={`chapter ${styles.story}`} aria-label="Povestea magazinului">
      <Film>
        <h2>{story.title}</h2>
        <p>{story.text}</p>
      </Film>
      <Ribbon />
    </section>
  );
}

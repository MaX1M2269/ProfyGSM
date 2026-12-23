import award2015 from "@/assets/shop/award-2015.jpg";
import award2016 from "@/assets/shop/award-2016.jpg";
import award2017 from "@/assets/shop/award-2017.jpg";
import styles from "./About.module.css";
import { Awards } from "./Awards";
import { Reviews } from "./Reviews";
import { YearRing } from "./YearRing";

export function About() {
  return (
    <section id="despre-noi" className={styles.about} aria-label="Despre noi">
      <div className="wrap intro">
        <h2>Reparăm în Iași din 1998.</h2>
        <p>Rotește inelul și vezi pe unde a trecut magazinul.</p>
      </div>
      <YearRing />
      <div className="wrap">
        <Awards photos={[award2015, award2016, award2017]} />
        <Reviews />
      </div>
    </section>
  );
}

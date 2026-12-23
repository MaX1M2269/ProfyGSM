import Image from "next/image";
import awardDiplomas from "@/assets/shop/award-diplomas.jpg";
import awardTop10k from "@/assets/shop/award-top10k.jpg";
import microscopeBench from "@/assets/shop/microscope-bench.jpg";
import solderingGlove from "@/assets/shop/soldering-glove.jpg";
import technicianDesk from "@/assets/shop/technician-desk.jpg";
import wallSign from "@/assets/shop/wall-sign.jpg";
import { awards, history } from "@/content/history";
import styles from "./About.module.css";

export function About() {
  return (
    <section id="despre-noi" className={styles.about} aria-label="Despre noi">
      <div className={`grid ${styles.story}`}>
        <Image
          className={styles.lead}
          src={microscopeBench}
          alt="Tehnician ProfyGSM lipind o componentă sub microscop"
          sizes="(max-width: 640px) 100vw, 46vw"
        />
        <div className={styles.copy}>
          <h2>Din 1998, tot Emi.</h2>
          <p>
            Emanuel Maxim repară telefoane în Iași din 1998. Magazinul și-a schimbat adresa și numele, omul a rămas același.
          </p>
          <ol className={styles.history}>
            {history.map(({ year, text }) => (
              <li key={year}>
                <span className={styles.year}>{year}</span>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className={`grid ${styles.workshop}`}>
        <p className={styles.promise}>Nu suntem perfecți, dar încercăm să fim cei mai Profy.</p>
        <Image
          className={styles.desk}
          src={technicianDesk}
          alt="Tehnician ProfyGSM lucrând cu penseta la placa unui telefon"
          sizes="(max-width: 640px) 100vw, 40vw"
        />
        <Image
          className={styles.glove}
          src={solderingGlove}
          alt="Mână cu mănușă albă ținând un ciocan de lipit deasupra unei plăci electronice"
          sizes="(max-width: 640px) 56vw, 30vw"
        />
      </div>

      <div className={`grid ${styles.awards}`}>
        <h3>Premiile stau pe perete, la vedere.</h3>
        <div className={styles.strip}>
          <figure className={styles.sign}>
            <Image
              src={wallSign}
              alt="Sigla ProfyGSM din plexiglas galben și albastru, montată pe perete"
              sizes="(max-width: 640px) 76vw, 94vw"
            />
            <figcaption>{awards.sign}</figcaption>
          </figure>
          <figure className={styles.trophy}>
            <Image
              src={awardTop10k}
              alt="Trofeul și diploma Top 10k Business Awards acordate PROFYGSM TEAM SRL"
              sizes="(max-width: 640px) 76vw, 38vw"
            />
            <figcaption>{awards.top10k}</figcaption>
          </figure>
          <figure className={styles.diplomas}>
            <Image
              src={awardDiplomas}
              alt="Două diplome Top Afaceri România înrămate lângă sigla ProfyGSM"
              sizes="(max-width: 640px) 76vw, 38vw"
            />
            <figcaption>{awards.diplomas}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

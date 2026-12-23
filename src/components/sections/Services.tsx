import accessoryWall from "@/assets/shop/accessory-wall.jpg";
import boardTweezers from "@/assets/shop/board-tweezers.jpg";
import microscopeNight from "@/assets/shop/microscope-night.jpg";
import softwareStation from "@/assets/shop/software-station.jpg";
import solderingChip from "@/assets/shop/soldering-chip.jpg";
import unlockBench from "@/assets/shop/unlock-bench.jpg";
import { Frame } from "@/components/Frame";
import { brands, disciplines } from "@/content/services";
import styles from "./Services.module.css";
import { Showcase } from "./Showcase";

const { hardware, unlocking, software, accessories } = disciplines;

export function Services() {
  return (
    <section id="servicii" aria-label="Servicii">
      <Showcase />

      <div className={styles.dark}>
        <div className={`wrap ${styles.chapter}`}>
          <div className="intro">
            <h3>{hardware.title}</h3>
            <p>{hardware.body}</p>
          </div>
          <Frame
            src={microscopeNight}
            alt="Tehnician ProfyGSM lipind o componentă la lumina microscopului"
            sizes="(max-width: 1320px) 94vw, 1200px"
            ratio="16 / 9"
          />
          <div className={styles.pair}>
            <Frame
              src={solderingChip}
              alt="Vârful unui ciocan de lipit pe pinii unui circuit integrat"
              sizes="(max-width: 1320px) 46vw, 590px"
              ratio="7 / 5"
            />
            <Frame
              src={boardTweezers}
              alt="Penseta deasupra componentelor de pe placa de bază a unui telefon"
              sizes="(max-width: 1320px) 46vw, 590px"
              ratio="7 / 5"
            />
          </div>
        </div>
      </div>

      <div className={`wrap ${styles.chapter} ${styles.unlocking}`}>
        <div className="intro">
          <h3>{unlocking.title}</h3>
          <p>{unlocking.body}</p>
        </div>
        <Frame
          className={styles.single}
          src={unlockBench}
          alt="Tehnician lucrând cu penseta la placa unui telefon, lângă interfețele conectate la calculator"
          sizes="(max-width: 1020px) 94vw, 960px"
          ratio="16 / 10"
        />
      </div>

      <div className={`wrap ${styles.pair} ${styles.close}`}>
        {(
          [
            [software, softwareStation, "Stație de transfer și backup, cu două telefoane conectate"],
            [accessories, accessoryWall, "Vitrinele cu huse, căști și încărcătoare din magazin"],
          ] as const
        ).map(([{ title, body }, src, alt]) => (
          <div key={title} className={styles.half}>
            <Frame src={src} alt={alt} sizes="(max-width: 1320px) 46vw, 590px" ratio="7 / 5" />
            <div className="intro">
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={`wrap intro ${styles.brands}`}>
        <h3>Mărci pe care le reparăm</h3>
        <p>{brands.join(", ")}.</p>
      </div>
    </section>
  );
}

import Image from "next/image";
import accessoryWall from "@/assets/shop/accessory-wall.jpg";
import solderingChip from "@/assets/shop/soldering-chip.jpg";
import { brands, disciplines } from "@/content/services";
import { DevicePicker } from "./DevicePicker";
import styles from "./Services.module.css";

export function Services() {
  const { hardware, software, unlocking, accessories } = disciplines;
  return (
    <>
      <div className={`grid ${styles.intro}`}>
        <h2 className={styles.title}>Nu doar telefoane.</h2>
        <p className={styles.lead}>
          Dacă are placă de bază, probabil o reparăm. De la telefonul din buzunar până la consola de sub televizor.
        </p>
      </div>

      <DevicePicker />

      <figure className={styles.bench}>
        <div className={styles.benchFrame}>
          <Image
            src={solderingChip}
            alt="Vârful unui ciocan de lipit pe pinii unui circuit integrat"
            sizes="100vw"
            className={styles.benchPhoto}
          />
        </div>
        <figcaption className={styles.benchCopy}>
          <h3>{hardware.title}</h3>
          <p>{hardware.body}</p>
        </figcaption>
      </figure>

      <div className={`grid ${styles.pair}`}>
        <div className={styles.software}>
          <h3>{software.title}</h3>
          <p>{software.body}</p>
        </div>
        <div className={styles.unlocking}>
          <h3>{unlocking.title}</h3>
          <p>{unlocking.body}</p>
        </div>
      </div>

      <div className={`grid ${styles.accessories}`}>
        <div className={styles.accessoriesCopy}>
          <h3>{accessories.title}</h3>
          <p>{accessories.body}</p>
        </div>
        <Image
          src={accessoryWall}
          alt="Peretele cu huse, căști și încărcătoare din magazin"
          sizes="(max-width: 640px) 100vw, 68vw"
          className={styles.wall}
        />
      </div>

      <div className={`grid ${styles.brands}`}>
        <p className={styles.brandsLead}>Mărci pe care le reparăm</p>
        <p className={styles.brandList}>{brands.join(", ")}.</p>
      </div>
    </>
  );
}

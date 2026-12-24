import { brands } from "@/content/services";
import styles from "./Brands.module.css";

const rows = [
  { label: "Telefoane și tablete", names: brands.phones },
  { label: "Laptopuri, PC-uri și console", names: brands.computers },
];

/** Two rows of names gliding in opposite directions, without a stop. The copy that closes the loop is hidden from readers. */
export function Brands() {
  return (
    <section id="marci" className={`chapter ${styles.brands}`} aria-label="Mărci">
      <div className="wrap intro">
        <h2>Mărcile pe care le reparăm</h2>
      </div>
      <div className={styles.rows}>
        {rows.map(({ label, names }) => (
          <div key={label} className={styles.row}>
            {[false, true].map((copy) => (
              <ul key={String(copy)} aria-label={label} aria-hidden={copy}>
                {names.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

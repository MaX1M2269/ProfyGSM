import { Logo } from "@/components/brand/Logo";
import { accessories, steps } from "@/content/hero";
import { site } from "@/content/site";
import styles from "./Acts.module.css";

export function Acts() {
  return (
    <>
      <header className={styles.mast} data-mast>
        <h1 aria-label={site.name}>
          <span data-arrive="450">Pr</span>
          <span className={styles.slot}>
            <span className="hidden">o</span>
            <span className={styles.emblem} data-emblem><Logo wordmark={false} /></span>
          </span>
          <span data-arrive="450">fyGSM</span>
        </h1>
        <p data-arrive="560">Service GSM în Iași <span>Din 1998</span></p>
      </header>
      {[...steps, accessories].map(({ id, title, body }) => (
        <div key={id} className={styles.copy} data-copy>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
      ))}
    </>
  );
}

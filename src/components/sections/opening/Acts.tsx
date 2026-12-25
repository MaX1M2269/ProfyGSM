import { accessories, steps } from "@/content/hero";
import { site } from "@/content/site";
import styles from "./Acts.module.css";

export function Acts() {
  return (
    <>
      <header className={styles.mast} data-mast>
        <h1>{site.name}</h1>
        <p>Service GSM în Iași <span>Din 1998</span></p>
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

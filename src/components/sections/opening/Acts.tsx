import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/Logo";
import { CallLink } from "@/components/CallLink";
import { cases, casesNote, hero } from "@/content/hero";
import { specialties } from "@/content/services";
import { site } from "@/content/site";
import styles from "./Acts.module.css";
import { ACTS } from "./timeline";

type Props = {
  act: number;
  /** Which case the phone wears, or -1, and how to ask for another. */
  wearing: number;
  onWear: (index: number) => void;
  onGo: (act: number) => void;
  /** The phone can be turned by hand, and nobody has yet. */
  hint: boolean;
  /** Without 3D there is no phone to put a case on. */
  dressed: boolean;
};

export function Acts({ act, wearing, onWear, onGo, hint, dressed }: Props) {
  return (
    <>
      <div className={styles.brand}><Logo wordmark={false} />{site.name}</div>
      <div className={styles.act} data-on={act === 0} data-past={act > 0}>
        <h1 className={styles.name}>
          <span><span className="hidden">{site.name} </span>{hero.left}</span>
        </h1>
        <div className={styles.copy}>
          <p>Reparăm telefoane, tablete, laptopuri și console în Iași.</p>
          <address>{site.address.street}</address>
        </div>
      </div>
      <span className={styles.motto} lang="en">{hero.right}</span>
      {specialties.map(({ id, title, body }, i) => (
        <div key={id} className={styles.act} data-on={act === i + 1} data-past={act > i + 1}>
          <h2 data-name className={styles.name}>
            <span>{title}</span>
          </h2>
          <div data-copy className={styles.copy}>
            <p>{body}</p>
            {id === "accesorii" && dressed && (
              <div className={styles.cases} inert={act !== i + 1}>
                <ul role="group" aria-label="Husa de pe telefon">
                  {cases.map(({ id: look, name }, at) => (
                    <li key={look}>
                      <button type="button" data-case={look} aria-pressed={at === wearing} onClick={() => onWear(at)}>
                        <i />
                        <span>{name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p>
                  {casesNote} <span data-hidden={!hint}>Trage ca să rotești.</span>
                </p>
              </div>
            )}
          </div>
        </div>
      ))}
      <div className={styles.call}><CallLink /></div>
      <ul data-rail className={styles.rail} aria-label="Ce facem">
        {ACTS.map(({ id, name }, i) => (
          <li key={id} style={{ "--share": (ACTS[i + 1]?.from ?? 4.2) - ACTS[i]!.from } as CSSProperties}>
            <button type="button" aria-current={i === act ? "step" : undefined} onClick={() => onGo(i)}>
              <span>{name}</span>
              <i>
                <b data-fill />
              </i>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

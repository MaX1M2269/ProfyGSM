import type { CSSProperties } from "react";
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

/**
 * The words of the hero. The open phone has a title on either side, the left one reading upwards and
 * the right one downwards. In the acts after it the title keeps the left one of those places, and what
 * the shop does stands across from it, to be read: a plain column, never turned. The call stands above
 * the phone, on its axis. On a phone the later titles are above and their words below.
 */
export function Acts({ act, wearing, onWear, onGo, hint, dressed }: Props) {
  return (
    <>
      <div className={styles.call}>
        <CallLink />
      </div>
      <h1 className={styles.titles} data-on={act === 0}>
        <span className="hidden">{site.name}: </span>
        <span className={styles.side}>
          <span>{hero.left}</span>
        </span>
        <span className={styles.side} lang="en">
          <span>{hero.right}</span>
        </span>
      </h1>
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

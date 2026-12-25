import { CallLink } from "@/components/CallLink";
import { accessories, cases, casesNote, hero, steps } from "@/content/hero";
import { site } from "@/content/site";
import styles from "./Acts.module.css";
import { LAST } from "./timeline";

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

const acts = [...steps, accessories];
/** 01 to 04 are the layers. What comes after them is the phone in one piece, so it carries no number. */
const markOf = (index: number) => (index < steps.length ? String(index + 1).padStart(2, "0") : "");

/**
 * The words of the hero. The open phone has a title on either side, the left one reading upwards and the right
 * one downwards. Once it moves, each act says what it is about in the lower left corner, beside a column of
 * markers that shows where in the phone the page is, and leads there. The call stands above it all.
 */
export function Acts({ act, wearing, onWear, onGo, hint, dressed }: Props) {
  return (
    <>
      <div data-top className={styles.call}>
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
      {acts.map(({ id, title, body }, i) => (
        <div key={id} className={styles.act} data-on={act === i + 1} data-past={act > i + 1}>
          <div data-copy className={styles.copy}>
            <h2>{title}</h2>
            <p>{body}</p>
            {i + 1 === LAST && dressed && (
              <div className={styles.cases} inert={act !== LAST}>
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
      <ol className={styles.marks} aria-label="Straturile telefonului">
        {acts.map(({ id, name }, i) => (
          <li key={id}>
            <button type="button" data-word={!markOf(i)} aria-current={i + 1 === act ? "step" : undefined} onClick={() => onGo(i + 1)}>
              <i data-fill aria-hidden="true" />
              {markOf(i) && <b className="mono">{markOf(i)}</b>}
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ol>
    </>
  );
}

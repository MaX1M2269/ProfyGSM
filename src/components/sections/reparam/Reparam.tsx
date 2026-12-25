"use client";

import Image, { type StaticImageData } from "next/image";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import audioAfter from "@/assets/shop/reparam-audio-dupa.jpg";
import audioBefore from "@/assets/shop/reparam-audio-inainte.jpg";
import consoleAfter from "@/assets/shop/reparam-consola-dupa.jpg";
import consoleBefore from "@/assets/shop/reparam-consola-inainte.jpg";
import laptopAfter from "@/assets/shop/reparam-laptop-dupa.jpg";
import laptopBefore from "@/assets/shop/reparam-laptop-inainte.jpg";
import tabletAfter from "@/assets/shop/reparam-tableta-dupa.jpg";
import tabletBefore from "@/assets/shop/reparam-tableta-inainte.jpg";
import phoneAfter from "@/assets/shop/reparam-telefon-dupa.jpg";
import phoneBefore from "@/assets/shop/reparam-telefon-inainte.jpg";
import { devices, promise } from "@/content/services";
import { createScrub, mix, smooth, span } from "@/lib/scrub";
import styles from "./Reparam.module.css";
import { frameAt, INTRO, LAST, STEP } from "./frames";

const photos: Record<(typeof devices)[number]["slot"], [StaticImageData, StaticImageData]> = {
  telefon: [phoneBefore, phoneAfter],
  tableta: [tabletBefore, tabletAfter],
  consola: [consoleBefore, consoleAfter],
  laptop: [laptopBefore, laptopAfter],
  audio: [audioBefore, audioAfter],
};
/** Before, after, before, after: ten photos in the order they are seen. */
const frames = devices.flatMap(({ slot }) => photos[slot]);
/**
 * What must stay in view where the frame is not the photo's own 4:5, on phones and tablets: the display that
 * reads zero, the face over the microscope, the tip of the iron. In the order of `frames`.
 */
const FOCUS = ["50% 48%", "50% 50%", "50% 78%", "50% 40%", "92% 46%", "42% 34%", "40% 34%", "50% 42%", "44% 48%", "50% 88%"];
const SIZES = "(max-width: 899px) and (orientation: portrait) 100vw, (max-height: 500px) and (max-width: 1279px) 48vw, 56vw";

/**
 * Ce reparăm: five things the shop repairs, each as two of its own photographs. The scroll position alone
 * decides what is seen. A photo is held, then the next one is drawn up over it from below, so whatever
 * place the page stops at shows two clean pictures and never a blend of both. The way back is the way there.
 *
 * The section rises over the hero, which is still held under it, so there is no empty page between the
 * two. Nothing here takes hold of a finger or a wheel, and there is nothing to press.
 */
export function Reparam() {
  const track = useRef<HTMLElement>(null);
  /** The photo on screen, or -1 while the promise stands, and the furthest one asked for so far. */
  const [now, setNow] = useState({ frame: -1, far: 0 });

  useEffect(() => {
    const box = track.current!;
    const pin = box.firstElementChild as HTMLElement;
    const sheets = [...pin.querySelectorAll<HTMLElement>("[data-sheet]")];
    const title = pin.querySelector<HTMLElement>("[data-title]")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 1279px)");
    let screen = 1;

    const draw = (px: number) => {
      const quiet = still.matches;
      const screens = px / screen;
      const at = quiet ? Math.round(frameAt(screens)) : frameAt(screens);

      // It comes up over the hero with rounded shoulders, and fills the screen as it arrives.
      const rise = quiet ? 1 : smooth(span(px, -screen, 0));
      const round = mix(3.5, 0, rise).toFixed(2);
      pin.style.clipPath = rise < 1 ? `inset(0 round ${round}rem ${round}rem 0 0)` : "none";
      // A thumb may stop anywhere, so on phones and tablets the promise is gone before the first story stands in its place.
      const early = compact.matches ? 0.11 : 0;
      const gone = span(screens, INTRO - 0.24 - early, INTRO - 0.02 - early);
      title.style.opacity = (1 - gone).toFixed(3);
      title.style.transform = quiet ? "none" : `translate3d(0, ${(-gone * 3).toFixed(2)}rem, 0)`;
      title.style.visibility = gone === 1 ? "hidden" : "visible";

      sheets.forEach((sheet, i) => {
        const up = i ? smooth(span(at, i - 1, i)) : 1;
        const over = smooth(span(at, i, i + 1));
        sheet.style.clipPath = up < 1 ? `inset(${((1 - up) * 100).toFixed(2)}% 0 0)` : "none";
        sheet.style.visibility = up > 0 && over < 1 ? "visible" : "hidden";
        // It gives way a little as it is covered, and leans in while it is held.
        (sheet.firstElementChild as HTMLElement).style.transform = quiet ? "none" : `translate3d(0, ${(mix(7, 0, up) - over * 5).toFixed(2)}%, 0) scale(1.03)`;
      });

      const frame = screens < INTRO - 0.12 ? -1 : Math.round(at);
      setNow((old) => {
        const far = Math.max(old.far, Math.ceil(at));
        return old.frame === frame && old.far === far ? old : { frame, far };
      });
    };
    // Without what is added for a phone browser's own bars: see .track in the styles.
    const measure = () => (screen = pin.offsetHeight - Number.parseFloat(getComputedStyle(pin).paddingBottom));
    return createScrub(box, draw, { measure }).destroy;
  }, []);

  const shown = Math.floor(Math.max(0, now.frame) / 2);
  const told = now.frame % 2 === 1;
  return (
    <section
      id="servicii"
      ref={track}
      className={styles.track}
      style={{ "--intro": INTRO, "--step": STEP, "--last": LAST } as CSSProperties}
      aria-label="Ce reparăm"
    >
      <div className={styles.pin} data-told={told} data-intro={now.frame < 0}>
        <div className={styles.photos} aria-hidden="true">
          {frames.map((photo, i) => (
            <div key={photo.src} data-sheet data-after={i % 2 === 1} className={styles.sheet} style={{ "--focus": FOCUS[i] } as CSSProperties}>
              {/* The two that come next are fetched ahead; the others wait until the page gets near them. */}
              <div>{i <= now.far + 2 && <Image src={photo} alt="" fill sizes={SIZES} placeholder="blur" />}</div>
            </div>
          ))}
        </div>

        <h2 data-title className={styles.title}>
          <span className="hidden">Ce reparăm. </span>
          {promise.map((line) => (
            <span key={line}>{line} </span>
          ))}
        </h2>

        <div className={styles.stories}>
          {devices.map(({ id, name, before, after, sight, repairs }, i) => (
            <article key={id} data-on={now.frame >= 0 && i === shown}>
              <h3>{name}</h3>
              <p className="hidden">{sight}</p>
              <p className={styles.before}>{before}</p>
              <p className={styles.after}>{after}</p>
              <p className={styles.repairs}>{repairs}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

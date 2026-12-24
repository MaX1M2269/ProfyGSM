"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clips, poster } from "@/content/clips.generated";
import { createScrub, smooth, span } from "@/lib/scrub";
import { usePresence } from "@/three/usePresence";
import { createReel, type Reel } from "./reel";
import styles from "./Story.module.css";

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (change: () => void) => {
  const query = matchMedia(CALM);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};
const watchTab = (change: () => void) => {
  document.addEventListener("visibilitychange", change);
  return () => document.removeEventListener("visibilitychange", change);
};

const never = () => () => {};
/**
 * A phone, whichever way it is held: the short side of the screen itself. Turning it never changes
 * the answer, so a clip is never swapped for its other copy while it plays.
 */
const onPhone = () => Math.min(screen.width, screen.height) <= 540;
/** How wide the picture must be to cover the frame: upright, the frame is taller than the poster's own shape. */
const POSTER = "(max-width: 640px) and (orientation: portrait) 148vw, (max-width: 1279px) and (orientation: portrait) 134vw, 100vw";

/**
 * The three clips from the bench, edge to edge, straight after Reparăm, with the section's title
 * written over them on a soft shade. This is the only video on the site. The poster is the film's first frame, so it stands in for it whenever it cannot or
 * should not play: before it loads, with less motion preferred, or if the browser refuses.
 *
 * usePresence decides when: the clips exist from one screen away and play only on screen.
 */
export function Film({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const films = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const reel = useRef<Reel | null>(null);
  const { mounted, running } = usePresence(box);
  const calm = useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => true);
  const hidden = useSyncExternalStore(watchTab, () => document.hidden, () => false);
  const phone = useSyncExternalStore(never, onPhone, () => false);
  /** What the button was last told, or null while nobody has touched it. */
  const [asked, setAsked] = useState<boolean | null>(null);
  const wanted = asked ?? !calm;
  const loaded = mounted && (wanted || !calm);

  useEffect(() => {
    if (!loaded) return;
    const current = createReel([...films.current!.querySelectorAll("video")], () => setAsked(false));
    reel.current = current;
    return () => {
      reel.current = null;
      current.destroy();
    };
  }, [loaded]);
  useEffect(() => reel.current?.set(running && wanted && !hidden), [hidden, loaded, running, wanted]);

  // The frame opens to the full width of the page as it comes up, and the title rises into it.
  useEffect(() => {
    const still = matchMedia(CALM);
    let screen = 1;
    return createScrub(
      box.current!,
      (px) => {
        const closed = still.matches ? 0 : 1 - smooth(span(px, screen * -0.92, screen * -0.3));
        frame.current!.style.clipPath = closed
          ? `inset(${(closed * 3).toFixed(3)}% ${(closed * 9).toFixed(3)}% round ${(closed * 2.25).toFixed(3)}rem)`
          : "none";
        const written = still.matches ? 1 : smooth(span(px, screen * -0.62, screen * -0.16));
        title.current!.style.opacity = written.toFixed(3);
        title.current!.style.transform = written < 1 ? `translate3d(0, ${((1 - written) * 3).toFixed(2)}rem, 0)` : "none";
      },
      {
        measure: () => {
          screen = innerHeight;
        },
      },
    ).destroy;
  }, []);

  return (
    <div ref={box} data-keep className={styles.film}>
      <div ref={frame} className={styles.frame}>
        <Image
          src={poster.url}
          alt="Vârful unui ciocan de lipit pe pinii unui circuit integrat"
          fill
          sizes={POSTER}
          placeholder="blur"
          blurDataURL={poster.blur}
          style={{ objectPosition: clips[0]!.focus }}
        />
        {loaded && (
          <div ref={films} className={styles.clips} aria-hidden="true">
            {clips.map(({ id, url, width, height, focus, small }) => (
              <video
                key={id}
                src={phone && small ? small.url : url}
                width={width}
                height={height}
                muted
                playsInline
                preload="none"
                disablePictureInPicture
                disableRemotePlayback
                tabIndex={-1}
                style={{ objectPosition: focus }}
              />
            ))}
          </div>
        )}
        <div className={styles.shade} />
        <div ref={title} className={styles.title}>
          {children}
        </div>
        <button type="button" className={styles.pause} aria-label={wanted ? "Oprește filmul" : "Pornește filmul"} onClick={() => setAsked(!wanted)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={wanted ? "M8.5 6.5v11M15.5 6.5v11" : "M9 6.2v11.6l9-5.8z"} fill={wanted ? "none" : "currentColor"} />
          </svg>
        </button>
      </div>
    </div>
  );
}

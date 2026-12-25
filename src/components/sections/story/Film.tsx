"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { clips, poster } from "@/content/clips.generated";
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

/**
 * The three clips from the bench, in the frame of the first year. This is the only video on the site.
 * The poster is the film's first frame, so it stands in for it whenever it cannot or should not play:
 * before it loads, with less motion preferred, or if the browser refuses.
 *
 * usePresence decides when: the clips exist from one screen away and play only on screen. `covered`
 * says that the picture of a later year lies over them, and then they rest too.
 */
export function Film({ covered, sizes }: { covered: boolean; sizes: string }) {
  const box = useRef<HTMLDivElement>(null);
  const films = useRef<HTMLDivElement>(null);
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
  const playing = running && !covered;
  useEffect(() => reel.current?.set(playing && wanted && !hidden), [hidden, loaded, playing, wanted]);

  return (
    <div ref={box} className={styles.film}>
      <Image
        src={poster.url}
        alt="Vârful unui ciocan de lipit pe pinii unui circuit integrat"
        fill
        sizes={sizes}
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
      <button type="button" className={styles.pause} aria-label={wanted ? "Oprește filmul" : "Pornește filmul"} onClick={() => setAsked(!wanted)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={wanted ? "M8.5 6.5v11M15.5 6.5v11" : "M9 6.2v11.6l9-5.8z"} fill={wanted ? "none" : "currentColor"} />
        </svg>
      </button>
    </div>
  );
}

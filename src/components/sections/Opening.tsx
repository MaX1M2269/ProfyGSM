"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { accessories, steps } from "@/content/hero";
import { createScrub, mix, span } from "@/lib/scrub";
import { glide } from "@/lib/spring";
import { isFrugal } from "@/three/budget";
import { Acts } from "./opening/Acts";
import { createSequence } from "./opening/sequence";
import { frameAt, frameUrl, RUN, windowAt } from "./opening/timeline";
import styles from "./Opening.module.css";

const beatHeight = 80;
const beats = [...steps, accessories].map(({ id }, index) => ({ id, at: index === steps.length ? 8 : index + 2 }));
const smallScreen = "(max-width: 760px)";
const calm = "(prefers-reduced-motion: reduce)";

export function Opening() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const track = root.current!;
    const scene = track.querySelector<HTMLElement>("[data-scene]")!;
    const product = scene.querySelector<HTMLElement>("[data-product]")!;
    const mast = scene.querySelector<HTMLElement>("[data-mast]")!;
    const shade = scene.querySelector<HTMLElement>("[data-shadow]")!;
    const copies = [...scene.querySelectorAll<HTMLElement>("[data-copy]")];
    const canvas = scene.querySelector("canvas")!;
    const reduced = matchMedia(calm);
    const narrow = matchMedia(smallScreen);
    let player: ReturnType<typeof createSequence> | undefined;
    let height = 1;
    let run = 1;
    let width = 1;
    let intro = 1;
    let portrait = false;
    let still = false;
    let onScreen = false;
    let last = 0;
    const orbit = { x: 0, y: 0 };
    const x = { at: 0, speed: 0 };
    const y = { at: 0, speed: 0 };
    const configure = () => {
      player?.destroy();
      player = undefined;
      if (!onScreen) return;
      still = reduced.matches || isFrugal();
      canvas.width = narrow.matches ? 1200 : Math.min(2160, Math.ceil(scene.offsetWidth * devicePixelRatio / 3) * 3);
      canvas.height = (canvas.width * 2) / 3;
      canvas.style.opacity = "0";
      player = createSequence(canvas, narrow.matches, still);
      player.seek(frameAt(last, still));
    };
    const measure = () => {
      width = scene.offsetWidth;
      height = scene.offsetHeight;
      intro = product.offsetHeight;
      portrait = width <= height;
      run = track.offsetHeight - height;
    };
    const scrub = createScrub(track, (px, dt) => {
      const beat = span(px, 0, run) * RUN;
      last = beat;
      const t = still ? Math.round(beat) : beat;
      const title = 1 - windowAt(t, 0.04, 0.57);
      const detail = windowAt(t, 1.18, 1.88) * (1 - windowAt(t, 6.16, 6.88));
      const split = detail + windowAt(t, 7.24, 7.97);
      const movingX = glide(x, still ? 0 : orbit.x, 12, dt);
      const movingY = glide(y, still ? 0 : orbit.y, 12, dt);
      player?.seek(frameAt(beat, still));
      mast.style.opacity = String(title);
      mast.style.transform = `translateY(${(title - 1) * 32}%)`;
      const first = 1 - windowAt(t, 0, 0.92);
      const end = windowAt(t, 7.45, 8);
      const shift = portrait ? 0 : 0.155 * split;
      const rise = portrait ? 0.065 * first - 0.16 * split : 0.096 * first;
      const base = portrait ? Math.min(width * 0.96, height * 0.72) : Math.min(width * 0.79, height * 0.98);
      const turn = portrait ? 41 * first : 0;
      const push = still ? 1 : 1 + detail * 0.035 * Math.sin((beat - 2) * Math.PI);
      const size = mix(base, intro, first) * push;
      product.style.transform = `translate(-50%, -50%) translate3d(${width * shift + x.at * 9}px, ${height * rise + y.at * 6}px, 0) rotate(${turn}deg) scale(${size / intro})`;
      scene.style.setProperty("--split", String(split));
      shade.style.opacity = String(first + (portrait ? 0 : end));
      shade.style.transform = `translateX(${width * shift}px) scaleX(${1 - end * 0.32})`;
      copies.forEach((copy, i) => {
        const offset = t - beats[i]!.at;
        const alpha = windowAt(offset, -0.46, -0.16) * (i === copies.length - 1 ? 1 : 1 - windowAt(offset, 0.16, 0.46));
        copy.style.opacity = String(alpha);
        copy.style.transform = `translateY(calc(-50% + ${(1 - alpha) * -Math.sign(offset) * 26}px))`;
        copy.style.pointerEvents = alpha > 0.5 ? "auto" : "none";
      });
      return movingX || movingY;
    }, { speed: 13, measure, watch: [scene] });

    const pointer = (event: PointerEvent) => {
      if (!onScreen || still || event.pointerType !== "mouse") return;
      orbit.x = event.clientX / width - 0.5;
      orbit.y = event.clientY / height - 0.5;
      scrub.refresh();
    };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting);
      configure();
      scrub.refresh();
    }, { rootMargin: "50% 0px" });
    observer.observe(track);
    addEventListener("pointermove", pointer, { passive: true });
    const refresh = () => {
      configure();
      scrub.refresh();
    };
    reduced.addEventListener("change", refresh);
    narrow.addEventListener("change", configure);
    return () => {
      observer.disconnect();
      removeEventListener("pointermove", pointer);
      reduced.removeEventListener("change", refresh);
      narrow.removeEventListener("change", configure);
      scrub.destroy();
      player?.destroy();
    };
  }, []);

  return (
    <section id="acasa" ref={root} className={styles.hero} style={{ height: `${100 + RUN * beatHeight}svh` }} aria-label="ProfyGSM">
      {beats.map(({ id, at }) => <span key={id} id={id} data-keep className={styles.place} style={{ top: `${at * beatHeight}svh` }} />)}
      <div className={styles.scene} data-scene>
        <div className={styles.product} data-product>
          <Image unoptimized preload src={frameUrl(0)} width={2160} height={1440} alt="Telefon ProfyGSM cu ramă din metal și trei camere" />
          <canvas aria-hidden="true" />
        </div>
        <div className={styles.shadow} data-shadow />
        <div className={styles.paper} />
        <Acts />
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { accessories, steps } from "@/content/hero";
import { createScrub, mix, span } from "@/lib/scrub";
import { glide } from "@/lib/spring";
import { isFrugal, isLight, markLight } from "@/three/budget";
import { Acts } from "./opening/Acts";
import { enter } from "./opening/intro";
import { createSequence } from "./opening/sequence";
import { frameAt, frameUrl, RUN, STRIDE, windowAt } from "./opening/timeline";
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
    let slowFrames = 0;
    let light = isLight();
    if (light) markLight();
    const configure = () => {
      player?.destroy();
      player = undefined;
      if (!onScreen || document.hidden) return;
      still = reduced.matches || isFrugal();
      const small = narrow.matches || light;
      const dpr = Math.min(devicePixelRatio, light ? 1.2 : small ? 1.4 : 1.65);
      const pixels = Math.min(small ? 960 : 1680, product.offsetWidth * dpr);
      const nextWidth = Math.ceil(pixels / 3) * 3;
      if (canvas.width !== nextWidth) {
        // A new size empties a canvas. What it showed goes back in, or the first picture would flash up from under it.
        const before = canvas.width ? canvas.cloneNode() as HTMLCanvasElement : undefined;
        before?.getContext("2d")!.drawImage(canvas, 0, 0);
        canvas.width = nextWidth;
        canvas.height = (canvas.width * 2) / 3;
        if (before) canvas.getContext("2d", { alpha: false })!.drawImage(before, 0, 0, canvas.width, canvas.height);
      }
      player = createSequence(canvas, small, still ? STRIDE : light ? 2 : 1);
      player.seek(frameAt(last, still));
    };
    const measure = () => {
      const resized = width !== scene.offsetWidth || height !== scene.offsetHeight;
      width = scene.offsetWidth;
      height = scene.offsetHeight;
      intro = product.offsetHeight;
      portrait = width <= height;
      run = track.offsetHeight - height;
      if (resized && player) configure();
    };
    const scrub = createScrub(track, (px, dt) => {
      const beat = span(px, 0, run) * RUN;
      if (!onScreen || document.hidden) {
        last = beat;
        return;
      }
      if (!light && !still && beat !== last) {
        slowFrames = dt > .027 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
        if (slowFrames >= 10) {
          light = true;
          markLight();
          configure();
        }
      }
      last = beat;
      const t = still ? Math.min(8, Math.round(beat)) : beat;
      const title = 1 - windowAt(t, 0.04, 0.57);
      const detail = windowAt(t, 1.18, 1.88) * (1 - windowAt(t, 6.16, 6.88));
      const split = detail + windowAt(t, 7.2, 7.84);
      const movingX = glide(x, still ? 0 : orbit.x, 12, dt);
      const movingY = glide(y, still ? 0 : orbit.y, 12, dt);
      player?.seek(frameAt(beat, still));
      mast.style.opacity = String(title);
      mast.style.transform = `translateY(${(title - 1) * 32}%)`;
      const first = 1 - windowAt(t, 0, 0.92);
      const end = windowAt(t, 7.4, 7.84);
      const shift = portrait ? 0 : 0.155 * split;
      const rise = portrait ? 0.065 * first - 0.16 * split : 0.096 * first;
      const base = portrait ? Math.min(width * 0.96, height * 0.72) : Math.min(width * 0.79, height * 0.98);
      const turn = portrait ? 41 * first : 0;
      const push = still ? 1 : 1 + detail * 0.035 * Math.sin((beat - 2) * Math.PI);
      const size = mix(base, intro, first) * push;
      product.style.transform = `translate(-50%, -50%) translate3d(${width * shift + x.at * 9}px, ${height * rise + y.at * 6}px, 0) rotate(${turn}deg) scale(${size / intro})`;
      // Only the parts reach under the words. The whole phone stands clear of them at the end.
      scene.style.setProperty("--split", String(portrait ? split : detail));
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
    });
    observer.observe(scene);
    addEventListener("pointermove", pointer, { passive: true });
    const refresh = () => {
      configure();
      scrub.refresh();
    };
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    const finishIntro = enter(scene, reduced);
    return () => {
      finishIntro();
      observer.disconnect();
      removeEventListener("pointermove", pointer);
      reduced.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
      scrub.destroy();
      player?.destroy();
    };
  }, []);

  return (
    <section id="acasa" ref={root} className={styles.hero} style={{ height: `${100 + RUN * beatHeight}svh` }} aria-label="ProfyGSM">
      {beats.map(({ id, at }) => <span key={id} id={id} data-keep className={styles.place} style={{ top: `${at * beatHeight}svh` }} />)}
      <div className={styles.scene} data-scene data-loading="">
        <div className={styles.product} data-product data-arrive="520">
          <picture>
            <source media={smallScreen} srcSet={frameUrl(0, true)} />
            <Image unoptimized loading="eager" fetchPriority="high" src={frameUrl(0)} width={2160} height={1440} alt="Telefon ProfyGSM cu ramă din metal și trei camere" />
          </picture>
          <canvas aria-hidden="true" />
        </div>
        <div className={styles.shadow} data-shadow data-arrive="620" />
        <div className={styles.paper} />
        <Acts />
      </div>
    </section>
  );
}

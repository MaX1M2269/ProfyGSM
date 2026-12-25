"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { map, places } from "@/content/iasi.generated";
import { capture, readIntent } from "@/lib/intent";
import { jumpTo } from "@/lib/jump";
import { createScrub, mix, type Scrub, smooth, span } from "@/lib/scrub";
import { follow } from "@/lib/spring";
import { usePresence } from "@/three/usePresence";
import { type City, drawCity, readCity, type Rect, type View } from "./city";
import styles from "./Location.module.css";

/** In screens: how long the map is held while it comes closer. The same number goes into the CSS. */
const RUN = 1.5;
/** From the whole city to the door: what is in the middle, how many metres fit from top to bottom, and where on the way it stands. */
const views = [
  { id: "oras", name: "Orașul", x: 40, y: 70, tall: 1900, at: 0.1 },
  { id: "cartier", name: "Cartierul", x: 375, y: 165, tall: 960, at: 0.52 },
  { id: "intrare", name: "Intrarea", x: 208, y: -62, tall: 330, at: 0.94 },
];
/** Rests at each of the three, and goes quickly between them. */
const REST = 0.1;
/** Metres at least from left to right, so a narrow screen still shows what the view is about. */
const WIDE = [1560, 640, 210];

const mixView = (a: (typeof views)[number], b: (typeof views)[number], t: number) => {
  // Coming closer at an even pace means that the scale grows by the same share each moment.
  const tall = a.tall * (b.tall / a.tall) ** t;
  // The middle moves with what is gained in closeness, so the goal never leaves the screen on the way.
  const near = Math.abs(a.tall - b.tall) < 1 ? t : (a.tall - tall) / (a.tall - b.tall);
  return { x: mix(a.x, b.x, near), y: mix(a.y, b.y, near), tall };
};

/**
 * The map of Iași around the shop. The page decides how close it is: the whole city first, with everything
 * people here steer by, then the neighbourhood, then the door and the bus stop across from it. A mouse can
 * push it about; the wheel always stays with the page. The file with the city is asked for only when the
 * section comes near. Words that belong to a place are ordinary HTML, moved along with it.
 */
export function CityMap({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const city = useRef<City | null>(null);
  const scrub = useRef<Scrub | null>(null);
  const [now, setNow] = useState(0);
  const { mounted } = usePresence(track);

  useEffect(() => {
    if (!mounted || city.current) return;
    let open = true;
    fetch(map.url)
      .then((response) => {
        if (!response.ok) throw new Error(`the server answered ${response.status}`);
        return response.arrayBuffer();
      })
      .then((data) => {
        if (!open) return;
        city.current = readCity(data);
        canvas.current!.dataset.ready = "true";
        scrub.current?.refresh();
      })
      .catch((error: unknown) => open && console.error("[map] the city could not be loaded.", error));
    return () => {
      open = false;
    };
  }, [mounted]);

  useEffect(() => {
    const [box, held, sheet] = [track.current!, pin.current!, canvas.current!];
    const pen = sheet.getContext("2d", { alpha: false })!;
    const marks = [...held.querySelectorAll<HTMLElement>("[data-place]")].map((element) => ({ element, ...places[element.dataset.place as keyof typeof places], words: element.querySelector<HTMLElement>("[data-words]"), sign: null as Rect | null }));
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const font = `${getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "system-ui"}, system-ui, sans-serif`;
    const size = { width: 1, height: 1, ratio: 1 };
    const anchor = { x: 0, y: 0 };
    /** How high the part of the map is that the views are measured by: all of it, or what a low screen leaves over the address. */
    let high = 1;
    const pan = { x: 0, y: 0, toX: 0, toY: 0 };
    let hand: { x: number; y: number } | null = null;
    let asking: { id: number; x: number; y: number } | null = null;
    let cards: DOMRect[] = [];
    /** Phones and tablets: a name that would lie under the address, over another name or past the edge steps aside. */
    let tight = false;
    let run = 1;
    let shown = "";
    let settle = 0;

    /** Where each name lies, as seen from the point it belongs to. */
    const readSigns = () => {
      for (const mark of marks) {
        const [own, words] = [mark.element.getBoundingClientRect(), mark.words?.getBoundingClientRect()];
        mark.sign = words ? { left: words.left - own.left, right: words.right - own.left, top: words.top - own.top, bottom: words.bottom - own.top } : null;
      }
    };
    const measure = () => {
      const lean = matchMedia("(max-width: 899px)").matches;
      tight = matchMedia("(max-width: 1279px)").matches;
      size.width = held.clientWidth;
      size.height = held.clientHeight;
      run = Math.max(1, box.offsetHeight - size.height);
      // Beside the address on a wide screen, above it on a narrow one.
      const low = size.height < 560 && size.width > 640;
      anchor.x = size.width * (low ? 0.68 : lean ? (size.width > 640 ? 0.5 : 0.46) : tight ? 0.67 : 0.6);
      const origin = held.getBoundingClientRect();
      cards = [...held.querySelectorAll<HTMLElement>("[data-card]")].map((card) => {
        const { x, y, width, height } = card.getBoundingClientRect();
        return new DOMRect(x - origin.x, y - origin.y, width, height);
      });
      // On a short phone the address takes more of the screen, and the shop still has to stand clear above it.
      const stacked = size.width <= 640;
      high = stacked ? Math.min(size.height, (cards[0]?.top ?? size.height) / 0.53) : size.height;
      anchor.y = high * (low ? 0.56 : lean ? 0.36 : 0.52);
      readSigns();
      shown = "";
    };

    const paint = (view: View, moving: boolean) => {
      if (!city.current) return;
      // Less sharp while it moves, which nobody can see, and as sharp as the screen once it rests.
      const ratio = Math.min(devicePixelRatio, moving ? 1.25 : 2);
      const [width, height] = [Math.round(size.width * ratio), Math.round(size.height * ratio)];
      if (sheet.width !== width || sheet.height !== height) Object.assign(sheet, { width, height });
      size.ratio = ratio;
      const taken: Rect[] = cards.map(({ left, top, right, bottom }) => ({ left, top, right, bottom }));
      for (const { x, y, words } of marks) {
        const [px, py] = [anchor.x + (x - view.x) * view.scale, anchor.y + (y - view.y) * view.scale];
        const [w, h] = [words?.offsetWidth ?? 40, words?.offsetHeight ?? 20];
        taken.push({ left: px - w / 2 - 14, right: px + w / 2 + 14, top: py - h - 26, bottom: py + h + 26 });
      }
      drawCity(pen, city.current, view, size, anchor, taken, font, true);
    };

    const draw = (px: number, dt: number) => {
      const at = span(px, 0, run);
      const next = at < views[1]!.at ? 1 : 2;
      const [a, b] = [views[next - 1]!, views[next]!];
      const t = still.matches ? Number(at > (a.at + b.at) / 2) : smooth(span(at, a.at + REST * 0.5, b.at - REST * 0.5));
      const { x, y, tall } = mixView(a, b, t);
      const room = mix(WIDE[next - 1]!, WIDE[next]!, t);
      const scale = Math.min(high / tall, size.width / room);
      pan.x = follow(pan.x, pan.toX, 14, dt);
      pan.y = follow(pan.y, pan.toY, 14, dt);
      const swaying = Math.abs(pan.x - pan.toX) + Math.abs(pan.y - pan.toY) > 0.2;
      const view = { x: x - pan.x / scale, y: y - pan.y / scale, scale };

      for (const { element, x: mx, y: my } of marks) {
        const [sx, sy] = [anchor.x + (mx - view.x) * scale, anchor.y + (my - view.y) * scale];
        element.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        const inside = sx > 24 && sx < size.width - 24 && sy > 40 && sy < size.height - 24;
        const under = cards.some(({ left, right, top, bottom }) => sx > left - 14 && sx < right + 14 && sy > top - 8 && sy < bottom + 8);
        const out = String(!inside || under);
        if (element.dataset.out !== out) element.dataset.out = out;
        // Too close to the left edge for a name on that side. Only a phone's styles make use of it.
        const edge = String(sx < 160);
        if (element.dataset.edge !== edge) element.dataset.edge = edge;
      }
      const near = String(scale > 0.72);
      if (held.dataset.near !== near) {
        held.dataset.near = near;
        // The name of the bus stop stands elsewhere from close by.
        if (tight) readSigns();
      }
      if (tight) {
        const taken: Rect[] = cards.map(({ left, top, right, bottom }) => ({ left, top, right, bottom }));
        // The shop's own sign first, then the stop across from it, then the rest.
        for (const { element, x: mx, y: my, sign } of [...marks].reverse()) {
          if (!sign || element.dataset.out === "true") continue;
          const [sx, sy] = [anchor.x + (mx - view.x) * scale, anchor.y + (my - view.y) * scale];
          const own = { left: sx + sign.left - 3, right: sx + sign.right + 3, top: sy + sign.top - 3, bottom: sy + sign.bottom + 3 };
          const quiet = String(own.left < 0 || own.right > size.width || taken.some((one) => own.left < one.right && own.right > one.left && own.top < one.bottom && own.bottom > one.top));
          if (element.dataset.quiet !== quiet) element.dataset.quiet = quiet;
          if (quiet === "false") taken.push(own);
        }
      }
      setNow(views.reduce((best, one, i) => (Math.abs(one.at - at) < Math.abs(views[best]!.at - at) ? i : best), 0));

      const key = `${view.x.toFixed(1)},${view.y.toFixed(1)},${scale.toFixed(4)},${Boolean(city.current)}`;
      if (key !== shown) {
        shown = key;
        paint(view, true);
        clearTimeout(settle);
        settle = window.setTimeout(() => paint(view, false), 110);
      }
      return swaying;
    };

    const current = createScrub(box, draw, { measure, speed: 11, watch: [...held.querySelectorAll("[data-card]")] });
    scrub.current = current;
    // A push belongs to the place where it was made: on its way to the next, the map finds back by itself.
    const onScroll = () => {
      if (!hand) pan.toX = pan.toY = 0;
    };
    const move = (dx: number, dy: number) => {
      pan.toX = Math.max(-size.width * 0.7, Math.min(size.width * 0.7, pan.toX + dx));
      pan.toY = Math.max(-size.height * 0.7, Math.min(size.height * 0.7, pan.toY + dy));
      current.refresh();
    };
    const take = (event: PointerEvent) => {
      capture(sheet, event.pointerId);
      hand = { x: event.clientX, y: event.clientY };
      sheet.dataset.held = "true";
    };
    const onDown = (event: PointerEvent) => {
      if (event.button || !event.isPrimary) return;
      if (event.pointerType === "mouse") take(event);
      else asking = { id: event.pointerId, x: event.clientX, y: event.clientY };
    };
    const onMove = (event: PointerEvent) => {
      if (asking?.id === event.pointerId) {
        const intent = readIntent(event.clientX - asking.x, event.clientY - asking.y);
        if (intent === "wait") return;
        asking = null;
        if (intent === "drag") take(event);
        return;
      }
      if (!hand) return;
      move(event.clientX - hand.x, event.clientY - hand.y);
      hand = { x: event.clientX, y: event.clientY };
    };
    const onUp = () => {
      hand = asking = null;
      delete sheet.dataset.held;
    };
    const onKey = (event: KeyboardEvent) => {
      const step = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[event.key];
      if (!step) return;
      event.preventDefault();
      move(step[0]!, step[1]!);
    };
    sheet.addEventListener("pointerdown", onDown);
    sheet.addEventListener("pointermove", onMove);
    sheet.addEventListener("pointerup", onUp);
    sheet.addEventListener("pointercancel", onUp);
    sheet.addEventListener("keydown", onKey);
    addEventListener("scroll", onScroll, { passive: true });
    document.fonts.ready.then(() => {
      shown = "";
      scrub.current?.refresh();
    });
    return () => {
      clearTimeout(settle);
      current.destroy();
      scrub.current = null;
      sheet.removeEventListener("pointerdown", onDown);
      sheet.removeEventListener("pointermove", onMove);
      sheet.removeEventListener("pointerup", onUp);
      sheet.removeEventListener("pointercancel", onUp);
      sheet.removeEventListener("keydown", onKey);
      removeEventListener("scroll", onScroll);
    };
  }, []);

  const go = useCallback((index: number) => {
    jumpTo(() => {
      const box = track.current!;
      return box.getBoundingClientRect().top + scrollY + views[index]!.at * (box.offsetHeight - pin.current!.offsetHeight);
    });
  }, []);

  return (
    <div ref={track} className={styles.track} style={{ "--run": RUN } as CSSProperties}>
      <div ref={pin} className={styles.pin} data-near="false">
        <canvas ref={canvas} className={styles.sheet} tabIndex={0} role="img" aria-label="Harta Iașului în jurul magazinului. Se mută cu săgețile." />
        {children}
        <div data-card className={styles.views} role="group" aria-label="Cât de aproape e harta">
          {views.map(({ id, name }, i) => (
            <button key={id} type="button" aria-pressed={i === now} onClick={() => go(i)}>
              {name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

import Image from "next/image";
import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/Logo";
import { hero } from "@/content/hero";
import { site } from "@/content/site";
import { PHONE_DEPTH } from "@/three/framing";
import styles from "./Teardown.module.css";

const { call, chip } = hero;
export const chipPlace = { "--chip-x": chip.x, "--chip-y": chip.y, "--chip-size": chip.size } as CSSProperties;
const share = (value: number) => `${(value * 100).toFixed(3)}%`;
const callPlace: CSSProperties = {
  top: share(call.y - call.height / 2),
  left: share(call.x - call.width / 2),
  width: share(call.width),
  height: share(call.height),
};

const THICK = PHONE_DEPTH.back + PHONE_DEPTH.front;
const MIDDLE = (PHONE_DEPTH.back - PHONE_DEPTH.front) / 2;
/** Half the width of the frame and its corner radius, as shares of the height, measured on raw_GSM/smartphone.glb. */
const HALF = 0.2397;
const ROUND = 0.082;

/**
 * The metal side of the phone, as thick as the 3D one. A flat picture turned to 90 degrees
 * is a line; with this it is an edge, whichever picture is on it. One long strip and three
 * short ones around each corner.
 */
const strips = [
  { x: -HALF, y: 0, turn: 0, length: 1 - ROUND * 2 },
  ...[1, -1].flatMap((side) =>
    [15, 45, 75].map((degrees) => {
      const angle = ((180 + degrees) * Math.PI) / 180;
      const reach = ROUND * Math.cos(Math.PI / 12);
      return {
        x: -HALF + ROUND + Math.cos(angle) * reach,
        y: side * (-0.5 + ROUND + Math.sin(angle) * reach),
        turn: side * degrees,
        length: 2 * ROUND * Math.sin(Math.PI / 12) * 1.03,
      };
    }),
  ),
];
const size = (share: number) => `calc(var(--phone) * ${share.toFixed(5)})`;

/**
 * The open phone of the hero, in one piece: its picture, our logo on the processor, a real side
 * edge and, on the far side, its display. Nothing in it moves by itself.
 *
 * The two metal keys under the processor call the shop. They are part of the page, not of the
 * picture, and the scroll switches them off as soon as the phone starts to turn.
 */
export function Teardown({ picture }: { picture: string }) {
  const [first, second] = call.words;
  return (
    <div className={styles.phone} style={chipPlace}>
      {strips.map(({ x, y, turn, length }, i) => (
        <span
          key={i}
          className={styles.edge}
          data-main={i === 0}
          style={{
            width: size(THICK),
            height: size(length),
            margin: `${size(-length / 2)} 0 0 ${size(-THICK / 2)}`,
            transform: `translate3d(${size(x)}, ${size(y)}, ${size(MIDDLE)}) rotateZ(${turn}deg) rotateY(-90deg)`,
          }}
        />
      ))}
      <div className={styles.back} style={{ transform: `translateZ(${size(PHONE_DEPTH.back)})` }}>
        <Image src={picture} alt="" fill sizes="(orientation: portrait) 58vw, 40vh" preload />
        <div className={styles.chip}>
          <Logo className={styles.logo} title="ProfyGSM" />
        </div>
        <div data-calls className={styles.calls} style={callPlace}>
          <a href={site.phone.href} aria-label={`${first} la ${site.phone.display}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6.6 3.2 9.7 3l1.7 4.4-2 1.7a12.6 12.6 0 0 0 5.5 5.5l1.7-2 4.4 1.7-.2 3.1a3 3 0 0 1-3.2 2.8A15.9 15.9 0 0 1 3.8 6.4a3 3 0 0 1 2.8-3.2Z" />
            </svg>
            {first}
          </a>
          <a href={site.phone.href} aria-label={`${second}: sună la ${site.phone.display}`}>
            {second}
          </a>
        </div>
      </div>
      <Front />
    </div>
  );
}

/** What the phone shows if it has turned round and the 3D one is not there yet. */
function Front() {
  return (
    <svg
      className={styles.front}
      viewBox="0 0 486 1000"
      aria-hidden="true"
      style={{ transform: `translateZ(${size(-PHONE_DEPTH.front)}) rotateY(180deg)` }}
    >
      <defs>
        <radialGradient id="front-light" cx="0.62" cy="0.72" r="0.85">
          <stop offset="0" stopColor="#1f8fe0" />
          <stop offset="0.42" stopColor="#1a3f96" />
          <stop offset="1" stopColor="#0b1030" />
        </radialGradient>
      </defs>
      <rect x="3.3" width="479.4" height="1000" rx="82" fill="#aab0c0" />
      <rect x="9.3" y="6" width="467.4" height="988" rx="76" fill="#05070f" />
      <rect x="20.3" y="17" width="445.4" height="966" rx="66" fill="url(#front-light)" />
      <rect x="188" y="40" width="110" height="32" rx="16" fill="#05070f" />
    </svg>
  );
}

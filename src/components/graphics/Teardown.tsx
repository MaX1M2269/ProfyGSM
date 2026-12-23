import Image from "next/image";
import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/Logo";
import { hero } from "@/content/hero";
import { PHONE_DEPTH } from "@/three/framing";
import styles from "./Teardown.module.css";

const { chip } = hero;
export const chipPlace = { "--chip-x": chip.x, "--chip-y": chip.y, "--chip-size": chip.size } as CSSProperties;

const THICK = PHONE_DEPTH.back + PHONE_DEPTH.front;
const MIDDLE = (PHONE_DEPTH.back - PHONE_DEPTH.front) / 2;
/** Half the width and the corner radius, as shares of the height. */
const HALF = 0.243;
const ROUND = 0.0825;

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
 * The open phone of the hero: its picture, our logo on the processor, a real side edge and,
 * on the far side, its display. `data-depth` marks what the scroll moves apart, and how
 * high above the middle each layer rests, as a share of the phone's height.
 */
export function Teardown({ picture }: { picture: string | null }) {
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
      {picture ? (
        <div className={styles.layer} data-depth={PHONE_DEPTH.back} data-part={0}>
          <Image src={picture} alt="" fill sizes="(orientation: portrait) 58vw, 40vh" preload />
        </div>
      ) : (
        ["chassis", "parts", "shields"].map((name, i) => (
          <div key={name} className={styles.layer} data-depth={PHONE_DEPTH.back} data-part={[0, 0.02, 0.055][i]}>
            <Image src={`/images/teardown/${name}.svg`} alt="" fill unoptimized preload />
          </div>
        ))
      )}
      <div className={styles.layer} data-depth={PHONE_DEPTH.back} data-part={0.075}>
        <div className={styles.chip}>
          <Logo className={styles.logo} title="ProfyGSM" />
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
      <rect width="486" height="1000" rx="82" fill="#aab0c0" />
      <rect x="6" y="6" width="474" height="988" rx="76" fill="#05070f" />
      <rect x="17" y="17" width="452" height="966" rx="66" fill="url(#front-light)" />
      <rect x="188" y="40" width="110" height="32" rx="16" fill="#05070f" />
    </svg>
  );
}

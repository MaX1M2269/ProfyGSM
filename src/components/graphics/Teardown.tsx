import Image from "next/image";
import type { CSSProperties } from "react";
import { hero } from "@/content/hero";
import { PHONE_DEPTH } from "@/three/framing";
import styles from "./Teardown.module.css";

const { chip } = hero;
export const chipPlace = { "--chip-x": chip.x, "--chip-y": chip.y, "--chip-size": chip.size } as CSSProperties;

const THICK = PHONE_DEPTH.back + PHONE_DEPTH.front;
const MIDDLE = (PHONE_DEPTH.back - PHONE_DEPTH.front) / 2;
/** Half the width of the frame and its corner radius, as shares of the height, measured on raw_GSM/smartphone.glb. */
const HALF = 0.2397;
const ROUND = 0.082;

/**
 * The burgundy side of the phone, as thick as the 3D one. A flat picture turned to 90 degrees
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
 * The open phone of the hero as the page first shows it: its picture, the processor with our logo etched into
 * it, and a real side edge for the little it turns under a pointer. The 3D phone takes over from it.
 */
export function Teardown({ picture, die }: { picture: string; die: string }) {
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
        <Image src={picture} alt="" fill sizes="(max-width: 640px) 65vw, (orientation: portrait) 58vw, 40vh" preload fetchPriority="high" />
        <div className={styles.chip} style={{ backgroundImage: `url(${die})` }} role="img" aria-label="ProfyGSM" />
      </div>
    </div>
  );
}

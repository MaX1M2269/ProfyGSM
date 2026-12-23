import type { ReactNode } from "react";
import type { DeviceId } from "@/content/services";
import styles from "./DeviceDrawing.module.css";

/**
 * Shown instead of the 3D models where WebGL is not available.
 * Open-case drawings on a 400 grid. White is the body, navy the line,
 * blue the part we most often work on.
 */
const drawings: Record<DeviceId, ReactNode> = {
  smartphone: (
    <>
      <rect className={styles.body} x="112" y="20" width="176" height="360" rx="30" />
      <rect className={styles.line} x="126" y="34" width="148" height="332" rx="18" />
      <path className={styles.part} d="M140 48h120v96h-52v34h-68z" />
      <rect className={styles.chip} x="152" y="60" width="36" height="36" />
      <rect className={styles.chip} x="200" y="60" width="22" height="22" />
      <rect className={styles.chip} x="200" y="92" width="46" height="14" />
      <rect className={styles.chip} x="152" y="108" width="24" height="52" />
      <circle className={styles.body} cx="238" cy="164" r="12" />
      <rect className={styles.body} x="140" y="192" width="120" height="128" rx="6" />
      <path className={styles.line} d="M156 212h88M156 230h54" />
      <rect className={styles.line} x="140" y="332" width="42" height="22" rx="4" />
      <rect className={styles.chip} x="188" y="338" width="24" height="12" rx="5" />
      <rect className={styles.line} x="218" y="332" width="42" height="22" rx="4" />
    </>
  ),
  tablet: (
    <>
      <rect className={styles.body} x="62" y="24" width="276" height="352" rx="22" />
      <rect className={styles.line} x="78" y="44" width="244" height="312" rx="6" />
      <rect className={styles.body} x="94" y="150" width="96" height="190" rx="5" />
      <rect className={styles.body} x="210" y="150" width="96" height="190" rx="5" />
      <path className={styles.part} d="M94 58h212v40h-60v36h-70v-36H94z" />
      <rect className={styles.chip} x="108" y="68" width="30" height="20" />
      <rect className={styles.chip} x="188" y="68" width="42" height="42" />
      <rect className={styles.chip} x="258" y="68" width="34" height="14" />
      <path className={styles.line} d="M110 170h64M110 186h40M226 170h64M226 186h40" />
      <circle className={styles.chip} cx="200" cy="34" r="4" />
    </>
  ),
  laptop: (
    <>
      <path className={styles.body} d="M74 60h252a10 10 0 0 1 10 10v166H64V70a10 10 0 0 1 10-10z" />
      <rect className={styles.part} x="80" y="76" width="240" height="144" />
      <path className={styles.lineLight} d="M212 76l-26 54 34 18-30 72M220 148l58 26" />
      <path className={styles.body} d="M64 236h272l44 92a10 10 0 0 1-9 14H29a10 10 0 0 1-9-14z" />
      <path className={styles.line} d="M80 252h240M72 268h256M64 284h272M112 246v44M152 246v44M192 246v44M232 246v44M272 246v44" />
      <path className={styles.line} d="M158 302h84l6 24h-96z" />
    </>
  ),
  desktop: (
    <>
      <rect className={styles.body} x="82" y="20" width="236" height="350" rx="8" />
      <rect className={styles.line} x="98" y="36" width="156" height="226" />
      <rect className={styles.chip} x="116" y="52" width="66" height="66" />
      <circle className={styles.body} cx="149" cy="85" r="24" />
      <path className={styles.line} d="M149 85v-20M149 85l17 10M149 85l-17 10" />
      <path className={styles.line} d="M200 52v66M212 52v66M224 52v66M236 52v66" />
      <rect className={styles.part} x="98" y="146" width="188" height="46" />
      <circle className={styles.body} cx="140" cy="169" r="15" />
      <circle className={styles.body} cx="184" cy="169" r="15" />
      <circle className={styles.body} cx="228" cy="169" r="15" />
      <rect className={styles.line} x="98" y="278" width="110" height="76" />
      <circle className={styles.line} cx="153" cy="316" r="26" />
      <path className={styles.line} d="M226 286h76M226 306h76M226 326h76M226 346h76" />
      <path className={styles.line} d="M272 52h30M272 72h30" />
    </>
  ),
  console: (
    <>
      <rect className={styles.body} x="66" y="22" width="132" height="300" rx="8" />
      <circle className={styles.part} cx="132" cy="90" r="46" />
      <circle className={styles.body} cx="132" cy="90" r="14" />
      <path className={styles.line} d="M132 76V46M144 97l27 15M120 97l-27 15" />
      <path className={styles.line} d="M86 162h92M86 178h92M86 194h92M86 210h92" />
      <rect className={styles.chip} x="86" y="288" width="52" height="8" rx="3" />
      <circle className={styles.chip} cx="172" cy="292" r="7" />
      <path
        className={styles.body}
        d="M206 256c-26 0-38 26-44 62-5 30-4 60 14 60 20 0 26-32 50-32h40c24 0 30 32 50 32 18 0 19-30 14-60-6-36-18-62-44-62-10 0-14 8-22 8h-36c-8 0-12-8-22-8z"
      />
      <circle className={styles.line} cx="208" cy="294" r="13" />
      <circle className={styles.line} cx="264" cy="318" r="13" />
      <path className={styles.line} d="M226 306v22M215 317h22" />
      <circle className={styles.chip} cx="286" cy="282" r="5" />
      <circle className={styles.chip} cx="298" cy="294" r="5" />
      <circle className={styles.chip} cx="274" cy="294" r="5" />
      <circle className={styles.chip} cx="286" cy="306" r="5" />
    </>
  ),
  "audio-tv": (
    <>
      <rect className={styles.body} x="24" y="62" width="244" height="164" rx="18" />
      <rect className={styles.part} x="40" y="78" width="212" height="132" rx="4" />
      <path className={styles.lineLight} d="M40 176l60-34 44 26 108-62M144 168v42M100 142V78" />
      <path className={styles.chip} d="M176 100a18 18 0 0 1 18 18c0 13-18 32-18 32s-18-19-18-32a18 18 0 0 1 18-18z" />
      <path className={styles.line} d="M122 226l-14 28h76l-14-28" />
      <rect className={styles.body} x="224" y="136" width="142" height="236" rx="8" />
      <circle className={styles.line} cx="295" cy="184" r="24" />
      <circle className={styles.chip} cx="295" cy="184" r="8" />
      <circle className={styles.line} cx="295" cy="288" r="54" />
      <circle className={styles.line} cx="295" cy="288" r="38" />
      <circle className={styles.chip} cx="295" cy="288" r="14" />
    </>
  ),
};

export function DeviceDrawing({ id, className }: { id: DeviceId; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 400" aria-hidden="true">
      {drawings[id]}
    </svg>
  );
}

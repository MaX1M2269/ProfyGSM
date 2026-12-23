import type { ReactNode } from "react";

/** Backs of four phones, drawn in millimetres so their sizes are true to each other. */
export type Phone = {
  id: string;
  name: string;
  width: number;
  height: number;
  round: number;
  /** The metal around it, from its lit side to its dark side. */
  metal: [string, string, string];
  back: [string, string, string];
  /** Side keys as they lie from behind: which side, from where, how long. */
  keys: [side: "left" | "right", top: number, length: number][];
  /** What the case leaves open, as path data. */
  opening: string;
  camera: ReactNode;
};

/* ------------------------------------------------------------------ shapes */

const n = (value: number) => Number(value.toFixed(3));
const hole = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(r * 2)} 0a${r} ${r} 0 1 0 ${n(-r * 2)} 0Z`;
/** A rounded box whose corners ease into the sides, as they do on the real ones. */
const block = (x: number, y: number, w: number, h: number, r: number) => {
  const far = Math.min(r * 1.28, w / 2, h / 2);
  const near = (r * 2.344 - far) / 3;
  const [a, b] = [n(far), n(near)];
  const [c, d, e] = [n(far - near), n(w - far * 2), n(h - far * 2)];
  return `M${n(x + far)} ${n(y)}h${d}c${c} 0 ${a} ${b} ${a} ${a}v${e}c0 ${c} ${-b} ${a} ${-a} ${a}h${-d}c${-c} 0 ${-a} ${-b} ${-a} ${-a}v${-e}c0 ${-c} ${b} ${-a} ${a} ${-a}Z`;
};
const TRIANGLE = "M21 6.5C27 6.5 33 9 47 17.5C57 23.5 57 34 47.5 40C41 44 36 48.5 31.5 55C25.5 63.5 12.5 62 9.5 51.5C6.5 41 6 32 7 21C7.8 12 12.5 6.5 21 6.5Z";

/** The same "random" on the server and in the browser, for textures. */
function chance(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
const speck = 9;
const specks = (count: number, seed: number) => {
  const next = chance(seed);
  return Array.from({ length: count }, () => `M${n(next() * speck)} ${n(next() * speck)}h0`).join("");
};
const hide = 14.4;
/** Pebbled leather: small uneven cells, each with a dark crease below and a lit edge above. */
const grain = (() => {
  const next = chance(95);
  const [creases, lights]: [string[], string[]] = [[], []];
  const step = 1.2;
  for (let i = 0; i < 144; i++) {
    const x = ((i % 12) + (Math.floor(i / 12) % 2) / 2 + 0.25 + (next() - 0.5) * 0.36) * step;
    const y = (Math.floor(i / 12) + 0.5 + (next() - 0.5) * 0.36) * step;
    const [a, b, turn] = [0.5 + next() * 0.16, 0.42 + next() * 0.14, Math.round(next() * 90 - 45)];
    // Cells on the border are drawn on both sides of it, so the tiles join.
    for (const [dx, dy] of [[0, 0], ...(x > hide - 0.9 ? [[-hide, 0] as const] : []), ...(y > hide - 0.9 ? [[0, -hide] as const] : [])] as const) {
      const [left, right, level] = [n(x + dx - a), n(x + dx + a), n(y + dy)];
      creases.push(`M${left} ${level}A${n(a)} ${n(b)} ${turn} 0 0 ${right} ${level}`);
      lights.push(`M${left} ${level}A${n(a)} ${n(b)} ${turn} 0 1 ${right} ${level}`);
    }
  }
  return { creases: creases.join(""), lights: lights.join("") };
})();

/* ------------------------------------------------------------------ light and materials, shared by all drawings */

const Stops = ({ of }: { of: (readonly [at: number, color: string, opacity?: number])[] }) =>
  of.map(([at, color, opacity]) => <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />);
const slant = { x1: 0, y1: 0, x2: 1, y2: 1 };

/** Everything the drawings refer to by name. Placed on the page once. */
export function Materials() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        <linearGradient id="m-rim" {...slant}>
          <Stops of={[[0, "#fff", 0.95], [0.3, "#fff", 0.12], [0.62, "#000", 0.05], [1, "#000", 0.42]]} />
        </linearGradient>
        <linearGradient id="m-well" {...slant}>
          <Stops of={[[0, "#000", 0.75], [0.5, "#000", 0.32], [0.8, "#fff", 0.1], [1, "#fff", 0.5]]} />
        </linearGradient>
        <linearGradient id="m-sheen" x1="0" y1="0" x2="1" y2=".62">
          <Stops of={[[0, "#fff", 0.3], [0.24, "#fff", 0.1], [0.45, "#fff", 0.02], [0.72, "#000", 0], [1, "#000", 0.16]]} />
        </linearGradient>
        <linearGradient id="m-gloss" x1="0" y1="0" x2="1" y2=".55">
          <Stops of={[[0, "#fff", 0.34], [0.3, "#fff", 0.16], [0.301, "#fff", 0.03], [0.36, "#fff", 0.03], [0.361, "#fff", 0.12], [0.4, "#fff", 0.08], [0.401, "#fff", 0], [1, "#fff", 0.05]]} />
        </linearGradient>
        <linearGradient id="m-ring" {...slant}>
          <Stops of={[[0, "#fbfcfd"], [0.22, "#8e939d"], [0.46, "#eef0f3"], [0.7, "#767b86"], [1, "#c9ccd3"]]} />
        </linearGradient>
        <linearGradient id="m-ring-dark" {...slant}>
          <Stops of={[[0, "#a4a8b0"], [0.24, "#34363c"], [0.5, "#777b84"], [0.74, "#1f2126"], [1, "#5b5e66"]]} />
        </linearGradient>
        <linearGradient id="m-ring-gold" {...slant}>
          <Stops of={[[0, "#fff1cf"], [0.25, "#a27a3c"], [0.5, "#f1d59b"], [0.75, "#7c5a27"], [1, "#d4b06c"]]} />
        </linearGradient>
        <radialGradient id="m-glass" cx=".44" cy=".4" r=".66">
          <Stops of={[[0, "#22356f"], [0.38, "#0f1836"], [0.75, "#05070f"], [1, "#020307"]]} />
        </radialGradient>
        <radialGradient id="m-violet">
          <Stops of={[[0, "#8b5cf0", 0.75], [0.5, "#5b35b8", 0.35], [1, "#5b35b8", 0]]} />
        </radialGradient>
        <radialGradient id="m-azure">
          <Stops of={[[0, "#52b2f5", 0.7], [0.5, "#2674c9", 0.32], [1, "#2674c9", 0]]} />
        </radialGradient>
        <radialGradient id="m-shade">
          <Stops of={[[0, "#000", 0.7], [0.78, "#000", 0.42], [1, "#000", 0]]} />
        </radialGradient>
        <radialGradient id="m-led" cx=".42" cy=".38" r=".7">
          <Stops of={[[0, "#fffef6"], [0.5, "#fbe9b8"], [0.85, "#d8b566"], [1, "#a5823d"]]} />
        </radialGradient>
        <linearGradient id="m-silicone" x1=".1" y1="0" x2=".9" y2="1">
          <Stops of={[[0, "#8ea3b6"], [0.5, "#869baf"], [1, "#7d93a8"]]} />
        </linearGradient>
        <radialGradient id="m-soft" cx=".26" cy=".2" r=".85">
          <Stops of={[[0, "#fff", 0.2], [0.45, "#fff", 0.06], [1, "#fff", 0]]} />
        </radialGradient>
        <linearGradient id="m-leather" x1=".1" y1="0" x2=".9" y2="1">
          <Stops of={[[0, "#a56a42"], [0.5, "#8f5835"], [1, "#774527"]]} />
        </linearGradient>
        <linearGradient id="m-shell" x1=".1" y1="0" x2=".9" y2="1">
          <Stops of={[[0, "#3a3e4b"], [0.45, "#2a2d38"], [1, "#1c1e27"]]} />
        </linearGradient>
        <linearGradient id="m-tpu" x1=".1" y1="0" x2=".9" y2="1">
          <Stops of={[[0, "#24262f"], [1, "#0d0e13"]]} />
        </linearGradient>
        <pattern id="m-touch" width={speck} height={speck} patternUnits="userSpaceOnUse">
          <path d={specks(210, 7)} stroke="#fff" strokeOpacity=".16" strokeWidth=".2" strokeLinecap="round" />
          <path d={specks(210, 19)} stroke="#1f2c3a" strokeOpacity=".15" strokeWidth=".2" strokeLinecap="round" />
        </pattern>
        <pattern id="m-grain" width={hide} height={hide} patternUnits="userSpaceOnUse">
          <path d={grain.creases} fill="none" stroke="#3b1c0b" strokeOpacity=".42" strokeWidth=".2" />
          <path d={grain.lights} fill="none" stroke="#ffd9b0" strokeOpacity=".2" strokeWidth=".13" />
        </pattern>
      </defs>
    </svg>
  );
}

/** Rounds the edge of a flat shape: a few lines, each further in and fainter. */
function Roll({ shape, color, strength, steps = 5, by = 0.75 }: { shape: (inset: number) => string; color: string; strength: number; steps?: number; by?: number }) {
  return Array.from({ length: steps }, (_, i) => (
    <path key={i} d={shape((i + 0.5) * by)} fill="none" stroke={color} strokeOpacity={n(strength * (1 - i / steps) ** 1.6)} strokeWidth={by * 1.06} />
  ));
}

/* ------------------------------------------------------------------ cameras */

/** A lens under sapphire: turned ring, stepped barrel, coated glass, and one window reflected in it. */
function Lens({ x, y, r, ring = "m-ring", proud = true }: { x: number; y: number; r: number; ring?: string; proud?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      {proud && <circle cx=".06" cy=".14" r="1.17" fill="url(#m-shade)" />}
      <circle r="1" fill={`url(#${ring})`} />
      <circle r=".985" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".025" />
      <circle r=".885" fill="#0a0b0f" />
      <circle r=".885" fill="none" stroke="url(#m-well)" strokeWidth=".05" />
      <circle r=".77" fill="none" stroke="#23262f" strokeWidth=".045" />
      <circle r=".69" fill="none" stroke="#16181f" strokeWidth=".05" />
      <circle r=".63" fill="url(#m-glass)" />
      <circle cx=".19" cy=".24" r=".37" fill="url(#m-violet)" />
      <circle cx="-.2" cy="-.2" r=".4" fill="url(#m-azure)" />
      <circle r=".4" fill="none" stroke="#000" strokeOpacity=".6" strokeWidth=".07" />
      <circle r=".35" fill="none" stroke="#7f95e8" strokeOpacity=".35" strokeWidth=".018" />
      <circle r=".25" fill="#030409" />
      <circle r=".25" fill="none" stroke="#3c4d92" strokeOpacity=".7" strokeWidth=".02" />
      <path d="M-.5-.1C-.48-.3-.31-.47-.11-.5L-.15-.33C-.24-.3-.31-.23-.34-.13Z" fill="#fff" fillOpacity=".62" />
      <ellipse cx=".18" cy=".2" rx=".07" ry=".045" transform="rotate(-45 .18 .2)" fill="#e6eeff" fillOpacity=".75" />
      <path d="M-.56.27A.62.62 0 0 0 .1.61" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth=".03" strokeLinecap="round" />
    </g>
  );
}

const Flash = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <circle r="1" fill="#5d6068" />
    <circle r=".88" fill="url(#m-led)" />
    <path d="M-.6 0H.6M0-.6V.6" stroke="#b08c45" strokeOpacity=".4" strokeWidth=".08" />
    <ellipse cx="-.28" cy="-.34" rx=".34" ry=".2" transform="rotate(-38 -.28 -.34)" fill="#fff" fillOpacity=".85" />
  </g>
);
const Sensor = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r})`}>
    <circle r="1" fill="#0a0a10" />
    <circle r=".97" fill="none" stroke="url(#m-well)" strokeWidth=".09" />
    <circle cx="-.2" cy="-.05" r=".34" fill="#1f1638" />
    <ellipse cx="-.32" cy="-.36" rx=".3" ry=".14" transform="rotate(-32 -.32 -.36)" fill="#fff" fillOpacity=".3" />
  </g>
);

/** A raised island: its shadow on the back, its wall, and its lit top. */
function Island({ d, fill, ring }: { d: string; fill: string; ring?: string }) {
  return (
    <>
      <path d={d} fill="#000" fillOpacity=".16" transform="translate(.5 1.5)" />
      <path d={d} fill="#000" fillOpacity=".26" transform="translate(.25 .7)" />
      <path d={d} fill={fill} />
      <path d={d} fill="url(#m-sheen)" />
      {ring && <path d={d} fill="none" stroke={`url(#${ring})`} strokeWidth="1.1" />}
      <path d={d} fill="none" stroke="url(#m-rim)" strokeWidth=".45" />
    </>
  );
}

export const phones: Phone[] = [
  {
    id: "iphone",
    name: "iPhone",
    width: 71.9,
    height: 150,
    round: 12.3,
    metal: ["#8b95a8", "#5a6478", "#363e4e"],
    back: ["#566074", "#454e61", "#343b4b"],
    keys: [["left", 44, 16], ["right", 29, 6], ["right", 41.5, 11], ["right", 55.8, 11]],
    opening: block(1.9, 1.9, 68.1, 41.4, 11.4),
    camera: (
      <>
        <Island d={block(2.4, 2.4, 67.1, 40.2, 10.9)} fill="#4d576b" />
        <Lens x={14.4} y={13} r={8.1} />
        <Lens x={14.4} y={32} r={8.1} />
        <Lens x={31.6} y={22.5} r={8.1} />
        <Flash x={59.4} y={12.6} r={2.95} />
        <Sensor x={59.4} y={32.4} r={3.3} />
        <circle cx="59.4" cy="22.6" r=".62" fill="#0a0b0f" />
      </>
    ),
  },
  {
    id: "samsung",
    name: "Samsung S25 Ultra",
    width: 77.6,
    height: 162.8,
    round: 7.2,
    metal: ["#e2e4e8", "#a2a6ae", "#6d717b"],
    back: ["#90949d", "#7b7f89", "#666a74"],
    keys: [["left", 34, 21], ["left", 61.5, 11.5]],
    opening: [hole(14.5, 16, 8.7), hole(14.5, 36, 8.7), hole(14.5, 56, 8.7), hole(32.8, 26, 6.5), hole(32.8, 43, 4.6)].join(""),
    camera: (
      <>
        <Lens x={14.5} y={16} r={7.9} ring="m-ring-dark" />
        <Lens x={14.5} y={36} r={7.9} ring="m-ring-dark" />
        <Lens x={14.5} y={56} r={7.9} ring="m-ring-dark" />
        <Lens x={32.8} y={26} r={5.6} ring="m-ring-dark" />
        <Flash x={32.8} y={41.2} r={1.75} />
        <Sensor x={32.8} y={45.4} r={1.25} />
      </>
    ),
  },
  {
    id: "huawei",
    name: "Huawei Pura",
    width: 75.1,
    height: 162.6,
    round: 11,
    metal: ["#e9d2a4", "#a98748", "#6b5226"],
    back: ["#3d3733", "#2c2825", "#1f1c1a"],
    keys: [["left", 33, 21], ["left", 61, 11]],
    opening: "M21 4.5C28 4.5 34 7.2 48 15.8C60 23 60 35 48.5 41.7C42.5 45.3 37.5 49.7 33 56.2C26 66.3 11 64.5 7.6 52C4.5 41.3 4 32 5 20.8C6 10.7 11.5 4.5 21 4.5Z",
    camera: (
      <>
        <Island d={TRIANGLE} fill="#1c1a19" ring="m-ring-gold" />
        <Lens x={19.7} y={19.7} r={9} ring="m-ring-gold" />
        <Lens x={42.4} y={28.6} r={7.3} ring="m-ring-dark" />
        <Lens x={20.3} y={47} r={7.7} ring="m-ring-dark" />
        <Flash x={33.4} y={15.8} r={1.7} />
        <Sensor x={31} y={36} r={1.3} />
      </>
    ),
  },
  {
    id: "pixel",
    name: "Google Pixel",
    width: 72,
    height: 152.8,
    round: 12.6,
    metal: ["#ffffff", "#c9ccd1", "#8f949d"],
    back: ["#edeeef", "#dfe1e4", "#cdd0d5"],
    keys: [["left", 40, 11], ["left", 56, 21]],
    opening: block(3, 20.6, 66, 24.8, 12.2),
    camera: (
      <>
        <Island d={block(4, 21.8, 64, 22.4, 11.1)} fill="#d9dbdf" ring="m-ring" />
        <path d={block(6.3, 24.1, 50.4, 17.8, 8.8)} fill="#07080c" />
        <path d={block(6.3, 24.1, 50.4, 17.8, 8.8)} fill="url(#m-gloss)" fillOpacity=".5" />
        <path d={block(6.3, 24.1, 50.4, 17.8, 8.8)} fill="none" stroke="url(#m-well)" strokeWidth=".5" />
        <Lens x={15.4} y={33} r={7.1} ring="m-ring-dark" proud={false} />
        <Lens x={31.4} y={33} r={7.1} ring="m-ring-dark" proud={false} />
        <Lens x={47.4} y={33} r={7.1} ring="m-ring-dark" proud={false} />
        <Flash x={62} y={29.6} r={2.2} />
        <Sensor x={62} y={36.8} r={1.8} />
      </>
    ),
  },
];

export const finishes = [
  { id: "silicon", name: "Silicon" },
  { id: "transparent", name: "Transparent" },
  { id: "piele", name: "Piele" },
  { id: "antisoc", name: "Antișoc" },
] as const;
export type FinishId = (typeof finishes)[number]["id"];

/** Room around the phone for the case, in millimetres. */
export const RIM = 4;
export const viewBox = ({ width, height }: Phone) => `${-RIM} ${-RIM} ${width + RIM * 2} ${height + RIM * 2}`;

/** Side keys, on the phone's edge or raised out of a case. */
const Keys = ({ phone, out, wide, fill }: { phone: Phone; out: number; wide: number; fill: string }) =>
  phone.keys.map(([side, top, length]) => {
    const x = side === "left" ? -out : phone.width + out - wide;
    return (
      <g key={`${side}${top}`}>
        <rect x={x} y={top} width={wide} height={length} rx={wide * 0.45} fill={fill} />
        <rect x={x} y={top} width={wide} height={length} rx={wide * 0.45} fill="none" stroke="url(#m-rim)" strokeWidth=".18" />
      </g>
    );
  });

export function PhoneBack({ phone, className }: { phone: Phone; className?: string }) {
  const { id, width: w, height: h, round, metal, back, camera } = phone;
  const glass = (inset: number) => block(1.05 + inset, 1.05 + inset, w - 2.1 - inset * 2, h - 2.1 - inset * 2, Math.max(1, round - 1.05 - inset));
  return (
    <svg className={className} viewBox={viewBox(phone)} aria-hidden="true">
      <defs>
        <linearGradient id={`metal-${id}`} x1="0" y1="0" x2="1" y2=".25">
          <Stops of={[[0, metal[1]], [0.012, metal[0]], [0.05, metal[1]], [0.5, metal[0]], [0.94, metal[1]], [0.985, metal[2]], [1, metal[1]]]} />
        </linearGradient>
        <linearGradient id={`back-${id}`} x1=".05" y1="0" x2=".95" y2="1">
          <Stops of={[[0, back[0]], [0.48, back[1]], [1, back[2]]]} />
        </linearGradient>
      </defs>
      <Keys phone={phone} out={0.55} wide={1.3} fill={metal[1]} />
      <path d={block(0, 0, w, h, round)} fill={`url(#metal-${id})`} />
      <path d={block(0.16, 0.16, w - 0.32, h - 0.32, round - 0.16)} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth=".2" />
      {/* Antenna breaks, cut across the frame only */}
      <path d={`M0 17.5h1.05M${w - 1.05} 17.5h1.05M0 ${h - 17.5}h1.05M${w - 1.05} ${h - 17.5}h1.05`} stroke={metal[2]} strokeWidth=".75" />
      <path d={glass(-0.22)} fill="#0b0c10" fillOpacity=".72" />
      <path d={glass(0)} fill={`url(#back-${id})`} />
      <Roll shape={glass} color="#000" strength={0.1} steps={4} by={0.5} />
      <path d={glass(0)} fill="url(#m-sheen)" />
      <path d={glass(0.12)} fill="none" stroke="url(#m-rim)" strokeOpacity=".7" strokeWidth=".24" />
      {camera}
    </svg>
  );
}

/**
 * The lip around the camera. It stands up from the case: lit outside at the top left, dark
 * inside there, with a shadow that falls on the phone below.
 */
function Lip({ opening, color, wide }: { opening: string; color: string; wide: number }) {
  return (
    <>
      <path d={opening} fill="none" stroke="#000" strokeOpacity=".2" strokeWidth={wide + 1.5} transform="translate(.35 .7)" />
      <path d={opening} fill="none" stroke={color} strokeWidth={wide} />
      <path d={opening} fill="none" stroke="url(#m-rim)" strokeOpacity=".75" strokeWidth={wide} />
      <path d={opening} fill="none" stroke="url(#m-well)" strokeWidth={wide * 0.28} />
    </>
  );
}

/** The four materials. Every case is the phone's own outline, a little larger, with its own opening. */
export function CaseBack({ phone, finish, className }: { phone: Phone; finish: FinishId; className?: string }) {
  const { width: w, height: h, round, opening } = phone;
  const over = { silicon: 1.8, transparent: 1.7, piele: 1.9, antisoc: 3 }[finish];
  /** The outline, moved inwards by some millimetres. */
  const shape = (inset: number) => {
    const by = over - inset;
    return block(-by, -by, w + by * 2, h + by * 2, Math.max(1.5, round + by));
  };
  const cut = (d: string) => `${d}${opening}`;
  const face = (fill: string, inset = 0) => <path d={cut(shape(inset))} fill={fill} fillRule="evenodd" />;

  return (
    <svg className={className} viewBox={viewBox(phone)} aria-hidden="true">
      {finish === "silicon" && (
        <>
          <Keys phone={phone} out={over + 0.5} wide={1.6} fill="#8297ab" />
          {face("#657b90")}
          {face("url(#m-silicone)", 0.35)}
          {face("url(#m-touch)", 0.35)}
          <Roll shape={(inset) => shape(inset + 0.35)} color="#4c6176" strength={0.24} steps={6} by={0.62} />
          {face("url(#m-soft)", 0.35)}
          <path d={shape(0.6)} fill="none" stroke="url(#m-rim)" strokeOpacity=".5" strokeWidth=".5" />
          <Lip opening={opening} color="#91a5b7" wide={1.7} />
        </>
      )}

      {finish === "transparent" && (
        <>
          <Keys phone={phone} out={over + 0.45} wide={1.5} fill="#dfe7ee" />
          {face("rgb(255 255 255 / .13)")}
          {/* The wall seen through itself: it bends the light twice, so it shows as bands */}
          <path d={`${shape(0)}${shape(2.5)}`} fill="#eaf0f5" fillOpacity=".5" fillRule="evenodd" />
          <path d={shape(0.12)} fill="none" stroke="#7f90a3" strokeOpacity=".75" strokeWidth=".24" />
          <path d={shape(0.6)} fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth=".6" />
          <path d={shape(1.15)} fill="none" stroke="#9fb0c1" strokeOpacity=".5" strokeWidth=".3" />
          <path d={shape(2.4)} fill="none" stroke="#8ea0b3" strokeOpacity=".5" strokeWidth=".2" />
          <path d={shape(2.65)} fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth=".26" />
          {/* Air cushions in the corners */}
          {[[1, 1, 0, 0], [-1, 1, w, 0], [1, -1, 0, h], [-1, -1, w, h]].map(([x, y, a, b]) => {
            const r = round + 0.6;
            return (
              <g key={`${x}${y}`} transform={`translate(${a} ${b}) scale(${x} ${y})`} fill="none" strokeLinecap="round">
                <path d={`M.2 ${r + 3}V${r}A${r} ${r} 0 0 1 ${r} .2H${r + 3}`} stroke="#8c9db0" strokeOpacity=".34" strokeWidth="2" />
                <path d={`M-.2 ${r + 3}V${r}A${r + 0.4} ${r + 0.4} 0 0 1 ${r} -.2H${r + 3}`} stroke="#fff" strokeOpacity=".85" strokeWidth=".6" />
              </g>
            );
          })}
          {/* The magnet ring printed on the inside */}
          <g fill="none" stroke="#fff" transform={`translate(${w / 2} ${h * 0.57})`}>
            <circle r="22.6" strokeOpacity=".66" strokeWidth="3.6" />
            <circle r="24.5" stroke="#8b9bad" strokeOpacity=".42" strokeWidth=".2" />
            <circle r="20.7" stroke="#8b9bad" strokeOpacity=".42" strokeWidth=".2" />
            <path d="M0 29.5v11" strokeOpacity=".66" strokeWidth="3.6" />
          </g>
          {face("url(#m-gloss)", 2.6)}
          <Lip opening={opening} color="#e9eff4" wide={1.3} />
        </>
      )}

      {finish === "piele" && (
        <>
          <Keys phone={phone} out={over + 0.45} wide={1.6} fill="#7d492a" />
          {face("#4d2a15")}
          {face("url(#m-leather)", 0.4)}
          {face("url(#m-grain)", 0.4)}
          <Roll shape={(inset) => shape(inset + 0.4)} color="#35180a" strength={0.42} steps={7} by={0.7} />
          {face("url(#m-soft)", 0.4)}
          <path d={shape(0.65)} fill="none" stroke="url(#m-rim)" strokeOpacity=".4" strokeWidth=".45" />
          {/* The seam: a pressed groove, needle holes, then thread with its own shadow */}
          <g fill="none" strokeLinecap="round">
            <path d={shape(4.1)} stroke="#2f1507" strokeOpacity=".34" strokeWidth="1.25" />
            <path d={shape(4.1)} stroke="#ffd8b0" strokeOpacity=".16" strokeWidth=".2" transform="translate(.3 .7)" />
            <path d={shape(4.1)} stroke="#1f0d04" strokeDasharray="0 3.4" strokeDashoffset="-2.86" strokeWidth=".7" />
            <path d={shape(4.1)} stroke="#2a1206" strokeOpacity=".6" strokeDasharray="2.3 1.1" strokeWidth=".72" transform="translate(.12 .26)" />
            <path d={shape(4.1)} stroke="#d9b48a" strokeDasharray="2.3 1.1" strokeWidth=".62" />
            <path d={shape(4.1)} stroke="#fff0dc" strokeOpacity=".55" strokeDasharray="1.5 1.9" strokeDashoffset="-.4" strokeWidth=".18" transform="translate(-.06 -.14)" />
          </g>
          <Lip opening={opening} color="#6b3b20" wide={1.8} />
        </>
      )}

      {finish === "antisoc" && <Rugged phone={phone} cut={cut} shape={shape} over={over} />}
    </svg>
  );
}

/** Two parts: a soft frame with thick, notched corners, and a hard plate set into it. */
function Rugged({ phone, cut, shape, over }: { phone: Phone; cut: (d: string) => string; shape: (inset: number) => string; over: number }) {
  const { width: w, height: h, round, opening } = phone;
  // The plate has cut corners, so the frame can be thicker there.
  const [a, b] = [2.6, round * 0.92 + 3];
  const plate = `M${b} ${a}H${n(w - b)}L${n(w - a)} ${b}V${n(h - b)}L${n(w - b)} ${n(h - a)}H${b}L${a} ${n(h - b)}V${b}Z`;
  const [from, count, step] = [h * 0.66, 9, 3.1];
  const grooves = Array.from({ length: count }, (_, i) => `M${n(w * 0.2)} ${n(from + i * step)}H${n(w * 0.8)}`).join("");
  const grip = Array.from({ length: 13 }, (_, i) => `M-${over - 0.15} ${n(h * 0.42 + i * 2.5)}h1.7M${n(w + over - 1.85)} ${n(h * 0.42 + i * 2.5)}h1.7`).join("");
  const r = round + 0.9;
  return (
    <>
      <Keys phone={phone} out={over + 0.4} wide={2} fill="#1c1e26" />
      <path d={cut(shape(0))} fill="url(#m-tpu)" fillRule="evenodd" />
      <Roll shape={(inset) => shape(inset + 0.1)} color="#5a5f70" strength={0.22} steps={4} by={0.55} />
      {[[1, 1, 0, 0], [-1, 1, w, 0], [1, -1, 0, h], [-1, -1, w, h]].map(([x, y, left, top]) => (
        <g key={`${x}${y}`} transform={`translate(${left} ${top}) scale(${x} ${y})`} fill="none">
          <path d={`M-1.3 ${r + 12}V${r}A${r + 1.3} ${r + 1.3} 0 0 1 ${r} -1.3H${r + 12}`} stroke="#0a0b0f" strokeWidth="3.6" strokeLinecap="round" />
          <path d={`M-1.3 ${r + 12}V${r}A${r + 1.3} ${r + 1.3} 0 0 1 ${r} -1.3H${r + 12}`} stroke="#343846" strokeWidth="2.5" strokeLinecap="round" />
          <path d={`M-1.3 ${r + 9}V${r}A${r + 1.3} ${r + 1.3} 0 0 1 ${r} -1.3H${r + 9}`} stroke="#0c0d12" strokeWidth="2.5" strokeDasharray=".55 2.3" />
        </g>
      ))}
      <path d={shape(0.12)} fill="none" stroke="url(#m-rim)" strokeOpacity=".5" strokeWidth=".32" />
      <path d={grip} stroke="#050609" strokeWidth=".9" strokeLinecap="round" />
      <path d={grip} stroke="#6a7082" strokeOpacity=".5" strokeWidth=".22" strokeLinecap="round" transform="translate(0 .55)" />

      <path d={plate} fill="none" stroke="#000" strokeOpacity=".55" strokeWidth="1.5" />
      <path d={cut(plate)} fill="url(#m-shell)" fillRule="evenodd" />
      <path d={cut(plate)} fill="url(#m-touch)" fillOpacity=".7" fillRule="evenodd" />
      <path d={cut(plate)} fill="url(#m-soft)" fillOpacity=".7" fillRule="evenodd" />
      <path d={plate} fill="none" stroke="url(#m-rim)" strokeOpacity=".62" strokeWidth=".42" />
      <path d={grooves} stroke="#0a0b10" strokeWidth="1.25" strokeLinecap="round" />
      <path d={grooves} stroke="#7b8195" strokeOpacity=".42" strokeWidth=".24" strokeLinecap="round" transform="translate(0 .72)" />
      {[[b * 0.62, h - b * 0.62], [w - b * 0.62, h - b * 0.62]].map(([x, y]) => (
        <g key={x} transform={`translate(${n(x!)} ${n(y!)})`}>
          <circle r="1.55" fill="#0b0c11" />
          <circle r="1.2" fill="url(#m-ring-dark)" />
          <path d="M0-.62.54-.31V.31L0 .62-.54.31V-.31Z" fill="#07080b" />
        </g>
      ))}
      <Lip opening={opening} color="#23262f" wide={2.2} />
    </>
  );
}

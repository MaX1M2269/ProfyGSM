import type { ReactNode } from "react";

/** Backs of four phones, drawn in millimetres so their sizes are true to each other. */
export type Phone = {
  id: string;
  name: string;
  width: number;
  height: number;
  round: number;
  body: [string, string];
  /** What the case leaves open, as path data. */
  opening: string;
  camera: ReactNode;
};

const Lens = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill="#b9c0cf" />
    <circle cx={x} cy={y} r={r * 0.9} fill="#0a0d1b" />
    <circle cx={x} cy={y} r={r * 0.62} fill="url(#lens-glass)" />
    <circle cx={x} cy={y} r={r * 0.26} fill="#040612" />
    <circle cx={x - r * 0.26} cy={y - r * 0.3} r={r * 0.11} fill="#cfe0ff" opacity=".85" />
  </g>
);

const hole = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
const block = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - r * 2}a${r} ${r} 0 0 1 ${r} ${r}v${h - r * 2}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - r * 2)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - r * 2)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;

const TRIANGLE = "M21 6.5C27 6.5 33 9 47 17.5C57 23.5 57 34 47.5 40C41 44 36 48.5 31.5 55C25.5 63.5 12.5 62 9.5 51.5C6.5 41 6 32 7 21C7.8 12 12.5 6.5 21 6.5Z";

export const phones: Phone[] = [
  {
    id: "iphone",
    name: "iPhone",
    width: 71.9,
    height: 150,
    round: 12.5,
    body: ["#3d4a78", "#262f57"],
    opening: block(2.6, 2.6, 66.7, 40, 11),
    camera: (
      <>
        <path d={block(3.4, 3.4, 65.1, 38.4, 10.2)} fill="#46548a" />
        <path d={block(3.4, 3.4, 65.1, 38.4, 10.2)} fill="none" stroke="#7f8dc0" strokeWidth=".5" opacity=".7" />
        <Lens x={14.6} y={13.6} r={7.7} />
        <Lens x={14.6} y={31.4} r={7.7} />
        <Lens x={31.4} y={22.5} r={7.7} />
        <circle cx="59.5" cy="12.5" r="2.9" fill="#fff1c4" />
        <circle cx="59.5" cy="32.5" r="2.9" fill="#0a0d1b" />
        <circle cx="59.5" cy="22.5" r=".8" fill="#0a0d1b" />
      </>
    ),
  },
  {
    id: "samsung",
    name: "Samsung S25 Ultra",
    width: 77.6,
    height: 162.8,
    round: 7.5,
    body: ["#a9aebb", "#7d8394"],
    opening: [hole(14.5, 16, 8.7), hole(14.5, 36, 8.7), hole(14.5, 56, 8.7), hole(32.5, 25.5, 6.5), hole(32.5, 42, 5.6)].join(""),
    camera: (
      <>
        <Lens x={14.5} y={16} r={7.6} />
        <Lens x={14.5} y={36} r={7.6} />
        <Lens x={14.5} y={56} r={7.6} />
        <Lens x={32.5} y={25.5} r={5.4} />
        <circle cx="32.5" cy="40" r="1.9" fill="#fff1c4" />
        <circle cx="32.5" cy="44.6" r="1.3" fill="#0a0d1b" />
      </>
    ),
  },
  {
    id: "huawei",
    name: "Huawei Pura",
    width: 75.1,
    height: 162.6,
    round: 11,
    body: ["#4a4038", "#2c2621"],
    opening: "M21 4.5C28 4.5 34 7.2 48 15.8C60 23 60 35 48.5 41.7C42.5 45.3 37.5 49.7 33 56.2C26 66.3 11 64.5 7.6 52C4.5 41.3 4 32 5 20.8C6 10.7 11.5 4.5 21 4.5Z",
    camera: (
      <>
        <path d={TRIANGLE} fill="#5b4f45" />
        <path d={TRIANGLE} fill="none" stroke="#d8b878" strokeWidth=".7" />
        <Lens x={19.5} y={19.5} r={8.6} />
        <Lens x={42} y={28.5} r={7} />
        <Lens x={20} y={47} r={7.4} />
        <circle cx="33" cy="16.5" r="1.7" fill="#fff1c4" />
      </>
    ),
  },
  {
    id: "pixel",
    name: "Google Pixel",
    width: 72,
    height: 152.8,
    round: 13,
    body: ["#e4e8ef", "#c3cad7"],
    opening: block(3.4, 21.4, 65.2, 23.2, 11.6),
    camera: (
      <>
        <path d={block(4.6, 22.6, 62.8, 20.8, 10.4)} fill="#aeb6c6" />
        <path d={block(7, 25, 50, 16, 8)} fill="#0d1122" />
        <Lens x={15.4} y={33} r={6.1} />
        <Lens x={31.4} y={33} r={6.1} />
        <Lens x={47.4} y={33} r={6.1} />
        <circle cx="62" cy="33" r="2.2" fill="#fff1c4" />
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

export function PhoneBack({ phone, className }: { phone: Phone; className?: string }) {
  const { id, width, height, round, body, camera } = phone;
  return (
    <svg className={className} viewBox={viewBox(phone)} aria-hidden="true">
      <defs>
        <linearGradient id={`body-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={body[0]} />
          <stop offset="1" stopColor={body[1]} />
        </linearGradient>
        <radialGradient id="lens-glass">
          <stop offset="0" stopColor="#4a6fd0" />
          <stop offset=".55" stopColor="#16245c" />
          <stop offset="1" stopColor="#070a18" />
        </radialGradient>
      </defs>
      <rect width={width} height={height} rx={round} fill="#c4cad6" />
      <rect x=".9" y=".9" width={width - 1.8} height={height - 1.8} rx={round - 0.9} fill={`url(#body-${id})`} />
      {camera}
    </svg>
  );
}

/** The four materials. Every case is the phone's own outline, a little larger, with its own opening. */
export function CaseBack({ phone, finish, className }: { phone: Phone; finish: FinishId; className?: string }) {
  const { id, width: w, height: h, round, opening } = phone;
  const key = `${id}-${finish}`;
  const over = finish === "antisoc" ? 3 : finish === "transparent" ? 1.5 : 1.9;
  const outline = block(-over, -over, w + over * 2, h + over * 2, round + over);
  const shell = `${outline}${opening}`;
  return (
    <svg className={className} viewBox={viewBox(phone)} aria-hidden="true">
      {finish === "silicon" && (
        <>
          <defs>
            <linearGradient id={key} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#25b1ea" />
              <stop offset=".5" stopColor="#0c9bd8" />
              <stop offset="1" stopColor="#0781b9" />
            </linearGradient>
          </defs>
          <path d={shell} fill={`url(#${key})`} fillRule="evenodd" />
          <path d={opening} fill="none" stroke="#7ad3f5" strokeWidth=".9" />
          <path d={block(-over + 0.6, -over + 0.6, w + over * 2 - 1.2, h + over * 2 - 1.2, round + over - 0.6)} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth=".7" />
        </>
      )}
      {finish === "transparent" && (
        <>
          <defs>
            <linearGradient id={key} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".42" />
              <stop offset=".32" stopColor="#fff" stopOpacity=".1" />
              <stop offset=".34" stopColor="#fff" stopOpacity=".2" />
              <stop offset="1" stopColor="#dcebf7" stopOpacity=".12" />
            </linearGradient>
          </defs>
          <path d={shell} fill={`url(#${key})`} fillRule="evenodd" />
          <path d={block(-over + 0.8, -over + 0.8, w + over * 2 - 1.6, h + over * 2 - 1.6, round + over - 0.8)} fill="none" stroke="#e3edf6" strokeWidth="1.6" />
          <path d={outline} fill="none" stroke="#9fb0c4" strokeWidth=".35" />
          <path d={opening} fill="none" stroke="#f3f8fc" strokeWidth="1" />
          <circle cx={w / 2} cy={h * 0.56} r="21" fill="none" stroke="#fff" strokeOpacity=".62" strokeWidth="2.6" />
          <path d={`M${w / 2} ${h * 0.56 + 27}v14`} stroke="#fff" strokeOpacity=".62" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}
      {finish === "piele" && (
        <>
          <defs>
            <linearGradient id={key} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b0714a" />
              <stop offset=".55" stopColor="#955a38" />
              <stop offset="1" stopColor="#7a4528" />
            </linearGradient>
            <pattern id={`${key}-grain`} width="5" height="5" patternUnits="userSpaceOnUse">
              <path d="M.5 1.2l1.1.5M3 .6l.8.9M1.8 3.3l1.2-.4M4 3.9l.6-.8M.4 4.3l.7.3" stroke="#5c3019" strokeOpacity=".38" strokeWidth=".32" strokeLinecap="round" />
            </pattern>
          </defs>
          <path d={shell} fill={`url(#${key})`} fillRule="evenodd" />
          <path d={shell} fill={`url(#${key}-grain)`} fillRule="evenodd" />
          <path
            d={block(1.6, 1.6, w - 3.2, h - 3.2, round - 1.6)}
            fill="none"
            stroke="#f0cfa8"
            strokeDasharray="2.6 1.5"
            strokeLinecap="round"
            strokeWidth=".62"
          />
          <path d={opening} fill="none" stroke="#5c3019" strokeWidth=".9" />
        </>
      )}
      {finish === "antisoc" && (
        <>
          <defs>
            <linearGradient id={key} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#3a415f" />
              <stop offset="1" stopColor="#1d2238" />
            </linearGradient>
          </defs>
          <path d={shell} fill={`url(#${key})`} fillRule="evenodd" />
          {/* Thick corners */}
          {[
            [1, 1, 0, 0],
            [-1, 1, w, 0],
            [1, -1, 0, h],
            [-1, -1, w, h],
          ].map(([x, y, a, b]) => (
            <path
              key={`${x}${y}`}
              transform={`translate(${a} ${b}) scale(${x} ${y})`}
              d={`M-1.4 ${round + 13}V${round}A${round + 1.4} ${round + 1.4} 0 0 1 ${round} -1.4H${round + 9}`}
              fill="none"
              stroke="#0f1324"
              strokeLinecap="round"
              strokeWidth="3.2"
            />
          ))}
          <path d={opening} fill="none" stroke="#0f1324" strokeWidth="1.8" />
          <path
            d={Array.from({ length: 7 }, (_, i) => `M${w * 0.2} ${h * 0.52 + i * 6.2}L${w * 0.5} ${h * 0.52 + i * 6.2 + 9}L${w * 0.8} ${h * 0.52 + i * 6.2}`).join("")}
            fill="none"
            stroke="#59638c"
            strokeLinejoin="round"
            strokeWidth="1.3"
          />
          <rect x={w / 2 - 6} y={h - 6} width="12" height="1.8" rx=".9" fill="#fdf100" />
        </>
      )}
    </svg>
  );
}

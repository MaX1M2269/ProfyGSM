import { type CanvasTexture, LinearFilter, LinearMipmapLinearFilter, type MeshStandardMaterial, NearestFilter, NoColorSpace, type Texture, Vector2 } from "three";
import { drawn } from "./paint";

type Pen = CanvasRenderingContext2D;

/** The display of raw_GSM/smartphone.glb, 67.3 by 145.4 mm, in its own pixels. */
const [W, H] = [1000, 2160];
const SILVER = "#dfe3ea";
const DIM = "#8b93a3";
const NIGHT = "#0a0c12";
const BLUE = "#4aa8e8";

const family = (name: "sans" | "mono") => getComputedStyle(document.documentElement).getPropertyValue(`--font-${name}`) || "system-ui";
const font = (size: number, weight = 600, name: "sans" | "mono" = "sans") => `${weight} ${size}px ${family(name)}, system-ui, sans-serif`;

/** The page's own fonts, with the letters Romanian needs, so no display keeps a stand-in. */
export const fontsReady = () =>
  Promise.all([font(40, 500), font(40, 600), font(40, 700), font(40, 500, "mono")].map((one) => document.fonts.load(one, "Aăâîșț0"))).then(
    () => {},
    () => {},
  );

const text = (pen: Pen, words: string, x: number, y: number, size: number, { weight = 600, color = SILVER, align = "left" as CanvasTextAlign, name = "sans" as "sans" | "mono", spacing = -0.02 } = {}) => {
  pen.font = font(size, weight, name);
  pen.letterSpacing = `${(size * spacing).toFixed(1)}px`;
  pen.textAlign = align;
  pen.fillStyle = color;
  pen.fillText(words, x, y);
};
const round = (pen: Pen, x: number, y: number, w: number, h: number, r: number) => {
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
};

function bars(pen: Pen, x: number, y: number, size: number, lit: number, color = SILVER) {
  for (let i = 0; i < 4; i++) {
    const tall = size * (0.36 + i * 0.213);
    pen.fillStyle = i < lit ? color : "rgb(223 227 234 / 0.28)";
    round(pen, x + i * size * 0.34, y - tall, size * 0.23, tall, size * 0.07);
    pen.fill();
  }
}
function battery(pen: Pen, x: number, y: number) {
  pen.strokeStyle = "rgb(223 227 234 / 0.55)";
  pen.lineWidth = 3;
  round(pen, x, y - 30, 62, 30, 10);
  pen.stroke();
  pen.fillStyle = SILVER;
  round(pen, x + 6, y - 24, 44, 18, 5);
  pen.fill();
  round(pen, x + 65, y - 20, 5, 10, 3);
  pen.fill();
}
function padlock(pen: Pen, x: number, y: number, size: number, open: boolean) {
  pen.strokeStyle = pen.fillStyle = "#fff";
  pen.lineWidth = size * 0.12;
  pen.lineCap = "round";
  const [w, h] = [size * 0.86, size * 0.66];
  round(pen, x - w / 2, y, w, h, size * 0.16);
  pen.fill();
  pen.save();
  pen.translate(x, y);
  if (open) {
    // The shackle has let go of its right side
    pen.translate(-size * 0.27, 0);
    pen.rotate(-0.42);
    pen.translate(size * 0.27, -size * 0.03);
  }
  pen.beginPath();
  pen.moveTo(-size * 0.27, size * 0.02);
  pen.lineTo(-size * 0.27, -size * 0.2);
  pen.arc(0, -size * 0.2, size * 0.27, Math.PI, 0);
  pen.lineTo(size * 0.27, open ? -size * 0.12 : size * 0.02);
  pen.stroke();
  pen.restore();
}
const home = (pen: Pen, color = "rgb(255 255 255 / 0.8)") => {
  pen.fillStyle = color;
  round(pen, W / 2 - 170, H - 44, 340, 12, 6);
  pen.fill();
};

/** Locked to one network. Clear where there is nothing, because the wallpaper lies under it. */
function locked(pen: Pen) {
  text(pen, "Fără serviciu", 116, 92, 34, { weight: 600 });
  bars(pen, 756, 90, 38, 0);
  battery(pen, 826, 91);
  padlock(pen, W / 2, 262, 66, false);
  text(pen, "9:00", W / 2, 566, 268, { weight: 600, align: "center", color: "#fff", spacing: -0.045 });
  const glass = pen.createLinearGradient(64, 1540, W - 64, 1790);
  glass.addColorStop(0, "rgb(60 78 112 / 0.7)");
  glass.addColorStop(1, "rgb(9 17 42 / 0.73)");
  pen.fillStyle = glass;
  round(pen, 54, 1540, W - 108, 236, 70);
  pen.fill();
  pen.strokeStyle = "rgb(255 255 255 / 0.16)";
  pen.lineWidth = 2;
  pen.stroke();
  pen.fillStyle = "#ffb953";
  round(pen, 99, 1595, 120, 120, 29);
  pen.fill();
  pen.strokeStyle = "#432304";
  pen.lineWidth = 6;
  pen.stroke(new Path2D("M134 1619H168L184 1635V1690H134ZM147 1651H171V1676H147Z"));
  text(pen, "SIM neacceptat", 254, 1640, 57, { weight: 650, color: "#fff" });
  text(pen, "Telefon blocat în rețea", 254, 1705, 45, { weight: 500, color: "#e5ebf6" });
  // Lock-screen shortcuts sit under a separate layer of tinted glass.
  for (const x of [165, W - 165]) {
    pen.fillStyle = "rgb(8 14 35 / 0.51)";
    round(pen, x - 72, 1864, 144, 144, 72);
    pen.fill();
  }
  pen.strokeStyle = "#fff";
  pen.lineWidth = 7;
  pen.lineJoin = "round";
  pen.stroke(new Path2D("M143 1902H187V1918L177 1932V1970H153V1932L143 1918ZM143 1915H187 M802 1916H818L825 1906H845L852 1916H868V1962H802ZM849 1937A14 14 0 1 1 821 1937A14 14 0 1 1 849 1937"));
  home(pen);
}

const networks = ["Orange", "Vodafone", "Digi"];

/** Free of it. The pane under these words is the wallpaper itself, frosted by the shader. */
function unlocked(pen: Pen) {
  text(pen, "9:00", 116, 92, 36, { weight: 700 });
  text(pen, "5G", 734, 91, 32, { weight: 700, align: "right" });
  bars(pen, 756, 90, 38, 4);
  battery(pen, 826, 91);
  pen.strokeStyle = "rgb(255 255 255 / 0.34)";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.arc(W / 2, 520, 128, 0, Math.PI * 2);
  const gleam = pen.createLinearGradient(405, 380, 620, 656);
  gleam.addColorStop(0, "#ffffff42");
  gleam.addColorStop(1, "#ffffff08");
  pen.fillStyle = gleam;
  pen.fill();
  pen.stroke();
  padlock(pen, W / 2, 506, 104, true);
  text(pen, "Rețea deblocată", W / 2, 822, 100, { weight: 700, align: "center", color: "#fff", spacing: -0.04 });
  text(pen, "SIM · Activ", W / 2, 896, 42, { weight: 500, align: "center", color: "rgb(255 255 255 / 0.76)", name: "mono", spacing: 0 });

  const [top, tall] = [1086, 178];
  pen.fillStyle = "rgb(255 255 255 / 0.1)";
  round(pen, 92, top, W - 184, tall * 3, 60);
  pen.fill();
  pen.strokeStyle = "rgb(255 255 255 / 0.2)";
  pen.lineWidth = 2;
  pen.stroke();
  networks.forEach((network, i) => {
    const y = top + i * tall;
    if (i) {
      pen.fillStyle = "rgb(255 255 255 / 0.14)";
      pen.fillRect(152, y, W - 304, 2);
    }
    text(pen, network, 152, y + 110, 60, { weight: 600, color: "#fff" });
    text(pen, "5G", 742, y + 107, 40, { weight: 500, align: "right", color: "rgb(255 255 255 / 0.76)", name: "mono", spacing: 0 });
    bars(pen, 772, y + 108, 52, 4, "#fff");
  });
  text(pen, "SIM 1", 152, 1742, 42, { weight: 500, color: "rgb(255 255 255 / 0.76)", name: "mono", spacing: 0 });
  text(pen, "Orice rețea", W - 152, 1742, 48, { weight: 600, align: "right", color: "#fff" });
  home(pen);
}

/** The work on its software, in the order the shop does it. */
const tests = [
  { name: "Diagnostic", detail: "baterie, senzori, memorie", result: "ok" },
  { name: "Firmware", detail: "sistem reinstalat", result: "ok" },
  { name: "Backup", detail: "contacte, mesaje, fotografii", result: "salvat" },
  { name: "Recuperare", detail: "date recuperate", result: "100%" },
  { name: "Optimizare", detail: "fără erori", result: "gata" },
];
const DIAL = { x: W / 2, y: 566, ticks: 72, inner: 236, outer: 296 };
const ROWS = { top: 1010, tall: 206, cells: 36 };

/** When a part lights up, from 0 to 1, as it is written into the second picture. */
const when = {
  tick: (i: number) => 0.03 + (0.89 * i) / DIAL.ticks,
  cell: (row: number, i: number) => 0.05 + row * 0.17 + (0.14 * i) / ROWS.cells,
  result: (row: number) => 0.2 + row * 0.17,
  end: 0.95,
};

/** `mark` is either the picture itself or, in greys, the moment each part of it lights up. */
function diagnostics(pen: Pen, timing: boolean) {
  const mark = (moment: number, paint: string) => (timing ? `rgb(${Array(3).fill(Math.round(moment * 255)).join(" ")})` : paint);
  /** Words come on as a whole: in the second picture they are the box around them. */
  const say = (moment: number, words: string, x: number, y: number, size: number, options: Parameters<typeof text>[5] & object) => {
    if (!timing) return text(pen, words, x, y, size, options);
    text(pen, "", x, y, size, options);
    const wide = pen.measureText(words).width + 24;
    pen.fillStyle = mark(moment, "");
    pen.fillRect(options.align === "center" ? x - wide / 2 : options.align === "right" ? x - wide + 12 : x - 12, y - size, wide, size * 1.35);
  };
  const glow = pen.createRadialGradient(DIAL.x, DIAL.y, 100, DIAL.x, DIAL.y, 685);
  glow.addColorStop(0, "#163159");
  glow.addColorStop(0.35, "#102449");
  glow.addColorStop(1, NIGHT);
  pen.fillStyle = timing ? "#000" : glow;
  pen.fillRect(0, 0, W, H);
  if (!timing) {
    text(pen, "9:00", 116, 92, 36, { weight: 700 });
    text(pen, "5G", 734, 91, 32, { weight: 700, align: "right" });
    bars(pen, 756, 90, 38, 4);
    battery(pen, 826, 91);
  }
  for (let i = 0; i < DIAL.ticks; i++) {
    const angle = (i / DIAL.ticks) * Math.PI * 2 - Math.PI / 2;
    const long = i % 6 === 0;
    pen.save();
    pen.translate(DIAL.x, DIAL.y);
    pen.rotate(angle);
    pen.fillStyle = mark(when.tick(i), long ? "#ecfeff" : `hsl(${182 + 44 * i / DIAL.ticks} 95% 69%)`);
    round(pen, long ? DIAL.inner - 18 : DIAL.inner, timing ? -9 : -4, DIAL.outer - (long ? DIAL.inner - 18 : DIAL.inner), timing ? 18 : 8, timing ? 0 : 4);
    pen.fill();
    pen.restore();
  }
  if (!timing) text(pen, "Software", DIAL.x, DIAL.y - 74, 40, { weight: 500, align: "center", color: DIM, name: "mono", spacing: 0 });
  say(when.end, "Gata", DIAL.x, DIAL.y + 42, 124, { weight: 700, align: "center", color: "#fff", spacing: -0.045 });
  if (!timing) text(pen, "PROFYGSM", DIAL.x, DIAL.y + 116, 36, { weight: 500, align: "center", color: DIM, name: "mono", spacing: 0 });

  tests.forEach(({ name, detail, result }, row) => {
    const y = ROWS.top + row * ROWS.tall;
    if (!timing) {
      pen.fillStyle = "#ffffff0b";
      round(pen, 54, y - 16, W - 108, 188, 35);
      pen.fill();
      text(pen, name, 96, y + 58, 54, { weight: 600 });
      text(pen, detail, 96, y + 106, 36, { weight: 500, color: DIM, spacing: -0.01 });
    }
    say(when.result(row), result, W - 96, y + 58, 42, { weight: 500, align: "right", color: BLUE, name: "mono", spacing: 0 });
    const step = (W - 192) / ROWS.cells;
    for (let i = 0; i < ROWS.cells; i++) {
      pen.fillStyle = mark(when.cell(row, i), `hsl(${211 - i} 89% 68%)`);
      pen.fillRect(96 + i * step, y + 136, timing ? step : step - 8, 16);
    }
  });
  if (!timing) home(pen, "rgb(223 227 234 / 0.6)");
}

/** `share` is how much of its full sharpness a display gets: a phone never shows it larger than its own screen. */
function display(share: number, draw: (pen: Pen) => void) {
  const texture = drawn(Math.round(W * share), Math.round(H * share), (pen) => {
    pen.scale(share, share);
    draw(pen);
  });
  // As the .glb lays its own pictures on the glass
  texture.flipY = false;
  texture.premultiplyAlpha = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.anisotropy = 8;
  return texture;
}

/**
 * The hero's three displays on the phone's own glass. Each is drawn once; what moves between them
 * are four numbers, so no picture is sent to the graphics chip while the page scrolls.
 */
export function createDisplays(material: MeshStandardMaterial, lean: boolean) {
  material.roughness = 0.15;
  material.envMapIntensity = 0.52;
  const share = lean ? 0.78 : 1;
  const timing = drawn(W / 2, H / 2, (pen) => {
    pen.scale(0.5, 0.5);
    diagnostics(pen, true);
  });
  timing.flipY = false;
  timing.colorSpace = NoColorSpace;
  timing.generateMipmaps = false;
  timing.minFilter = LinearFilter;
  timing.magFilter = NearestFilter;
  const uniforms = {
    uOn: { value: 0 },
    uOpen: { value: 0 },
    uTests: { value: 0 },
    uClock: { value: 0 },
    uLocked: { value: display(share, locked) as Texture },
    uUnlocked: { value: display(share, unlocked) as Texture },
    uWork: { value: display(share, (pen) => diagnostics(pen, false)) as Texture },
    uWhen: { value: timing as Texture },
    uSize: { value: new Vector2(W, H) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        /* glsl */ `
        uniform float uOn, uOpen, uTests, uClock;
        uniform sampler2D uLocked, uUnlocked, uWork, uWhen;
        uniform vec2 uSize;
        // The wallpaper behind frosted glass: a ring of soft samples from its smaller copies
        vec3 frosted( vec2 uv, float how ) {
          vec3 sum = texture2D( map, uv, how * 4.6 ).rgb * 2.0;
          for ( int i = 0; i < 8; i ++ ) {
            float turn = float( i ) * 0.7854 + 0.3;
            sum += texture2D( map, uv + vec2( cos( turn ), sin( turn ) * 0.463 ) * 0.085 * how, how * 4.6 ).rgb;
          }
          return sum / 10.0;
        }
        vec3 heroDisplay( vec2 uv ) {
          // The pane comes up from below; its upper edge bends what lies behind it.
          float edge = mix( 1.16, - 0.16, uOpen );
          float pane = smoothstep( edge - 0.05, edge + 0.05, uv.y );
          float lip = exp( - pow( ( uv.y - edge ) / 0.022, 2.0 ) ) * step( 0.001, uOpen ) * step( uOpen, 0.999 );
          vec2 bent = uv + vec2( 0.0, lip * 0.02 );
          vec3 clear = texture2D( map, bent ).rgb;
          vec3 frost = mix( frosted( bent, 1.0 ), vec3( 0.045, 0.075, 0.2 ), 0.42 );
          vec4 a = texture2D( uLocked, bent );
          vec4 b = texture2D( uUnlocked, uv );
          vec3 before = clear * ( 1.0 - a.a ) + a.rgb;
          vec3 after = frost * ( 1.0 - b.a ) + b.rgb;
          vec3 lock = mix( before, after, pane ) + lip * vec3( 0.32, 0.42, 0.6 );
          // Diagnostics: every part waits in the dark until its moment has come.
          vec3 night = vec3( 0.003, 0.0037, 0.006 );
          vec3 lit = texture2D( uWork, uv ).rgb;
          float seen = smoothstep( - 0.004, 0.012, uClock - texture2D( uWhen, uv ).r );
          vec3 work = mix( night, lit, mix( 0.085, 1.0, seen ) );
          float band = dot(uv, vec2(0.62, 1.0));
          float reflection = smoothstep(0.27, 0.6, band) * (1.0 - smoothstep(0.6, 0.615, band));
          return mix(lock, work, uTests) + vec3(0.008, 0.011, 0.015) * reflection;
        }
        void main() {`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        /* glsl */ `#include <emissivemap_fragment>
        if ( uOn > 0.5 ) {
          diffuseColor.rgb = vec3( 0.0 );
          totalEmissiveRadiance = heroDisplay( vMapUv );
        }`,
      );
  };
  material.customProgramCacheKey = () => "hero-display";
  material.needsUpdate = true;
  const pictures = [uniforms.uLocked, uniforms.uUnlocked, uniforms.uWork, uniforms.uWhen].map(({ value }) => value as CanvasTexture);
  return {
    pictures,
    set(on: number, open: number, tests: number, clock: number) {
      uniforms.uOn.value = on;
      uniforms.uOpen.value = open;
      uniforms.uTests.value = tests;
      uniforms.uClock.value = clock;
    },
    dispose: () => pictures.forEach((picture) => picture.dispose()),
  };
}

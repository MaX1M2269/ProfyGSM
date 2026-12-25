import { type CanvasTexture, LinearFilter, LinearMipmapLinearFilter, type MeshStandardMaterial, NearestFilter, NoColorSpace, type Texture, Vector2 } from "three";
import { drawn } from "./paint";

type Pen = CanvasRenderingContext2D;

/** The display of raw_GSM/smartphone.glb, 67.3 by 145.4 mm, in its own pixels. */
const [W, H] = [1000, 2160];
const SILVER = "#dfe3ea";
const NIGHT = "#080d1c";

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
/** A lock as a phone draws it: a full body with a soft top light, a keyhole, and a shackle that is either home or has let go. */
function padlock(pen: Pen, x: number, y: number, size: number, open: boolean) {
  const [w, h, r] = [size * 0.94, size * 0.72, size * 0.25];
  pen.save();
  pen.translate(x, y);
  pen.strokeStyle = "#fff";
  pen.lineWidth = size * 0.125;
  pen.lineCap = "round";
  pen.beginPath();
  if (open) {
    // Lifted, and swung clear on its right side
    pen.moveTo(-r, size * 0.05);
    pen.lineTo(-r, -size * 0.34);
    pen.arc(0, -size * 0.34, r, Math.PI, Math.PI * 1.94);
  } else {
    pen.moveTo(-r, size * 0.05);
    pen.lineTo(-r, -size * 0.2);
    pen.arc(0, -size * 0.2, r, Math.PI, 0);
    pen.lineTo(r, size * 0.05);
  }
  pen.stroke();
  const body = pen.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, "#ffffff");
  body.addColorStop(1, "#d5deef");
  pen.fillStyle = body;
  round(pen, -w / 2, 0, w, h, size * 0.17);
  pen.fill();
  pen.fillStyle = "#1b2c5c";
  pen.beginPath();
  pen.arc(0, h * 0.42, size * 0.082, 0, Math.PI * 2);
  pen.fill();
  round(pen, -size * 0.036, h * 0.44, size * 0.072, h * 0.28, size * 0.036);
  pen.fill();
  pen.restore();
}
/** A pane of glass on the wallpaper: a soft shadow under it, light in its body and a bright upper edge. */
function glass(pen: Pen, x: number, y: number, w: number, h: number, r: number, dark = false) {
  pen.save();
  pen.shadowColor = "rgb(3 8 28 / 0.42)";
  pen.shadowBlur = 54;
  pen.shadowOffsetY = 22;
  const body = pen.createLinearGradient(x, y, x + w * 0.4, y + h);
  body.addColorStop(0, dark ? "rgb(70 92 142 / 0.72)" : "rgb(196 217 255 / 0.27)");
  body.addColorStop(1, dark ? "rgb(18 29 66 / 0.78)" : "rgb(120 152 220 / 0.13)");
  pen.fillStyle = body;
  round(pen, x, y, w, h, r);
  pen.fill();
  pen.restore();
  const rim = pen.createLinearGradient(x, y, x + w * 0.25, y + h);
  rim.addColorStop(0, "rgb(255 255 255 / 0.62)");
  rim.addColorStop(0.3, "rgb(255 255 255 / 0.17)");
  rim.addColorStop(1, "rgb(255 255 255 / 0.1)");
  pen.strokeStyle = rim;
  pen.lineWidth = 3;
  round(pen, x + 1.5, y + 1.5, w - 3, h - 3, r - 1.5);
  pen.stroke();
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
  padlock(pen, W / 2, 268, 68, false);
  text(pen, "9:00", W / 2, 578, 268, { weight: 600, align: "center", color: "#fff", spacing: -0.045 });

  glass(pen, 54, 1500, W - 108, 262, 72, true);
  const card = pen.createLinearGradient(100, 1560, 230, 1700);
  card.addColorStop(0, "#ffcf83");
  card.addColorStop(1, "#f29a2e");
  pen.fillStyle = card;
  round(pen, 100, 1565, 132, 132, 34);
  pen.fill();
  pen.strokeStyle = "#4a2703";
  pen.lineWidth = 6.5;
  pen.lineJoin = "round";
  pen.stroke(new Path2D("M141 1592H176L196 1612V1671H141ZM155 1628H182V1657H155ZM155 1642H182M168 1628V1657"));
  text(pen, "SIM neacceptat", 270, 1622, 60, { weight: 650, color: "#fff" });
  text(pen, "Telefon blocat în rețea", 270, 1690, 46, { weight: 500, color: "#d9e2f5" });

  for (const x of [165, W - 165]) glass(pen, x - 72, 1872, 144, 144, 72, true);
  pen.strokeStyle = "#fff";
  pen.lineWidth = 7;
  pen.stroke(new Path2D("M143 1910H187V1926L177 1940V1978H153V1940L143 1926ZM143 1923H187 M802 1924H818L825 1914H845L852 1924H868V1970H802ZM849 1945A14 14 0 1 1 821 1945A14 14 0 1 1 849 1945"));
  home(pen);
}

const networks = ["Orange", "Vodafone", "Digi"];

/** Free of it. The pane under these words is the wallpaper itself, frosted by the shader. */
function unlocked(pen: Pen) {
  text(pen, "9:00", 116, 92, 36, { weight: 700 });
  text(pen, "5G", 734, 91, 32, { weight: 700, align: "right" });
  bars(pen, 756, 90, 38, 4);
  battery(pen, 826, 91);

  // The lock stands in a lens of light
  const halo = pen.createRadialGradient(W / 2, 468, 60, W / 2, 468, 330);
  halo.addColorStop(0, "rgb(120 178 255 / 0.42)");
  halo.addColorStop(1, "rgb(120 178 255 / 0)");
  pen.fillStyle = halo;
  pen.fillRect(W / 2 - 330, 138, 660, 660);
  glass(pen, W / 2 - 134, 334, 268, 268, 134);
  padlock(pen, W / 2 - 2, 462, 112, true);
  text(pen, "Rețea deblocată", W / 2, 786, 104, { weight: 700, align: "center", color: "#fff", spacing: -0.04 });
  text(pen, "Merge cu orice SIM", W / 2, 866, 50, { weight: 500, align: "center", color: "#cddaf4" });

  const [top, tall] = [1086, 172];
  text(pen, "Rețele disponibile", 104, top - 38, 42, { weight: 600, color: "#cddaf4" });
  glass(pen, 64, top, W - 128, tall * 3, 64);
  networks.forEach((network, i) => {
    const y = top + i * tall;
    if (i) {
      pen.fillStyle = "rgb(255 255 255 / 0.18)";
      pen.fillRect(120, y, W - 184, 2);
    }
    text(pen, network, 120, y + 108, 64, { weight: 600, color: "#fff" });
    text(pen, "5G", 762, y + 105, 44, { weight: 600, align: "right", color: "#cddaf4" });
    bars(pen, 794, y + 107, 56, 4, "#fff");
  });

  const foot = top + tall * 3 + 34;
  glass(pen, 64, foot, W - 128, 156, 58);
  text(pen, "SIM 1", 120, foot + 98, 56, { weight: 600, color: "#fff" });
  text(pen, "Activă", W - 120, foot + 98, 52, { weight: 600, align: "right", color: "#9df0cf" });
  pen.fillStyle = "#4fdba6";
  pen.beginPath();
  pen.arc(W - 316, foot + 80, 13, 0, Math.PI * 2);
  pen.fill();
  home(pen);
}

/** The work on its software, in the order the shop does it. */
const tests = [
  { name: "Diagnostic", detail: "Baterie, senzori, memorie", result: "În regulă" },
  { name: "Firmware", detail: "Sistem reinstalat", result: "Instalat" },
  { name: "Backup", detail: "Contacte, mesaje, fotografii", result: "Salvat" },
  { name: "Recuperare", detail: "Date recuperate", result: "Gata" },
  { name: "Optimizare", detail: "Pornire și spațiu", result: "Gata" },
];
const DIAL = { x: W / 2, y: 640, radius: 206, thick: 30, parts: 144 };
const ROWS = { top: 984, tall: 218, high: 200, left: 54, inset: 48, parts: 72 };

/** When a part lights up, from 0 to 1, as it is written into the third picture. */
const when = {
  arc: (share: number) => 0.03 + 0.89 * share,
  bar: (row: number, share: number) => 0.05 + row * 0.17 + 0.14 * share,
  result: (row: number) => 0.2 + row * 0.17,
  end: 0.95,
};

/**
 * One layout, drawn three times: `idle` as it waits, `lit` once everything is done, and `timing`, in greys,
 * the moment each place goes from the first to the second. Whatever does not change is the same in both
 * pictures, down to the light behind it, so no edge of a changing part can ever show.
 */
function diagnostics(pen: Pen, phase: "idle" | "lit" | "timing") {
  const lit = phase === "lit";
  const timing = phase === "timing";
  const grey = (moment: number) => `rgb(${Array(3).fill(Math.round(moment * 255)).join(" ")})`;
  if (timing) {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, W, H);
  } else {
    const sky = pen.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#132a5c");
    sky.addColorStop(0.45, "#0d1c40");
    sky.addColorStop(1, NIGHT);
    pen.fillStyle = sky;
    pen.fillRect(0, 0, W, H);
    const glow = pen.createRadialGradient(DIAL.x, DIAL.y, 90, DIAL.x, DIAL.y, 620);
    glow.addColorStop(0, "rgb(64 128 232 / 0.44)");
    glow.addColorStop(1, "rgb(64 128 232 / 0)");
    pen.fillStyle = glow;
    pen.fillRect(0, 0, W, 1300);
    text(pen, "9:00", 116, 92, 36, { weight: 700 });
    text(pen, "5G", 734, 91, 32, { weight: 700, align: "right" });
    bars(pen, 756, 90, 38, 4);
    battery(pen, 826, 91);
    text(pen, "Software", W / 2, 284, 96, { weight: 700, align: "center", color: "#fff", spacing: -0.036 });
    text(pen, "Service ProfyGSM", W / 2, 350, 44, { weight: 500, align: "center", color: "#b9c8e6" });
  }

  // The ring closes once, and only its result stands inside it.
  const turn = (share: number) => share * Math.PI * 2 - Math.PI / 2;
  const { x, y, radius, thick, parts } = DIAL;
  if (timing) {
    pen.lineWidth = thick + 10;
    for (let i = 0; i < parts; i++) {
      pen.strokeStyle = grey(when.arc(i / parts));
      pen.beginPath();
      pen.arc(x, y, radius, turn(i / parts), turn((i + 1.4) / parts));
      pen.stroke();
    }
    pen.fillStyle = grey(when.end);
    pen.beginPath();
    pen.arc(x, y, radius - thick, 0, Math.PI * 2);
    pen.fill();
  } else {
    pen.lineWidth = thick;
    pen.strokeStyle = "rgb(160 190 245 / 0.2)";
    if (lit) {
      const sweep = pen.createLinearGradient(x - radius, y - radius, x + radius, y + radius);
      sweep.addColorStop(0, "#7cf0dc");
      sweep.addColorStop(1, "#4b9bff");
      pen.strokeStyle = sweep;
    }
    pen.beginPath();
    pen.arc(x, y, radius, 0, Math.PI * 2);
    pen.stroke();
    if (lit) {
      text(pen, "Gata", x, y + 40, 124, { weight: 700, align: "center", color: "#fff", spacing: -0.045 });
    } else text(pen, "În lucru", x, y + 22, 68, { weight: 600, align: "center", color: "#b9c8e6" });
  }

  tests.forEach(({ name, detail, result }, row) => {
    const top = ROWS.top + row * ROWS.tall;
    const [from, to] = [ROWS.left + ROWS.inset, W - ROWS.left - ROWS.inset];
    const line = top + 160;
    if (timing) {
      pen.fillStyle = grey(when.result(row));
      pen.fillRect(560, top + 14, to - 560 + 20, 104);
      const step = (to - from) / ROWS.parts;
      for (let i = 0; i < ROWS.parts; i++) {
        pen.fillStyle = grey(when.bar(row, i / ROWS.parts));
        // Each part reaches to the end and the next one lies over it, so no gap can show between two.
        pen.fillRect(from + i * step, line - 6, to - from - i * step, 24);
      }
      return;
    }
    pen.fillStyle = "rgb(150 184 246 / 0.12)";
    round(pen, ROWS.left, top, W - ROWS.left * 2, ROWS.high, 46);
    pen.fill();
    text(pen, name, from, top + 78, 60, { weight: 650, color: "#fff" });
    text(pen, detail, from, top + 130, 41, { weight: 500, color: "#b9c8e6", spacing: -0.012 });
    text(pen, lit ? result : "Urmează", to, top + 78, 48, { weight: 600, align: "right", color: lit ? "#8ef2da" : "#8496ba" });
    pen.fillStyle = "rgb(160 190 245 / 0.2)";
    round(pen, from, line, to - from, 12, 6);
    pen.fill();
    if (!lit) return;
    const run = pen.createLinearGradient(from, 0, to, 0);
    run.addColorStop(0, "#4b9bff");
    run.addColorStop(1, "#7cf0dc");
    pen.fillStyle = run;
    round(pen, from, line, to - from, 12, 6);
    pen.fill();
  });
  if (!timing) home(pen, "rgb(223 227 234 / 0.7)");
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
 * The hero's displays on the phone's own glass. Each is drawn once; what moves between them
 * are four numbers, so no picture is sent to the graphics chip while the page scrolls.
 */
export function createDisplays(material: MeshStandardMaterial, lean: boolean) {
  material.roughness = 0.15;
  material.envMapIntensity = 0.52;
  const share = lean ? 0.78 : 1;
  const timing = drawn(W / 2, H / 2, (pen) => {
    pen.scale(0.5, 0.5);
    diagnostics(pen, "timing");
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
    uIdle: { value: display(share, (pen) => diagnostics(pen, "idle")) as Texture },
    uWork: { value: display(share, (pen) => diagnostics(pen, "lit")) as Texture },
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
        uniform sampler2D uLocked, uUnlocked, uIdle, uWork, uWhen;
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
          // Daylight falls on the frosted pane from the upper left, and its corners stay deep.
          float fall = 1.0 - smoothstep( 0.0, 1.05, length( ( uv - vec2( 0.3, 0.16 ) ) * vec2( 0.62, 1.0 ) ) );
          vec3 frost = mix( frosted( bent, 1.0 ), vec3( 0.03, 0.062, 0.2 ), 0.5 );
          frost = frost * mix( 0.62, 1.2, fall ) + vec3( 0.018, 0.042, 0.105 ) * fall;
          vec4 a = texture2D( uLocked, bent );
          vec4 b = texture2D( uUnlocked, uv );
          vec3 before = clear * ( 1.0 - a.a ) + a.rgb;
          vec3 after = frost * ( 1.0 - b.a ) + b.rgb;
          vec3 lock = mix( before, after, pane ) + lip * vec3( 0.32, 0.42, 0.6 );
          // Diagnostics: every part waits as it is until its moment has come.
          float seen = smoothstep( - 0.004, 0.012, uClock - texture2D( uWhen, uv ).r );
          vec3 work = mix( texture2D( uIdle, uv ).rgb, texture2D( uWork, uv ).rgb, seen );
          // The room in the glass: one broad window with a clean edge, and a thin line of light along the rim.
          float band = dot( uv, vec2( 0.62, 1.0 ) );
          float window = smoothstep( 0.2, 0.62, band ) * ( 1.0 - smoothstep( 0.62, 0.628, band ) );
          float rim = min( min( uv.x, 1.0 - uv.x ) * 0.463, min( uv.y, 1.0 - uv.y ) );
          vec3 glass = vec3( 0.013, 0.018, 0.026 ) * window + vec3( 0.03, 0.04, 0.06 ) * ( 1.0 - smoothstep( 0.0, 0.007, rim ) );
          return mix( lock, work, uTests ) + glass;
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
  const pictures = [uniforms.uLocked, uniforms.uUnlocked, uniforms.uIdle, uniforms.uWork, uniforms.uWhen].map(({ value }) => value as CanvasTexture);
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

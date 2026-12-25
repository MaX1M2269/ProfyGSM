import { type CanvasTexture, LinearFilter, LinearMipmapLinearFilter, ShaderMaterial, Vector2, Vector4 } from "three";
import { offered, serviceIcons, terminalWords as say } from "@/content/terminal";
import { paymentPartner } from "@/content/services";
import { QIWI_ORANGE, qiwiPaths } from "@/components/brand/qiwi-paths";
import { drawn } from "./paint";
import { backSpot, EDGE, HEAD, showSpot, type Spot, TALL, tiles, WIDE } from "./terminalLayout";

type Pen = CanvasRenderingContext2D;
const NAVY = "#212756";
const SOFT = "#4d547f";
/** Words on orange: deep navy, 7:1. */
const DEEP = "#171b40";

const family = (name: "sans" | "mono") => getComputedStyle(document.documentElement).getPropertyValue(`--font-${name}`) || "system-ui";
const type = (pen: Pen, size: number, weight: number, name: "sans" | "mono" = "sans", spacing = -0.028) => {
  pen.font = `${weight} ${size}px ${family(name)}, system-ui, sans-serif`;
  pen.letterSpacing = `${(size * spacing).toFixed(2)}px`;
};
const box = (pen: Pen, { x, y, w, h }: Spot, radius: number, fill: string) => {
  pen.beginPath();
  pen.roundRect(x, y, w, h, radius);
  pen.fillStyle = fill;
  pen.fill();
};

/** Breaks words into lines no wider than `width`, and says where the next text may start. */
function wrap(pen: Pen, words: string, x: number, y: number, width: number, line: number) {
  let row = "";
  for (const word of words.split(" ")) {
    const next = row ? `${row} ${word}` : word;
    if (row && pen.measureText(next).width > width) {
      pen.fillText(row, x, y);
      y += line;
      row = word;
    } else row = next;
  }
  pen.fillText(row, x, y);
  return y + line;
}

function icon(pen: Pen, id: (typeof offered)[number]["id"], x: number, y: number, size: number) {
  box(pen, { x, y, w: size, h: size }, size * 0.25, NAVY);
  pen.save();
  pen.translate(x + size * 0.17, y + size * 0.17);
  pen.scale((size * 0.66) / 24, (size * 0.66) / 24);
  pen.strokeStyle = "#fff";
  pen.lineWidth = id === "altele" ? 3 : 1.6;
  pen.lineCap = pen.lineJoin = "round";
  pen.stroke(new Path2D(serviceIcons[id]));
  pen.restore();
}

/** QIWI's ring, in one colour: `size` pixels across the 1000 units it is drawn on. */
function mark(pen: Pen, x: number, y: number, size: number, fill: string) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 1000, size / 1000);
  pen.fillStyle = fill;
  for (const d of [qiwiPaths.ring, qiwiPaths.tail]) pen.fill(new Path2D(d));
  pen.restore();
}

function header(pen: Pen, clock: string) {
  pen.fillStyle = "#eaf0f6";
  pen.fillRect(0, 0, WIDE, TALL);
  pen.fillStyle = QIWI_ORANGE;
  pen.fillRect(0, 0, WIDE, HEAD);
  mark(pen, 24, 17, 100, DEEP);
  pen.fillStyle = DEEP;
  pen.textAlign = "left";
  type(pen, 54, 800);
  pen.fillText(paymentPartner.name, 124, 71);
  const after = 124 + pen.measureText(paymentPartner.name).width + 26;
  type(pen, 29, 600);
  pen.fillText(say.kind, after, 67);
  pen.textAlign = "right";
  pen.fillStyle = DEEP;
  type(pen, 33, 500, "mono", 0);
  pen.fillText(clock, WIDE - 44, 67);
  const right = WIDE - 44 - pen.measureText(clock).width - 34;
  for (let i = 0; i < 4; i++) {
    const tall = 11 + i * 6;
    box(pen, { x: right - 46 + i * 12, y: 66 - tall, w: 7, h: tall }, 2, DEEP);
  }
  pen.textAlign = "left";
}

function menu(pen: Pen, clock: string) {
  header(pen, clock);
  pen.fillStyle = NAVY;
  type(pen, 52, 700, "sans", -0.038);
  pen.fillText(say.question, EDGE, 184);
  offered.forEach(({ id, name, detail }, i) => {
    const { x, y, w, h } = tiles[i]!;
    pen.save();
    pen.shadowColor = "rgb(33 39 86 / 0.16)";
    pen.shadowBlur = 26;
    pen.shadowOffsetY = 9;
    box(pen, tiles[i]!, 30, "#fff");
    pen.restore();
    icon(pen, id, x + 28, y + 28, 78);
    pen.fillStyle = NAVY;
    type(pen, 40, 700, "sans", -0.036);
    pen.fillText(name, x + 28, y + h - 68, w - 44);
    pen.fillStyle = SOFT;
    type(pen, 29, 500, "sans", -0.02);
    pen.fillText(detail, x + 28, y + h - 29, w - 44);
  });
}

/** `step` is where the demonstration is: 0 before it, 1 to 3 while it runs, 4 once it is over. */
function detail(pen: Pen, clock: string, at: number, step: number) {
  header(pen, clock);
  const service = offered[at]!;
  box(pen, backSpot, 34, NAVY);
  pen.strokeStyle = pen.fillStyle = "#fff";
  pen.lineWidth = 4;
  pen.lineCap = pen.lineJoin = "round";
  pen.beginPath();
  pen.moveTo(99, 164);
  pen.lineTo(72, 164);
  pen.moveTo(84, 152);
  pen.lineTo(72, 164);
  pen.lineTo(84, 176);
  pen.stroke();
  type(pen, 30, 600);
  pen.fillText(say.back, 118, 174);

  icon(pen, service.id, EDGE, 246, 128);
  pen.fillStyle = NAVY;
  type(pen, 58, 700, "sans", -0.042);
  const y = wrap(pen, service.name, EDGE, 452, 400, 62);
  pen.fillStyle = SOFT;
  type(pen, 31, 500, "sans", -0.02);
  wrap(pen, service.detail, EDGE, y - 8, 400, 40);

  pen.fillStyle = SOFT;
  type(pen, 28, 600, "sans", -0.01);
  pen.fillText(say.pays, 500, 170);
  let [x, row] = [500, 194];
  type(pen, 31, 600, "sans", -0.022);
  for (const one of service.pays) {
    const w = pen.measureText(one).width + 48;
    if (x + w > WIDE - EDGE) [x, row] = [500, row + 70];
    box(pen, { x, y: row, w, h: 58 }, 29, "#fff");
    pen.fillStyle = NAVY;
    pen.fillText(one, x + 24, row + 40);
    x += w + 12;
  }

  const top = row + 112;
  pen.fillStyle = SOFT;
  type(pen, 28, 600, "sans", -0.01);
  pen.fillText(say.how, 500, top);
  const tall = Math.min(116, (showSpot.y - 26 - (top + 22) - 24) / 3);
  service.steps.forEach((words, i) => {
    const now = step === i + 1;
    const done = step > i + 1;
    const place = { x: 500, y: top + 22 + i * (tall + 12), w: WIDE - 500 - EDGE, h: tall };
    box(pen, place, 26, now ? QIWI_ORANGE : "#fff");
    pen.beginPath();
    pen.arc(place.x + 52, place.y + tall / 2, 27, 0, Math.PI * 2);
    pen.fillStyle = now ? DEEP : done ? QIWI_ORANGE : "#e3eaf2";
    pen.fill();
    if (done) {
      pen.strokeStyle = DEEP;
      pen.lineWidth = 5;
      pen.beginPath();
      pen.moveTo(place.x + 41, place.y + tall / 2 + 1);
      pen.lineTo(place.x + 49, place.y + tall / 2 + 9);
      pen.lineTo(place.x + 64, place.y + tall / 2 - 8);
      pen.stroke();
    } else {
      pen.fillStyle = now ? QIWI_ORANGE : NAVY;
      pen.textAlign = "center";
      type(pen, 29, 600, "mono", 0);
      pen.fillText(String(i + 1), place.x + 52, place.y + tall / 2 + 10);
      pen.textAlign = "left";
    }
    pen.fillStyle = now ? DEEP : NAVY;
    type(pen, 32, 600, "sans", -0.026);
    const wide = place.w - 128;
    const two = pen.measureText(words).width > wide;
    wrap(pen, words, place.x + 100, place.y + tall / 2 + (two ? -8 : 11), wide, 37);
  });

  const busy = step > 0 && step < 4;
  box(pen, showSpot, 42, busy ? "#d3dce6" : NAVY);
  pen.fillStyle = busy ? SOFT : "#fff";
  pen.textAlign = "center";
  type(pen, 34, 700);
  pen.fillText(step === 4 ? say.again : say.show, showSpot.x + showSpot.w / 2, showSpot.y + 54);
  pen.textAlign = "left";
}

const lit = (texture: CanvasTexture) => {
  texture.flipY = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 16;
  return texture;
};

/**
 * The terminal's live display. Menu and detail page are two pictures, redrawn only when their words
 * change; the slide between them, the finger's ripple and the frame round a chosen tile are numbers
 * in the shader. It is lit from within, so it takes no light from the room but a soft glare.
 */
export async function createTerminal(lean: boolean, first: { clock: string; at: number; step: number }, pause: () => Promise<unknown>) {
  const share = lean ? 1.15 : 1.6;
  const picture = (draw: (pen: Pen) => void) => {
    const canvas = drawn(WIDE * share, TALL * share, () => {});
    const again = (next: (pen: Pen) => void) => {
      const pen = (canvas.image as HTMLCanvasElement).getContext("2d")!;
      pen.setTransform(share, 0, 0, share, 0, 0);
      next(pen);
      canvas.needsUpdate = true;
    };
    again(draw);
    return { texture: lit(canvas), again };
  };
  let { clock, at, step } = first;
  const list = picture((pen) => menu(pen, clock));
  await pause();
  const pages = { menu: list, detail: picture((pen) => detail(pen, clock, at, step)) };
  const uniforms = {
    uMenu: { value: pages.menu.texture },
    uDetail: { value: pages.detail.texture },
    uPage: { value: 0 },
    uSpot: { value: new Vector4() },
    uSpotOn: { value: 0 },
    uTouch: { value: new Vector2() },
    uRipple: { value: 1 },
    uGlare: { value: 0 },
  };
  const material = new ShaderMaterial({
    name: "screen",
    uniforms,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMenu, uDetail;
      uniform float uPage, uSpotOn, uRipple, uGlare;
      uniform vec4 uSpot;
      uniform vec2 uTouch;
      varying vec2 vUv;
      const vec2 SIZE = vec2( ${WIDE}.0, ${TALL}.0 );
      float rounded( vec2 at, vec4 spot, float radius ) {
        vec2 q = abs( at - spot.xy - spot.zw * 0.5 ) - spot.zw * 0.5 + radius;
        return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - radius;
      }
      void main() {
        vec2 at = vUv * SIZE;
        // The header stays; the page under it slides.
        float x = vUv.x + ( at.y > ${HEAD}.0 ? uPage : step( 0.5, uPage ) );
        vec3 color = x < 1.0 ? texture2D( uMenu, vec2( x, vUv.y ) ).rgb : texture2D( uDetail, vec2( x - 1.0, vUv.y ) ).rgb;
        float seam = at.y > ${HEAD}.0 ? exp( - abs( x - 1.0 ) * 26.0 ) * step( 1.0, x ) * sin( uPage * 3.1416 ) : 0.0;
        color *= 1.0 - seam * 0.16;
        // Hovered or focused: a clean orange line round it, and a breath of it on the tile
        float away = rounded( at, uSpot, min( 30.0, uSpot.w * 0.5 ) );
        color = mix( color, color * vec3( 1.0, 0.93, 0.8 ), uSpotOn * ( 1.0 - smoothstep( -1.0, 1.0, away ) ) * 0.55 );
        color = mix( color, vec3( 1.0, 0.262, 0.0 ), uSpotOn * ( 1.0 - smoothstep( 2.0, 3.6, abs( away - 1.5 ) ) ) );
        // Where a finger has just been
        float far = distance( at, uTouch );
        float ring = exp( - pow( ( far - uRipple * 210.0 ) / 26.0, 2.0 ) ) * ( 1.0 - uRipple );
        color = mix( color, vec3( 1.0, 0.33, 0.02 ), ring * 0.46 );
        // The room in the glass, which moves as the terminal turns
        float band = dot( vUv, vec2( 0.82, - 0.57 ) ) + uGlare;
        color += vec3( 0.9, 0.95, 1.0 ) * ( smoothstep( 0.2, 0.42, band ) - smoothstep( 0.42, 0.45, band ) ) * 0.055;
        float rim = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
        color *= 0.77 + 0.23 * smoothstep(0.0, 0.023, rim);
        color += vec3(0.055, 0.065, 0.08) * exp(-abs(band - 0.47) * 84.0);
        gl_FragColor = vec4( color, 1.0 );
        #include <colorspace_fragment>
      }`,
    toneMapped: false,
  });
  return {
    material,
    pictures: [pages.menu.texture, pages.detail.texture],
    /** What moves on it from one frame to the next. */
    show(now: { page: number; spot: Spot | null; marked: number; touch: { x: number; y: number }; ripple: number; glare: number }) {
      uniforms.uPage.value = now.page;
      if (now.spot) uniforms.uSpot.value.set(now.spot.x, now.spot.y, now.spot.w, now.spot.h);
      uniforms.uSpotOn.value = now.marked;
      uniforms.uTouch.value.set(now.touch.x, now.touch.y);
      uniforms.uRipple.value = now.ripple;
      uniforms.uGlare.value = now.glare;
    },
    /** Draws again what these words change. */
    tell(next: { clock: string; at: number; step: number }) {
      const ticked = next.clock !== clock;
      const turned = next.at !== at || next.step !== step;
      ({ clock, at, step } = next);
      if (ticked) pages.menu.again((pen) => menu(pen, clock));
      if (ticked || turned) pages.detail.again((pen) => detail(pen, clock, at, step));
    },
    dispose() {
      pages.menu.texture.dispose();
      pages.detail.texture.dispose();
      material.dispose();
    },
  };
}
export type Terminal = Awaited<ReturnType<typeof createTerminal>>;

/** The lit sign over the display. */
export const signPicture = () =>
  lit(
    drawn(1272, 186, (pen, w, h) => {
      const light = pen.createLinearGradient(0, 0, 0, h);
      light.addColorStop(0, "#ff9d1f");
      light.addColorStop(1, QIWI_ORANGE);
      pen.fillStyle = light;
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = DEEP;
      pen.textAlign = "center";
      type(pen, 82, 700, "sans", -0.03);
      pen.fillText(say.sign, w / 2, 120);
    }),
  );

/** Printed on the yellow door: navy, on nothing. */
export const labelPicture = (words: string) => {
  const texture = lit(
    drawn(680, 88, (pen, w) => {
      pen.fillStyle = DEEP;
      pen.textAlign = "center";
      type(pen, 46, 700, "sans", 0.16);
      pen.fillText(words, w / 2, 60);
    }),
  );
  texture.premultiplyAlpha = true;
  return texture;
};

/** The paper that comes out at the end. It says three times that it is not a receipt. */
export const receiptPicture = () =>
  lit(
    drawn(440, 640, (pen, w, h) => {
      pen.fillStyle = "#fcfcf9";
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = "#1a1d2b";
      pen.textAlign = "center";
      type(pen, 104, 700, "mono", 0.04);
      pen.fillText(say.demo, w / 2, 168);
      type(pen, 27, 500, "mono", 0);
      say.demoLines.forEach((line, i) => pen.fillText(line, w / 2, 262 + i * 44));
      for (let i = 0; i < 22; i++) pen.fillRect(40 + i * 16.6, 410, 9, 3);
      pen.save();
      pen.globalAlpha = 0.14;
      pen.translate(w / 2, 540);
      type(pen, 104, 700, "mono", 0.04);
      pen.fillText(say.demo, 0, 34);
      pen.restore();
    }),
  );

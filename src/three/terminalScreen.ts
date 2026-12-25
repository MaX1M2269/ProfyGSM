import { type CanvasTexture, LinearFilter, LinearMipmapLinearFilter, ShaderMaterial, Vector2, Vector4 } from "three";
import { offered, serviceIcons, terminalWords as say } from "@/content/terminal";
import { START_INK, START_LOGO, START_ORANGE, startpayPaths } from "@/components/brand/startpay-paths";
import { drawn } from "./paint";
import { EDGE, HEAD, type Spot, strip, TALL, tiles, WIDE } from "./terminalLayout";

type Pen = CanvasRenderingContext2D;
/** StartPay's own ink, for words on light and on its orange alike. */
const INK = START_INK;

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

function icon(pen: Pen, id: (typeof offered)[number]["id"], x: number, y: number, size: number, chosen: boolean) {
  box(pen, { x, y, w: size, h: size }, size * 0.25, chosen ? START_ORANGE : INK);
  pen.save();
  pen.translate(x + size * 0.17, y + size * 0.17);
  pen.scale((size * 0.66) / 24, (size * 0.66) / 24);
  pen.strokeStyle = chosen ? INK : "#fff";
  pen.lineWidth = id === "altele" ? 3 : 1.7;
  pen.lineCap = pen.lineJoin = "round";
  pen.stroke(new Path2D(serviceIcons[id]));
  pen.restore();
}

/** StartPay's name as it writes it, on dark: `size` is how wide it is. */
function wordmark(pen: Pen, x: number, y: number, size: number) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size / 490.4, size / 490.4);
  for (const [d, fill] of [[startpayPaths.start, "#fff"], [startpayPaths.pay, START_LOGO]] as const) {
    pen.fillStyle = fill;
    pen.fill(new Path2D(d));
  }
  pen.restore();
}

function header(pen: Pen, clock: string, lean: boolean) {
  pen.fillStyle = "#edf1f6";
  pen.fillRect(0, 0, WIDE, TALL);
  pen.fillStyle = INK;
  pen.fillRect(0, 0, WIDE, HEAD);
  pen.fillStyle = START_ORANGE;
  pen.fillRect(0, HEAD - 6, WIDE, 6);
  wordmark(pen, EDGE, 21, 300);
  pen.textAlign = "left";
  if (!lean) {
    pen.fillStyle = "#b9c6d4";
    type(pen, 29, 500);
    pen.fillText(say.kind, EDGE + 300 + 32, 65);
  }
  pen.textAlign = "right";
  pen.fillStyle = "#fff";
  type(pen, lean ? 44 : 33, 500, "mono", 0);
  pen.fillText(clock, WIDE - 44, 67);
  const right = WIDE - 44 - pen.measureText(clock).width - 34;
  for (let i = 0; i < 4; i++) {
    const tall = 11 + i * 6;
    box(pen, { x: right - 46 + i * 12, y: 66 - tall, w: 7, h: tall }, 2, "#fff");
  }
  pen.textAlign = "left";
}

/** A name on two lines, if it does not fit on one: "Rovinietă" over "& RCA". */
function inTwo(pen: Pen, words: string, width: number) {
  const cut = words.indexOf(" ");
  return cut < 0 || pen.measureText(words).width <= width ? [words] : [words.slice(0, cut), words.slice(cut + 1)];
}

/**
 * The one page there is: six services, the chosen one marked, and along the foot what it covers. `lean` is
 * for phones and tablets, where the whole terminal is in view and its display is small: the same page and the
 * same places to press, in larger letters.
 */
function menu(pen: Pen, clock: string, at: number, lean: boolean) {
  header(pen, clock, lean);
  pen.fillStyle = INK;
  type(pen, lean ? 60 : 50, 700, "sans", -0.034);
  pen.fillText(say.question, EDGE, 170);
  offered.forEach(({ id, name }, i) => {
    const spot = tiles[i]!;
    const chosen = i === at;
    pen.save();
    pen.shadowColor = "rgb(15 26 40 / 0.17)";
    pen.shadowBlur = 24;
    pen.shadowOffsetY = 8;
    box(pen, spot, 28, "#fff");
    pen.restore();
    if (chosen) {
      pen.beginPath();
      pen.roundRect(spot.x + 4, spot.y + 4, spot.w - 8, spot.h - 8, 25);
      pen.strokeStyle = START_ORANGE;
      pen.lineWidth = 8;
      pen.stroke();
    }
    if (lean) {
      icon(pen, id, spot.x + 22, spot.y + 20, 70, chosen);
      pen.fillStyle = INK;
      type(pen, 53, 700, "sans", -0.04);
      const lines = inTwo(pen, name, spot.w - 40);
      lines.forEach((line, k) => pen.fillText(line, spot.x + 22, spot.y + spot.h - 24 - (lines.length - 1 - k) * 50, spot.w - 36));
      return;
    }
    icon(pen, id, spot.x + 28, spot.y + 28, 92, chosen);
    pen.fillStyle = INK;
    type(pen, 44, 700, "sans", -0.034);
    pen.fillText(name, spot.x + 28, spot.y + spot.h - 34, spot.w - 48);
  });

  box(pen, strip, 0, INK);
  pen.fillStyle = START_LOGO;
  type(pen, lean ? 42 : 33, 700, "sans", -0.02);
  pen.fillText(offered[at]!.name, EDGE, strip.y + (lean ? 54 : 57));
  pen.fillStyle = "#fff";
  type(pen, lean ? 52 : 40, 600, "sans", -0.024);
  pen.fillText(offered[at]!.pays.join(" · "), EDGE, strip.y + (lean ? 112 : 107), WIDE - EDGE * 2);
}

const lit = (texture: CanvasTexture) => {
  texture.flipY = false;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.anisotropy = 16;
  return texture;
};

/**
 * The terminal's live display. It is one picture, drawn again only when its words or the chosen service
 * change; the finger's ripple and the frame round a tile are numbers in the shader. It is lit from
 * within, so it takes no light from the room but a soft glare.
 */
export function createTerminal(lean: boolean, first: { clock: string; at: number }) {
  const share = lean ? 1.15 : 1.6;
  let { clock, at } = first;
  const picture = lit(drawn(WIDE * share, TALL * share, () => {}));
  const draw = () => {
    const pen = (picture.image as HTMLCanvasElement).getContext("2d")!;
    pen.setTransform(share, 0, 0, share, 0, 0);
    menu(pen, clock, at, lean);
    picture.needsUpdate = true;
  };
  draw();
  const uniforms = {
    uMenu: { value: picture },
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
      uniform sampler2D uMenu;
      uniform float uSpotOn, uRipple, uGlare;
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
        vec3 color = texture2D( uMenu, vUv ).rgb;
        // Hovered or focused: a clean line in StartPay's orange round it, and a breath of it on the tile
        float away = rounded( at, uSpot, min( 30.0, uSpot.w * 0.5 ) );
        color = mix( color, color * vec3( 1.0, 0.93, 0.8 ), uSpotOn * ( 1.0 - smoothstep( -1.0, 1.0, away ) ) * 0.55 );
        color = mix( color, vec3( 1.0, 0.191, 0.0 ), uSpotOn * ( 1.0 - smoothstep( 2.0, 3.6, abs( away - 1.5 ) ) ) );
        // Where a finger has just been
        float far = distance( at, uTouch );
        float ring = exp( - pow( ( far - uRipple * 210.0 ) / 26.0, 2.0 ) ) * ( 1.0 - uRipple );
        color = mix( color, vec3( 1.0, 0.26, 0.02 ), ring * 0.46 );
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
    pictures: [picture],
    /** What moves on it from one frame to the next. */
    show(now: { spot: Spot | null; marked: number; touch: { x: number; y: number }; ripple: number; glare: number }) {
      if (now.spot) uniforms.uSpot.value.set(now.spot.x, now.spot.y, now.spot.w, now.spot.h);
      uniforms.uSpotOn.value = now.marked;
      uniforms.uTouch.value.set(now.touch.x, now.touch.y);
      uniforms.uRipple.value = now.ripple;
      uniforms.uGlare.value = now.glare;
    },
    /** Draws again when these words change. */
    tell(next: { clock: string; at: number }) {
      if (next.clock === clock && next.at === at) return;
      ({ clock, at } = next);
      draw();
    },
    dispose() {
      picture.dispose();
      material.dispose();
    },
  };
}
export type Terminal = ReturnType<typeof createTerminal>;

/** The lit sign over the display. */
export const signPicture = () =>
  lit(
    drawn(1272, 186, (pen, w, h) => {
      pen.fillStyle = "#06080c";
      pen.fillRect(0, 0, w, h);
      pen.fillStyle = "#fff";
      pen.textAlign = "center";
      type(pen, 84, 650, "sans", -0.025);
      pen.fillText(say.sign, w / 2, 120);
    }),
  );

/** Printed on the orange door: white, on nothing. */
export const labelPicture = (words: string) => {
  const texture = lit(
    drawn(680, 88, (pen, w) => {
      pen.fillStyle = "#fff";
      pen.textAlign = "center";
      type(pen, 46, 700, "sans", 0.16);
      pen.fillText(words, w / 2, 60);
    }),
  );
  texture.premultiplyAlpha = true;
  return texture;
};

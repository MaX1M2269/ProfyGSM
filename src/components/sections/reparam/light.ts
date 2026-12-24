import type { Scene } from "@/content/scenes.generated";

/**
 * The light that walks through the five rooms. One screen-filling triangle in plain WebGL, without
 * Three.js: a dark picture and a lit one of the same second, mixed the way light adds up, place by
 * place, at the moment the room's own map says it gets there. The same map says how near things are,
 * which gives the room its depth, and where the glass is broken, so that the break can close.
 */
const VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0), 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uStins, uSalvat, uMap;
uniform vec2 uSize, uCover, uOffset, uShift, uHand;
uniform vec3 uHit;
uniform float uLight, uFade, uPush, uLamp;
out vec4 colour;
float grey(vec2 at, float plane) { return texture(uMap, vec2(at.x, (clamp(at.y, 0.003, 0.997) + plane) / 3.0)).r; }
vec3 linear(vec3 c) { return pow(c, vec3(2.2)); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 screen = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uSize;
  vec2 at = (screen - 0.5) * uCover * uPush + uOffset;
  // What is near moves more than what is far. Read twice, so that a near edge does not smear.
  float near = grey(at, 0.0);
  near = grey(at - uShift * (near - 0.45), 0.0);
  at -= uShift * (near - 0.45);

  float when = grey(at, 1.0);
  vec2 off = (screen - uHand) * vec2(uSize.x / uSize.y, 1.0);
  float lamp = uLamp * exp(-dot(off, off) * 8.5);
  float light = uLight;
  float lit = smoothstep(when * 0.84, when * 0.84 + 0.2, light);
  // The display does not simply come on: it catches, loses it and catches again.
  float shown = 1.0 - smoothstep(0.15, 0.2, when);
  float beat = step(0.42, hash(vec2(floor(light * 74.0), 3.0)));
  lit *= mix(1.0, mix(beat, 1.0, smoothstep(0.17, 0.3, light)), shown * step(light, 0.3));

  vec3 dark = linear(texture(uStins, at).rgb);
  vec3 alive = linear(texture(uSalvat, at).rgb);
  // The break is still there when the light comes back, and closes from its ends to where it began.
  float left = uHit.z * (1.0 - smoothstep(0.32, 0.8, light));
  float away = length((at - uHit.xy) * vec2(1.0, 0.5625));
  float broken = smoothstep(0.06, 0.24, grey(at, 2.0)) * smoothstep(left, left - 0.012, away) * step(0.001, left);
  alive = mix(alive, alive * 0.22 + vec3(0.34, 0.36, 0.4) * 0.42, broken * 0.85);

  // The lamp in the hand fades out softly, and does not wait for its turn.
  float held = smoothstep(0.0, 1.0, lamp) * (1.0 - lit);
  vec3 sum = mix(dark, alive, max(lit, held));
  // The edge of the light, while it passes.
  float edge = lit * (1.0 - lit) * 4.0;
  sum += alive * vec3(1.0, 0.72, 0.42) * edge * 0.3 * (1.0 - shown);
  sum += vec3(1.0, 0.68, 0.36) * held * 0.006;
  sum *= uFade * uFade;
  vec3 seen = pow(sum, vec3(1.0 / 2.2));
  seen += (hash(gl_FragCoord.xy) - 0.5) * 0.022;
  colour = vec4(seen, 1.0);
}`;

export type View = {
  /** Which room, and how much of its light is on: 0 dead, 1 back. */
  index: number;
  light: number;
  /** 0 is black, for the moment between two rooms. */
  fade: number;
  /** How far the camera has gone in: 1 shows the whole picture, less is closer. */
  push: number;
  /** Where the eye stands, from -1 to 1 on both axes. */
  eye: { x: number; y: number };
  /** The lamp in the visitor's hand: its place as shares of the screen, and how strong it is. */
  hand: { x: number; y: number; strength: number };
};

export type Light = {
  draw: (view: View) => void;
  /** Fetches a room and hands it to the graphics chip. Rooms further than one away are let go. */
  want: (index: number) => void;
  has: (index: number) => boolean;
  resize: () => void;
  destroy: () => void;
};

const RATIO = 16 / 9;
/** Beyond this the picture itself has no more to show. */
const SHARPEST = 1.75;

export function createLight(canvas: HTMLCanvasElement, scenes: Scene[], small: boolean, onChange: () => void, onLost: () => void): Light | null {
  const found = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
  if (!found) return null;
  const gl: WebGL2RenderingContext = found;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error("[reparam] the light could not be built.", gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const uniform = Object.fromEntries(
    ["uStins", "uSalvat", "uMap", "uSize", "uCover", "uOffset", "uShift", "uHand", "uHit", "uLight", "uFade", "uPush", "uLamp"].map((name) => [name, gl.getUniformLocation(program, name)]),
  );
  ["uStins", "uSalvat", "uMap"].forEach((name, unit) => gl.uniform1i(uniform[name]!, unit));

  const rooms = new Map<number, WebGLTexture[] | "coming">();
  let open = true;
  let cover = { wide: 1, tall: 1 };

  const upload = (picture: ImageBitmap) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) {
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    }
    picture.close();
    return texture;
  };
  const release = (index: number) => {
    const room = rooms.get(index);
    if (Array.isArray(room)) room.forEach((texture) => gl.deleteTexture(texture));
    rooms.delete(index);
  };
  const fetchPicture = async (url: string) => {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: the server answered ${response.status}`);
    return createImageBitmap(await response.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  };
  const load = async (index: number) => {
    const { stins, salvat, map } = scenes[index]!;
    const size = small ? "small" : "large";
    const pictures = await Promise.all([stins[size], salvat[size], map].map(fetchPicture));
    const textures: WebGLTexture[] = [];
    for (const picture of pictures) {
      // One to a frame, so none of them holds up a scroll.
      await new Promise((done) => requestAnimationFrame(done));
      if (!open || !rooms.has(index)) {
        picture.close();
        continue;
      }
      textures.push(upload(picture));
    }
    if (!open || !rooms.has(index)) return textures.forEach((texture) => gl.deleteTexture(texture));
    rooms.set(index, textures);
    onChange();
  };

  const onLoss = (event: Event) => {
    event.preventDefault();
    if (open) onLost();
  };
  canvas.addEventListener("webglcontextlost", onLoss);

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, SHARPEST);
    const [width, height] = [Math.round(canvas.clientWidth * ratio), Math.round(canvas.clientHeight * ratio)];
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    gl.viewport(0, 0, width, height);
    const shape = width / Math.max(1, height);
    cover = shape > RATIO ? { wide: 1, tall: RATIO / shape } : { wide: shape / RATIO, tall: 1 };
  };
  resize();

  return {
    resize,
    has: (index) => Array.isArray(rooms.get(index)),
    want(index) {
      for (const other of rooms.keys()) if (Math.abs(other - index) > 1) release(other);
      for (const next of [index, index + 1, index - 1]) {
        if (next < 0 || next >= scenes.length || rooms.has(next)) continue;
        rooms.set(next, "coming");
        load(next).catch((error: unknown) => {
          rooms.delete(next);
          if (open) console.error("[reparam] a room could not be loaded.", error);
        });
      }
    },
    draw({ index, light, fade, push, eye, hand }) {
      const room = rooms.get(index);
      if (!Array.isArray(room) || gl.isContextLost()) return;
      room.forEach((texture, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
      });
      const { focus, hit } = scenes[index]!;
      // A narrow screen shows the part with the device; what moves never uncovers the picture's edge.
      const [wide, tall] = [cover.wide * push, cover.tall * push];
      const keep = (at: number, share: number, air: number) => Math.min(1 - share / 2 - air, Math.max(share / 2 + air, at));
      gl.uniform2f(uniform.uSize!, canvas.width, canvas.height);
      gl.uniform2f(uniform.uCover!, cover.wide, cover.tall);
      gl.uniform2f(uniform.uOffset!, keep(cover.wide < 0.8 ? focus.x : 0.5, wide, 0.008), keep(cover.tall < 1 ? focus.y : 0.5, tall, 0.008));
      gl.uniform2f(uniform.uShift!, eye.x * 0.013, eye.y * 0.013);
      gl.uniform2f(uniform.uHand!, hand.x, hand.y);
      gl.uniform3f(uniform.uHit!, hit?.x ?? 0, hit?.y ?? 0, hit?.reach ?? 0);
      gl.uniform1f(uniform.uLight!, light);
      gl.uniform1f(uniform.uFade!, fade);
      gl.uniform1f(uniform.uPush!, push);
      gl.uniform1f(uniform.uLamp!, hand.strength);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      open = false;
      canvas.removeEventListener("webglcontextlost", onLoss);
      for (const index of [...rooms.keys()]) release(index);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}

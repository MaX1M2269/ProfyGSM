/**
 * Iași as a drawing: reads public/map/iasi.bin (written by scripts/sync-map.mjs) and draws any part of it
 * at any size. No map service, no tiles, no code of anyone's. Places are metres from the middle of the map.
 */
type Layer = "green" | "pitch" | "campus" | "water" | "river" | "rail" | "path" | "service" | "street" | "minor" | "major" | "artery" | "boulevard" | "tram" | "low" | "tall" | "shop";
type Tile = { path: Path2D; box: [left: number, top: number, right: number, bottom: number] };
type Name = [text: string, x: number, y: number, turn: number, long: number, level: number];
/** What the camera looks at, and pixels to a metre. */
export type View = { x: number; y: number; scale: number };
export type Rect = { left: number; top: number; right: number; bottom: number };

const TILE = 420;
const OWN = "Bd. Tudor Vladimirescu";
const AREAS = new Set<string>(["green", "pitch", "campus", "water", "low", "tall", "shop"]);

/** The city at night, in the slate of the page: water and the shop's own boulevard are the only colours. */
const paint = {
  ground: "#181a20",
  green: "#1c2625",
  pitch: "#20302d",
  campus: "rgb(108 200 242 / 0.05)",
  water: "#17323f",
  edge: "#14161b",
  road: "#363b46",
  rail: "#3b414c",
  tram: "#0c3f56",
  low: "#252932",
  tall: "#2f343f",
  shade: "rgb(0 0 0 / 0.3)",
  line: "rgb(222 230 244 / 0.1)",
  blue: "#2a9fd0",
  yellow: "#fdf100",
  outline: "#0d0f13",
  halo: "rgb(20 22 27 / 0.92)",
  big: "#dfe4ec",
  small: "#a6aebb",
};

/** Metres across, and never thinner than this many pixels. */
const ROADS: [Layer, metres: number, pixels: number, from: number][] = [
  ["path", 1.7, 0.6, 1.5],
  ["service", 3.6, 0.5, 0.75],
  ["street", 6.4, 1.1, 0],
  ["minor", 8.6, 2, 0],
  ["major", 10.5, 2.6, 0],
  ["artery", 13, 3.6, 0],
];

export function readCity(data: ArrayBuffer) {
  const start = new DataView(data).getUint32(0, true);
  const { unit, layers, names } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, start))) as { unit: number; layers: [Layer, number][]; names: Name[] };
  const bytes = new Uint8Array(data, 4 + start);
  let at = 0;
  const number = () => {
    let [value, step, byte] = [0, 1, 128];
    while (byte > 127) {
      byte = bytes[at++]!;
      value += (byte & 127) * step;
      step *= 128;
    }
    return value % 2 ? -(value + 1) / 2 : value / 2;
  };
  const city = {} as Record<Layer, Tile[]>;
  for (const [layer, count] of layers) {
    const tiles = new Map<string, Tile>();
    for (let i = 0; i < count; i++) {
      const points = number();
      let [x, y] = [0, 0];
      let tile: Tile | undefined;
      for (let k = 0; k < points; k++) {
        x += number();
        y += number();
        const [px, py] = [x * unit, y * unit];
        if (!tile) {
          const key = `${Math.floor(px / TILE)},${Math.floor(py / TILE)}`;
          tile = tiles.get(key);
          if (!tile) tiles.set(key, (tile = { path: new Path2D(), box: [px, py, px, py] }));
          tile.path.moveTo(px, py);
        } else tile.path.lineTo(px, py);
        const { box } = tile;
        box[0] = Math.min(box[0], px);
        box[1] = Math.min(box[1], py);
        box[2] = Math.max(box[2], px);
        box[3] = Math.max(box[3], py);
      }
      if (AREAS.has(layer)) tile?.path.closePath();
    }
    city[layer] = [...tiles.values()];
  }
  return { city, names };
}
export type City = ReturnType<typeof readCity>;

const ramp = (value: number, from: number, to: number) => Math.min(1, Math.max(0, (value - from) / (to - from)));

/**
 * Draws the part of the city under `view` with its middle at `anchor`, in CSS pixels. `taken` are places on
 * the screen that already hold words, which a street's name must not run into.
 */
export function drawCity(pen: CanvasRenderingContext2D, { city, names }: City, view: View, size: { width: number; height: number; ratio: number }, anchor: { x: number; y: number }, taken: Rect[], font: string, written: boolean) {
  const { scale } = view;
  const [ox, oy] = [anchor.x - view.x * scale, anchor.y - view.y * scale];
  const seen: Tile["box"] = [-ox / scale, -oy / scale, (size.width - ox) / scale, (size.height - oy) / scale];
  const place = (dx = 0, dy = 0) => pen.setTransform(size.ratio * scale, 0, 0, size.ratio * scale, (ox + dx * scale) * size.ratio, (oy + dy * scale) * size.ratio);
  const each = (layer: Layer, draw: (path: Path2D) => void, air = 0) => {
    for (const { path, box } of city[layer]) if (box[2] > seen[0] - air && box[0] < seen[2] + air && box[3] > seen[1] - air && box[1] < seen[3] + air) draw(path);
  };
  const fill = (layer: Layer, colour: string, air = 0) => {
    pen.fillStyle = colour;
    each(layer, (path) => pen.fill(path), air);
  };
  const stroke = (layer: Layer, colour: string, metres: number, pixels: number) => {
    pen.strokeStyle = colour;
    pen.lineWidth = Math.max(metres, pixels / scale);
    each(layer, (path) => pen.stroke(path), 20);
  };

  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.fillStyle = paint.ground;
  pen.fillRect(0, 0, size.width * size.ratio, size.height * size.ratio);
  place();
  pen.lineCap = pen.lineJoin = "round";
  fill("green", paint.green);
  fill("campus", paint.campus);
  fill("pitch", paint.pitch);
  stroke("river", paint.water, 21, 5);
  fill("water", paint.water);

  const roads = ROADS.filter(([, , , from]) => scale > from);
  for (const [layer, metres, pixels] of roads) if (layer !== "path") stroke(layer, paint.edge, metres + 2.4 / scale, pixels + 2);
  stroke("rail", paint.rail, 1.6, 1);
  for (const [layer, metres, pixels] of roads) stroke(layer, layer === "path" ? paint.edge : paint.road, metres, pixels);
  stroke("boulevard", paint.blue, 9.5, 4.5);
  if (scale > 0.85) {
    // Two rails at street level, one line from further up.
    pen.globalAlpha = ramp(scale, 0.85, 1.4);
    stroke("tram", paint.tram, 0.5, 1);
    pen.globalAlpha = 1;
  }

  // An architect's model: every block throws a short shadow, the flats a longer one.
  const deep = ramp(scale, 0.55, 1.5);
  if (deep > 0) {
    for (const [layer, height] of [["low", 3.2], ["tall", 9], ["shop", 9]] as const) {
      place(height * 0.62 * deep, height * deep);
      fill(layer, paint.shade, 12);
    }
    place();
  }
  fill("low", paint.low);
  fill("tall", paint.tall);
  if (scale > 1.1) {
    pen.globalAlpha = ramp(scale, 1.1, 2);
    stroke("low", paint.line, 0, 0.8);
    stroke("tall", paint.line, 0, 0.8);
    pen.globalAlpha = 1;
  }
  fill("shop", paint.yellow);
  stroke("shop", paint.outline, 0, 2);

  if (!written) return;
  // Names of streets, the big ones first, wherever there is room for them.
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const used = [...taken];
  for (const [text, x, y, turn, long, level] of names) {
    if (scale < [0, 0, 1.9, 1.15, 0.72, 0.42][level]!) continue;
    const [px, py] = [ox + x * scale, oy + y * scale];
    if (px < -80 || py < -20 || px > size.width + 80 || py > size.height + 20) continue;
    const big = level > 3;
    const high = big ? 12.5 : 11.5;
    pen.setTransform(size.ratio, 0, 0, size.ratio, 0, 0);
    pen.font = `${big ? 700 : 600} ${high}px ${font}`;
    const wide = pen.measureText(text).width;
    if (wide > long * scale * (big ? 1.5 : 1.12)) continue;
    const [w, h] = [(Math.abs(Math.cos(turn)) * wide + Math.abs(Math.sin(turn)) * high) / 2 + 5, (Math.abs(Math.sin(turn)) * wide + Math.abs(Math.cos(turn)) * high) / 2 + 5];
    const box = { left: px - w, top: py - h, right: px + w, bottom: py + h };
    if (used.some((other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top)) continue;
    used.push(box);
    pen.translate(px, py);
    pen.rotate(turn);
    // The shop's own boulevard is lit, so its name is written on it in the dark.
    const own = text === OWN;
    pen.lineWidth = 4;
    pen.strokeStyle = own ? paint.blue : paint.halo;
    pen.strokeText(text, 0, 0.5);
    pen.fillStyle = own ? paint.outline : big ? paint.big : paint.small;
    pen.fillText(text, 0, 0.5);
  }
}

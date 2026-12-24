/**
 * npm run sync-map            scripts/map/iasi.json -> src/content/iasi.generated.ts
 * npm run sync-map -- --fetch  asks OpenStreetMap for the streets again first
 *
 * The map in Locație is drawn from real street geometry: the arteries and the Bahlui between
 * Podu Roș, Palas, Iulius Mall and the shop. The answer is kept in the project, so neither the
 * build nor the page ever needs the network. The data is OpenStreetMap's, under the ODbL, which
 * asks for the small credit in the map's corner.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const STORE = "scripts/map/iasi.json";
const OUT = "src/content/iasi.generated.ts";

/** Degrees: south, west, north, east. A little more than the sheet, so no street ends inside it. */
const AREA = [47.138, 27.566, 47.176, 27.628];
/** The sheet: 4 km by 4 km around this point, drawn on 2000 by 2000 units. */
const CENTRE = { lat: 47.1563, lon: 27.5962 };
const SIDE = 4000;
const UNITS = 2000;

const query = `[out:json][timeout:50];(
way["highway"~"^(trunk|primary|secondary|tertiary)$"](${AREA});
way["waterway"="river"]["name"="Bahlui"](${AREA});
way["addr:street"="Bulevardul Tudor Vladimirescu"]["addr:housenumber"="95"](${AREA});
node["highway"="bus_stop"]["name"="Bucșinescu"](${AREA});
way["name"="Iulius Mall"]["shop"="mall"](${AREA});
way["name"="Palas Mall"]["shop"="mall"](${AREA});
);out geom;`;

async function fetchStreets() {
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "user-agent": "map-geometry-sync/1.0", "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ data: query }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`OpenStreetMap answered ${response.status}. Try again in a minute; the stored map stays in use.`);
  const { elements, osm3s } = await response.json();
  const round = (value) => Number(value.toFixed(6));
  const kept = elements.map(({ type, id, tags = {}, geometry, lat, lon }) => ({
    type, id,
    kind: tags.waterway ? "river" : tags.highway === "bus_stop" ? "stop" : (tags.highway ?? "building"),
    name: tags.name ?? "",
    points: (geometry ?? [{ lat, lon }]).map((point) => [round(point.lat), round(point.lon)]),
  }));
  await mkdir(path.dirname(at(STORE)), { recursive: true });
  const lines = kept.map((one) => JSON.stringify(one)).join(",\n");
  await writeFile(at(STORE), `{"source":"OpenStreetMap contributors, ODbL 1.0","asOf":${JSON.stringify(osm3s.timestamp_osm_base)},"elements":[\n${lines}\n]}\n`);
  console.log(`fetched ${kept.length} pieces of Iași, as of ${osm3s.timestamp_osm_base}`);
}

if (process.argv.includes("--fetch")) await fetchStreets();
const { elements, asOf } = JSON.parse(await readFile(at(STORE), "utf8"));

// ------------------------------------------------------------------ from degrees to the sheet

const metre = { lat: 111_190, lon: 111_320 * Math.cos((CENTRE.lat * Math.PI) / 180) };
const place = ([lat, lon]) => [((lon - CENTRE.lon) * metre.lon * UNITS) / SIDE + UNITS / 2, ((CENTRE.lat - lat) * metre.lat * UNITS) / SIDE + UNITS / 2];
const middle = (points) => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
const distance = ([a, b], [c, d]) => Math.hypot(a - c, b - d);

/** Joins pieces that end where another begins, straightest first, so a street is drawn in one stroke. */
function chain(pieces) {
  const lines = pieces.map((piece) => [...piece]);
  const key = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`;
  const heading = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let again = true; again; ) {
    again = false;
    let best = null;
    for (let i = 0; i < lines.length; i++) {
      for (let j = 0; j < lines.length; j++) {
        if (i === j) continue;
        for (const flip of [false, true]) {
          const next = flip ? [...lines[j]].reverse() : lines[j];
          if (key(lines[i].at(-1)) !== key(next[0])) continue;
          const turn = Math.abs(Math.atan2(Math.sin(heading(next[0], next[1]) - heading(lines[i].at(-2), lines[i].at(-1))), Math.cos(heading(next[0], next[1]) - heading(lines[i].at(-2), lines[i].at(-1)))));
          if (turn < 0.9 && (!best || turn < best.turn)) best = { i, j, next, turn };
        }
      }
    }
    if (best) {
      lines[best.i] = [...lines[best.i], ...best.next.slice(1)];
      lines.splice(best.j, 1);
      again = true;
    }
  }
  return lines;
}

/** Leaves out points that lie on the line anyway (Douglas and Peucker). */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = distance(a, b);
  let [far, at] = [0, 0];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const off = length < 1e-6 ? distance(p, a) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (off > far) [far, at] = [off, i];
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(points.slice(0, at + 1), tolerance).slice(0, -1), ...simplify(points.slice(at), tolerance)];
}

/** Cuts off what lies outside the sheet, with a margin that hides the cut. */
function clip(line, margin = 40) {
  const inside = ([x, y]) => x > -margin && y > -margin && x < UNITS + margin && y < UNITS + margin;
  const runs = [];
  let run = null;
  line.forEach((point, i) => {
    const near = inside(point) || (line[i - 1] && inside(line[i - 1])) || (line[i + 1] && inside(line[i + 1]));
    if (near) {
      run ??= [];
      run.push(point);
    } else if (run) {
      runs.push(run);
      run = null;
    }
  });
  if (run) runs.push(run);
  return runs.filter((one) => one.length > 1);
}

/** Through the middles of the segments, so bends are round like asphalt and not like a ruler's. */
function path_(points) {
  const n = ([x, y]) => `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;
  if (points.length < 3) return `M${points.map(n).join("L")}`;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${n(points[0])}L${n(mid(points[0], points[1]))}`;
  for (let i = 1; i < points.length - 1; i++) d += `Q${n(points[i])} ${n(mid(points[i], points[i + 1]))}`;
  return `${d}L${n(points.at(-1))}`;
}

// ------------------------------------------------------------------ the layers

const of = (test) => elements.filter(test).map(({ points }) => points.map(place));
const length = (line) => line.slice(1).reduce((sum, point, i) => sum + distance(point, line[i]), 0);
const MAIN = "Bulevardul Tudor Vladimirescu";
const shop = middle(of(({ kind }) => kind === "building")[0]);
const roads = (kinds, tolerance, shortest) => {
  const chosen = elements.filter(({ kind, name }) => kinds.includes(kind) && name !== MAIN);
  const names = [...new Set(chosen.map(({ name }) => name))];
  // Street by street first, then whatever still meets end to end
  const streets = names.flatMap((name) => chain(chosen.filter((one) => one.name === name).map(({ points }) => points.map(place))));
  return chain(streets).flatMap((line) => clip(line)).map((line) => simplify(line, tolerance)).filter((line) => length(line) > shortest);
};
/** Nearest to the shop first, and each one drawn away from it: the city opens up around the pin. */
const outward = (lines) =>
  lines
    .map((line) => (distance(line[0], shop) > distance(line.at(-1), shop) ? [...line].reverse() : line))
    .map((line) => ({ line, near: Math.min(...line.map((point) => distance(point, shop))) }))
    .sort((a, b) => a.near - b.near)
    .map(({ line, near }) => ({ d: path_(line), wait: Number(Math.min(1, near / 1100).toFixed(2)) }));

const layers = {
  river: outward(chain(of(({ kind }) => kind === "river")).flatMap((line) => clip(line)).map((line) => simplify(line, 1.6))),
  minor: outward(roads(["tertiary"], 1.2, 40)),
  major: outward(roads(["secondary"], 1.1, 40)),
  artery: outward(roads(["trunk", "primary"], 1.1, 30)),
  boulevard: outward(chain(elements.filter(({ name, kind }) => name === MAIN && kind !== "building").map(({ points }) => points.map(place))).flatMap((line) => clip(line)).map((line) => simplify(line, 0.9))),
};
const share = ([x, y]) => ({ x: Number((x / UNITS).toFixed(4)), y: Number((y / UNITS).toFixed(4)) });
const mall = (name) => middle(of((one) => one.name === name).flat());
const spots = {
  shop: share(shop),
  stop: share(of(({ kind }) => kind === "stop").map(([point]) => point).sort((a, b) => distance(a, shop) - distance(b, shop))[0]),
  palas: share(mall("Palas Mall")),
  iulius: share(mall("Iulius Mall")),
  poduRos: share(place([47.15125, 27.58745])),
};

await writeFile(
  at(OUT),
  `/* Written by \`npm run sync-map\` from ${STORE}. Do not edit by hand.\n * Map data © OpenStreetMap contributors, ODbL 1.0, as of ${asOf}. */\n\n` +
    `export type Street = {\n  d: string;\n  /** 0 to 1: how far from the shop it begins, and so how long it waits before it is drawn. */\n  wait: number;\n};\n\n` +
    `/** The sheet is a square of this many units, 4 km wide. */\nexport const SHEET = ${UNITS};\n\n` +
    `/** Places on the sheet, as shares of its width and height. */\nexport const spots = ${JSON.stringify(spots, null, 2)} as const;\n\n` +
    `export const streets: Record<${Object.keys(layers).map((key) => JSON.stringify(key)).join(" | ")}, Street[]> = ${JSON.stringify(layers, null, 1)};\n`,
);
const total = Object.values(layers).flat();
console.log(Object.entries(layers).map(([key, list]) => `${key} ${list.length}`).join(", "), `| ${(total.reduce((sum, { d }) => sum + d.length, 0) / 1024).toFixed(1)} KB of paths`);
console.log(spots, `shop to stop: ${Math.round((distance([spots.shop.x, spots.shop.y], [spots.stop.x, spots.stop.y]) * SIDE))} m`);

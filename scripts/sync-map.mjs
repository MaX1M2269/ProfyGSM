/**
 * npm run sync-map             scripts/map/iasi.json -> public/map/iasi.bin and src/content/iasi.generated.ts
 * npm run sync-map -- --fetch  asks OpenStreetMap for the city again first
 *
 * The map in Locație is drawn from real geometry: every building, street, park and tram line between
 * Podu Roș, Târgu Cucu, Iulius Mall and the shop. The answer is kept in the project, so neither the
 * build nor the page ever asks a map service for anything. The page fetches one file, iasi.bin, and only
 * when Locație comes near. The data is OpenStreetMap's, under the ODbL, which asks for the small credit
 * under the map.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(root, ...p);
const STORE = "scripts/map/iasi.json";
const OUT = "src/content/iasi.generated.ts";
export const MAP_FILE = "public/map/iasi.bin";

/** Degrees: south, west, north, east. */
const AREA = "47.1455,27.5665,47.1705,27.6295";
/** The middle of the map. Places are metres from here, to the right and down. */
const CENTRE = { lat: 47.1584, lon: 27.5985 };
/** Every place is kept to the nearest half metre. */
const UNIT = 0.5;
const SHOP = { street: "Bulevardul Tudor Vladimirescu", number: "95" };

const queries = {
  streets: `way["highway"~"^(trunk|primary|secondary|tertiary|trunk_link|primary_link|secondary_link|tertiary_link|residential|unclassified|living_street|pedestrian|service)$"]["service"!="parking_aisle"](${AREA});`,
  paths: `way["highway"~"^(footway|path|steps)$"](around:420,47.15857,27.60165);`,
  nature: `(way["leisure"~"^(park|garden|pitch|playground|stadium)$"](${AREA});way["landuse"~"^(forest|cemetery|recreation_ground|grass|meadow)$"](${AREA});way["natural"~"^(water|wood|scrub)$"](${AREA});relation["leisure"="park"](${AREA});relation["natural"="water"](${AREA});way["waterway"="river"]["name"="Bahlui"](${AREA}););`,
  campus: `(relation["name"="Complexul Studențesc Tudor Vladimirescu"](${AREA});way["shop"="mall"]["name"~"^(Iulius Mall|Palas Mall)$"](${AREA}););`,
  rails: `way["railway"~"^(tram|rail)$"](${AREA});`,
  stops: `(node["highway"="bus_stop"]["name"="Bucșinescu"](${AREA});node["highway"="bus_stop"]["name"="Târgu Cucu"](${AREA}););`,
  buildingsWest: `way["building"](47.1455,27.5665,47.1705,27.5905);`,
  buildingsMiddle: `way["building"](47.1455,27.5905,47.1705,27.6080);`,
  buildingsEast: `way["building"](47.1455,27.6080,47.1705,27.6295);`,
  blocks: `relation["building"](${AREA});`,
};

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
/** The public server is often full. One question at a time, and twice the pause after every refusal. */
async function ask(query) {
  for (let pause = 6000, turn = 0; ; pause *= 2, turn++) {
    const response = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "user-agent": "map-geometry-sync/1.0", "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ data: `[out:json][timeout:60];${query}out geom qt;` }),
      signal: AbortSignal.timeout(90_000),
    }).catch((error) => ({ ok: false, status: error.name }));
    if (response.ok) return response.json();
    if (turn === 6) throw new Error(`OpenStreetMap answered ${response.status}. Try again later; the stored map stays in use.`);
    console.log(`  the server is busy (${response.status}), trying again in ${pause / 1000}s`);
    await wait(pause);
  }
}

const KEEP = ["name", "highway", "leisure", "landuse", "natural", "waterway", "railway", "building", "building:levels", "shop", "bridge", "addr:street", "addr:housenumber"];
async function fetchCity() {
  const elements = [];
  let asOf = "";
  for (const [part, query] of Object.entries(queries)) {
    const answer = await ask(query);
    asOf = answer.osm3s.timestamp_osm_base;
    const round = ({ lat, lon }) => [Number(lat.toFixed(6)), Number(lon.toFixed(6))];
    for (const { type, id, tags = {}, geometry, members, lat, lon } of answer.elements) {
      const kept = Object.fromEntries(KEEP.filter((key) => tags[key]).map((key) => [key, tags[key]]));
      const rings = members ? members.filter(({ role, geometry: line }) => line && role !== "inner").map(({ geometry: line }) => line.map(round)) : [(geometry ?? [{ lat, lon }]).map(round)];
      elements.push({ part: part.replace(/(West|Middle|East)$/, ""), id: `${type[0]}${id}`, tags: kept, rings });
    }
    console.log(`fetched ${part}: ${answer.elements.length}`);
    await wait(1500);
  }
  const seen = new Set();
  const once = elements.filter(({ part, id }) => !seen.has(`${part}${id}`) && seen.add(`${part}${id}`));
  await mkdir(path.dirname(at(STORE)), { recursive: true });
  await writeFile(at(STORE), `{"source":"OpenStreetMap contributors, ODbL 1.0","asOf":${JSON.stringify(asOf)},"elements":[\n${once.map((one) => JSON.stringify(one)).join(",\n")}\n]}\n`);
}

if (process.argv.includes("--fetch")) await fetchCity();
const { elements, asOf } = JSON.parse(await readFile(at(STORE), "utf8"));

// ------------------------------------------------------------------ from degrees to metres

const metre = { lat: 111_190, lon: 111_320 * Math.cos((CENTRE.lat * Math.PI) / 180) };
const place = ([lat, lon]) => [(lon - CENTRE.lon) * metre.lon, (CENTRE.lat - lat) * metre.lat];
const distance = ([a, b], [c, d]) => Math.hypot(a - c, b - d);
const middle = (points) => {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

/** Leaves out points that lie on the line anyway (Douglas and Peucker). */
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points.at(-1)];
  const length = distance(a, b);
  let [far, where] = [0, 0];
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const off = length < 1e-6 ? distance(p, a) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / length;
    if (off > far) [far, where] = [off, i];
  }
  if (far <= tolerance) return [a, b];
  return [...simplify(points.slice(0, where + 1), tolerance).slice(0, -1), ...simplify(points.slice(where), tolerance)];
}

/** Joins pieces of a street that end where another begins, the straightest first. */
function chain(pieces) {
  const lines = pieces.map((piece) => [...piece]);
  const key = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;
  const heading = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  const turnOf = (one, next) => Math.abs(Math.atan2(Math.sin(heading(next[0], next[1]) - heading(one.at(-2), one.at(-1))), Math.cos(heading(next[0], next[1]) - heading(one.at(-2), one.at(-1)))));
  for (;;) {
    let best = null;
    lines.forEach((one, i) =>
      lines.forEach((two, j) => {
        if (i === j) return;
        for (const next of [two, [...two].reverse()]) {
          if (key(one.at(-1)) !== key(next[0])) continue;
          const turn = turnOf(one, next);
          if (turn < 0.9 && (!best || turn < best.turn)) best = { i, j, next, turn };
        }
      }),
    );
    if (!best) return lines;
    lines[best.i] = [...lines[best.i], ...best.next.slice(1)];
    lines.splice(best.j, 1);
  }
}

// ------------------------------------------------------------------ what is drawn

const all = elements.map((one) => ({ ...one, rings: one.rings.map((ring) => ring.map(place)) }));
const of = (part, test = () => true) => all.filter((one) => one.part === part && test(one.tags));
const rings = (list, tolerance) => list.flatMap((one) => one.rings).filter((ring) => ring.length > 1).map((ring) => simplify(ring, tolerance));
const closed = (list, tolerance) => rings(list, tolerance).filter((ring) => ring.length > 3);

const shopBuilding = all.find(({ tags }) => tags["addr:street"] === SHOP.street && tags["addr:housenumber"] === SHOP.number && tags.building);
if (!shopBuilding) throw new Error(`${SHOP.street} ${SHOP.number} is not on the map any more.`);
const shop = middle(shopBuilding.rings[0]);

const LEVELS = [
  ["path", /^(footway|path|steps)$/],
  ["service", /^(service|pedestrian)$/],
  ["street", /^(residential|unclassified|living_street)$/],
  ["minor", /^tertiary/],
  ["major", /^secondary/],
  ["artery", /^(trunk|primary)/],
];
const boulevard = ({ name, highway }) => name === SHOP.street && Boolean(highway);
const buildings = [...of("buildings"), ...of("blocks")].filter(({ id }) => id !== shopBuilding.id);
/** Blocks of flats stand out, as they do in the city. Storeys where the map knows them. */
const tall = ({ tags }) => Number.parseInt(tags["building:levels"], 10) >= 5 || (!tags["building:levels"] && tags.building === "apartments");
const layers = {
  green: closed(of("nature", ({ leisure, landuse, natural }) => /^(park|garden)$/.test(leisure) || /^(forest|cemetery|recreation_ground|grass|meadow)$/.test(landuse) || /^(wood|scrub)$/.test(natural)), 0.8),
  pitch: closed(of("nature", ({ leisure }) => /^(pitch|playground|stadium)$/.test(leisure)), 0.5),
  campus: closed(of("campus", ({ shop: kind }) => !kind), 0.8),
  water: closed(of("nature", ({ natural }) => natural === "water"), 0.6),
  river: rings(of("nature", ({ waterway }) => waterway === "river"), 0.8),
  rail: rings(of("rails", ({ railway }) => railway === "rail"), 0.5),
  ...Object.fromEntries(LEVELS.map(([name, test]) => [name, rings([...of("streets"), ...of("paths")].filter(({ tags }) => test.test(tags.highway) && !boulevard(tags)), 0.5)])),
  boulevard: rings(of("streets", boulevard), 0.4),
  tram: rings(of("rails", ({ railway }) => railway === "tram"), 0.4),
  low: closed(buildings.filter((one) => !tall(one)), 0.35),
  tall: closed(buildings.filter(tall), 0.3),
  shop: [shopBuilding.rings[0]],
};

/** Where a street's name can stand: on its straightest stretches, the longer the better, and not twice close by. */
const SHORT = [[/^Bulevardul /, "Bd. "], [/^Strada /, "Str. "], [/^Stradela /, "Strd. "], [/^Șoseaua /, "Șos. "], [/^Aleea /, "Al. "], [/^Fundacul /, "Fdc. "], [/^Trecătoarea /, "Trec. "]];
const names = [];
const named = Map.groupBy(of("streets", ({ name, highway }) => name && !/^(service|pedestrian)$/.test(highway)), ({ tags }) => tags.name);
for (const [name, pieces] of named) {
  const level = Math.max(...pieces.map(({ tags }) => LEVELS.findIndex(([, test]) => test.test(tags.highway))));
  const label = SHORT.reduce((text, [long, short]) => text.replace(long, short), name);
  const spots = [];
  for (const line of chain(pieces.flatMap((piece) => piece.rings))) {
    const thin = simplify(line, 6);
    for (let i = 1; i < thin.length; i++) {
      const [a, b] = [thin[i - 1], thin[i]];
      const long = distance(a, b);
      if (long < 45) continue;
      const parts = Math.max(1, Math.round(long / 420));
      for (let k = 0; k < parts; k++) {
        const t = (k + 0.5) / parts;
        spots.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, turn: Math.atan2(b[1] - a[1], b[0] - a[0]), long: long / parts });
      }
    }
  }
  const kept = [];
  for (const spot of spots.sort((a, b) => b.long - a.long)) {
    if (kept.some((other) => distance([other.x, other.y], [spot.x, spot.y]) < 300)) continue;
    kept.push(spot);
  }
  for (const { x, y, turn, long } of kept.slice(0, level > 3 ? 6 : 2)) {
    // Read from left to right, whichever way the street was drawn.
    const upright = Math.cos(turn) < 0 ? turn + Math.PI : turn;
    names.push([label, Math.round(x), Math.round(y), Number(Math.atan2(Math.sin(upright), Math.cos(upright)).toFixed(3)), Math.round(long), level]);
  }
}
names.sort((a, b) => b[5] - a[5] || b[4] - a[4]);

// ------------------------------------------------------------------ one small file

const bytes = [];
const number = (value) => {
  // Small numbers take one byte, whichever their sign.
  let rest = value < 0 ? -value * 2 - 1 : value * 2;
  while (rest > 127) {
    bytes.push((rest & 127) | 128);
    rest = Math.floor(rest / 128);
  }
  bytes.push(rest);
};
for (const shapes of Object.values(layers)) {
  for (const shape of shapes) {
    number(shape.length);
    let [x, y] = [0, 0];
    for (const point of shape) {
      const [nx, ny] = point.map((value) => Math.round(value / UNIT));
      number(nx - x);
      number(ny - y);
      [x, y] = [nx, ny];
    }
  }
}
const header = Buffer.from(JSON.stringify({ unit: UNIT, layers: Object.entries(layers).map(([name, shapes]) => [name, shapes.length]), names }));
const size = Buffer.alloc(4);
size.writeUInt32LE(header.length);
const file = Buffer.concat([size, header, Buffer.from(bytes)]);
await mkdir(path.dirname(at(MAP_FILE)), { recursive: true });
await writeFile(at(MAP_FILE), file);

// ------------------------------------------------------------------ the places everybody knows

const crossing = () => {
  const cut = ([a, b], [c, d]) => {
    const [r, s] = [[b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]]];
    const k = r[0] * s[1] - r[1] * s[0];
    if (Math.abs(k) < 1e-9) return null;
    const [t, u] = [((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k, ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k];
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + t * r[0], a[1] + t * r[1]] : null;
  };
  const pairs = (line) => line.slice(1).map((point, i) => [line[i], point]);
  const found = layers.boulevard.flatMap(pairs).flatMap((one) => layers.river.flatMap(pairs).map((two) => cut(one, two))).filter(Boolean);
  if (!found.length) throw new Error("The boulevard no longer crosses the Bahlui on this map.");
  return middle(found);
};
const nearest = (name) => of("stops", (tags) => tags.name === name).map(({ rings: [[point]] }) => point).sort((a, b) => distance(a, shop) - distance(b, shop))[0];
const mall = (name) => middle(of("campus", (tags) => tags.name === name).flatMap((one) => one.rings.flat()));
const places = {
  shop,
  bucsinescu: nearest("Bucșinescu"),
  /** The map has no name for this bridge. It stands where the boulevard really crosses the river. */
  podulTudor: crossing(),
  campus: middle(layers.campus.flat()),
  tgCucu: nearest("Târgu Cucu"),
  iulius: mall("Iulius Mall"),
  palas: mall("Palas Mall"),
  poduRos: place([47.15125, 27.58745]),
};
const entries = Object.fromEntries(
  Object.entries(places).map(([key, [x, y]]) => [key, { x: Math.round(x), y: Math.round(y), away: Math.round(distance([x, y], shop) / 10) * 10 }]),
);
const spot = shopBuilding.rings[0].map(([x, y]) => [CENTRE.lat - y / metre.lat, CENTRE.lon + x / metre.lon]);
const [lat, lon] = middle(spot);
const hash = createHash("sha256").update(file).digest("hex");

await writeFile(
  at(OUT),
  `/* Written by \`npm run sync-map\` from ${STORE}. Do not edit by hand.\n * Map data © OpenStreetMap contributors, ODbL 1.0, as of ${asOf}. */\n\n` +
    `export const map = ${JSON.stringify({ url: `/map/iasi.bin?v=${hash.slice(0, 10)}`, sha256: hash, bytes: file.length, buildings: layers.low.length + layers.tall.length + 1 }, null, 2)} as const;\n\n` +
    `/** The door of number 95, for the services that show the way. */\nexport const position = { lat: ${lat.toFixed(6)}, lon: ${lon.toFixed(6)} } as const;\n\n` +
    `/** Metres to the right of and below the middle of the map, and from the shop as the crow flies. */\nexport const places = ${JSON.stringify(entries, null, 2)} as const;\n`,
);
console.log(Object.entries(layers).map(([key, list]) => `${key} ${list.length}`).join(", "));
console.log(`${names.length} street names | ${(file.length / 1024).toFixed(0)} KB, ${(gzipSync(file).length / 1024).toFixed(0)} KB gzipped`);
console.log(entries, { lat, lon });

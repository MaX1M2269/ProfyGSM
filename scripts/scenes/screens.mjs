/**
 * What the devices in the five scenes show once they work again, drawn here as vectors and written as PNG
 * for Blender. Nobody's real photo, name or document is on any of them.
 */
import path from "node:path";
import sharp from "sharp";

const FONT = "font-family=\"'Avenir Next','Helvetica Neue',Arial,sans-serif\"";
const random = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const dots = (seed, count, [x0, y0, x1, y1], tones, [small, large], soft = 1) => {
  const next = random(seed);
  return Array.from({ length: count }, () => {
    const [x, y, r] = [x0 + (x1 - x0) * next(), y0 + (y1 - y0) * next(), small + (large - small) * next() ** 2];
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${tones[Math.floor(next() * tones.length)]}" opacity="${(soft * (0.35 + 0.6 * next())).toFixed(2)}"/>`;
  }).join("");
};

/** A first birthday: one candle on a cake, in a warm dark room, the way a phone sees it. */
const birthday = (id, w, h) => `
  <defs>
    <radialGradient id="${id}room" cx=".5" cy=".34" r=".85"><stop offset="0" stop-color="#c9783a"/><stop offset=".38" stop-color="#7a3a24"/><stop offset="1" stop-color="#1d0f14"/></radialGradient>
    <radialGradient id="${id}flame" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8"/><stop offset=".16" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".5" stop-color="#ff9a3c" stop-opacity=".35"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
    <linearGradient id="${id}cake" x1="0" x2="1"><stop offset="0" stop-color="#b98a72"/><stop offset=".42" stop-color="#fff0df"/><stop offset="1" stop-color="#8a5a4c"/></linearGradient>
    <linearGradient id="${id}icing" x1="0" x2="1"><stop offset="0" stop-color="#c46a78"/><stop offset=".45" stop-color="#ffb3bd"/><stop offset="1" stop-color="#8c4252"/></linearGradient>
    <filter id="${id}far"><feGaussianBlur stdDeviation="${w * 0.012}"/></filter>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#${id}room)"/>
  <g filter="url(#${id}far)">${dots(11, 34, [0, 0, w, h * 0.5], ["#ffca7a", "#ff9d5c", "#ffe3b0", "#f2707a"], [w * 0.012, w * 0.045])}
    <path d="M${-w * 0.05} ${h * 0.1}Q${w * 0.5} ${h * 0.28} ${w * 1.05} ${h * 0.07}" fill="none" stroke="#f4d9b0" stroke-width="${w * 0.005}"/>
    ${[0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.92].map((x, i) => `<path d="M${w * x} ${h * (0.13 + 0.075 * Math.sin(Math.PI * x))}l${w * 0.09} ${-h * 0.002}l${-w * 0.045} ${h * 0.075}Z" fill="${["#f27a6e", "#ffd071", "#7fc4c9"][i % 3]}"/>`).join("")}
  </g>
  <ellipse cx="${w * 0.5}" cy="${h * 0.88}" rx="${w * 0.42}" ry="${h * 0.045}" fill="#f1dcc6" opacity=".85"/>
  <path d="M${w * 0.2} ${h * 0.62}V${h * 0.85}Q${w * 0.5} ${h * 0.92} ${w * 0.8} ${h * 0.85}V${h * 0.62}Z" fill="url(#${id}cake)"/>
  <path d="M${w * 0.2} ${h * 0.62}q0 ${h * 0.09} ${w * 0.06} ${h * 0.07}q${w * 0.04} ${-h * 0.03} ${w * 0.08} ${h * 0.03}q${w * 0.05} ${h * 0.05} ${w * 0.1} ${-h * 0.01}q${w * 0.05} ${-h * 0.02} ${w * 0.1} ${h * 0.03}q${w * 0.05} ${h * 0.03} ${w * 0.1} ${-h * 0.03}q${w * 0.05} ${h * 0.02} ${w * 0.1} ${-h * 0.01}q${w * 0.06} 0 ${w * 0.06} ${-h * 0.08}Z" fill="url(#${id}icing)"/>
  <ellipse cx="${w * 0.5}" cy="${h * 0.62}" rx="${w * 0.3}" ry="${h * 0.045}" fill="#ffc3ca"/>
  ${dots(5, 26, [w * 0.27, h * 0.6, w * 0.73, h * 0.645], ["#fff", "#ffe08a", "#8fd3d6"], [w * 0.004, w * 0.008], 1.4)}
  <rect x="${w * 0.483}" y="${h * 0.44}" width="${w * 0.034}" height="${h * 0.18}" rx="${w * 0.01}" fill="#fdf4e6"/>
  <circle cx="${w * 0.5}" cy="${h * 0.4}" r="${w * 0.42}" fill="url(#${id}flame)"/>
  <path d="M${w * 0.5} ${h * 0.355}q${w * 0.03} ${h * 0.04} 0 ${h * 0.078}q${-w * 0.03} ${-h * 0.038} 0 ${-h * 0.078}Z" fill="#fffbe9"/>`;

const sea = (w, h) => `
  <defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#4a6fa5"/><stop offset=".5" stop-color="#f3b48a"/><stop offset=".62" stop-color="#ffd9a3"/></linearGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/><circle cx="${w * 0.62}" cy="${h * 0.52}" r="${w * 0.1}" fill="#fff3d2"/>
  <rect y="${h * 0.6}" width="${w}" height="${h * 0.4}" fill="#3f6d8c"/><path d="M${w * 0.5} ${h * 0.62}h${w * 0.24}M${w * 0.45} ${h * 0.68}h${w * 0.32}M${w * 0.52} ${h * 0.75}h${w * 0.18}" stroke="#ffe2b0" stroke-width="${h * 0.018}" stroke-linecap="round"/>
  <path d="M0 ${h * 0.86}Q${w * 0.5} ${h * 0.8} ${w} ${h * 0.9}V${h}H0Z" fill="#d9b98c"/>`;
const hill = (w, h) => `<rect width="${w}" height="${h}" fill="#bcd6e6"/><path d="M0 ${h * 0.55}Q${w * 0.3} ${h * 0.3} ${w * 0.62} ${h * 0.55}T${w * 1.3} ${h * 0.4}V${h}H0Z" fill="#6f9a5a"/><path d="M0 ${h * 0.75}Q${w * 0.5} ${h * 0.58} ${w} ${h * 0.8}V${h}H0Z" fill="#48753f"/><circle cx="${w * 0.76}" cy="${h * 0.22}" r="${w * 0.09}" fill="#ffe9a8"/>`;
const window_ = (w, h) => `<rect width="${w}" height="${h}" fill="#e9c69b"/><rect x="${w * 0.18}" y="${h * 0.12}" width="${w * 0.64}" height="${h * 0.6}" fill="#fff2d6"/><path d="M${w * 0.5} ${h * 0.12}v${h * 0.6}M${w * 0.18} ${h * 0.42}h${w * 0.64}" stroke="#a9754a" stroke-width="${w * 0.035}"/><path d="M${w * 0.36} ${h * 0.94}q${-w * 0.03} ${-h * 0.3} ${w * 0.12} ${-h * 0.34}q${w * 0.17} ${h * 0.02} ${w * 0.13} ${h * 0.34}Z" fill="#6b4a3a"/>`;
const tile = (x, y, w, h, body, r = 0) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${r ? `<defs><clipPath id="c${x}-${y}"><rect width="${w}" height="${h}" rx="${r}"/></clipPath></defs><g clip-path="url(#c${x}-${y})">${body}</g>` : body}</svg>`;

const screens = {
  phone: [780, 1690, (w, h) => `
    <rect width="${w}" height="${h}" fill="#0b0708"/>
    ${tile(0, 0, w, h * 0.74, birthday("a", w, h * 0.74))}
    <defs><linearGradient id="top" x2="0" y2="1"><stop offset="0" stop-color="#0b0708" stop-opacity=".6"/><stop offset="1" stop-color="#0b0708" stop-opacity="0"/></linearGradient></defs>
    <rect width="${w}" height="${h * 0.16}" fill="url(#top)"/>
    <g fill="#fff" ${FONT}><text x="78" y="92" font-size="40" font-weight="600">21:07</text><text x="${w / 2}" y="196" font-size="40" font-weight="600" text-anchor="middle">Prima aniversare</text></g>
    <g>${[birthday("b", 184, 184), sea(184, 184), hill(184, 184), window_(184, 184)].map((body, i) => tile(10 + i * 192, Math.round(h * 0.74 + 10), 184, 184, body)).join("")}</g>
    <g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity=".92"><path d="M120 1530v-56m-22 20 22-22 22 22M96 1512v44h48v-44"/><path d="M${w / 2} 1552c-60-40-52-82-22-82 14 0 22 12 22 18 0-6 8-18 22-18 30 0 38 42-22 82Z" fill="#ff6b6b" stroke="none"/><path d="M${w - 146} 1486h52M${w - 138} 1486l5 66h26l5-66M${w - 129} 1486v-10h18v10"/></g>
    <rect x="${w / 2 - 130}" y="${h - 30}" width="260" height="9" rx="5" fill="#fff"/>`],

  // A drawing two people were in the middle of: hers is the house, somebody else began the sun.
  tablet: [1500, 2176, (w, h) => {
    const stroke = (d, colour, width = 16, more = "") => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
    const scribble = (x, y, wide, tall, colour, rows, width = 17) => stroke(Array.from({ length: rows }, (_, i) => `${i ? "L" : "M"}${x + (i % 2 ? wide : 0) + 9 * Math.sin(i * 2.1)} ${y + (tall * i) / rows + 7 * Math.cos(i * 1.7)}`).join(""), colour, width, 'opacity=".9"');
    return `<rect width="${w}" height="${h}" fill="#fff8ea"/>
    <rect width="${w}" height="150" fill="#fffdf7"/><g fill="#40364a" ${FONT}><text x="70" y="98" font-size="46" font-weight="600">Desenul nostru</text></g>
    <g stroke="#40364a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${w - 330} 92q-10-44 34-44h50m-22-20 22 20-22 20M${w - 90} 92q10-44-34-44h-50m22-20-22 20 22 20" opacity=".7"/></g>
    ${scribble(120, 1640, 1240, 190, "#6fbf5b", 26, 22)}
    ${scribble(436, 1130, 560, 500, "#ffcf5c", 34, 18)}
    ${stroke("M420 1112l12 536 590 6-8-548Z", "#c8553d", 20)}
    ${stroke("M360 1118 720 760l372 352Z", "#c8553d", 22)}${scribble(520, 940, 400, 160, "#ef7f5f", 14, 20)}
    ${stroke("M640 1650v-250q80-70 156 0v248", "#6a4a8c", 18)}${stroke("M766 1530h2", "#6a4a8c", 24)}
    ${stroke("M486 1210h108v112H486ZM540 1210v112M486 1266h108", "#3f86c7", 13)}${stroke("M860 1210h108v112H860ZM914 1210v112M860 1266h108", "#3f86c7", 13)}
    ${stroke("M1190 330a120 120 0 1 1-2 1", "#ffb02e", 22)}${scribble(1100, 360, 180, 170, "#ffc64a", 12, 20)}
    ${stroke("M1190 270v-70M1330 330l52-52M1372 452h72", "#ffb02e", 20)}
    ${stroke("M250 1640v-150M250 1490a52 52 0 1 1 2 0M250 1540l-62-50M250 1540l66-56M250 1640l-44 84M250 1640l46 82", "#e0567a", 15)}${stroke("M234 1428h2M266 1428h2M232 1454q18 16 38 0", "#40364a", 9)}
    ${stroke("M1180 1650v-250M1180 1400a62 62 0 1 1 2 0M1180 1470l-84-40M1180 1470l80-66M1180 1650l-52 96M1180 1650l54 94", "#3f86c7", 16)}${stroke("M1160 1330h2M1200 1330h2M1158 1360q22 20 46 0", "#40364a", 10)}
    ${stroke("M150 520q30-70 100-44 40-70 116-24 84-10 76 66-14 40-60 34H190q-54-2-40-32", "#7cc0e8", 15)}
    <rect y="${h - 190}" width="${w}" height="190" fill="#fffdf7"/>${["#c8553d", "#ffb02e", "#6fbf5b", "#3f86c7", "#6a4a8c", "#e0567a", "#40364a"].map((c, i) => `<circle cx="${250 + i * 165}" cy="${h - 96}" r="${i === 1 ? 56 : 44}" fill="${c}"/>`).join("")}`;
  }],

  // A match, seen the way a game shows it: high over the pitch, floodlit, the clock at half time.
  tv: [1920, 1080, (w, h) => {
    const next = random(77);
    const men = Array.from({ length: 21 }, (_, i) => {
      const [x, y] = [w * (0.1 + 0.82 * next()), h * (0.36 + 0.52 * next())];
      const size = 0.55 + y / h;
      const tone = i % 2 ? "#f4f4f0" : "#d8344a";
      return { y, body: `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${size.toFixed(2)})"><ellipse cx="20" cy="4" rx="34" ry="6" fill="#0a2a12" opacity=".5"/><path d="M-5-2l3-22h5l4 22" stroke="#1c1c22" stroke-width="6" fill="none"/><path d="M-9-24q-2-22 9-24 12 2 10 24Z" fill="${tone}"/><circle cy="-54" r="6.5" fill="#c99070"/></g>` };
    }).sort((a, b) => a.y - b.y).map(({ body }) => body).join("");
    return `<defs><linearGradient id="grass" x2="0" y2="1"><stop offset="0" stop-color="#37774a"/><stop offset="1" stop-color="#4b9159"/></linearGradient><radialGradient id="flood" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#eafff0" stop-opacity=".5"/><stop offset=".6" stop-color="#eafff0" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="#101a2c"/>${dots(9, 900, [0, 40, w, h * 0.25], ["#c9d3e6", "#7c8db0", "#d8a48c", "#4b5f8c", "#e8e2d4"], [2, 7])}
    <rect y="${h * 0.25}" width="${w}" height="38" fill="#16357c"/><rect y="${h * 0.285}" width="${w}" height="${h}" fill="url(#grass)"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${w * (0.18 + i * 0.128)} ${h * 0.285}h${w * 0.064}L${w * (-0.24 + i * 0.3 + 0.12)} ${h}h${-w * 0.15}Z" fill="#fff" opacity=".055"/>`).join("")}
    <g fill="none" stroke="#eef7ee" stroke-width="6" opacity=".85"><path d="M${w * 0.5} ${h * 0.285}V${h}"/><ellipse cx="${w * 0.5}" cy="${h * 0.6}" rx="${w * 0.15}" ry="${h * 0.12}"/><path d="M0 ${h * 0.4}h${w * 0.13}l${-w * 0.05} ${h * 0.42}H0M${w} ${h * 0.4}h${-w * 0.13}l${w * 0.05} ${h * 0.42}H${w}"/></g>${men}
    <circle cx="${w * 0.535}" cy="${h * 0.585}" r="9" fill="#fff"/><rect width="${w}" height="${h}" fill="url(#flood)"/>
    <g ${FONT} font-weight="700"><rect x="72" y="60" width="500" height="72" rx="10" fill="#0d1428" opacity=".92"/><rect x="72" y="60" width="10" height="72" fill="#d8344a"/><text x="112" y="110" font-size="40" fill="#fff">IAȘI</text><text x="236" y="110" font-size="42" fill="#ffd84a">1 – 1</text><text x="376" y="110" font-size="40" fill="#fff">OASP</text><rect x="584" y="60" width="150" height="72" rx="10" fill="#ffd84a"/><text x="659" y="110" font-size="38" fill="#0d1428" text-anchor="middle">45:00</text></g>`;
  }],

  laptop: [2000, 1290, (w, h) => {
    const next = random(31);
    const lines = (x, y, wide, count, gap, colour = "#6d6a72") => Array.from({ length: count }, (_, i) => `<rect x="${x}" y="${y + i * gap}" width="${(wide * (i === count - 1 ? 0.52 : 0.93 + 0.07 * next())).toFixed(0)}" height="9" rx="4" fill="${colour}" opacity=".62"/>`).join("");
    return `<rect width="${w}" height="${h}" fill="#d9d2c8"/><rect width="${w}" height="104" fill="#f7f3ed"/><g>${["#ff6f61", "#ffc145", "#5cc46b"].map((c, i) => `<circle cx="${52 + i * 40}" cy="52" r="12" fill="${c}"/>`).join("")}</g>
    <g ${FONT} fill="#2d2a33"><text x="190" y="66" font-size="38" font-weight="600">Licență, varianta finală</text><text x="${w - 60}" y="64" font-size="30" text-anchor="end" fill="#3d8a4d" font-weight="600">Salvat</text></g>
    <rect x="70" y="150" width="270" height="${h}" rx="10" fill="#efe9e0"/>${[0, 1, 2, 3].map((i) => `<rect x="112" y="${190 + i * 262}" width="186" height="232" fill="#fff"/>${lines(130, 214 + i * 262, 150, 9, 21)}`).join("")}
    <rect x="430" y="150" width="1160" height="${h}" fill="#fffdf9"/><rect x="1660" y="150" width="270" height="560" rx="10" fill="#efe9e0"/>${lines(1690, 196, 210, 7, 40)}
    <g ${FONT} fill="#2d2a33"><text x="560" y="300" font-size="62" font-weight="700">Capitolul 4. Concluzii</text></g>
    ${lines(560, 366, 900, 7, 36)}${lines(560, 654, 900, 6, 36)}
    <g transform="translate(560 900)"><path d="M0 230h900" stroke="#b7b2b8" stroke-width="4"/>${[90, 128, 104, 170, 196, 150, 214].map((tall, i) => `<rect x="${40 + i * 124}" y="${230 - tall}" width="72" height="${tall}" rx="6" fill="${i === 6 ? "#e8823c" : "#8fa9c9"}"/>`).join("")}</g>
    ${lines(560, 1180, 900, 4, 36)}`;
  }],

  // The dial of a radio: amber, and the needle where it always was.
  radio: [1400, 420, (w, h) => `<defs><linearGradient id="amber" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".5" stop-color="#ffd58a"/><stop offset="1" stop-color="#ff9a2e"/></linearGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#amber)"/><g stroke="#3a1c06" stroke-linecap="round">${Array.from({ length: 49 }, (_, i) => `<path d="M${70 + i * 26.25} ${h * 0.5}v${i % 6 ? -44 : -92}" stroke-width="${i % 6 ? 5 : 9}"/>`).join("")}<path d="M60 ${h * 0.5}h${w - 120}" stroke-width="7"/></g>
    <g ${FONT} fill="#3a1c06" font-weight="700" font-size="66" text-anchor="middle">${["88", "91", "94", "97", "100", "103", "106", "108"].map((t, i) => `<text x="${70 + i * 180}" y="${h * 0.5 + 92}">${t}</text>`).join("")}<text x="96" y="86" font-size="46" text-anchor="start">FM</text></g><rect x="792" y="26" width="13" height="${h - 52}" rx="6" fill="#d02a1c"/>`],

  // On paper, for the frame on the night table and the sheet on the floor. Two people at the sea, from behind, long ago.
  seaside: [900, 1170, (w, h) => `<defs><linearGradient id="dusk" x2="0" y2="1"><stop offset="0" stop-color="#5b6a80"/><stop offset=".34" stop-color="#b08d80"/><stop offset=".55" stop-color="#e2b98f"/></linearGradient><linearGradient id="water" x2="0" y2="1"><stop offset="0" stop-color="#b79a86"/><stop offset=".5" stop-color="#5f6b78"/><stop offset="1" stop-color="#6d6358"/></linearGradient><radialGradient id="low" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff0cf"/><stop offset=".22" stop-color="#ffdfae" stop-opacity=".7"/><stop offset="1" stop-color="#ffdfae" stop-opacity="0"/></radialGradient></defs>
    <rect width="${w}" height="${h}" fill="url(#dusk)"/><circle cx="${w * 0.7}" cy="${h * 0.47}" r="${w * 0.42}" fill="url(#low)"/><rect y="${h * 0.55}" width="${w}" height="${h * 0.45}" fill="url(#water)"/>${Array.from({ length: 26 }, (_, i) => `<path d="M${w * (0.52 - i * 0.004) + 26 * Math.sin(i * 3.1)} ${h * (0.565 + i * 0.0085)}h${w * (0.3 - 0.008 * i) + 40 * Math.sin(i * 1.7)}" stroke="#ffe6bd" stroke-width="${3 + i * 0.12}" opacity="${(0.62 - i * 0.021).toFixed(2)}" stroke-linecap="round"/>`).join("")}
    <path d="M0 ${h * 0.86}Q${w * 0.4} ${h * 0.81} ${w} ${h * 0.88}V${h}H0Z" fill="#8a7662"/><g fill="#2b2422"><path d="M${w * 0.35} ${h * 0.9}q-14-120-8-180-44-20-40-110 4-74 62-78 58 4 62 78 4 90-40 110 6 60-6 180Z"/><circle cx="${w * 0.362}" cy="${h * 0.565}" r="37"/><path d="M${w * 0.52} ${h * 0.9}q-6-60-4-92-26-10-24-62 2-44 38-46 36 2 38 46 2 52-24 62 2 32-4 92Z"/><circle cx="${w * 0.534}" cy="${h * 0.7}" r="26"/><path d="M${w * 0.41} ${h * 0.66}l${w * 0.09} ${h * 0.075}" stroke="#2b2422" stroke-width="17" stroke-linecap="round"/></g>`],
  paper: [900, 1200, (w, h) => `<rect width="${w}" height="${h}" fill="#f6efe2"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M110 980q180-60 340-10t340-20" stroke="#5fae55" stroke-width="22"/><path d="M450 960V560M450 700l-120-90M450 660l130-110" stroke="#8a5a34" stroke-width="26"/><path d="M450 330q-190-10-190 130t150 130q30 40 90 10 160 0 150-130t-200-140Z" stroke="#5fae55" stroke-width="24"/><path d="M360 440h2M480 400h2M540 500h2M400 530h2" stroke="#d8483a" stroke-width="42"/><path d="M700 200a80 80 0 1 1-2 1M700 90v-40M820 200h44M790 110l30-30" stroke="#f2a52c" stroke-width="20"/></g>`],
};

export async function drawScreens(folder) {
  await Promise.all(Object.entries(screens).map(([name, [w, h, draw]]) =>
    sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${draw(w, h)}</svg>`)).png().toFile(path.join(folder, `${name}.png`)),
  ));
}
if (process.argv[1]?.endsWith("screens.mjs") && process.argv[2]) await drawScreens(process.argv[2]);

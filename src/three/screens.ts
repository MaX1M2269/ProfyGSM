import { logoPaths } from "../components/brand/logo-paths";
import { BRAND, drawn } from "./paint";

type Pen = CanvasRenderingContext2D;

const font = (size: number, weight = 600) => {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "system-ui";
  return `${weight} ${size}px ${family}, system-ui, sans-serif`;
};

const round = (pen: Pen, x: number, y: number, w: number, h: number, r: number) => {
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
};

/** The shop's logo, from the same paths as the page. */
function logo(pen: Pen, x: number, y: number, size: number, alpha = 1) {
  pen.save();
  pen.globalAlpha = alpha;
  pen.translate(x - size / 2, y - size / 2);
  pen.scale(size / 1667, size / 1667);
  for (const [d, color] of [
    [logoPaths.ringYellow, BRAND.yellow],
    [logoPaths.monogram, BRAND.yellow],
    [logoPaths.ringBlue, BRAND.blue],
  ] as const) {
    pen.fillStyle = color;
    pen.fill(new Path2D(d), "evenodd");
  }
  pen.restore();
}

/** The page's own fonts, with the letters Romanian needs, so the display keeps no stand-in. */
export const fontsReady = () =>
  Promise.all([font(40, 500), font(40, 600)].map((one) => document.fonts.load(one, "Aăâîșț0"))).then(
    () => {},
    () => {},
  );

/** Slate, with the phone's own burgundy lit from below. */
function wallpaper(pen: Pen, w: number, h: number) {
  pen.fillStyle = "#0b0d12";
  pen.fillRect(0, 0, w, h);
  const light = pen.createRadialGradient(w * 0.5, h * 0.66, 0, w * 0.5, h * 0.66, Math.max(w, h) * 0.6);
  light.addColorStop(0, "#c0485f");
  light.addColorStop(0.32, "#7d2338");
  light.addColorStop(0.7, "#33121d");
  light.addColorStop(1, "#0b0d1200");
  pen.fillStyle = light;
  pen.fillRect(0, 0, w, h);
}

export const phoneScreen = () =>
  drawn(660, 1414, (pen, w, h) => {
    wallpaper(pen, w, h);
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.font = font(40, 500);
    pen.fillText("ProfyGSM", w / 2, 226);
    pen.font = font(188, 600);
    pen.fillText("9:00", w / 2, 396);
    logo(pen, w / 2, 900, 372);
    pen.fillStyle = "#ffffffcc";
    round(pen, w / 2 - 108, h - 40, 216, 10, 5);
    pen.fill();
  });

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

/** Deep blue with one soft light, shared by every Apple display. */
function wallpaper(pen: Pen, w: number, h: number) {
  pen.fillStyle = "#0c1236";
  pen.fillRect(0, 0, w, h);
  const light = pen.createRadialGradient(w * 0.5, h * 0.62, 0, w * 0.5, h * 0.62, Math.max(w, h) * 0.62);
  light.addColorStop(0, "#1f6fd0");
  light.addColorStop(0.45, "#173f9b");
  light.addColorStop(1, "#0c123600");
  pen.fillStyle = light;
  pen.fillRect(0, 0, w, h);
}

export const phoneScreen = () =>
  drawn(560, 1200, (pen, w, h) => {
    wallpaper(pen, w, h);
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.font = font(34, 500);
    pen.fillText("ProfyGSM", w / 2, 190);
    pen.font = font(158, 600);
    pen.fillText("9:00", w / 2, 334);
    logo(pen, w / 2, 720, 330);
    pen.fillStyle = "#ffffffcc";
    round(pen, w / 2 - 92, h - 34, 184, 9, 5);
    pen.fill();
  });

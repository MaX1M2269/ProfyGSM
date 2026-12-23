import { logoPaths } from "../components/brand/logo-paths";
import { paymentPartner } from "../content/services";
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

export const tabletScreen = () =>
  drawn(820, 1160, (pen, w, h) => {
    wallpaper(pen, w, h);
    logo(pen, w / 2, h * 0.5, 430);
    pen.fillStyle = "#ffffff2e";
    round(pen, w / 2 - 250, h - 132, 500, 100, 34);
    pen.fill();
    [BRAND.yellow, BRAND.blue, "#ffffff", "#7c8cff", "#38d0a8"].forEach((color, i) => {
      pen.fillStyle = color;
      round(pen, w / 2 - 226 + i * 94, h - 118, 72, 72, 18);
      pen.fill();
    });
  });

export const laptopScreen = () =>
  drawn(1280, 832, (pen, w, h) => {
    wallpaper(pen, w, h);
    pen.fillStyle = "#0a0f2c99";
    pen.fillRect(0, 0, w, 40);
    pen.fillStyle = "#fff";
    pen.font = font(20, 700);
    pen.fillText("ProfyGSM", 40, 27);
    pen.font = font(20, 500);
    pen.fillText("Backup", 158, 27);
    pen.fillText("Recuperare", 246, 27);
    // The notch
    pen.fillStyle = "#000";
    round(pen, w / 2 - 96, -20, 192, 56, 12);
    pen.fill();
    logo(pen, w / 2, h * 0.53, 400);
  });

export const tvBox = () =>
  drawn(256, 256, (pen, w, h) => {
    pen.fillStyle = "#0e1017";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#3a3f52";
    pen.textAlign = "center";
    pen.font = font(64, 700);
    pen.fillText("4K", w / 2, h / 2 + 22);
  });

/** Canvas text never waits for a font by itself, so scenes that write on a display wait for this. */
export const fontsReady = () => Promise.all([document.fonts.load(font(40, 700), "Î ș ț"), document.fonts.load(font(40, 500), "Î ș ț")]);

/** The terminal's touch display. The chosen service lights up. */
export const terminalScreen = (services: readonly { name: string }[], chosen: number) =>
  drawn(1024, 768, (pen, w, h) => {
    pen.fillStyle = "#eef3f8";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = BRAND.navy;
    pen.fillRect(0, 0, w, 132);
    pen.fillStyle = "#fff";
    pen.textAlign = "left";
    pen.font = font(58, 700);
    pen.fillText(paymentPartner.name, 48, 87);
    pen.textAlign = "right";
    pen.font = font(34, 500);
    pen.fillStyle = "#ffffffb8";
    pen.fillText("Alege un serviciu", w - 48, 80);
    pen.textAlign = "left";
    services.forEach(({ name }, i) => {
      const [x, y] = [40 + (i % 2) * 482, 172 + Math.floor(i / 2) * 190];
      const on = i === chosen;
      pen.fillStyle = on ? BRAND.blue : "#ffffff";
      round(pen, x, y, 462, 168, 34);
      pen.fill();
      pen.fillStyle = on ? "#ffffff" : "#cfd9e4";
      pen.beginPath();
      pen.arc(x + 50, y + 84, 14, 0, Math.PI * 2);
      pen.fill();
      pen.fillStyle = BRAND.navy;
      pen.font = font(41, 700);
      pen.fillText(name, x + 88, y + 99, 352);
    });
  });

export const terminalDoor = () =>
  drawn(640, 900, (pen, w, h) => {
    pen.fillStyle = "#f7fafd";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = BRAND.navy;
    pen.textAlign = "center";
    pen.font = font(92, 800);
    pen.fillText(paymentPartner.name, w / 2, 190, w - 90);
    pen.font = font(44, 500);
    pen.fillText("Credit, facturi, coduri", w / 2, 270, w - 90);
    logo(pen, w / 2, 590, 340);
  });

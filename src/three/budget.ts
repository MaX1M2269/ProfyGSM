/** Phones and tablets, by how they are used or by their width. Desktop never matches. */
const LEAN = "(hover: none), (max-width: 1279px)";
export const isLean = () => matchMedia(LEAN).matches;

/** Highest first. Steps down when frames run slow, never back up. */
const RATIOS = [1.75, 1.35, 1];
/** The same three steps on a phone or tablet, as shares of what its budget allows. */
const SHARES = [1, 0.8, 0.62];
/** A small, dense screen may be this sharp: three times the pixels would be nine times the work. */
const SHARPEST = 2.25;
/** Pixels one canvas may fill, however large and dense the tablet. */
const PIXELS = 1.6e6;
export const LEVELS = RATIOS.length;

/** Canvas pixels for each CSS pixel, on a canvas of this size and at this step. */
export function pixelRatio(width: number, height: number, level: number) {
  if (!isLean()) return Math.min(devicePixelRatio, RATIOS[level]!);
  const allowed = Math.sqrt(PIXELS / Math.max(1, width * height));
  return Math.min(devicePixelRatio, Math.max(1, Math.min(SHARPEST, allowed) * SHARES[level]!));
}

/** Safari has no navigator.connection, and there "unknown" means "go on". */
export function isFrugal() {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };
  return connection?.saveData === true || /2g/.test(connection?.effectiveType ?? "");
}

/** An everyday laptop or an older phone, as far as a browser says. Safari does not tell its memory. */
export function isLight() {
  const { deviceMemory = 8, hardwareConcurrency = 8 } = navigator as Navigator & { deviceMemory?: number };
  return deviceMemory <= 4 || hardwareConcurrency <= 4 || isFrugal();
}
/** Tells the styles, which then blur less behind the glass. */
export const markLight = () => document.documentElement.setAttribute("data-light", "");

/** Runs once the browser has nothing better to do, or simply next, where it cannot say. Returns a way to call it off. */
export function whenIdle(run: () => void): () => void {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(run, { timeout: 1500 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 60);
  return () => clearTimeout(id);
}

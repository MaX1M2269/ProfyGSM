import {
  CanvasTexture,
  Color,
  type ColorRepresentation,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
} from "three";

export const BRAND = {
  navy: "#212756",
  bench: "#f3f6f9",
  yellow: "#fdf100",
  blue: "#00a0e1",
  sign: "#0049b7",
} as const;

const surface = (color: ColorRepresentation, roughness: number, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });

/** Lit from inside, and still reflecting the room like glass. */
export const display = (map: Texture) =>
  new MeshStandardMaterial({ color: 0, roughness: 0.12, metalness: 0, emissive: "#ffffff", emissiveMap: map, name: "screen" });

export const glow = (color: ColorRepresentation, strength = 1) =>
  new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), toneMapped: false });

/** One set per model and per mount, so nothing keeps a closed canvas alive. */
export const createPaint = () => ({
  glass: surface("#06070f", 0.07),
  black: surface("#14161f", 0.42, 0.1),
  satin: surface("#0d0f17", 0.24, 0.2),
  rubber: surface("#1b1e2a", 0.85),
  steel: surface("#d5dae2", 0.22, 1),
  silver: surface("#c9ced8", 0.34, 0.92),
  graphite: surface("#5b6070", 0.36, 0.9),
  titanium: surface("#525c7c", 0.38, 0.85),
  titaniumBack: surface("#39426a", 0.46, 0.25),
  white: surface("#eef1f6", 0.42),
  gold: surface("#d3a84e", 0.32, 0.9),
  copper: surface("#c46c33", 0.4, 0.6),
  board: surface("#123a5e", 0.55, 0.1),
  sign: surface(BRAND.sign, 0.36, 0.05),
  navy: surface(BRAND.navy, 0.4, 0.1),
});

export type Paint = ReturnType<typeof createPaint>;

export const clear = (color: ColorRepresentation, opacity: number) =>
  new MeshStandardMaterial({ color, roughness: 0.05, metalness: 0, transparent: true, opacity, depthWrite: false });

/** Draws once on a canvas and hands it over as a texture. */
export function drawn(width: number, height: number, draw: (pen: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!, width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function release(material: Material | Material[]) {
  for (const one of Array.isArray(material) ? material : [material]) {
    for (const value of Object.values(one)) if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
    one.dispose();
  }
}

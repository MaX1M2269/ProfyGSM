/**
 * THE .GLB SWAP FILE. To replace a generated model with a real one:
 *   1. put the file in  public/models/  under the exact name below;
 *   2. change that model's  glb: null  to  glb: "/models/<name>.glb".
 * Nothing else changes: the page, the drag, the lights and the text stay as they are.
 *
 * How to export
 *   - Faces +Z, stands on Y = 0. Any scale: it is fitted to `size` here.
 *   - 150 to 650 KB is the target. `npm run verify` warns above 750 KB and fails above 1.2 MB.
 *   - Compress with  npx @gltf-transform/cli optimize in.glb out.glb --compress meshopt
 *     Meshopt works as it is. Draco and KTX2 also work after one  npm run decoders.
 *   - Name the display's mesh or material "screen" and the site draws on it: the repair
 *     status on smartphone.glb, the chosen service on payment-terminal.glb. It does not
 *     need a texture, and missing UVs are rebuilt.
 *
 * If a file is missing or broken the generated model stays, and the browser console says why.
 */
export type ModelSlot =
  | "smartphone"
  | "smartphone-exploded"
  | "tablet"
  | "laptop"
  | "desktop"
  | "console"
  | "audio-tv"
  | "payment-terminal";

export type ModelEntry = {
  /** null uses the generated model. */
  glb: `/models/${ModelSlot}.glb` | null;
  /** Which side is fitted, and how long it becomes in scene units. */
  fit: "height" | "width";
  size: number;
  /** The angle it rests at, in degrees. 0 looks straight at the +Z side. */
  yaw: number;
};

export const models: Record<ModelSlot, ModelEntry> = {
  smartphone: { glb: null, fit: "height", size: 2.5, yaw: -28 },
  tablet: { glb: null, fit: "height", size: 2.45, yaw: 26 },
  laptop: { glb: null, fit: "width", size: 3, yaw: -24 },
  desktop: { glb: null, fit: "height", size: 2.55, yaw: 38 },
  console: { glb: null, fit: "height", size: 2.65, yaw: -34 },
  "audio-tv": { glb: null, fit: "width", size: 2.9, yaw: 18 },
  "payment-terminal": { glb: null, fit: "height", size: 3.3, yaw: -24 },
  /** Optional: the open phone seen above the light ring in Noutăți. Same size and pose as smartphone. */
  "smartphone-exploded": { glb: null, fit: "height", size: 2.5, yaw: -28 },
};

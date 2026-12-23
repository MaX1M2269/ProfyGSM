import { PHONE } from "./framing.ts";
import { synced } from "./models.generated.ts";

/**
 * How each 3D model stands on the page. The files themselves come from raw_GSM:
 * drop a new .glb there, run `npm run sync-assets`, and models.generated.ts follows.
 * Nothing has to change here unless a new model should be shown larger or at another angle.
 *
 * What a model needs
 *   - Faces +Z, stands on Y = 0. Any scale: it is fitted to `size` here.
 *   - 150 to 650 KB is the target. `npm run verify` warns above 750 KB and fails above 1.2 MB.
 *   - A display whose mesh or material is named "screen" can be drawn on by the site. The
 *     payment terminal uses this to show the chosen service.
 *
 * If a file is missing or broken the generated model stays, and the browser console says why.
 */
export type ModelSlot = keyof typeof synced;

type Pose = {
  /** Which side is fitted, and how long it becomes in scene units. */
  fit: "height" | "width";
  size: number;
  /** The angle it rests at, in degrees. 0 looks straight at the +Z side. */
  yaw: number;
};

const poses: Record<ModelSlot, Pose> = {
  smartphone: { fit: "height", size: PHONE.height, yaw: PHONE.yaw },
  tablet: { fit: "height", size: 2.45, yaw: 26 },
  laptop: { fit: "width", size: 3, yaw: -24 },
  console: { fit: "height", size: 2.6, yaw: -42 },
  // The glass side is on -X, so it turns that way to show the inside.
  desktop: { fit: "height", size: 2.45, yaw: 52 },
  audio: { fit: "height", size: 2.2, yaw: 24 },
  "apple-tv": { fit: "width", size: 1.75, yaw: -20 },
  "payment-terminal": { fit: "height", size: 3.3, yaw: -24 },
};

export type ModelEntry = Pose & { glb: string | null };

export const models = Object.fromEntries(
  Object.entries(poses).map(([slot, pose]) => [slot, { ...pose, glb: synced[slot as ModelSlot]?.url ?? null }]),
) as Record<ModelSlot, ModelEntry>;

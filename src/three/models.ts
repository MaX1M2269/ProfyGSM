import { PHONE } from "./framing.ts";
import { synced } from "./models.generated.ts";

/**
 * How each 3D model stands on the page. The files themselves come from raw_GSM:
 * drop a new .glb there, run `npm run sync-assets`, and models.generated.ts follows.
 * Nothing has to change here unless a new model should be shown larger or at another angle.
 * The phone, the console, the payment terminal and the phone's case are made on the way, by
 * scripts/models/*.py. The last two have a scene of their own and no pose here.
 *
 * What a model needs
 *   - Faces +Z, stands on Y = 0. Any scale: it is fitted to `size` here.
 *   - 150 to 650 KB is the target. `npm run verify` warns above 750 KB and fails above 1.2 MB.
 *   - A display whose mesh or material is named "screen" can be drawn on by the site.
 *
 * If a file is missing or broken the generated model stays, and the browser console says why.
 */
export type ModelSlot = keyof typeof synced;
/** What stands on the dial in Reparăm. */
export type ShownSlot = Exclude<ModelSlot, "case" | "payment-terminal">;

type Pose = {
  /** Which side is fitted, and how long it becomes in scene units. */
  fit: "height" | "width";
  size: number;
  /** The angle it rests at, in degrees. 0 looks straight at the +Z side. */
  yaw: number;
};

const poses: Record<ShownSlot, Pose> = {
  smartphone: { fit: "height", size: PHONE.height, yaw: PHONE.yaw },
  tablet: { fit: "height", size: 2.45, yaw: 26 },
  console: { fit: "height", size: 2.6, yaw: -42 },
  // The glass side is on -X, so it turns that way to show the inside.
  desktop: { fit: "height", size: 2.45, yaw: 52 },
  audio: { fit: "height", size: 2.2, yaw: 24 },
  "apple-tv": { fit: "width", size: 1.75, yaw: -20 },
};

export type ModelEntry = Pose & { glb: string | null };

export const models = Object.fromEntries(
  Object.entries(poses).map(([slot, pose]) => [slot, { ...pose, glb: synced[slot as ShownSlot]?.url ?? null }]),
) as Record<ShownSlot, ModelEntry>;

/** The addresses of the two that are not. */
export const extras = { case: synced.case?.url ?? null, terminal: synced["payment-terminal"]?.url ?? null };

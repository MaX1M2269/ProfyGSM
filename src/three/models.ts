import { PHONE } from "./framing.ts";
import { synced } from "./models.generated.ts";

/**
 * The 3D models of the page. The files themselves come from raw_GSM: drop a new .glb there, run
 * `npm run sync-assets`, and models.generated.ts follows. Both are made on the way by scripts/models/*.py:
 * the hero's phone with everything that is inside it, in one file, and the case it tries on.
 *
 * If the phone's file is missing or broken a generated one stays, and the browser console says why.
 */
export const phone = { size: PHONE.height, glb: synced.internals.url };
export const extras = { case: synced.case.url };

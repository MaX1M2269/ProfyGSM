import { PHONE } from "./framing.ts";
import { synced } from "./models.generated.ts";

/**
 * The 3D models of the page. The files themselves come from raw_GSM: drop a new .glb there, run
 * `npm run sync-assets`, and models.generated.ts follows. All three are made on the way by
 * scripts/models/*.py: the hero's phone, the case it tries on, and the payment terminal.
 *
 * What a model needs
 *   - Faces +Z, stands on Y = 0. Any scale: the phone is fitted to `size` here.
 *   - 150 to 650 KB is the target. `npm run verify` fails a rebuilt one above 750 KB.
 *   - A display whose mesh or material is named "screen" can be drawn on by the site.
 *
 * If the phone's file is missing or broken a generated one stays, and the browser console says why.
 */
export const phone = { size: PHONE.height, glb: synced.smartphone?.url ?? null };

export const extras = { case: synced.case?.url ?? null, terminal: synced["payment-terminal"]?.url ?? null };

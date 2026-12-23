import type { Group } from "three";
import type { ModelSlot } from "../models";
import type { Paint } from "../paint";
import { audioTv } from "./audio-tv";
import { consoleModel } from "./console";
import { desktop } from "./desktop";
import { laptop } from "./laptop";
import { paymentTerminal } from "./payment-terminal";
import { smartphone } from "./smartphone";
import { smartphoneExploded } from "./smartphone-exploded";
import { tablet } from "./tablet";

/** The generated stand-ins, one per slot, all facing +Z like the .glb files that replace them. */
export const builders: Record<ModelSlot, (paint: Paint) => Group> = {
  smartphone,
  "smartphone-exploded": smartphoneExploded,
  tablet,
  laptop,
  desktop,
  console: consoleModel,
  "audio-tv": audioTv,
  "payment-terminal": paymentTerminal,
};

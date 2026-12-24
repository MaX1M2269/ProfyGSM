import type { Group } from "three";
import type { ShownSlot } from "../models";
import type { Paint } from "../paint";
import { appleTv } from "./apple-tv";
import { audio } from "./audio";
import { consoleModel } from "./console";
import { desktop } from "./desktop";
import { smartphone } from "./smartphone";
import { tablet } from "./tablet";

/** The generated stand-ins, one per slot, for when a .glb is missing or cannot be read. */
export const builders: Record<ShownSlot, (paint: Paint) => Group> = {
  smartphone,
  tablet,
  console: consoleModel,
  desktop,
  audio,
  "apple-tv": appleTv,
};

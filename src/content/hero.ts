import { site } from "./site.ts";

/**
 * The phone in the hero.
 *
 * Its picture is the drawing in public/images/teardown until a final one is dropped in as
 *   public/images/hero-teardown.webp
 * which then takes over by itself, with nothing to change here. Use a portrait picture of
 * the open phone alone, transparent around it and cropped to its edges (about 1:2).
 *
 * `chip` is where the processor sits, as a share of the phone's width and height, and how
 * wide it is. The navy tile, our logo and the last frame of the intro all land there. If the
 * processor is elsewhere on the final picture, these three numbers are all that changes.
 */
export const hero = {
  left: site.tagline,
  right: site.motto,
  chip: { x: 0.5, y: 0.405, size: 0.36 },
};

import { site } from "./site.ts";

/**
 * The phone in the hero.
 *
 * Its picture is public/images/teardown/phone.webp, made by `npm run draw-hero`, until a final one is dropped in as
 *   public/images/hero-teardown.webp
 * which then takes over by itself, with nothing to change here. Use a portrait picture of
 * the open phone alone, transparent around it and cropped to its edges (about 1:2).
 *
 * `chip` is where the processor sits, as a share of the phone's width and height, and how
 * wide it is. Its etched face (die.webp) and the last frame of the intro both land there. If the
 * processor is elsewhere on the final picture, these three numbers are all that changes.
 *
 * `call` is where the engraved call line lies, measured the same way: its middle, and the width
 * and height of the plate it is cut into. It is part of the page, so it works on any picture.
 */
export const hero = {
  left: site.tagline,
  right: site.motto,
  chip: { x: 0.5, y: 0.405, size: 0.36 },
  call: { x: 0.5, y: 0.5335, width: 0.62, height: 0.05, text: "Sună-ne acum" },
};

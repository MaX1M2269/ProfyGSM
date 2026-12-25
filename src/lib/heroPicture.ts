import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** The address carries the file's hash, so a new picture is never hidden by a cached one. */
function address(name: string) {
  const file = path.join(process.cwd(), "public", name);
  if (!existsSync(file)) throw new Error(`public/${name} is missing. Run \`npm run draw-hero\`, then \`npm run sync-assets\`.`);
  return `/${name}?v=${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 10)}`;
}

/** The open phone, photographed from the 3D one, and the same phone apart. Looked up while the page is built. */
export const heroPicture = () => address("images/teardown/phone.webp");
export const apartPicture = () => address("images/teardown/apart.webp");
/** The etched face of the processor. The hero and the last frame of the intro show the same file. */
export const diePicture = () => address("images/teardown/die.webp");

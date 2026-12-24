import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** The final picture, once someone puts it in public/images, and the drawing until then. */
const FILES = ["images/hero-teardown.webp", "images/teardown/phone.webp"];
/** The etched face of the processor. The hero and the last frame of the intro show the same file. */
const DIE = "images/teardown/die.webp";

/** The address carries the file's hash, so a new picture is never hidden by a cached one. */
function address(name: string) {
  const file = path.join(process.cwd(), "public", name);
  return existsSync(file) ? `/${name}?v=${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 10)}` : null;
}

/** Looked up on the server while the page is built, so dropping the file in is all it takes. */
export function heroPicture(): string {
  const found = FILES.map(address).find(Boolean);
  if (!found) throw new Error(`The hero has no picture. Run \`npm run draw-hero\` to make public/${FILES[1]}.`);
  return found;
}

export function diePicture(): string {
  const found = address(DIE);
  if (!found) throw new Error(`The processor has no face. Run \`npm run draw-hero\` to make public/${DIE}.`);
  return found;
}

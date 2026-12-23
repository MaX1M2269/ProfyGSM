import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/** The final picture, once someone puts it in public/images, and the drawing until then. */
const FILES = ["images/hero-teardown.webp", "images/teardown/phone.webp"];

/**
 * Looked up on the server while the page is built, so dropping the file in is all it takes.
 * The address carries the file's hash, so a new picture is never hidden by a cached one.
 */
export function heroPicture(): string {
  for (const name of FILES) {
    const file = path.join(process.cwd(), "public", name);
    if (existsSync(file)) return `/${name}?v=${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 10)}`;
  }
  throw new Error(`The hero has no picture. Run \`npm run draw-hero\` to make public/${FILES[1]}.`);
}

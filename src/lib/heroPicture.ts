import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const FILE = "images/hero-teardown.webp";

/**
 * The final hero picture, once someone puts it in public/images. Looked up on the server
 * while the page is built, so dropping the file in is all it takes.
 */
export function heroPicture(): string | null {
  const file = path.join(process.cwd(), "public", FILE);
  if (!existsSync(file)) return null;
  return `/${FILE}?v=${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 10)}`;
}

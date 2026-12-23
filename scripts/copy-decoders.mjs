/**
 * Copies the Draco and KTX2 decoders from the installed `three` into public/decoders,
 * where src/three/loadGlb.ts looks for them. scripts/sync-models.mjs calls this only when
 * a model uses Draco geometry or KTX2 textures. Meshopt needs nothing.
 */
import { cp, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const libs = path.join(root, "node_modules/three/examples/jsm/libs");
const out = path.join(root, "public/decoders");

export async function copyDecoders() {
  await mkdir(out, { recursive: true });
  await Promise.all([
    cp(path.join(libs, "draco/gltf"), path.join(out, "draco"), { recursive: true }),
    cp(path.join(libs, "basis"), path.join(out, "basis"), { recursive: true }),
  ]);
  console.log("Decoders copied to public/decoders.");
}

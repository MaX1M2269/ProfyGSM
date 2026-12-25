/**
 * The last step of `npm run build`: makes the Content-Security-Policy strict.
 *
 * A page that is built once cannot carry a nonce, which must be new for every visitor. But its inline
 * scripts are known the moment the build is done: the intro's, and the ones Next.js writes for React. This
 * takes their hashes and puts them where next.config.ts had to say 'unsafe-inline', in the list of headers
 * the finished build serves (.next/routes-manifest.json). From then on a browser runs these scripts, letter
 * for letter, and no other.
 *
 * Vercel can take the headers over while `next build` is still running, into its own description of the site
 * (config.json of the Build Output API). Where that file exists, it gets the same hashes. Should Vercel ever keep
 * it somewhere else, the site still works, but with 'unsafe-inline': after a first deployment, look at the header.
 *
 * It looks at every page that was built, whatever its address: a new route is covered by itself. A page
 * that is rendered for each request has no finished HTML to look at, so the build stops and says so.
 */
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUILD = path.join(root, ".next");
const MANIFEST = path.join(BUILD, "routes-manifest.json");
const KEY = "Content-Security-Policy";
const DEPLOYED = [".vercel/output/config.json", ".next/output/config.json"].map((file) => path.join(root, file));
/** A server or proxy may refuse a header above 8 KB. */
const LIMIT = 6 * 1024;

/** What a browser runs: a script without a type, or with one of these. Any other type, such as JSON, is data. */
const RUNS = /^(module|(text|application)\/(x-)?(java|ecma)script)$/i;
const attribute = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((value) => value !== undefined);

export const inlineScripts = (html) =>
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, tag, body]) => body && attribute(tag, "src") === undefined && (!attribute(tag, "type") || RUNS.test(attribute(tag, "type"))))
    .map(([, , body]) => body);
export const hashOf = (script) => `'sha256-${createHash("sha256").update(script, "utf8").digest("base64")}'`;

export async function builtPages() {
  const files = await readdir(path.join(BUILD, "server"), { recursive: true, withFileTypes: true });
  return files.filter((entry) => entry.isFile() && entry.name.endsWith(".html")).map((entry) => path.join(entry.parentPath, entry.name));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = JSON.parse(await readFile(MANIFEST, "utf8"));
  const prerendered = JSON.parse(await readFile(path.join(BUILD, "prerender-manifest.json"), "utf8")).routes;
  const pages = JSON.parse(await readFile(path.join(BUILD, "app-path-routes-manifest.json"), "utf8"));
  const live = Object.entries(pages).filter(([file, route]) => file.endsWith("/page") && !(route in prerendered)).map(([, route]) => route);
  if (live.length) throw new Error(`${live.join(", ")} is rendered for every request, so its inline scripts have no hash. Give it a nonce, or make it static.`);

  const files = await builtPages();
  const hashes = new Set();
  for (const file of files) {
    const scripts = inlineScripts(await readFile(file, "utf8"));
    for (const script of scripts) hashes.add(hashOf(script));
    console.log(`  ${path.relative(path.join(BUILD, "server"), file)}: ${scripts.length} inline scripts`);
  }
  const strict = (policy) => {
    const next = policy.replace(/script-src [^;]+/, (rule) => {
      const sources = rule.split(" ").filter((source) => source !== "'unsafe-inline'" && !source.startsWith("'sha256-"));
      return [...sources, ...hashes].join(" ");
    });
    if (next.length > LIMIT) throw new Error(`The policy has grown to ${next.length} bytes, over ${LIMIT}.`);
    return next;
  };
  let changed = 0;
  for (const { headers } of manifest.headers) {
    for (const header of headers) {
      if (header.key !== KEY) continue;
      header.value = strict(header.value);
      changed++;
    }
  }
  if (!changed) throw new Error(`No ${KEY} in the build. Is it still in next.config.ts?`);
  await writeFile(MANIFEST, JSON.stringify(manifest));
  for (const file of DEPLOYED) {
    const config = await readFile(file, "utf8").then(JSON.parse, () => null);
    let found = 0;
    for (const { headers = {} } of config?.routes ?? []) {
      for (const name of Object.keys(headers)) {
        if (name.toLowerCase() !== KEY.toLowerCase()) continue;
        headers[name] = strict(headers[name]);
        found++;
      }
    }
    if (found) await writeFile(file, JSON.stringify(config));
    if (config) console.log(`  ${path.relative(root, file)}: ${found} policies made strict`);
  }
  console.log(`Content-Security-Policy: ${hashes.size} script hashes from ${files.length} pages, no 'unsafe-inline' for scripts.`);
}

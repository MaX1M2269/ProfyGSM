/**
 * Models asked for before there is a canvas to show them on. No three.js in this file: the page
 * calls it while the first screen is still all there is.
 */
const early = new Map<string, Promise<ArrayBuffer>>();

async function bytes(url: string, priority: RequestPriority = "auto") {
  const response = await fetch(url, { priority });
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  return response.arrayBuffer();
}

export function fetchEarly(url: string) {
  if (early.has(url)) return;
  const file = bytes(url, "low");
  early.set(url, file);
  // Whoever needs it will ask again, and hear why it failed then.
  file.catch(() => early.delete(url));
}

/** The file, from the early request if there was one. That one is given away once: later the browser's own cache has it. */
export function takeFile(url: string) {
  const file = early.get(url);
  early.delete(url);
  return file ?? bytes(url);
}

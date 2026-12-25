import { LAST, STRIDE, frameUrl } from "./timeline";

/** Decode a moving window, biased toward the direction of travel. Keep the last complete
 * picture on screen during a jump or a slow fetch. Never queue a second trip through the reel. */
export function createSequence(canvas: HTMLCanvasElement, small: boolean, still: boolean) {
  const pen = canvas.getContext("2d", { alpha: false });
  // Keep compressed bytes for reverse scrubbing. Release the entire cache off screen.
  const bytes = new Map<number, Blob>();
  const ready = new Map<number, ImageBitmap>();
  const pending = new Map<number, AbortController>();
  const failed = new Set<number>();
  const count = small ? 13 : 17;
  let queue: number[] = [];
  let direction = 1;
  let target = -1;
  let painted = -1;
  let request = 0;
  let disposed = false;

  function draw() {
    if (!pen || target === 0) return;
    let nearest = painted;
    for (const index of ready.keys()) {
      if (nearest < 0 || Math.abs(target - index) < Math.abs(target - nearest)) nearest = index;
    }
    const image = ready.get(nearest);
    if (!image || painted === nearest) return;
    pen.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.style.opacity = "1";
    painted = nearest;
  }

  async function load(index: number) {
    const controller = new AbortController();
    pending.set(index, controller);
    try {
      let blob = bytes.get(index);
      if (!blob) {
        const response = await fetch(frameUrl(index, small), { signal: controller.signal });
        if (!response.ok) throw new Error(String(response.status));
        blob = await response.blob();
        if (disposed) return;
        bytes.set(index, blob);
      }
      if (!queue.includes(index)) return;
      const bitmap = await createImageBitmap(blob);
      if (disposed || !queue.includes(index)) bitmap.close();
      else {
        ready.set(index, bitmap);
        if (!request) request = requestAnimationFrame(() => {
          request = 0;
          draw();
        });
      }
    } catch {
      if (!controller.signal.aborted) failed.add(index);
    } finally {
      pending.delete(index);
      pump();
    }
  }

  function pump() {
    if (disposed) return;
    for (const index of queue) {
      if (pending.size >= 5) break;
      if (!ready.has(index) && !pending.has(index) && !failed.has(index)) void load(index);
    }
  }

  function seek(frame: number) {
    const next = Math.round(frame);
    if (target === next) return;
    direction = next > target ? 1 : -1;
    target = next;
    if (!target) {
      canvas.style.opacity = "0";
      painted = -1;
    }
    const step = still ? STRIDE : 1;
    const wanted = new Set([next]);
    for (let d = 1; d <= (still ? 1 : count); d++) {
      wanted.add(next + d * step * direction);
      if (d <= count / 3) wanted.add(next - d * step * direction);
    }
    queue = [...wanted].filter((i) => i > 0 && i <= LAST).slice(0, count);
    for (const [i, image] of ready) {
      if (queue.includes(i)) continue;
      image.close();
      ready.delete(i);
    }
    draw();
    pump();
  }

  function destroy() {
    disposed = true;
    cancelAnimationFrame(request);
    pending.forEach((controller) => controller.abort());
    ready.forEach((image) => image.close());
    ready.clear();
    bytes.clear();
  }

  return { seek, destroy };
}

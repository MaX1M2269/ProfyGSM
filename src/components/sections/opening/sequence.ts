import { CASES, LAST, STRIDE, frameUrl } from "./timeline";

/** How far the picture fades into the white page at its sides, and at its top and bottom. */
const FADE = { x: 0.1, y: 0.06 };

/**
 * Decode a moving window, biased toward the direction of travel. Keep the last complete
 * picture on screen during a jump or a slow fetch. Never queue a second trip through the reel.
 *
 * `step` is how many frames lie between the ones shown: 1, or 2 on a weak device, or a whole stop when still.
 * The cases after LAST are always all there, and blend into one another where they stand.
 */
export function createSequence(canvas: HTMLCanvasElement, small: boolean, step: number) {
  const pen = canvas.getContext("2d", { alpha: false });
  // Keep compressed bytes for reverse scrubbing. Release the entire cache off screen.
  const bytes = new Map<number, Blob>();
  const ready = new Map<number, ImageBitmap>();
  const pending = new Map<number, AbortController>();
  const failed = new Set<number>();
  const still = step === STRIDE;
  const count = still ? 3 : small ? 6 : 9;
  const parallel = small ? 3 : 4;
  /** Places on the reel, so that a neighbour is one place away whatever the step. */
  const slotOf = (index: number) => (index <= LAST ? index / step : LAST / step + index - LAST);
  const at = (slot: number) => (slot <= LAST / step ? slot * step : LAST + slot - LAST / step);
  let queue: number[] = [];
  let direction = 1;
  let target = -1;
  let painted = -1;
  let request = 0;
  let disposed = false;

  // Some frames run past the picture's edge. Painting the fade costs far less than a CSS mask, which
  // would have the graphics chip draw the whole phone aside and then once more, on every frame.
  const { width, height } = canvas;
  const edges = pen
    ? ([[0, 0, width * FADE.x, 0], [width, 0, width * (1 - FADE.x), 0], [0, 0, 0, height * FADE.y], [0, height, 0, height * (1 - FADE.y)]] as const).map(([x, y, toX, toY]) => {
        const fade = pen.createLinearGradient(x, y, toX, toY);
        fade.addColorStop(0, "#fff");
        fade.addColorStop(1, "#fff0");
        return { fade, box: [Math.min(x, toX), Math.min(y, toY), Math.abs(toX - x) || width, Math.abs(toY - y) || height] as const };
      })
    : [];

  function paint(under: ImageBitmap, over?: ImageBitmap, share = 0) {
    if (!pen) return;
    pen.drawImage(under, 0, 0, width, height);
    if (over) {
      pen.globalAlpha = share;
      pen.drawImage(over, 0, 0, width, height);
      pen.globalAlpha = 1;
    }
    for (const { fade, box } of edges) {
      pen.fillStyle = fade;
      pen.fillRect(...box);
    }
    canvas.style.opacity = "1";
  }

  function draw() {
    if (target === 0 || painted === target) return;
    const under = ready.get(Math.floor(target));
    const over = ready.get(Math.ceil(target));
    if (under && over) {
      paint(under, over === under ? undefined : over, target % 1);
      painted = target;
      return;
    }
    let nearest = painted;
    for (const index of ready.keys()) {
      if (nearest < 0 || Math.abs(target - index) < Math.abs(target - nearest)) nearest = index;
    }
    const image = ready.get(nearest);
    if (!image || painted === nearest) return;
    paint(image);
    painted = nearest;
  }

  function scheduleDraw() {
    if (!request) request = requestAnimationFrame(() => {
      request = 0;
      draw();
    });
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
      // At its own size: decoding runs beside the page, but a resize asked for here would run in its way.
      // The canvas scales while it draws, on the graphics chip.
      const bitmap = await createImageBitmap(blob);
      if (disposed || !queue.includes(index)) bitmap.close();
      else {
        ready.set(index, bitmap);
        scheduleDraw();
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
      if (pending.size >= parallel) break;
      if (!ready.has(index) && !pending.has(index) && !failed.has(index)) void load(index);
    }
  }

  function seek(frame: number) {
    const next = frame > LAST ? frame : Math.round(frame / step) * step;
    if (target === next) return;
    direction = next > target ? 1 : -1;
    target = next;
    if (!target) {
      canvas.style.opacity = "0";
      painted = -1;
    }
    const near = slotOf(Math.floor(next));
    const wanted = new Set([Math.floor(next), Math.ceil(next)]);
    const ahead = still ? 1 : count;
    const distance = next ? ahead : (still ? 0 : 2);
    for (let d = 1; d <= distance; d++) {
      wanted.add(at(near + d * direction));
      if (d <= count / 3) wanted.add(at(near - d * direction));
    }
    queue = [...wanted].filter((i) => i > 0 && i <= LAST + CASES).slice(0, count);
    for (const [i, image] of ready) {
      if (queue.includes(i)) continue;
      image.close();
      ready.delete(i);
    }
    // A fling can skip multiple stops. Retire distant requests immediately.
    for (const [index, controller] of pending) {
      if (Math.abs(near - slotOf(index)) > count) controller.abort();
    }
    if (ready.has(Math.floor(next)) && ready.has(Math.ceil(next))) draw();
    else if (target) scheduleDraw();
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

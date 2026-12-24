/** Pixels a finger may wander before it has said anything. */
const SLACK = 9;
/** How much further it must have gone sideways than up or down to mean "sideways". */
const LEAN = 1.35;

/**
 * What a finger that has moved this far is doing. Until it is clearly going sideways nobody may
 * capture the pointer: the page still has the right to scroll, and a tap must stay a tap.
 */
export function readIntent(dx: number, dy: number): "wait" | "drag" | "scroll" {
  const [across, along] = [Math.abs(dx), Math.abs(dy)];
  if (across > SLACK && across > along * LEAN) return "drag";
  if (along > SLACK) return "scroll";
  return "wait";
}

/** Safari throws if the pointer has already gone. The drag still works without the capture. */
export function capture(element: Element, pointer: number) {
  try {
    element.setPointerCapture(pointer);
  } catch {}
}

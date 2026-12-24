/** Air kept around the dial, in pixels. */
const AIR = 7;
/** How far a landing may move to find a clear place: back, and on. */
const [BACK, ON] = [56, 176];
const STEP = 4;

/**
 * On a phone or tablet the dial floats over the page, and a short section lets the next one show
 * under it. This says how many pixels a jump should land before or after `landing` so that the dial
 * covers no word and no control: the nearest such place, or none if there is none close by.
 *
 * Everything is measured once, when the jump begins. A part marked `data-rises` is still below its
 * place at that moment, so it is measured where it will stand.
 */
export function clearance(section: HTMLElement, landing: number) {
  const dial = document.querySelector("[data-dial]")?.getBoundingClientRect();
  if (!dial || !matchMedia("(max-width: 1279px)").matches) return 0;

  const rising = [...document.querySelectorAll<HTMLElement>("[data-rises]")].map((part) => [part, part.style.transform] as const);
  for (const [part] of rising) part.style.transform = "none";
  const taken: [top: number, bottom: number][] = [];
  const add = ({ width, right, top, bottom }: DOMRect) => {
    if (width > 2 && right > dial.left - AIR) taken.push([top + scrollY, bottom + scrollY]);
  };
  const range = document.createRange();
  for (const part of [section, section.nextElementSibling]) {
    if (!part) continue;
    for (const control of part.querySelectorAll("a, button")) add(control.getBoundingClientRect());
    const words = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      if (!words.currentNode.nodeValue?.trim()) continue;
      range.selectNodeContents(words.currentNode);
      for (const box of range.getClientRects()) add(box);
    }
  }
  for (const [part, transform] of rising) part.style.transform = transform;

  const free = (move: number) => {
    const at = landing + move;
    return taken.every(([top, bottom]) => bottom - at < dial.top - AIR || top - at > dial.bottom + AIR);
  };
  for (let move = 0; move <= ON; move += STEP) {
    if (free(move)) return move;
    if (move <= BACK && free(-move)) return -move;
  }
  return 0;
}

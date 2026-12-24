/** What may stand in the middle of the screen: every section, and the parts of a long one that are marked. */
const PARTS = "main section[id], main [data-keep]";

type Map = { screen: number; parts: { top: number; height: number }[] };

/**
 * Turning a phone gives every section another height, but the browser keeps only the number of
 * pixels scrolled, which then lies somewhere else on the page. This keeps what was in the middle
 * of the screen in the middle: the film stays the film, and a device stays that device.
 *
 * The places are read when the page changes size, never while it scrolls. Only on touch screens.
 */
export function keepPlace() {
  if (!matchMedia("(hover: none)").matches) return () => {};
  const elements = [...document.querySelectorAll<HTMLElement>(PARTS)];
  const read = (): Map => ({
    screen: innerHeight,
    parts: elements.map((element) => ({ top: element.getBoundingClientRect().top + scrollY, height: element.offsetHeight })),
  });
  let width = innerWidth;
  let at = scrollY;
  let map = read();

  const onScroll = () => {
    // Once the screen has turned, the position belongs to the new page, not to the one in `map`.
    if (innerWidth === width) at = scrollY;
  };
  const onResize = () => {
    if (innerWidth === width) return;
    const middle = at + map.screen / 2;
    const inside = map.parts.map(({ top, height }, i) => ({ i, height, share: (middle - top) / height })).filter(({ share }) => share >= 0 && share < 1);
    const anchor = inside.sort((a, b) => a.height - b.height)[0];
    width = innerWidth;
    const settle = () => {
      map = read();
      const part = anchor && map.parts[anchor.i];
      if (!part || "jumping" in document.documentElement.dataset) return;
      at = Math.max(0, Math.round(part.top + anchor.share * part.height - map.screen / 2));
      if (Math.abs(scrollY - at) > 1) scrollTo({ top: at, behavior: "instant" });
    };
    settle();
    // Safari still moves the page itself right after the turn.
    requestAnimationFrame(() => requestAnimationFrame(settle));
  };

  const size = new ResizeObserver(() => {
    if (innerWidth === width) map = read();
  });
  size.observe(document.body);
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onResize);
  return () => {
    size.disconnect();
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onResize);
  };
}

/** One turn of the logo while the page gets ready. The same number is in Acts.module.css. */
const TURN = 1100;
/** Long enough to be seen as a turn, even when everything is already in the cache. */
const LEAST = 950;
const LAND = 860;
const LONGEST = 3400;

/** Uncovers from left to right behind a soft edge. At 100% the picture is still hidden, at 0% it is whole. */
const VEIL = { maskImage: "linear-gradient(90deg, #000 45.5%, #0000 54.5%)", maskSize: "220% 100%", maskRepeat: "no-repeat" };

/** Degrees an element is turned by, from 0 to 360. */
function angleOf(element: Element) {
  const { a, b } = new DOMMatrix(getComputedStyle(element).transform);
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
}

/**
 * The logo turns in the middle of the first screen until the phone's picture is decoded and the letters have
 * their font, then flies into the slot of the "o" and comes to rest there, upright. The slot keeps the
 * letter's room all along, so nothing moves aside for it.
 *
 * `data-loading` is taken off once, on landing. React's Strict Mode sets every effect up twice, and a cleanup
 * that took it off as well would leave the second run with a logo that is already home.
 */
export function enter(scene: HTMLElement, reduced: MediaQueryList) {
  const logo = scene.querySelector<HTMLElement>("[data-emblem]")!;
  const art = logo.querySelector("svg")!;
  const poster = scene.querySelector("img")!;
  const animations: Animation[] = [];
  const events = new AbortController();
  const timers: number[] = [];
  let over = false;

  const cancel = () => {
    over = true;
    events.abort();
    timers.forEach(clearTimeout);
    for (const animation of animations) animation.cancel();
  };
  const finish = () => {
    if (over) return;
    cancel();
    scene.removeAttribute("data-loading");
  };

  const land = () => {
    if (over) return;
    if (reduced.matches || scrollY > 0 || document.hidden) return finish();

    const start = logo.getBoundingClientRect();
    const angle = angleOf(art);
    scene.removeAttribute("data-loading");
    const end = logo.getBoundingClientRect();
    if (!end.width) return finish();
    const dx = start.x - end.x + (start.width - end.width) / 2;
    const dy = start.y - end.y + (start.height - end.height) / 2;
    const flight = logo.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${start.width / end.width})` }, { transform: "none" }],
      { duration: LAND, easing: "cubic-bezier(.62,.02,.14,1)" },
    );
    // Goes on at the speed it had, and slows down to upright on the next turn that leaves room for it.
    let rest = 360 - angle;
    if (rest < 150) rest += 360;
    const slope = ((360 / TURN) * LAND) / rest;
    const spin = art.animate([{ transform: `rotate(${360 - rest}deg)` }, { transform: "rotate(360deg)" }], {
      duration: LAND,
      easing: `cubic-bezier(.3,${Math.min(1, 0.3 * slope).toFixed(3)},.35,1)`,
    });
    animations.push(flight, spin);
    for (const element of scene.querySelectorAll<HTMLElement>("[data-arrive]")) {
      const delay = Number(element.dataset.arrive);
      // The phone is a finished photograph. Fading it in would show it pale on white, so it is uncovered instead.
      const phone = "product" in element.dataset;
      animations.push(phone
        ? element.animate([{ ...VEIL, maskPosition: "100% 0", scale: 0.97 }, { ...VEIL, maskPosition: "0% 0", scale: 1 }], { duration: 820, delay, fill: "backwards", easing: "cubic-bezier(.5,0,.12,1)" })
        : element.animate([{ opacity: 0, translate: "0 14px" }, { opacity: 1, translate: "0 0" }], { duration: 520, delay, fill: "backwards", easing: "cubic-bezier(.2,.8,.25,1)" }));
    }
    Promise.all(animations.map(({ finished }) => finished)).then(finish, () => {});
  };

  if (!scene.hasAttribute("data-loading")) return cancel;
  if (reduced.matches || location.hash || scrollY || !logo.animate) finish();
  else {
    const options = { signal: events.signal, passive: true };
    addEventListener("scroll", finish, options);
    addEventListener("resize", finish, options);
    reduced.addEventListener("change", finish, options);
    const seen = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? performance.now();
    const turned = new Promise((done) => timers.push(window.setTimeout(done, Math.max(0, seen + LEAST - performance.now()))));
    const ready = Promise.allSettled([document.fonts.ready, poster.decode()]);
    // On a very slow line the letters and the logo do not wait for the phone for ever.
    const patience = new Promise((done) => timers.push(window.setTimeout(done, LONGEST)));
    Promise.all([turned, Promise.race([ready, patience])]).then(land);
  }
  return cancel;
}

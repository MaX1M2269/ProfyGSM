/** Seconds one clip takes to appear over the last. The same number is in Valoare.module.css. */
const FADE = 0.6;

export type Reel = { set: (on: boolean) => void; destroy: () => void };

/** Calls back once a frame of this clip has really been put on screen, not merely decoded. */
function onFrame(film: HTMLVideoElement, done: () => void) {
  if ("requestVideoFrameCallback" in film) film.requestVideoFrameCallback(done);
  else (film as HTMLVideoElement).addEventListener("playing", () => requestAnimationFrame(() => requestAnimationFrame(done)), { once: true });
}

/**
 * Plays the clips one after another, for ever. Each stays on screen until the next has a
 * picture of its own to show, and that one fades in on top of it, so nothing dark ever comes
 * between. Only the clip that follows is fetched ahead. While it is off, nothing decodes.
 *
 * `data-role` says where each clip is: "front" fades in on top, "under" waits below it until
 * it is covered, "off" is out of sight, paused and rewound.
 */
export function createReel(films: HTMLVideoElement[], onBlocked: () => void): Reel {
  const broken = new Set<HTMLVideoElement>();
  let front = films[0]!;
  let on = false;
  let shown = false;
  let timer = 0;
  let settling = 0;
  /** Goes up whenever plans change, so an answer to an old question is ignored. */
  let turn = 0;

  const after = (film: HTMLVideoElement) => {
    const from = films.indexOf(film);
    return films.map((_, i) => films[(from + 1 + i) % films.length]!).find((one) => !broken.has(one));
  };
  const role = (film: HTMLVideoElement, name: "front" | "under" | "off") => {
    film.dataset.role = name;
  };
  const settle = () => {
    clearTimeout(settling);
    for (const film of films) {
      if (film === front) continue;
      film.pause();
      if (film.currentTime) film.currentTime = 0;
      role(film, "off");
    }
  };

  const start = (film: HTMLVideoElement) => {
    const mine = ++turn;
    film.muted = true;
    film.play().catch((error: DOMException) => {
      if (mine !== turn || !on) return;
      // A saving mode or a setting forbids it. The poster, or the last picture, stays.
      if (error.name === "NotAllowedError") onBlocked();
    });
    onFrame(film, () => {
      if (mine !== turn || !on) return;
      if (film !== front || !shown) {
        if (film !== front) role(front, "under");
        role(film, "front");
        front = film;
        shown = true;
        clearTimeout(settling);
        settling = window.setTimeout(settle, FADE * 1000 + 80);
      }
      const next = after(film);
      if (next && next !== film) next.preload = "auto";
      plan();
    });
  };

  /** Wakes up just before the end of the clip on screen. */
  const plan = () => {
    clearTimeout(timer);
    if (!on) return;
    const left = front.duration - front.currentTime - FADE;
    if (left > 0.02) {
      timer = window.setTimeout(plan, left * 1000);
      return;
    }
    const next = after(front);
    if (!next) return;
    next.currentTime = 0;
    start(next);
  };

  const onError = (event: Event) => {
    const film = event.currentTarget as HTMLVideoElement;
    broken.add(film);
    if (!on) return;
    // The first one failed before it showed: try the next. Later ones are simply skipped.
    const next = after(film);
    if (next && (film !== front || !shown)) start(next);
  };
  for (const film of films) {
    role(film, "off");
    film.addEventListener("error", onError);
  }

  return {
    set(now) {
      if (now === on) return;
      on = now;
      clearTimeout(timer);
      if (on) {
        start(broken.has(front) ? (after(front) ?? front) : front);
        return;
      }
      turn++;
      settle();
      front.pause();
    },
    destroy() {
      on = false;
      turn++;
      clearTimeout(timer);
      clearTimeout(settling);
      for (const film of films) {
        film.removeEventListener("error", onError);
        film.pause();
        // Hands the decoder and the buffered data back at once.
        film.removeAttribute("src");
        film.load();
      }
    },
  };
}

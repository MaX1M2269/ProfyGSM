/** Moves `value` towards `goal` the same way at any frame rate. */
export const follow = (value: number, goal: number, speed: number, dt: number) =>
  value + (goal - value) * (1 - Math.exp(-speed * dt));

/** Seconds since the last frame, capped so a pause never becomes a leap. */
export const elapsed = (now: number, last: number) => Math.min(0.05, Math.max(0, (now - last) / 1000));

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export type Glide = { at: number; speed: number };

/** A spring with no overshoot that stays stable at any frame rate. True while it moves. */
export function glide(spring: Glide, goal: number, stiffness: number, dt: number) {
  const pull = stiffness * stiffness * dt;
  const f = 1 + 2 * stiffness * dt;
  const det = 1 / (f + pull * dt);
  const at = (f * spring.at + dt * spring.speed + pull * dt * goal) * det;
  spring.speed = (spring.speed + pull * (goal - spring.at)) * det;
  spring.at = at;
  if (Math.abs(goal - at) > 0.0005 || Math.abs(spring.speed) > 0.002) return true;
  spring.at = goal;
  spring.speed = 0;
  return false;
}

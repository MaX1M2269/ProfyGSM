/**
 * What the page tells the 3D phone, written on every scrolled frame and read on every drawn one.
 * The hero's 2D phone is moved by the same numbers, so either can stand in for the other.
 */
export type Pose = {
  /** The hero has the phone. Otherwise it stands on its dial and the numbers down to `pitch` mean nothing. */
  live: boolean;
  /** Pixels below the middle of Reparăm's stage, which is where the camera looks. */
  y: number;
  /** Its height in pixels, where it stands. */
  tall: number;
  /** Radians. A yaw of 0 looks at the display. */
  yaw: number;
  pitch: number;
  /** 0 to 1: how much of what the hand turned counts. */
  free: number;
  /** 0 to 1: how far the dial and the neighbours have come in, and how much shadow lies under the phone. */
  others: number;
  ground: number;
  /** See displayAt in the hero's timeline. */
  on: number;
  open: number;
  tests: number;
  clock: number;
  tray: number;
  /** Which case it should wear, or -1, and how loose that one already is. */
  wear: number;
  loose: number;
  /** Less motion is preferred: a case is simply on or off. */
  still: boolean;
};

export const createPose = (): Pose => ({
  live: true, y: 0, tall: 1, yaw: -Math.PI, pitch: 0, free: 0, others: 0, ground: 0,
  on: 0, open: 0, tests: 0, clock: 0, tray: 0, wear: -1, loose: 0, still: false,
});

/** The part of the screen Reparăm's camera is set up for, in pixels. The canvas itself is as large as the screen. */
export type Frame = { left: number; top: number; width: number; height: number };

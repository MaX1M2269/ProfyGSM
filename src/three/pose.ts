/**
 * What the page tells the 3D phone, written on every scrolled frame and read on every drawn one.
 * The hero's picture is moved by the same numbers, so either can stand in for the other.
 */
export type Pose = {
  /** Pixels right of and below the middle of the frame, which is where the camera looks. */
  x: number;
  y: number;
  /** Its height in pixels, where it stands. */
  tall: number;
  /** Radians. A yaw of 0 looks at the display. */
  yaw: number;
  pitch: number;
  /** 0 to 1: how much of what the hand turned counts. */
  free: number;
  /** 0 is the phone in one piece, 1 all of it apart. */
  open: number;
  /** How far each of the four layers stands out: display, cameras, board, power. */
  focus: number[];
  /** 0 to 1: the rear glass, from out of sight to where it belongs. */
  back: number;
  /** Which case it should wear, or -1, and how loose that one already is. */
  wear: number;
  loose: number;
  /** Less motion is preferred: a case is simply on or off. */
  still: boolean;
};

export const createPose = (): Pose => ({
  x: 0, y: 0, tall: 1, yaw: -Math.PI, pitch: 0, free: 0,
  open: 0, focus: [0, 0, 0, 0], back: 0, wear: -1, loose: 0, still: false,
});

/** The part of the screen the camera is set up for, in pixels. The canvas itself is as large as the screen. */
export type Frame = { left: number; top: number; width: number; height: number };

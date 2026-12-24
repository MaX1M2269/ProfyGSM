/**
 * The showcase camera as plain numbers. The 3D scene sets its camera from here, and the
 * hero's 2D phone uses the same numbers to be drawn at exactly the place, size, tilt and
 * perspective of the 3D one. No three.js in this file: it is part of the first load.
 */
export const SHOWCASE = {
  fov: 20,
  height: 1.25,
  distance: 9.6,
  /** Where devices stand, below the point the camera looks at. */
  floor: -1.14,
  /** Narrower stages than this step the camera back, so the widest device still fits. */
  aspect: 1.32,
};

/** Of the phone, in scene units and degrees. models.ts repeats them for the 3D side. `aspect`: it is slim, so the camera steps back later for it. */
export const PHONE = { height: 2.5, yaw: -28, aspect: 0.96 };

/** Of raw_GSM/smartphone.glb, as shares of its height: the back glass and the display, from its centre. */
export const PHONE_DEPTH = { back: 0.02, front: 0.0413 };

const rad = Math.PI / 180;

/** How many times farther the camera stands. `aspect` is the narrowest stage on which this device still fits from up close. */
export const stepBack = (width: number, height: number, aspect = SHOWCASE.aspect) => Math.max(1, aspect / (width / height));

/** Where the standing phone is drawn on a stage of this size, in pixels. */
export function phoneOnStage(width: number, height: number) {
  const back = stepBack(width, height, PHONE.aspect);
  const [cameraY, cameraZ] = [SHOWCASE.height * back, SHOWCASE.distance * back];
  const reach = Math.hypot(cameraY, cameraZ);
  const focal = height / 2 / Math.tan((SHOWCASE.fov / 2) * rad);
  // The phone's centre, measured along the camera's own axes.
  const y = SHOWCASE.floor + PHONE.height / 2 - cameraY;
  const depth = (-cameraY * y + cameraZ * cameraZ) / reach;
  const up = (cameraZ * y + cameraY * cameraZ) / reach;
  return {
    /** Pixels below the middle of the stage. */
    offset: (-up / depth) * focal,
    height: (PHONE.height / depth) * focal,
    focal,
    /** Scene units from the camera to the phone's centre, straight ahead. */
    depth,
    /** Degrees the camera looks down. */
    pitch: Math.atan2(cameraY, cameraZ) / rad,
  };
}

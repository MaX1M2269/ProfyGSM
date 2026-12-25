"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Euler, type Group, Matrix4, type PerspectiveCamera, type PointLight, Quaternion, Vector3 } from "three";
import { PHONE, phoneOnStage, SHOWCASE, stepBack } from "../framing";
import { loadGlb } from "../loadGlb";
import { extras } from "../models";
import { ModelViewer } from "../ModelViewer";
import { createHeroPhone, type HeroPhone } from "../phone";
import type { Frame, Pose } from "../pose";
import { Stage } from "../Stage";
import { coast, rest, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const CAMERA = { position: [0, SHOWCASE.height, SHOWCASE.distance] as [number, number, number], fov: SHOWCASE.fov };

/** Reused on every frame, so drawing leaves nothing to clean up. */
const work = { at: new Vector3(), size: new Vector3(), turn: new Quaternion(), angles: new Euler(0, 0, 0, "XYZ"), goal: new Matrix4() };
const FEET = new Matrix4().makeTranslation(0, -PHONE.height / 2, 0);
const round = Math.PI * 2;

/** The phone that plays the hero's part, once its model is here, and then its cases. */
function useHeroPhone(star: Group | null) {
  const get = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const phone = useRef<HeroPhone | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!star) return;
    let open = true;
    let made: HeroPhone | null = null;
    void (async () => {
      const { gl, camera, scene } = get();
      const now = await createHeroPhone(star, gl, scene);
      // Its layers have surfaces of their own now: compiled here, and not in the middle of the first scroll.
      await gl.compileAsync(scene, camera).catch(() => {});
      if (!open) return now.dispose();
      made = phone.current = now;
      setReady(true);
      invalidate();
      const file = await loadGlb(extras.case);
      if (!open) return;
      await now.dress(file, gl, camera, scene);
      invalidate();
    })().catch((error: unknown) => console.error("[models] the phone's layers or cases could not be used.", error));
    return () => {
      open = false;
      phone.current = null;
      made?.dispose();
    };
  }, [get, invalidate, star]);
  return { phone, ready };
}

/**
 * The canvas fills the screen, and the camera is set up for a part of it: whatever stands there is drawn as
 * if the canvas were no larger.
 */
function aim(camera: PerspectiveCamera & { manual?: boolean }, { left, top, width, height }: Frame, screen: { width: number; height: number }) {
  // Or the library would set it up for the whole canvas again.
  camera.manual = true;
  camera.aspect = width / height;
  camera.setViewOffset(width, height, -left, -top, screen.width, screen.height);
  const back = stepBack(width, height, PHONE.aspect);
  camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
  camera.lookAt(0, 0, 0);
}

type Props = {
  /** What the hand did to the phone while it wears a case. */
  spin: RefObject<Spin>;
  pose: RefObject<Pose>;
  /** The part of the screen the camera is set up for. */
  frame: Frame;
  onReady: () => void;
};

function Phone({ spin, pose, frame, onReady }: Props) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const holder = useRef<Group>(null);
  const signal = useRef<PointLight>(null);
  const [star, setStar] = useState<Group | null>(null);
  const { phone: hero, ready } = useHeroPhone(star);
  const arrive = useCallback((model: Group) => setStar(model), []);
  // Only once its layers can be moved may it take the picture's place.
  useEffect(() => {
    if (ready) onReady();
  }, [onReady, ready]);

  const { left, top, width, height } = frame;
  useLayoutEffect(() => aim(camera, { left, top, width, height }, size), [camera, height, left, size, top, width]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = pose.current;
    const hand = spin.current;
    let moving = false;
    // The hand has a say only while the phone wears a case.
    if (now.free > 0) moving = coast(hand, dt);
    else rest(hand);
    moving = hero.current?.step(now, dt) || moving;

    // Where the page wants it, seen from the camera.
    const { depth, focal } = phoneOnStage(width, height);
    const unit = depth / focal;
    const turned = hand.angle - round * Math.round(hand.angle / round);
    const tall = (now.tall * unit * (1 + (hero.current?.knock() ?? 0))) / PHONE.height;
    work.at.set(now.x * unit, -now.y * unit, -depth);
    work.turn.setFromEuler(work.angles.set(now.pitch, now.yaw + turned * now.free, 0));
    work.goal.compose(work.at, work.turn, work.size.setScalar(tall));
    camera.updateWorldMatrix(true, false);
    const phone = holder.current!;
    phone.matrix.copy(work.goal.premultiply(camera.matrixWorld).multiply(FEET));
    phone.matrixWorldNeedsUpdate = true;
    // A cool light over the processor while the board is spoken of: the signal that starts there.
    signal.current!.intensity = 5.5 * now.focus[2]! * now.open;
    if (moving) invalidate();
  });

  return (
    <group ref={holder} matrixAutoUpdate={false}>
      <ModelViewer onReady={arrive} />
      <pointLight ref={signal} position={[0, PHONE.height * 0.6, -1.25]} intensity={0} distance={2.4} decay={1.6} color="#7fd2ff" />
    </group>
  );
}

export default function HeroPhoneScene({ wake, running, onLost, ...phone }: Props & { wake: Wake; running: boolean; onLost: () => void }) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[3, 6, 6]} intensity={0.9} />
      <pointLight position={[-1.85, 2.15, 1.8]} intensity={14} color="#e5efff" />
      <Phone {...phone} />
    </Stage>
  );
}

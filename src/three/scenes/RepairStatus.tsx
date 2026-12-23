"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AdditiveBlending, type Group, Plane, type PointLight, TorusGeometry, Vector3 } from "three";
import { clamp, follow } from "@/lib/spring";
import { slab } from "../kit";
import { models } from "../models";
import { ModelViewer } from "../ModelViewer";
import { BRAND, drawn, glow } from "../paint";
import { repairedScreen } from "../screens";
import { Stage } from "../Stage";
import { coast, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const HEIGHT = models.smartphone.size;
const FLOOR = -HEIGHT / 2;
/** Ring height at progress 0 and at 1, where it clears the phone and becomes a halo. */
const LOW = 0.04;
const HIGH = HEIGHT + 0.13;
const RADIUS = 1.12;
const CAMERA = { position: [0, 0.95, 8.4] as [number, number, number], fov: 23 };

/** One plane keeps what is under the ring, the other what is above it. */
function createCut() {
  const under = new Plane(new Vector3(0, -1, 0), 0);
  const over = new Plane(new Vector3(0, 1, 0), 0);
  return {
    under: [under],
    over: [over],
    at(height: number) {
      under.constant = height;
      over.constant = -height;
    },
  };
}

type Shared = {
  /** 0 to 1: how much of the phone is finished. Written by the section, followed here. */
  progress: RefObject<number>;
  spin: RefObject<Spin>;
  /** Where the ring's right edge is on screen, in pixels, on every drawn frame. */
  onRing: (x: number, y: number) => void;
};

function Bench({ progress, spin, onRing }: Shared) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const phone = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const sheet = useRef<Group>(null);
  const lamp = useRef<PointLight>(null);
  const shown = useRef(0);
  const idle = useRef(0);
  const point = useMemo(() => new Vector3(), []);

  const [cut] = useState(createCut);
  const screen = useMemo(() => repairedScreen(), []);

  const parts = useMemo(() => {
    const arc = (from: number, length: number) =>
      new TorusGeometry(RADIUS, 0.03, 14, 90, length).rotateZ(from).rotateX(Math.PI / 2);
    return {
      yellow: [arc(0.35, 2.75), glow(BRAND.yellow, 1.25)] as const,
      blue: [arc(3.17, 3.4), glow(BRAND.blue, 1.5)] as const,
      // The sheet of light at the cut. It is as wide as the phone, so the cross-section is
      // always a solid face, whatever model stands here.
      sheet: [slab(1.27, 0.215, 0.024, 0.09, 0.008).rotateX(Math.PI / 2), glow("#e8f5ff", 1.6)] as const,
      halo: drawn(256, 256, (pen, w) => {
        const light = pen.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w / 2);
        light.addColorStop(0, "#00000000");
        light.addColorStop(0.42, "#2a7fc4");
        light.addColorStop(0.5, "#3d9be0");
        light.addColorStop(0.62, "#1b4f91");
        light.addColorStop(1, "#00000000");
        pen.fillStyle = light;
        pen.fillRect(0, 0, w, w);
      }),
    };
  }, []);

  useEffect(
    () => () => {
      for (const [geometry, material] of [parts.yellow, parts.blue, parts.sheet]) {
        geometry.dispose();
        material.dispose();
      }
      parts.halo.dispose();
      screen.dispose();
    },
    [parts, screen],
  );

  useLayoutEffect(() => {
    const back = Math.max(1, 0.92 / (size.width / size.height));
    camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
    camera.lookAt(0, 0.04, 0);
  }, [camera, size]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const gap = progress.current - shown.current;
    shown.current = Math.abs(gap) < 0.0004 ? progress.current : follow(shown.current, progress.current, 6, dt);
    idle.current = spin.current.held ? 1 : Math.min(1, idle.current + dt / 8);
    const sway = Math.sin(idle.current * 7) * 0.16 * (1 - idle.current);
    const moving = coast(spin.current, dt) || shown.current !== progress.current || idle.current < 1;

    const height = FLOOR + LOW + (HIGH - LOW) * shown.current;
    // In the last stretch the phone turns to face you.
    const facing = clamp((shown.current - 0.72) / 0.28, 0, 1);
    phone.current!.rotation.y = ((models.smartphone.yaw * Math.PI) / 180) * (1 - facing * 0.55) + spin.current.angle + sway;
    ring.current!.position.y = height;
    lamp.current!.position.y = height + 0.1;
    sheet.current!.visible = height < FLOOR + HEIGHT - 0.01;
    sheet.current!.position.y = height - FLOOR;
    cut.at(height);

    point.set(RADIUS, height, 0).project(camera);
    onRing(((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height);
    if (moving) invalidate();
  });

  return (
    <>
      <group ref={phone} position={[0, FLOOR, 0]}>
        <ModelViewer slot="smartphone" clip={cut.under} screen={screen} />
        <ModelViewer slot="smartphone-exploded" clip={cut.over} />
        <group ref={sheet}>
          <mesh geometry={parts.sheet[0]} material={parts.sheet[1]} />
        </group>
      </group>
      <group ref={ring}>
        <mesh geometry={parts.yellow[0]} material={parts.yellow[1]} />
        <mesh geometry={parts.blue[0]} material={parts.blue[1]} />
        <mesh rotation-x={-Math.PI / 2} scale={RADIUS * 4.1} renderOrder={3}>
          <planeGeometry />
          <meshBasicMaterial map={parts.halo} transparent opacity={0.62} blending={AdditiveBlending} depthWrite={false} side={2} toneMapped={false} />
        </mesh>
      </group>
      <pointLight ref={lamp} position={[0.2, 0, 1.15]} color="#d6ecff" intensity={5} distance={3.4} decay={1.6} />
    </>
  );
}

type Props = Shared & { wake: Wake; running: boolean; onLost: () => void };

/**
 * A phone inside a ring of light, like the one under the workshop's microscope.
 * Below the ring it is repaired and closed, above it you still see inside.
 */
export default function RepairStatusScene({ wake, running, onLost, ...shared }: Props) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[2.5, 5, 6]} intensity={1.1} />
      <Bench {...shared} />
    </Stage>
  );
}

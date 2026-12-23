"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import { devices } from "@/content/services";
import { glide } from "@/lib/spring";
import { Shadow } from "../Ground";
import { models } from "../models";
import { ModelViewer } from "../ModelViewer";
import { BRAND, drawn } from "../paint";
import { Stage } from "../Stage";
import { coast, rest, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const STEP = (Math.PI * 2) / devices.length;
/** Large enough that the two neighbours wait at the edges of the screen, half lost in the light. */
const RADIUS = 5.6;
const CAMERA = { position: [0, 1.2, 9.6] as [number, number, number], fov: 23 };
const IDLE = 9;

/** The dial under the device. It turns with it, so dragging has something to push against. */
function Platter({ dial }: { dial: RefObject<Group | null> }) {
  const map = useMemo(
    () =>
      drawn(1024, 1024, (pen, w) => {
        pen.translate(w / 2, w / 2);
        pen.lineWidth = 5;
        for (let i = 0; i < 90; i++) {
          pen.save();
          pen.rotate((i * Math.PI) / 45);
          const long = i % 15 === 0;
          pen.strokeStyle = `rgb(33 39 86 / ${long ? 0.7 : 0.26})`;
          pen.beginPath();
          pen.moveTo(0, -w / 2 + 6);
          pen.lineTo(0, -w / 2 + (long ? 46 : 28));
          pen.stroke();
          pen.restore();
        }
      }),
    [],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group ref={dial}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} scale={4.3}>
        <planeGeometry />
        <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Device({ index, bind }: { index: number; bind: (index: number, group: Group | null) => void }) {
  const { id } = devices[index]!;
  const [footprint, setFootprint] = useState<[number, number]>([1, 1]);
  const angle = index * STEP;
  const onReady = useCallback((model: Group) => setFootprint(model.userData.footprint as [number, number]), []);
  return (
    <group position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]} rotation-y={angle}>
      <group ref={(group) => bind(index, group)} rotation-y={(models[id].yaw * Math.PI) / 180}>
        <Shadow width={footprint[0] * 1.5 + 0.35} depth={footprint[1] * 1.55 + 0.5} />
        <ModelViewer slot={id} onReady={onReady} />
      </group>
    </group>
  );
}

function Carousel({ index, spin }: { index: number; spin: RefObject<Spin> }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const table = useRef<Group>(null);
  const dial = useRef<Group>(null);
  const groups = useRef<(Group | null)[]>([]);
  const turn = useRef({ at: index * STEP, speed: 0 });
  const extra = useRef(devices.map(() => ({ at: 0, speed: 0 })));
  const front = useRef(index);
  const idle = useRef(0);
  const bind = useCallback((at: number, group: Group | null) => {
    groups.current[at] = group;
  }, []);

  // Step back on narrow screens, so the widest device still fits. The haze keeps its
  // distance from the front device, which must always stay clear.
  const back = Math.max(1, 1.3 / (size.width / size.height));
  const reach = CAMERA.position[2] * back;
  useLayoutEffect(() => {
    camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
    camera.lookAt(0, 0, 0);
  }, [back, camera]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const hand = spin.current;
    if (front.current !== index) {
      // The device that leaves unwinds on its way out; the new one starts at rest.
      extra.current[front.current]!.at = hand.angle % (Math.PI * 2);
      extra.current[index]!.at = 0;
      rest(hand);
      front.current = index;
      idle.current = 0;
    }

    let moving = glide(turn.current, index * STEP, 5.2, dt);
    moving = coast(hand, dt) || moving;
    if (hand.held) idle.current = IDLE;
    idle.current = Math.min(IDLE, idle.current + dt);
    // A slow sway invites a drag, then settles so the page can rest.
    const fade = 1 - idle.current / IDLE;
    const sway = Math.sin(idle.current * 0.9) * 0.2 * fade;
    moving ||= fade > 0;

    table.current!.rotation.y = -turn.current.at;
    groups.current.forEach((group, i) => {
      if (!group) return;
      const angle = i * STEP - turn.current.at;
      const resting = (models[devices[i]!.id].yaw * Math.PI) / 180;
      if (i !== index) moving = glide(extra.current[i]!, 0, 4, dt) || moving;
      group.rotation.y = resting + (i === index ? hand.angle + sway : extra.current[i]!.at);
      group.parent!.visible = Math.cos(angle) > 0.2;
    });
    dial.current!.rotation.y = hand.angle + sway;
    if (moving) invalidate();
  });

  return (
    <>
      <fog attach="fog" args={[BRAND.bench, reach + 1.3, reach + 7.4]} />
      <group position={[0, -1.12, -RADIUS]}>
        <group ref={table}>
          {devices.map(({ id }, i) => (
            <Device key={id} index={i} bind={bind} />
          ))}
        </group>
        <group position={[0, 0, RADIUS]}>
          <Platter dial={dial} />
        </group>
      </group>
    </>
  );
}

type Props = { index: number; spin: RefObject<Spin>; wake: Wake; running: boolean; onLost: () => void };

export default function ShowcaseScene({ index, spin, wake, running, onLost }: Props) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[3, 6, 6]} intensity={1.5} />
      <Carousel index={index} spin={spin} />
    </Stage>
  );
}

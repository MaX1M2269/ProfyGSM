"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group, MeshBasicMaterial } from "three";
import { type DeviceId, devices } from "@/content/services";
import { glide } from "@/lib/spring";
import { SHOWCASE, stepBack } from "../framing";
import { Shadow } from "../Ground";
import { models, type ModelSlot } from "../models";
import { ModelViewer } from "../ModelViewer";
import { BRAND, drawn } from "../paint";
import { Stage } from "../Stage";
import { coast, rest, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const STEP = (Math.PI * 2) / devices.length;
/** Large enough that the two neighbours wait at the edges of the screen, half lost in the light. */
const RADIUS = 6.2;
const CAMERA = { position: [0, SHOWCASE.height, SHOWCASE.distance] as [number, number, number], fov: SHOWCASE.fov };
const IDLE = 9;
const RAD = Math.PI / 180;

/** What stands on each stop. The headphones share theirs with the Apple TV, which steps forward. */
const stands: Record<DeviceId, { slot: ModelSlot; x?: number; z?: number }[]> = {
  smartphone: [{ slot: "smartphone" }],
  tablet: [{ slot: "tablet" }],
  laptop: [{ slot: "laptop" }],
  console: [{ slot: "console" }],
  desktop: [{ slot: "desktop" }],
  "audio-tv": [
    { slot: "audio", x: -0.8, z: -0.4 },
    { slot: "apple-tv", x: 0.98, z: 0.5 },
  ],
};

/** Written by the page while the hero's phone arrives. */
export type Entry = {
  /** Radians the phone still has to turn before it rests. */
  turn: number;
  /** 0 to 1: how far the dial and the neighbours have come in. */
  others: number;
};

/** The dial under the device. It turns with it, so dragging has something to push against. */
function Platter({ dial }: { dial: RefObject<Group | null> }) {
  const map = useMemo(
    () =>
      drawn(1024, 1024, (pen, w) => {
        pen.translate(w / 2, w / 2);
        for (let i = 0; i < 120; i++) {
          pen.save();
          pen.rotate((i * Math.PI) / 60);
          const long = i % 10 === 0;
          pen.lineWidth = long ? 5 : 3.5;
          pen.strokeStyle = `rgb(33 39 86 / ${long ? 0.62 : 0.24})`;
          pen.beginPath();
          pen.moveTo(0, -w / 2 + 8);
          pen.lineTo(0, -w / 2 + (long ? 40 : 26));
          pen.stroke();
          pen.restore();
        }
      }),
    [],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group ref={dial}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} scale={3.9}>
        <planeGeometry />
        <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Item({ slot, x = 0, z = 0, onReady }: { slot: ModelSlot; x?: number; z?: number; onReady: (slot: ModelSlot) => void }) {
  const [footprint, setFootprint] = useState<[number, number] | null>(null);
  const ready = useCallback(
    (model: Group) => {
      setFootprint(model.userData.footprint as [number, number]);
      onReady(slot);
    },
    [onReady, slot],
  );
  return (
    <group position={[x, 0, z]} rotation-y={models[slot].yaw * RAD}>
      {footprint && <Shadow width={footprint[0] * 1.45 + 0.3} depth={footprint[1] * 1.5 + 0.42} />}
      <ModelViewer slot={slot} onReady={ready} />
    </group>
  );
}

type Bind = (index: number, group: Group | null) => void;

function Device({ index, load, bind, onReady }: { index: number; load: boolean; bind: Bind; onReady: (index: number) => void }) {
  const { id } = devices[index]!;
  const items = stands[id];
  const arrived = useRef(new Set<ModelSlot>());
  const angle = index * STEP;
  const arrive = useCallback(
    (slot: ModelSlot) => {
      arrived.current.add(slot);
      if (arrived.current.size === items.length) onReady(index);
    },
    [index, items.length, onReady],
  );
  return (
    <group position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]} rotation-y={angle}>
      <group ref={(group) => bind(index, group)}>
        {load && items.map((item) => <Item key={item.slot} {...item} onReady={arrive} />)}
      </group>
    </group>
  );
}

type CarouselProps = {
  index: number;
  spin: RefObject<Spin>;
  entry: RefObject<Entry>;
  /** A device is ready to be seen, by its place in the row. */
  onReady: (index: number) => void;
};

function Carousel({ index, spin, entry, onReady }: CarouselProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const table = useRef<Group>(null);
  const dial = useRef<Group>(null);
  const groups = useRef<(Group | null)[]>([]);
  const turn = useRef({ at: index * STEP, speed: 0 });
  const extra = useRef(devices.map(() => ({ at: 0, speed: 0 })));
  const front = useRef(index);
  const idle = useRef(0);
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const bind = useCallback<Bind>((at, group) => {
    groups.current[at] = group;
  }, []);
  const arrive = useCallback(
    (at: number) => {
      setReady((now) => (now.has(at) ? now : new Set(now).add(at)));
      onReady(at);
    },
    [onReady],
  );

  // Two at a time, nearest first: the phone never waits behind the 1 MB computer.
  const waiting = devices
    .map((_, i) => i)
    .filter((i) => !ready.has(i))
    .sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
  const allowed = new Set(ready.size ? waiting.slice(0, 2) : waiting.slice(0, 1));

  // The haze keeps its distance from the front device, which must always stay clear.
  const back = stepBack(size.width, size.height);
  const reach = CAMERA.position[2] * back;
  useLayoutEffect(() => {
    camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
    camera.lookAt(0, 0, 0);
  }, [back, camera]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const hand = spin.current;
    const { turn: arriving, others } = entry.current;
    if (front.current !== index) {
      // The device that leaves unwinds on its way out; the new one starts at rest.
      extra.current[front.current]!.at = hand.angle % (Math.PI * 2);
      extra.current[index]!.at = 0;
      rest(hand);
      front.current = index;
      idle.current = 0;
    }

    // The short way round: from the last device back to the phone is one step, not five.
    const round = Math.PI * 2;
    const goal = index * STEP + round * Math.round((turn.current.at - index * STEP) / round);
    let moving = glide(turn.current, goal, 5.2, dt);
    moving = coast(hand, dt) || moving;
    if (hand.held) idle.current = IDLE;
    // A slow sway invites a drag, then settles so the page can rest. It waits for the phone to land.
    if (others >= 1) idle.current = Math.min(IDLE, idle.current + dt);
    const fade = 1 - idle.current / IDLE;
    const sway = Math.sin(idle.current * 0.9) * 0.2 * fade;
    if (others >= 1 && fade > 0) moving = true;

    table.current!.rotation.y = -turn.current.at;
    groups.current.forEach((group, i) => {
      if (!group) return;
      const angle = i * STEP - turn.current.at;
      if (i !== index) moving = glide(extra.current[i]!, 0, 4, dt) || moving;
      group.rotation.y = i === index ? hand.angle + sway + (i === 0 ? arriving : 0) : extra.current[i]!.at;
      const holder = group.parent!;
      holder.visible = Math.cos(angle) > 0.2 && (i === index || others > 0.01);
      // Neighbours come in from the sides once the phone has landed.
      const away = i === index ? RADIUS : RADIUS + (1 - others) * 3;
      const place = i * STEP;
      holder.position.set(Math.sin(place) * away, 0, Math.cos(place) * away);
    });
    dial.current!.rotation.y = hand.angle + sway;
    const [disc] = dial.current!.children;
    ((disc as unknown as { material: MeshBasicMaterial }).material).opacity = others;
    if (moving) invalidate();
  });

  return (
    <>
      <fog attach="fog" args={[BRAND.bench, reach + 1.6, reach + 8]} />
      <group position={[0, SHOWCASE.floor, -RADIUS]}>
        <group ref={table}>
          {devices.map(({ id }, i) => (
            <Device key={id} index={i} load={ready.has(i) || allowed.has(i)} bind={bind} onReady={arrive} />
          ))}
        </group>
        <group position={[0, 0, RADIUS]}>
          <Platter dial={dial} />
        </group>
      </group>
    </>
  );
}

type Props = CarouselProps & { wake: Wake; running: boolean; onLost: () => void };

export default function ShowcaseScene({ wake, running, onLost, ...carousel }: Props) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[3, 6, 6]} intensity={1.5} />
      <Carousel {...carousel} />
    </Stage>
  );
}

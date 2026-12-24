"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Euler, type Fog, type Group, Matrix4, type Mesh, type MeshBasicMaterial, type PerspectiveCamera, Quaternion, Vector3 } from "three";
import { type DeviceId, devices } from "@/content/services";
import { glide } from "@/lib/spring";
import { isLean } from "../budget";
import { createHeroPhone, type HeroPhone } from "../cases";
import { PHONE, phoneOnStage, SHOWCASE, stepBack } from "../framing";
import { Shadow } from "../Ground";
import { loadGlb } from "../loadGlb";
import { extras, models, type ShownSlot } from "../models";
import { ModelViewer } from "../ModelViewer";
import { BRAND, drawn } from "../paint";
import type { Frame, Pose } from "../pose";
import { Stage } from "../Stage";
import { coast, rest, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const STEP = (Math.PI * 2) / devices.length;
/** Large enough that the two neighbours wait at the edges of the screen, half lost in the light. */
const RADIUS = 6.2;
const CAMERA = { position: [0, SHOWCASE.height, SHOWCASE.distance] as [number, number, number], fov: SHOWCASE.fov };
const IDLE = 9;
const SHADOW = 0.42;
/** From where to where, behind the front device, the others fade into the canvas colour. */
const HAZE = { near: 2.4, far: 10.4 };
const RAD = Math.PI / 180;
/** How long a device must stay in front before a phone or tablet fetches it, and then the two beside it. */
const SETTLED = { front: 160, beside: 650 };

/** The narrowest stage each device fits on from up close. On a narrower one the camera steps back, just enough for it. */
const room: Record<DeviceId, number> = { smartphone: PHONE.aspect, tablet: 1, console: 1, desktop: 1.1, "audio-tv": SHOWCASE.aspect };

/** What stands on each stop. The headphones share theirs with the Apple TV, which steps forward. */
const stands: Record<DeviceId, { slot: ShownSlot; x?: number; z?: number }[]> = {
  smartphone: [{ slot: "smartphone" }],
  tablet: [{ slot: "tablet" }],
  console: [{ slot: "console" }],
  desktop: [{ slot: "desktop" }],
  "audio-tv": [
    { slot: "audio", x: -0.8, z: -0.4 },
    { slot: "apple-tv", x: 0.98, z: 0.5 },
  ],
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

/** The hero's own phone is the one on the first stop. */
const STAR: ShownSlot = "smartphone";

function Item({ slot, x = 0, z = 0, onReady }: { slot: ShownSlot; x?: number; z?: number; onReady: (slot: ShownSlot, model: Group) => void }) {
  const [footprint, setFootprint] = useState<[number, number] | null>(null);
  const ready = useCallback(
    (model: Group) => {
      setFootprint(model.userData.footprint as [number, number]);
      onReady(slot, model);
    },
    [onReady, slot],
  );
  return (
    <group position={[x, 0, z]} rotation-y={models[slot].yaw * RAD}>
      {footprint && <Shadow width={footprint[0] * 1.45 + 0.3} depth={footprint[1] * 1.5 + 0.42} />}
      <ModelViewer slot={slot} eager={slot === STAR} onReady={ready} />
    </group>
  );
}

type Bind = (index: number, group: Group | null) => void;

function Device({ index, load, bind, onReady }: { index: number; load: boolean; bind: Bind; onReady: (index: number, model: Group) => void }) {
  const { id } = devices[index]!;
  const items = stands[id];
  const arrived = useRef(new Set<ShownSlot>());
  const angle = index * STEP;
  const arrive = useCallback(
    (slot: ShownSlot, model: Group) => {
      arrived.current.add(slot);
      if (arrived.current.size === items.length) onReady(index, model);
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

/**
 * Which devices may load. On a desktop: the phone alone while the hero plays, so nothing else is
 * unpacked in the middle of it, and from its last act on two at a time, nearest first. On a phone or tablet: the phone alone until it has landed, and from
 * then on only the device in front and the two beside it, one after another. Devices the page
 * merely flies past are not fetched, nothing is once the section has left the screen, and the
 * computer never is before the page comes near it.
 */
function useQueue(index: number, soon: boolean, landed: boolean, running: boolean, ready: ReadonlySet<number>) {
  const [lean] = useState(isLean);
  const [asked, setAsked] = useState<ReadonlySet<number>>(() => new Set([index]));
  useEffect(() => {
    if (!lean || !landed || !running) return;
    const round = [index, (index + 1) % devices.length, (index + devices.length - 1) % devices.length];
    const next = round.find((i) => !asked.has(i));
    const busy = [...asked].some((i) => !ready.has(i));
    // Only the device in front may overtake one that is still loading.
    if (next === undefined || (busy && next !== index)) return;
    const timer = setTimeout(() => setAsked((now) => new Set(now).add(next)), next === index ? SETTLED.front : SETTLED.beside);
    return () => clearTimeout(timer);
  }, [asked, index, landed, lean, ready, running]);

  if (lean) return asked;
  if (!soon) return new Set([...ready, index]);
  const waiting = devices
    .map((_, i) => i)
    .filter((i) => !ready.has(i))
    .sort((a, b) => Math.abs(a - index) - Math.abs(b - index));
  return new Set([...ready, ...waiting.slice(0, ready.size ? 2 : 1)]);
}

type CarouselProps = {
  index: number;
  /** The hero is in its last act, and the other devices are next. */
  soon: boolean;
  /** The hero's phone has arrived. */
  landed: boolean;
  /** Reparăm is on the screen. */
  running: boolean;
  spin: RefObject<Spin>;
  /** What the hand did to the phone while it still belonged to the hero. */
  heroSpin: RefObject<Spin>;
  pose: RefObject<Pose>;
  /** Where on the screen Reparăm's stage lies. */
  frame: Frame;
  /** A device is ready to be seen, by its place in the row. */
  onReady: (index: number) => void;
};

/** Reused on every frame, so drawing leaves nothing to clean up. */
const work = { at: new Vector3(), size: new Vector3(), turn: new Quaternion(), angles: new Euler(0, 0, 0, "XYZ"), goal: new Matrix4(), extra: new Matrix4() };
const FEET = new Matrix4().makeTranslation(0, -PHONE.height / 2, 0);
const UNTURN = new Matrix4().makeRotationY(-PHONE.yaw * RAD);
const round = Math.PI * 2;

function aim(camera: PerspectiveCamera & { manual?: boolean }, stage: Frame, screen: { width: number; height: number }) {
  // Or the library would set it up for the whole canvas again.
  camera.manual = true;
  camera.aspect = stage.width / stage.height;
  camera.setViewOffset(stage.width, stage.height, -stage.left, -stage.top, screen.width, screen.height);
}

/** The phone that plays the hero's part, once its model is here, and then its cases. */
function useHeroPhone(star: Group | null) {
  const get = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);
  const phone = useRef<HeroPhone | null>(null);
  useEffect(() => {
    if (!star) return;
    let open = true;
    let made: HeroPhone | null = null;
    void (async () => {
      const { gl, camera, scene } = get();
      const now = await createHeroPhone(star, gl);
      if (!open) return now.dispose();
      made = phone.current = now;
      invalidate();
      if (!extras.case) return;
      const file = await loadGlb(extras.case);
      if (!open) return;
      await now.dress(file, gl, camera, scene);
      invalidate();
    })().catch((error: unknown) => console.error("[models] the phone's cases could not be used.", error));
    return () => {
      open = false;
      phone.current = null;
      made?.dispose();
    };
  }, [get, invalidate, star]);
  return phone;
}

function Carousel({ index, soon, landed, running, spin, heroSpin, pose, frame, onReady }: CarouselProps) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const table = useRef<Group>(null);
  const dial = useRef<Group>(null);
  const haze = useRef<Fog>(null);
  const groups = useRef<(Group | null)[]>([]);
  const turn = useRef({ at: index * STEP, speed: 0 });
  const extra = useRef(devices.map(() => ({ at: 0, speed: 0 })));
  const front = useRef(index);
  const idle = useRef(0);
  const [ready, setReady] = useState<ReadonlySet<number>>(new Set());
  const bind = useCallback<Bind>((at, group) => {
    groups.current[at] = group;
  }, []);
  const [star, setStar] = useState<Group | null>(null);
  const hero = useHeroPhone(star);
  const arrive = useCallback(
    (at: number, model: Group) => {
      if (at === 0) setStar(model);
      setReady((now) => (now.has(at) ? now : new Set(now).add(at)));
      onReady(at);
    },
    [onReady],
  );

  const allowed = useQueue(index, soon, landed, running, ready);

  /** How far back the camera stands. It moves only on a narrow stage, from one device to a wider or slimmer one. */
  const zoom = useRef({ at: 1, speed: 0 });
  const place = useCallback(() => {
    const back = zoom.current.at;
    camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
    camera.lookAt(0, 0, 0);
    // The haze keeps its distance from the front device, which must always stay clear.
    const reach = CAMERA.position[2] * back;
    haze.current!.near = reach + HAZE.near;
    haze.current!.far = reach + HAZE.far;
  }, [camera]);
  const nearest = useRef(1);
  const { left, top, width, height } = frame;
  // The canvas fills the screen, and the camera is set up for the stage inside it: whatever stands
  // there is drawn as if the canvas were no larger than the stage.
  useLayoutEffect(() => {
    aim(camera, { left, top, width, height }, size);
  }, [camera, height, left, size, top, width]);
  useLayoutEffect(() => {
    nearest.current = stepBack(width, height, room[devices[index]!.id]);
  }, [height, index, width]);
  // A new size is not a move: the camera is simply there.
  useLayoutEffect(() => {
    zoom.current = { at: nearest.current, speed: 0 };
    place();
  }, [height, place, width]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    const hand = spin.current;
    const now = pose.current;
    const { live, others } = now;
    if (front.current !== index) {
      // The device that leaves unwinds on its way out; the new one starts at rest.
      extra.current[front.current]!.at = hand.angle % (Math.PI * 2);
      extra.current[index]!.at = 0;
      rest(hand);
      front.current = index;
      idle.current = 0;
    }

    // The short way round: from the last device back to the phone is one step, not five.
    const goal = index * STEP + round * Math.round((turn.current.at - index * STEP) / round);
    let moving = glide(turn.current, goal, 5.2, dt);
    moving = coast(hand, dt) || moving;
    if (zoom.current.at !== nearest.current) {
      moving = glide(zoom.current, nearest.current, 5.2, dt) || moving;
      place();
    }
    if (hand.held) idle.current = IDLE;
    // A slow sway invites a drag, then settles so the page can rest. It waits for the phone to land.
    if (others >= 1) idle.current = Math.min(IDLE, idle.current + dt);
    const fade = 1 - idle.current / IDLE;
    const sway = Math.sin(idle.current * 0.9) * 0.2 * fade;
    if (others >= 1 && fade > 0) moving = true;

    // The hand that held the phone in the hero has no say after it.
    if (now.free > 0) moving = coast(heroSpin.current, dt) || moving;
    else rest(heroSpin.current);
    moving = hero.current?.step(now, dt) || moving;

    table.current!.rotation.y = -turn.current.at;
    groups.current.forEach((group, i) => {
      if (!group) return;
      const angle = i * STEP - turn.current.at;
      if (i !== index) moving = glide(extra.current[i]!, 0, 4, dt) || moving;
      group.rotation.y = i === index ? hand.angle + sway : extra.current[i]!.at;
      const holder = group.parent!;
      holder.visible = live && i === 0 ? true : Math.cos(angle) > 0.2 && ((i === index && !live) || others > 0.01);
      // Neighbours come in from the sides once the phone has landed.
      const away = i === index ? RADIUS : RADIUS + (1 - others) * 3;
      const place = i * STEP;
      holder.position.set(Math.sin(place) * away, 0, Math.cos(place) * away);
    });
    const phone = groups.current[0];
    if (phone) {
      phone.matrixAutoUpdate = !live;
      const shade = phone.getObjectByName("shadow") as Mesh | undefined;
      if (shade) {
        const ground = live ? now.ground : 1;
        shade.visible = ground > 0.004;
        (shade.material as MeshBasicMaterial).opacity = SHADOW * ground;
      }
      if (live) {
        // Where the page wants it, seen from the camera, and from there back into the phone's own place on the table.
        const { depth, focal } = phoneOnStage(width, height);
        const unit = depth / focal;
        const turned = heroSpin.current.angle - round * Math.round(heroSpin.current.angle / round);
        const tall = (now.tall * unit * (1 + (hero.current?.knock() ?? 0))) / PHONE.height;
        work.at.set(0, -now.y * unit, -depth);
        work.turn.setFromEuler(work.angles.set(now.pitch, now.yaw + turned * now.free, 0));
        work.goal.compose(work.at, work.turn, work.size.setScalar(tall));
        table.current!.updateWorldMatrix(true, true);
        camera.updateWorldMatrix(true, false);
        work.goal.premultiply(camera.matrixWorld).multiply(FEET).multiply(UNTURN);
        phone.matrix.copy(work.extra.copy(phone.parent!.matrixWorld).invert()).multiply(work.goal);
        phone.matrixWorldNeedsUpdate = true;
      } else {
        phone.position.set(0, 0, 0);
        phone.scale.setScalar(1);
        phone.rotation.x = phone.rotation.z = 0;
      }
    }
    dial.current!.rotation.y = hand.angle + sway;
    const [disc] = dial.current!.children;
    ((disc as unknown as { material: MeshBasicMaterial }).material).opacity = others;
    if (moving) invalidate();
  });

  return (
    <>
      <fog ref={haze} attach="fog" args={[BRAND.bench, SHOWCASE.distance + HAZE.near, SHOWCASE.distance + HAZE.far]} />
      <group position={[0, SHOWCASE.floor, -RADIUS]}>
        <group ref={table}>
          {devices.map(({ id }, i) => (
            <Device key={id} index={i} load={allowed.has(i)} bind={bind} onReady={arrive} />
          ))}
        </group>
        <group position={[0, 0, RADIUS]}>
          <Platter dial={dial} />
        </group>
      </group>
    </>
  );
}

type Props = CarouselProps & { wake: Wake; onLost: () => void };

export default function ShowcaseScene({ wake, running, onLost, ...carousel }: Props) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[3, 6, 6]} intensity={1.5} />
      <Carousel running={running} {...carousel} />
    </Stage>
  );
}

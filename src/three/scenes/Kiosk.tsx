"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import {
  Box3,
  type BufferAttribute,
  DoubleSide,
  Group,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  type PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  type Texture,
  Vector2,
  Vector3,
} from "three";
import { terminalWords } from "@/content/terminal";
import { land, mix, smooth, span } from "@/lib/scrub";
import { follow, glide } from "@/lib/spring";
import { isLean } from "../budget";
import { Shadow } from "../Ground";
import { loadGlb } from "../loadGlb";
import { extras } from "../models";
import { drawn, release } from "../paint";
import { fontsReady } from "../phoneScreens";
import { Stage } from "../Stage";
import { type Spot, TALL, WIDE } from "../terminalLayout";
import { createTerminal, labelPicture, receiptPicture, signPicture, type Terminal } from "../terminalScreen";
import { coast, type Spin, steer } from "../useDrag";
import type { Wake } from "../wake";

/** Two scene units to a metre. The terminal is 1.476 m tall. */
const UNIT = 2;
const HEIGHT = 1.476 * UNIT;
const FOV = 24;
const RAD = Math.PI / 180;
/**
 * Metres of the terminal in view: all of it with air around it; its head, to be read and pressed; and
 * its head with the slots under the shelf, while those have something to do. Up close the view hangs
 * from `TOP`, a hand above the terminal, whatever the shape of the screen.
 */
const FAR = { tall: 1.72, wide: 0.78, middle: 0.715, lift: 0.12 };
const NEAR = { tall: 0.67, wide: 0.55, lift: 0.17 };
const BUSY = { tall: 0.95, wide: 0.55 };
const TOP = 1.506;
/** Turned further than this the screen cannot be read, so there is no use in standing close. */
const [READABLE, AWAY] = [22 * RAD, 48 * RAD];
/** Seconds of life after anything has happened. Then every light holds still and the page can rest. */
const AWAKE = 7;

/** What the page tells the terminal. Read on every drawn frame. */
export type KioskState = {
  /** 0 to 1: how far the page has brought it in, from three-quarter view and far off to its front. */
  come: number;
  still: boolean;
  open: boolean;
  /** See detail() in terminalScreen.ts. */
  step: number;
  /** Counts how often it has been asked to face the visitor again, however far it was turned. */
  home: number;
  /** The place under the pointer or the focus, and the last one pressed. */
  spot: Spot | null;
  touch: { x: number; y: number; id: number };
};
/** Turns a place on the page into a place on the display, or says that there is none. */
export type Probe = (x: number, y: number) => { x: number; y: number } | null;

const PAPER = { wide: 0.108, long: 0.157, parts: 26 };

function furnish(root: Object3D, terminal: Terminal) {
  const find = (name: string) => {
    const found = root.getObjectByName(name);
    let mesh = found instanceof Mesh ? found : undefined;
    found?.traverse((child) => {
      if (child instanceof Mesh) mesh ??= child;
    });
    if (!mesh) throw new Error(`payment-terminal.glb has no part named ${name}`);
    return mesh as Mesh<Mesh["geometry"], MeshStandardMaterial>;
  };
  const own: { material: Material; pictures: Texture[] }[] = [];
  const dress = (name: string, material: Material, ...pictures: Texture[]) => {
    const mesh = find(name);
    mesh.material.dispose();
    (mesh as Mesh).material = material;
    own.push({ material, pictures });
  };
  const sign = signPicture();
  dress("Sign", new MeshBasicMaterial({ map: sign, toneMapped: false }), sign);
  for (const [name, words] of [["LabelCash", terminalWords.notes], ["LabelCard", terminalWords.card], ["LabelReceipt", terminalWords.receipt]] as const) {
    const picture = labelPicture(words);
    dress(name, new MeshBasicMaterial({ map: picture, transparent: true, opacity: 0.92, toneMapped: false }), picture);
  }
  const screen = find("Screen");
  screen.material.dispose();
  (screen as Mesh).material = terminal.material;

  // Dark glass mirrors the room, but not as strongly as polished metal does. Baked shade lies on what is powder-coated.
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    for (const material of [child.material].flat()) {
      if (material.name === "Glass") Object.assign(material, { roughness: 0.09, envMapIntensity: 0.56 });
      if (material.name === "Brushed") Object.assign(material, { roughness: 0.26, envMapIntensity: 1.2 });
      if (material.name === "Polished") material.roughness = 0.12;
      if (["Coat", "Side", "Rear", "Door", "FootCoat"].includes(material.name)) {
        material.roughness = material.name === "Door" ? 0.46 : 0.42;
        material.normalScale.setScalar(0.24);
      }
      if (material.aoMap) material.aoMapIntensity = 1.1;
      for (const picture of [material.map, material.normalMap]) if (picture) picture.anisotropy = 4;
    }
  });

  // The paper: a strip that comes out of the slot, forwards at first, and then bends down under its own weight
  const glow = find("ReceiptGlow");
  const slot = new Box3().setFromObject(glow, true).getCenter(new Vector3());
  const print = receiptPicture();
  const paper = new Mesh(new PlaneGeometry(PAPER.wide, 1, 1, PAPER.parts), new MeshStandardMaterial({ map: print, roughness: 0.82, side: DoubleSide }));
  paper.position.set(slot.x, slot.y - 0.0125, slot.z - 0.004);
  paper.frustumCulled = false;
  paper.visible = false;
  own.push({ material: paper.material, pictures: [print] });
  let printed = -1;
  const feed = (share: number) => {
    if (share === printed) return;
    printed = share;
    paper.visible = share > 0.002;
    if (!paper.visible) return;
    const long = PAPER.long * share;
    const place = paper.geometry.attributes.position as BufferAttribute;
    const uv = paper.geometry.attributes.uv as BufferAttribute;
    let [y, z] = [0, 0];
    for (let i = 0; i <= PAPER.parts; i++) {
      const gone = (long * i) / PAPER.parts;
      if (i) {
        const angle = mix(0.12, 1.5, smooth(span(gone, 0, 0.058)));
        y -= (Math.sin(angle) * long) / PAPER.parts;
        z += (Math.cos(angle) * long) / PAPER.parts;
      }
      for (const side of [0, 1]) {
        place.setXYZ(i * 2 + side, (side - 0.5) * PAPER.wide, y, z);
        // Its foot comes out first, so what it says can be read from top to bottom.
        uv.setXY(i * 2 + side, side, 1 - (long - gone) / PAPER.long);
      }
    }
    place.needsUpdate = uv.needsUpdate = true;
    paper.geometry.computeVertexNormals();
  };

  const lamps = Object.fromEntries(["BillGlow", "ReceiptGlow", "CardGlow", "ShelfGlow", "Nfc1", "Nfc2", "Nfc3"].map((name) => [name, find(name).material]));
  return {
    screen,
    paper,
    feed,
    lamp: (name: string, strength: number) => {
      lamps[name]!.emissiveIntensity = strength;
    },
    dispose() {
      for (const { material, pictures } of own) {
        pictures.forEach((picture) => picture.dispose());
        material.dispose();
      }
      paper.geometry.dispose();
    },
  };
}

type Props = {
  state: RefObject<KioskState>;
  /** The words on the display: when they change, it is drawn again. */
  words: { clock: string; at: number; step: number };
  spin: RefObject<Spin>;
  /** Hands the page a way to look up what lies under a finger, or takes it back. */
  onProbe: (probe: Probe | null) => void;
  onReady: () => void;
};

function Terminal3D({ state, words, spin, onProbe, onReady }: Props) {
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const size = useThree((three) => three.size);
  const gl = useThree((three) => three.gl);
  const get = useThree((three) => three.get);
  const invalidate = useThree((three) => three.invalidate);
  const turn = useRef<Group>(null);
  const [made, setMade] = useState<{ model: Group; parts: ReturnType<typeof furnish>; terminal: Terminal } | null>(null);
  const said = useRef(words);
  const life = useRef({ near: { at: 0, speed: 0 }, busy: { at: 0, speed: 0 }, page: { at: 0, speed: 0 }, spot: 0, awake: 0, time: 0, touch: 0, ripple: 1, paper: 0, held: null as number | null, pulled: false, step: 0, home: 0, asked: false });

  useEffect(() => {
    if (!extras.terminal) return;
    let open = true;
    let undo = () => {};
    void (async () => {
      const [file] = await Promise.all([loadGlb(extras.terminal!), fontsReady()]);
      if (!open) return;
      // Its pictures are drawn one to a frame, so none of them holds up a scroll.
      const pause = () => new Promise((done) => requestAnimationFrame(done));
      await pause();
      const terminal = await createTerminal(isLean(), said.current, pause);
      const parts = furnish(file, terminal);
      const model = new Group();
      model.scale.setScalar(UNIT);
      model.add(file, parts.paper);
      undo = () => {
        parts.dispose();
        terminal.dispose();
        file.traverse((child) => {
          if (!(child instanceof Mesh)) return;
          child.geometry.dispose();
          if (child.material !== terminal.material) release(child.material);
        });
      };
      if (!open) return undo();
      // Everything is compiled and on the graphics chip before the page may scroll it into view.
      const now = get();
      await now.gl.compileAsync(model, now.camera, now.scene).catch(() => {});
      const pictures = new Set<Texture>(terminal.pictures);
      file.traverse((child) => {
        if (child instanceof Mesh) for (const material of [child.material].flat()) for (const value of Object.values(material)) if ((value as Texture | null)?.isTexture) pictures.add(value as Texture);
      });
      for (const picture of pictures) {
        await pause();
        if (!open) return undo();
        now.gl.initTexture(picture);
      }
      terminal.tell(said.current);
      setMade({ model, parts, terminal });
      onReady();
    })().catch((error: unknown) => console.error("[models] the payment terminal could not be shown.", error));
    return () => {
      open = false;
      undo();
    };
  }, [get, onReady]);

  useEffect(() => {
    said.current = words;
    made?.terminal.tell(words);
    invalidate();
  }, [invalidate, made, words]);

  useEffect(() => {
    if (!made) return;
    const ray = new Raycaster();
    const point = new Vector2();
    onProbe((x, y) => {
      const box = gl.domElement.getBoundingClientRect();
      point.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
      ray.setFromCamera(point, camera);
      const [hit] = ray.intersectObject(made.parts.screen, false);
      return hit?.uv ? { x: hit.uv.x * WIDE, y: hit.uv.y * TALL } : null;
    });
    return () => onProbe(null);
  }, [camera, gl, made, onProbe]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const now = state.current;
    const own = life.current;
    const hand = spin.current;
    const aspect = size.width / size.height;
    let moving = coast(hand, dt);

    // Facing us again after a small turn, or a whole one: it settles on its front by itself.
    const round = Math.PI * 2;
    const off = hand.angle - round * Math.round(hand.angle / round);
    if (hand.held || (own.home === now.home && Math.abs(off) < 0.002)) own.asked = false;
    if (own.home !== now.home) own.asked = !hand.held;
    own.home = now.home;
    if (!hand.held && (own.asked || (Math.abs(off) < READABLE && Math.abs(hand.speed) < 0.6)) && Math.abs(off) > 0.0005) {
      steer(hand, hand.angle - off, now.still ? 60 : own.asked ? 5 : 3.4, dt);
      moving = true;
    }
    // Only a real turn makes the camera step back. A press on the display does not.
    if (hand.held) {
      own.held ??= hand.angle;
      own.pulled ||= Math.abs(hand.angle - own.held) > 0.06;
    } else {
      own.held = null;
      own.pulled = false;
    }
    const close = Number(now.open);
    const wanted = own.pulled ? 0 : close * (1 - smooth(span(Math.abs(off), READABLE, AWAY)));
    if (now.still) own.near = { at: wanted, speed: 0 };
    else moving = glide(own.near, wanted, wanted > own.near.at ? 3.6 : 5.2, dt) || moving;
    const working = now.open && now.step >= 2 ? 1 : 0;
    if (now.still) own.busy = { at: working, speed: 0 };
    else moving = glide(own.busy, working, 4.2, dt) || moving;

    // The camera: from a view of the whole cabinet to a place where a customer would stand
    const near = own.near.at;
    const view = ({ tall: high, wide }: { tall: number; wide: number }) => Math.max(high, wide / aspect);
    const head = mix(view(NEAR), view(BUSY), own.busy.at);
    const tall = mix(view(FAR), head, near) * UNIT;
    const middle = mix(FAR.middle, TOP - head / 2, near) * UNIT;
    const reach = tall / 2 / Math.tan((FOV / 2) * RAD);
    camera.position.set(0, middle + mix(FAR.lift, NEAR.lift, near) * reach, reach);
    camera.lookAt(0, middle, 0);

    // Something happened: a few seconds of life, then the lights hold still
    const event = hand.held || now.touch.id !== own.touch || now.step !== own.step || now.come < 1;
    if (now.touch.id !== own.touch) own.ripple = 0;
    own.touch = now.touch.id;
    own.step = now.step;
    own.awake = event ? AWAKE : Math.max(0, own.awake - dt);
    const alive = now.still ? 0 : smooth(Math.min(1, own.awake / 1.6));
    if (alive > 0) {
      own.time += dt;
      moving = true;
    }
    const sway = Math.sin(own.time * 0.8) * 0.035 * alive * (1 - near * 0.6) * (hand.held ? 0 : 1);
    const come = now.still ? 1 : land(span(now.come, 0, 0.92));
    turn.current!.rotation.y = mix(-50 * RAD, -12 * RAD, come) * (1 - near) + hand.angle + sway;

    if (made) {
      const { terminal, parts } = made;
      if (now.still) own.page = { at: Number(now.open), speed: 0 };
      else moving = glide(own.page, Number(now.open), 13, dt) || moving;
      own.spot = follow(own.spot, now.spot ? 1 : 0, 18, dt);
      if (Math.abs(own.spot - (now.spot ? 1 : 0)) > 0.004) moving = true;
      own.ripple = Math.min(1, own.ripple + dt * 2.4);
      if (own.ripple < 1) moving = true;
      terminal.show({ page: own.page.at, spot: now.spot, marked: own.spot, touch: now.touch, ripple: now.still ? 1 : own.ripple, glare: 0.1 - turn.current!.rotation.y * 0.55 });

      // Its lights: calm while it waits, busy when it is their turn
      const pays = now.open && now.step === 2;
      const prints = now.open && now.step >= 3;
      const beat = (speed: number, phase = 0) => 0.5 + 0.5 * Math.sin(own.time * speed + phase);
      parts.lamp("BillGlow", 0.75 + (pays ? 1.4 * beat(7) : 0.35 * beat(2.2) * alive));
      parts.lamp("ShelfGlow", 0.85 + 0.25 * beat(1.4) * alive);
      parts.lamp("CardGlow", 0.7 + (pays ? 1.2 * beat(7, 1.4) : 0));
      parts.lamp("ReceiptGlow", 0.7 + (prints && own.paper < 1 ? 1.5 * beat(11) : 0));
      for (const i of [0, 1, 2]) {
        const wave = Math.max(0, Math.sin(own.time * (pays ? 5.4 : 2.6) - i * 0.85)) ** 2;
        parts.lamp(`Nfc${i + 1}`, mix(0.72, 0.28 + 1.25 * wave, alive));
      }
      const goal = prints ? 1 : 0;
      const was = own.paper;
      own.paper = now.still ? goal : goal ? Math.min(1, own.paper + dt / 1.5) : Math.max(0, own.paper - dt * 6);
      if (own.paper !== was) moving = true;
      // It comes in short jerks, the way a small printer feeds.
      const lines = own.paper * 14;
      parts.feed(own.paper >= 1 ? 1 : (Math.floor(lines) + smooth(span(lines % 1, 0.25, 0.8))) / 14);
    }
    if (moving) invalidate();
  });

  return (
    <group>
      <group ref={turn}>
        <Shadow width={1.62} depth={1.34} strength={0.87} />
        <Shadow width={2.45} depth={2.1} strength={0.28} />
        {made && <primitive object={made.model} />}
      </group>
      <Floor />
    </group>
  );
}

/** A satin floor: what stands on it lies in it once more, faint and out of focus. One gradient, no second drawing. */
function Floor() {
  const map = useMemo(
    () =>
      drawn(256, 256, (pen, w, h) => {
        const down = pen.createLinearGradient(0, 0, 0, h);
        // It begins softly too, or its upper edge would draw a line across the floor.
        down.addColorStop(0, "rgb(33 39 86 / 0)");
        down.addColorStop(0.16, "rgb(33 39 86 / 0.2)");
        down.addColorStop(0.42, "rgb(33 39 86 / 0.09)");
        down.addColorStop(1, "rgb(33 39 86 / 0)");
        pen.fillStyle = down;
        pen.fillRect(0, 0, w, h);
        pen.globalCompositeOperation = "destination-in";
        const across = pen.createLinearGradient(0, 0, w, 0);
        across.addColorStop(0, "rgb(0 0 0 / 0)");
        across.addColorStop(0.24, "rgb(0 0 0 / 0.35)");
        across.addColorStop(0.42, "#000");
        across.addColorStop(0.58, "#000");
        across.addColorStop(0.76, "rgb(0 0 0 / 0.35)");
        across.addColorStop(1, "rgb(0 0 0 / 0)");
        pen.fillStyle = across;
        pen.fillRect(0, 0, w, h);
      }),
    [],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, -0.25, 0.42]} scale={[1.7, 0.66, 1]} renderOrder={-1}>
      <planeGeometry />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

const CAMERA = { position: [0, HEIGHT / 2, 9] as [number, number, number], fov: FOV };

export default function KioskScene({ wake, running, onLost, ...terminal }: Props & { wake: Wake; running: boolean; onLost: () => void }) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[-3, 6, 5]} intensity={1.35} />
      <directionalLight position={[4, 3, -3]} intensity={1.8} color="#dce8ff" />
      <Terminal3D {...terminal} />
    </Stage>
  );
}

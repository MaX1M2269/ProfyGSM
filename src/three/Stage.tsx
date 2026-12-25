"use client";

import { createRoot, extend, type RootState, useFrame, useThree } from "@react-three/fiber";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PlaneGeometry,
  PointLight,
} from "three";
import { LEVELS, pixelRatio } from "./budget";
import styles from "./Stage.module.css";
import { createStudio } from "./studio";
import type { Wake } from "./wake";

// Only what the scenes write as JSX, so the rest of three can be left out of the bundle.
extend({ DirectionalLight, PointLight, Group, Mesh, MeshBasicMaterial, PlaneGeometry });

const SLOW = 1 / 42;

/** Watches the pace of real motion and lowers the resolution before anyone notices. */
function Pace() {
  const setDpr = useThree((state) => state.setDpr);
  const { width, height } = useThree((state) => state.size);
  const run = useRef({ frames: 0, time: 0, level: 0 });
  useFrame((_, delta) => {
    const now = run.current;
    // A long gap means drawing had stopped, not that it was slow.
    if (delta > 0.12) {
      now.frames = now.time = 0;
      return;
    }
    now.frames++;
    now.time += delta;
    if (now.frames < 40) return;
    if (now.time / now.frames > SLOW && now.level < LEVELS - 1) {
      now.level++;
      setDpr(pixelRatio(width, height, now.level));
    }
    now.frames = now.time = 0;
  });
  // On a phone or tablet the budget depends on the size, which turning the device changes.
  useEffect(() => setDpr(pixelRatio(width, height, run.current.level)), [height, setDpr, width]);
  return null;
}

/**
 * Asks for a frame after every update from the page. On demand, a canvas only sees
 * changes to its own objects: a new step that is read inside useFrame would
 * otherwise wait, unseen, until something else moved.
 */
function Fresh() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => invalidate());
  return null;
}

type Props = {
  children: ReactNode;
  /** False stops drawing completely: off screen, or in a hidden tab. */
  running: boolean;
  camera: { position: [number, number, number]; fov: number };
  /** Asks for a frame after a change React does not see. */
  wake?: Wake;
  /** Called if the browser takes the canvas away, so the parent can start a new one. */
  onLost?: () => void;
};

/**
 * One canvas. It draws only when something asks for a frame, stops when it is
 * not running, and hands its GPU memory back when it unmounts.
 */
export function Stage({ children, running, camera, wake, onLost }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const root = useRef<ReturnType<typeof createRoot<HTMLCanvasElement>> | null>(null);
  const state = useRef<RootState | null>(null);
  const [ready, setReady] = useState(false);
  const lost = useRef(onLost);
  const view = useRef(camera);

  useEffect(() => {
    lost.current = onLost;
  });

  useEffect(() => {
    const element = box.current!;
    // A new element each time: a canvas cannot get its context back once it was released.
    const canvas = document.createElement("canvas");
    element.append(canvas);
    let open = true;
    let studio: ReturnType<typeof createStudio> | null = null;
    const current = createRoot(canvas);
    root.current = current;

    void current.configure({
      gl: { antialias: true, alpha: true, stencil: false },
      frameloop: "never",
      dpr: pixelRatio(element.clientWidth, element.clientHeight, 0),
      size: { width: element.clientWidth, height: element.clientHeight, top: 0, left: 0 },
      camera: { ...view.current, near: 0.1, far: 60 },
      onCreated: (created) => {
        const { gl, scene } = created;
        gl.toneMapping = NeutralToneMapping;
        studio = createStudio(gl);
        scene.environment = studio.texture;
        state.current = created;
        // Shaders compile before the first frame, so it does not hold up scrolling.
        gl.compileAsync(scene, created.camera).finally(() => open && setReady(true));
      },
    });

    const resize = new ResizeObserver(() => {
      if (!element.clientWidth) return;
      state.current?.setSize(element.clientWidth, element.clientHeight);
      state.current?.invalidate();
    });
    resize.observe(element);
    const onLoss = (event: Event) => {
      event.preventDefault();
      if (open) lost.current?.();
    };
    canvas.addEventListener("webglcontextlost", onLoss);

    return () => {
      open = false;
      resize.disconnect();
      studio?.dispose();
      state.current = root.current = null;
      setReady(false);
      current.unmount();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    root.current?.render(
      <>
        <Pace />
        {children}
        <Fresh />
      </>,
    );
  });

  useEffect(() => {
    if (!ready) return;
    const apply = () => {
      const current = state.current;
      if (!current) return;
      const on = running && !document.hidden;
      current.setFrameloop(on ? "demand" : "never");
      if (on) current.invalidate();
    };
    apply();
    document.addEventListener("visibilitychange", apply);
    const forget = wake?.listen(() => state.current?.invalidate());
    return () => {
      document.removeEventListener("visibilitychange", apply);
      forget?.();
    };
  }, [ready, running, wake]);

  return <div ref={box} className={styles.stage} data-ready={ready} aria-hidden="true" />;
}

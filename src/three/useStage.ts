"use client";

import { type RefObject, useCallback, useRef, useState, useSyncExternalStore } from "react";
import { usePresence } from "./usePresence";

let answer: boolean | null = null;
/** Asked once, and the test canvas is released right away. */
function hasWebGL() {
  if (answer === null) {
    const gl = document.createElement("canvas").getContext("webgl2");
    answer = Boolean(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return answer;
}
const never = () => () => {};

/** A browser that takes the canvas away this often within a minute is out of memory: from then on the page does without. */
const LOSSES = 3;
const LATELY = 60_000;

/** Everything a section needs to show a canvas: when to mount it, when to draw, when to start over. */
export function useStage(ref: RefObject<Element | null>, patient = false) {
  const { mounted, running } = usePresence(ref, patient);
  const able = useSyncExternalStore(never, hasWebGL, () => true);
  const [life, setLife] = useState(0);
  const [spent, setSpent] = useState(false);
  const losses = useRef<number[]>([]);
  const onLost = useCallback(() => {
    const now = performance.now();
    losses.current = [...losses.current.filter((then) => now - then < LATELY), now];
    if (losses.current.length >= LOSSES) setSpent(true);
    else setLife((value) => value + 1);
  }, []);
  const supported = able && !spent;
  return { show: mounted && supported, supported, running, life, onLost };
}

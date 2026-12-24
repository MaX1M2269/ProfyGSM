"use client";

import { type RefObject, useCallback, useState, useSyncExternalStore } from "react";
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

/** Everything a section needs to show a canvas: when to mount it, when to draw, when to start over. */
export function useStage(ref: RefObject<Element | null>, patient = false) {
  const { mounted, running } = usePresence(ref, patient);
  const supported = useSyncExternalStore(never, hasWebGL, () => true);
  const [life, setLife] = useState(0);
  const onLost = useCallback(() => setLife((value) => value + 1), []);
  return { show: mounted && supported, supported, running, life, onLost };
}

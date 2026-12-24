"use client";

import { useEffect, useMemo } from "react";
import { drawn } from "./paint";

/** A soft contact shadow: one gradient on the floor, no shadow maps. */
export function Shadow({ width, depth, strength = 0.42 }: { width: number; depth: number; strength?: number }) {
  const map = useMemo(
    () =>
      drawn(128, 128, (pen, w, h) => {
        const fade = pen.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        fade.addColorStop(0, "rgb(23 27 64 / 1)");
        fade.addColorStop(0.35, "rgb(23 27 64 / 0.55)");
        fade.addColorStop(0.7, "rgb(23 27 64 / 0.13)");
        fade.addColorStop(1, "rgb(23 27 64 / 0)");
        pen.fillStyle = fade;
        pen.fillRect(0, 0, w, h);
      }),
    [],
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh name="shadow" rotation-x={-Math.PI / 2} position-y={0.004} scale={[width, depth, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={map} transparent opacity={strength} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

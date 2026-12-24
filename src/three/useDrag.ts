"use client";

import { type KeyboardEvent, type PointerEvent, type RefObject, useRef } from "react";
import { capture, readIntent } from "@/lib/intent";
import { follow } from "@/lib/spring";
import type { Wake } from "./wake";

export type Spin = {
  /** Radians added by hand to the resting angle. */
  angle: number;
  /** Radians per second, once let go. */
  speed: number;
  held: boolean;
};

const FRICTION = 3.2;

/** Advances a spin by one frame. Returns true while it is still moving. */
export function coast(spin: Spin, dt: number) {
  if (spin.held) return true;
  if (Math.abs(spin.speed) < 0.01) {
    spin.speed = 0;
    return false;
  }
  spin.angle += spin.speed * dt;
  spin.speed *= Math.exp(-FRICTION * dt);
  return true;
}

/** Eases it round to `angle`, once the hand has let go. */
export function steer(spin: Spin, angle: number, speed: number, dt: number) {
  spin.speed = 0;
  spin.angle = follow(spin.angle, angle, speed, dt);
}

/** Back to the resting angle, at once. */
export function rest(spin: Spin) {
  spin.angle = 0;
  spin.speed = 0;
}

/**
 * Turn by dragging left and right, by mouse, pen or finger, with a little momentum, or with the
 * arrow keys. Vertical swipes stay with the page (`touch-action: pan-y`): a finger turns nothing,
 * and captures nothing, until it is clearly going sideways. If the browser takes the finger back
 * for a scroll, the device stops where it is. `onTurn` runs whenever a hand takes hold of it.
 */
export function useDrag(wake: Wake, onTurn?: () => void): [RefObject<Spin>, object] {
  const spin = useRef<Spin>({ angle: 0, speed: 0, held: false });
  const last = useRef({ x: 0, time: 0 });
  /** A finger that is down but has not said yet what it wants. */
  const asking = useRef<{ id: number; x: number; y: number } | null>(null);

  const take = (event: PointerEvent<HTMLElement>) => {
    capture(event.currentTarget, event.pointerId);
    last.current = { x: event.clientX, time: performance.now() };
    spin.current.speed = 0;
    spin.current.held = true;
    onTurn?.();
  };

  return [
    spin,
    {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button || !event.isPrimary) return;
        if (event.pointerType === "mouse") take(event);
        else asking.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const start = asking.current;
        if (start?.id === event.pointerId) {
          const intent = readIntent(event.clientX - start.x, event.clientY - start.y);
          if (intent === "wait") return;
          asking.current = null;
          if (intent === "drag") take(event);
          return;
        }
        if (!spin.current.held || !event.isPrimary) return;
        const now = performance.now();
        const turn = (event.clientX - last.current.x) * 0.0085;
        const dt = Math.max(0.008, (now - last.current.time) / 1000);
        spin.current.angle += turn;
        spin.current.speed = Math.max(-9, Math.min(9, spin.current.speed * 0.6 + (turn / dt) * 0.4));
        last.current = { x: event.clientX, time: now };
        wake.ask();
      },
      onPointerUp: () => {
        // A tap catches a device that is still turning.
        if (asking.current) spin.current.speed = 0;
        asking.current = null;
        if (!spin.current.held) return;
        // A pause before letting go means "leave it here".
        if (performance.now() - last.current.time > 90) spin.current.speed = 0;
        spin.current.held = false;
        wake.ask();
      },
      onPointerCancel: () => {
        asking.current = null;
        if (!spin.current.held) return;
        spin.current.speed = 0;
        spin.current.held = false;
        wake.ask();
      },
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!side || event.target !== event.currentTarget) return;
        event.preventDefault();
        spin.current.speed = side * 2.6;
        wake.ask();
      },
    },
  ];
}

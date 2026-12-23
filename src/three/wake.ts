"use client";

import { useState } from "react";

/** Lets a section ask its canvas for a frame without knowing whether the canvas exists yet. */
function createWake() {
  let listener: (() => void) | null = null;
  return {
    ask: () => listener?.(),
    listen(next: () => void) {
      listener = next;
      return () => {
        if (listener === next) listener = null;
      };
    },
  };
}

export type Wake = ReturnType<typeof createWake>;

export const useWake = () => useState(createWake)[0];

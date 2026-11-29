"use client";

import { useEffect, type RefObject } from "react";

// Closes a dropdown when the user clicks outside it or presses Escape.
// Escape also puts keyboard focus back on the button that opened it, so
// keyboard and screen reader users aren't left with focus on nothing.
export function useDismiss(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) close();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        close();
        ref.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, open, close]);
}

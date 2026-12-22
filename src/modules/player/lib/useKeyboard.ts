import { useEffect, useRef } from "react";

const GAME_KEYS = new Set(["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);

/**
 * Tracks which keys are held (by `event.code`, so WASD works on any keyboard
 * layout position). Returns a ref so reading it in `useFrame` causes no re-renders.
 */
export function useKeyboard(enabled: boolean) {
  const pressed = useRef(new Set<string>());

  useEffect(() => {
    const keys = pressed.current;
    if (!enabled) {
      keys.clear();
      return;
    }
    const down = (e: KeyboardEvent) => {
      keys.add(e.code);
      if (GAME_KEYS.has(e.code)) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      keys.clear();
    };
  }, [enabled]);

  return pressed;
}

export const isHeld = (keys: Set<string>, ...codes: string[]) => codes.some((c) => keys.has(c));

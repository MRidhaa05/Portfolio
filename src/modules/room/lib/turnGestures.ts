import { beginTurn, lean, turnHead } from "../model/chessLook";

/**
 * Drag to turn your head, wheel or pinch to lean in. `free` says whether a drag may turn
 * the view right now (not while a piece is being dragged). Returns a function that stops it.
 */
export function listenForTurns(dom: HTMLElement | SVGElement, free: () => boolean) {
  const fingers = new Map<number, { x: number; y: number }>();
  const apart = () => {
    const [a, b] = [...fingers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const down = (e: PointerEvent) => {
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 1) beginTurn();
  };
  const move = (e: PointerEvent) => {
    if (document.pointerLockElement === dom) return turnHead(-e.movementX, -e.movementY);
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const before = fingers.size === 2 ? apart() : 0;
    const [dx, dy] = [e.clientX - last.x, e.clientY - last.y];
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!free()) return;
    if (fingers.size === 2) lean((apart() - before) * 0.006);
    else if (fingers.size === 1) turnHead(dx, dy);
  };
  const up = (e: PointerEvent) => void fingers.delete(e.pointerId);
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    lean(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016) * (e.ctrlKey ? 5 : 1));
  };
  const target = dom as HTMLElement;
  // Otherwise a phone's browser takes the drag for scrolling and we never see it.
  const touchAction = target.style.touchAction;
  target.style.touchAction = "none";
  target.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  target.addEventListener("wheel", wheel, { passive: false });
  return () => {
    target.style.touchAction = touchAction;
    target.removeEventListener("pointerdown", down);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    target.removeEventListener("wheel", wheel);
  };
}

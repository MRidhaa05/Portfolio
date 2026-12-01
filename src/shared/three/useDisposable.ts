import { useEffect, useState } from "react";

/**
 * Creates a GPU resource (texture, geometry, material…) once per component
 * and disposes it when the component unmounts, so nothing leaks when you
 * navigate between pages.
 *
 * Three.js re-uploads disposed resources automatically if they are used
 * again, which keeps this safe under React Strict Mode's double effects.
 */
export function useDisposable<T extends { dispose: () => void }>(factory: () => T): T {
  const [value] = useState(factory);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

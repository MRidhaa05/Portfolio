import { useEffect, useState } from "react";
import * as THREE from "three";

/**
 * A design's picture. While another one loads the last one stays, so the mat never blinks,
 * and only the picture that shows is kept on the graphics card. Null until the first is there.
 */
export function useMatTexture(url: string): THREE.Texture | null {
  const [shown, setShown] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    let wanted = true;
    new THREE.TextureLoader().load(url, (texture) => {
      if (!wanted) return texture.dispose();
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
      setShown(texture);
    });
    return () => {
      wanted = false;
    };
  }, [url]);
  useEffect(() => () => shown?.dispose(), [shown]);
  return shown;
}

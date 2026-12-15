import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Put on a group whose transform animates (a spinning fan, a swinging door) so
 * `mergeStatic` leaves it and everything under it alone: `userData={DYNAMIC}`.
 */
export const DYNAMIC = { dynamic: true } as const;

type AnyMesh = THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean };

/**
 * Identical-looking materials get the same key, even when they're separate objects
 * (JSX like <meshStandardMaterial color="#111" /> makes a new one for every mesh).
 */
function materialKey(material: THREE.Material) {
  return Object.entries(material)
    .filter(([k]) => k !== "uuid" && k !== "name" && k !== "id" && k !== "version" && k !== "userData" && k !== "_listeners")
    .map(([k, v]) => {
      if (v && (v as THREE.Color).isColor) return k + (v as THREE.Color).getHexString();
      if (v && (v as THREE.Texture).isTexture) return k + (v as THREE.Texture).uuid;
      if (v !== null && typeof v === "object") return k;
      return k + String(v);
    })
    .join(";");
}

/**
 * Fewer draw calls: every visible, non-animated mesh under `root` with the same-looking
 * material (and the same shadow settings) is baked into one mesh. Each draw call costs the CPU
 * far more than its triangles, so a 400-part PC drops to a few dozen calls.
 * The originals stay in place but hidden, so clicks and hovers (raycasts ignore
 * visibility) keep working on them; the merged copies never take raycasts.
 * Returns an undo function.
 */
export function mergeStatic(root: THREE.Object3D): () => void {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const buckets = new Map<string, AnyMesh[]>();

  const visit = (object: THREE.Object3D) => {
    if (!object.visible || object.userData.dynamic || object.userData.merged) return;
    const mesh = object as AnyMesh;
    if (mesh.isMesh && !mesh.isInstancedMesh && !mesh.isSkinnedMesh && !Array.isArray(mesh.material) && !mesh.morphTargetInfluences) {
      const g = mesh.geometry;
      const attributes = Object.entries(g.attributes)
        .map(([name, a]) => `${name}${a.itemSize}`)
        .sort()
        .join(",");
      const key = [materialKey(mesh.material as THREE.Material), attributes, mesh.castShadow, mesh.receiveShadow, mesh.renderOrder].join("|");
      const bucket = buckets.get(key);
      if (bucket) bucket.push(mesh);
      else buckets.set(key, [mesh]);
    }
    for (const child of object.children) visit(child);
  };
  for (const child of root.children) visit(child);

  const added: THREE.Mesh[] = [];
  const hidden: THREE.Mesh[] = [];
  const matrix = new THREE.Matrix4();
  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;
    const mixed = new Set(meshes.map((m) => !!m.geometry.index)).size > 1;
    const parts = meshes.map((mesh) => {
      // Indexed and non-indexed parts can only be merged once all are non-indexed.
      const g = mixed && mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      // Interleaved or quantized (integer) attributes become plain floats so all parts match.
      for (const name of Object.keys(g.attributes)) {
        const a = g.attributes[name];
        if ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute || !((a as THREE.BufferAttribute).array instanceof Float32Array)) g.setAttribute(name, new THREE.BufferAttribute(Float32Array.from({ length: a.count * a.itemSize }, (_, i) => a.getComponent(Math.floor(i / a.itemSize), i % a.itemSize)), a.itemSize));
      }
      return g.applyMatrix4(matrix.multiplyMatrices(toRoot, mesh.matrixWorld));
    });
    const merged = mergeGeometries(parts, false);
    parts.forEach((g) => g.dispose());
    if (!merged) continue;
    const first = meshes[0];
    const out = new THREE.Mesh(merged, first.material);
    out.name = "merged";
    out.userData.merged = true;
    out.castShadow = first.castShadow;
    out.receiveShadow = first.receiveShadow;
    out.renderOrder = first.renderOrder;
    out.raycast = () => {};
    root.add(out);
    added.push(out);
    for (const mesh of meshes) {
      mesh.visible = false;
      hidden.push(mesh);
    }
  }

  return () => {
    for (const mesh of added) {
      root.remove(mesh);
      mesh.geometry.dispose();
    }
    for (const mesh of hidden) mesh.visible = true;
  };
}

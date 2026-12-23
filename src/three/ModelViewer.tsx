"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Box3, DoubleSide, Float32BufferAttribute, Group, type Material, Mesh, type Object3D, type Plane, type Texture, Vector3 } from "three";
import { loadGlb } from "./loadGlb";
import { type ModelEntry, models, type ModelSlot } from "./models";
import { createPaint, display, release } from "./paint";
import { builders } from "./procedural";

/** Same treatment for both kinds: centred, standing on Y = 0, sized by the manifest. */
function fit(object: Object3D, { fit: side, size }: ModelEntry) {
  const box = new Box3().setFromObject(object);
  const extent = box.getSize(new Vector3());
  const middle = box.getCenter(new Vector3());
  const scale = size / (side === "height" ? extent.y : extent.x);
  object.position.sub(new Vector3(middle.x, box.min.y, middle.z));
  const group = new Group();
  group.scale.setScalar(scale);
  group.add(object);
  group.userData.footprint = [extent.x * scale, extent.z * scale];
  group.updateMatrixWorld(true);
  return group;
}

const meshes = (object: Object3D) => {
  const list: Mesh[] = [];
  object.traverse((child) => {
    if (child instanceof Mesh) list.push(child);
  });
  return list;
};

/**
 * Optimisers drop texture coordinates from meshes that carry no picture, which a
 * display in an export often is. Lays new ones across its front, left to right and
 * top to bottom, so the site can still draw on it.
 */
function coverFront(mesh: Mesh) {
  const { position, uv } = mesh.geometry.attributes;
  if (uv || !position) return;
  const points = Array.from({ length: position.count }, (_, i) =>
    new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
  );
  const { min, max } = new Box3().setFromPoints(points);
  const flat = points.flatMap(({ x, y }) => [(x - min.x) / (max.x - min.x || 1), (max.y - y) / (max.y - min.y || 1)]);
  mesh.geometry.setAttribute("uv", new Float32BufferAttribute(flat, 2));
}

/** glTF counts texture rows from the top. */
function upsideDown(texture: Texture) {
  const copy = texture.clone();
  copy.flipY = false;
  return copy;
}

const isScreen = (mesh: Mesh) =>
  /^screen$/i.test(mesh.name) || (!Array.isArray(mesh.material) && /^screen$/i.test(mesh.material.name));

type Props = {
  slot: ModelSlot;
  /** Drawn on the model's display instead of its own picture. */
  screen?: Texture;
  /** Hides everything on the far side of these planes. Cut walls are drawn on both sides. */
  clip?: Plane[];
  onReady?: (model: Group) => void;
};

/** Shows a slot's .glb when the manifest names one, otherwise its generated model. */
export function ModelViewer({ slot, screen, clip, onReady }: Props) {
  const entry = models[slot];
  const invalidate = useThree((state) => state.invalidate);
  const [loaded, setLoaded] = useState<Object3D | "failed" | null>(null);

  useEffect(() => {
    if (!entry.glb) return;
    let current = true;
    loadGlb(entry.glb).then(
      (object) => current && setLoaded(object),
      (error: unknown) => {
        console.error(`[models] ${entry.glb} could not be used, so the generated ${slot} is shown.`, error);
        if (current) setLoaded("failed");
      },
    );
    return () => {
      current = false;
    };
  }, [entry.glb, slot]);

  const generated = !entry.glb || loaded === "failed";
  const model = useMemo(() => {
    if (generated) return fit(builders[slot](createPaint()), entry);
    return loaded && fit(loaded, entry);
  }, [entry, generated, loaded, slot]);

  useLayoutEffect(() => {
    if (!model) return;
    const own: Material[] = [];
    for (const mesh of meshes(model)) {
      if (screen && isScreen(mesh)) {
        if (!generated) coverFront(mesh);
        const lit = display(generated ? screen : upsideDown(screen));
        own.push(lit);
        mesh.material = lit;
      }
      if (clip) {
        const cut = (material: Material) => {
          const copy = material.clone();
          copy.clippingPlanes = clip;
          copy.side = DoubleSide;
          own.push(copy);
          return copy;
        };
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(cut) : cut(mesh.material);
      }
    }
    onReady?.(model);
    invalidate();
    return () => own.forEach((material) => material.dispose());
  }, [clip, generated, invalidate, model, onReady, screen]);

  useEffect(
    () => () => {
      if (!model) return;
      for (const mesh of meshes(model)) {
        mesh.geometry.dispose();
        release(mesh.material);
      }
    },
    [model],
  );

  return model && <primitive object={model} />;
}

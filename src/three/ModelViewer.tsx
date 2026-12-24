"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Box3, Float32BufferAttribute, Group, type Material, Mesh, type Object3D, Texture, Vector3, type WebGLRenderer } from "three";
import { isLean } from "./budget";
import { loadGlb } from "./loadGlb";
import { type ModelEntry, models, type ShownSlot } from "./models";
import { createPaint, display, release } from "./paint";
import { builders } from "./procedural";
import { refine } from "./refine";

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

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/**
 * Hands a model's pictures to the graphics chip one per frame. Left to the first drawing, they
 * would all go at once and a phone would drop frames in the middle of a scroll.
 */
async function upload(object: Object3D, gl: WebGLRenderer, wanted: () => boolean) {
  const pictures = new Set<Texture>();
  for (const mesh of meshes(object)) {
    for (const material of [mesh.material].flat()) {
      for (const value of Object.values(material)) if (value instanceof Texture) pictures.add(value);
    }
  }
  for (const picture of pictures) {
    await nextFrame();
    if (!wanted()) return;
    gl.initTexture(picture);
  }
}

const isScreen = (mesh: Mesh) =>
  /^screen$/i.test(mesh.name) || (!Array.isArray(mesh.material) && /^screen$/i.test(mesh.material.name));

type Props = {
  slot: ShownSlot;
  /** Drawn on the model's display instead of its own picture. */
  screen?: Texture;
  /** The hero needs it at a moment's notice: its pictures go to the graphics chip ahead of time everywhere. */
  eager?: boolean;
  /** The model is in the scene and its shaders are compiled. */
  onReady?: (model: Group) => void;
};

/** Shows a slot's .glb when the manifest names one, otherwise its generated model. */
export function ModelViewer({ slot, screen, eager = false, onReady }: Props) {
  const entry = models[slot];
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);
  const [loaded, setLoaded] = useState<Object3D | "failed" | null>(null);

  useEffect(() => {
    if (!entry.glb) return;
    let current = true;
    loadGlb(entry.glb).then(
      async (object) => {
        if (!current) return;
        refine(slot, object);
        // Compile before it joins the scene. Otherwise its first frame would hold up the scroll.
        const { gl, scene, camera } = get();
        await gl.compileAsync(object, camera, scene).catch(() => {});
        if (eager || isLean()) await upload(object, gl, () => current);
        if (current) setLoaded(object);
      },
      (error: unknown) => {
        console.error(`[models] ${entry.glb} could not be used, so the generated ${slot} is shown.`, error);
        if (current) setLoaded("failed");
      },
    );
    return () => {
      current = false;
    };
  }, [eager, entry.glb, get, slot]);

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
    }
    onReady?.(model);
    invalidate();
    return () => own.forEach((material) => material.dispose());
  }, [generated, invalidate, model, onReady, screen]);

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

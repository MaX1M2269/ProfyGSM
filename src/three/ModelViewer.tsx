"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Box3, Group, Mesh, type Object3D, Texture, Vector3, type WebGLRenderer } from "three";
import { loadGlb } from "./loadGlb";
import { phone } from "./models";
import { createPaint, release } from "./paint";
import { smartphone } from "./procedural/smartphone";

/** Same treatment for the file and its stand-in: centred, standing on Y = 0, as tall as the hero needs it. */
function fit(object: Object3D) {
  const box = new Box3().setFromObject(object);
  const middle = box.getCenter(new Vector3());
  object.position.sub(new Vector3(middle.x, box.min.y, middle.z));
  const group = new Group();
  group.scale.setScalar(phone.size / (box.max.y - box.min.y));
  group.add(object);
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

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/**
 * Hands a model's pictures to the graphics chip one per frame. Left to the first drawing, they
 * would all go at once and drop frames in the middle of a scroll.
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

/** The hero's phone: its .glb, or the generated one where that cannot be read. `onReady` once it is in the scene and compiled. */
export function ModelViewer({ onReady }: { onReady: (model: Group) => void }) {
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);
  const [loaded, setLoaded] = useState<Object3D | "failed" | null>(phone.glb ? null : "failed");

  useEffect(() => {
    if (!phone.glb) return;
    let current = true;
    loadGlb(phone.glb).then(
      async (object) => {
        if (!current) return;
        // Compile before it joins the scene. Otherwise its first frame would hold up the scroll.
        const { gl, scene, camera } = get();
        await gl.compileAsync(object, camera, scene).catch(() => {});
        await upload(object, gl, () => current);
        if (current) setLoaded(object);
      },
      (error: unknown) => {
        console.error(`[models] ${phone.glb} could not be used, so the generated phone is shown.`, error);
        if (current) setLoaded("failed");
      },
    );
    return () => {
      current = false;
    };
  }, [get]);

  const model = useMemo(() => loaded && fit(loaded === "failed" ? smartphone(createPaint()) : loaded), [loaded]);

  useLayoutEffect(() => {
    if (!model) return;
    onReady(model);
    invalidate();
  }, [invalidate, model, onReady]);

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

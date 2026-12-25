import { type Camera, Color, type Group, Mesh, MeshStandardMaterial, type Object3D, type Scene, type Texture, type WebGLRenderer } from "three";
import { smooth, span } from "@/lib/scrub";
import { createWardrobe, FOOT } from "./cases";
import { type PartName, PARTS } from "./layers";
import type { Pose } from "./pose";
import { fontsReady, phoneScreen } from "./screens";

const MM = 0.001;
/** How far out the rear glass waits, and how dark a layer gets while another one is spoken of. */
const [AWAY, DIM] = [84 * MM, 0.6];
/** The layer each part belongs to, in the order of Pose.focus. The frame and the rear glass belong to none. */
const LAYER: Partial<Record<PartName, number>> = {
  Glass: 0, Panel: 0,
  Rings: 1, Optic1: 1, Optic2: 1, Optic3: 1, Bodies: 1,
  Board: 2, Die: 2,
  Coil: 3, Cell: 3, Foot: 3,
};
const NONE = 4;

/** One moving part: numbers only, in a flat list, so that a frame has nothing to look up. */
type Moving = { node: Object3D; open: number; pull: [number, number, number, number] };
/** One surface of one layer: what it is by itself, and the object the chip reads. */
type Surface = { material: MeshStandardMaterial; colour: Color; glow: Color; shine: number };

export type HeroPhone = {
  step: (pose: Pose, dt: number) => boolean;
  knock: () => number;
  /** Hangs the case on the phone, once its file is here. */
  dress: (file: Object3D, gl: WebGLRenderer, camera: Camera, scene: Scene) => Promise<void>;
  dispose: () => void;
};

const nextFrame = () => new Promise((done) => requestAnimationFrame(done));

/**
 * Makes the phone play the hero's part: `phone` is what ModelViewer has fitted. Everything a frame needs is
 * looked up and copied here, once. After that `step` only writes numbers into objects that already exist.
 */
export async function createHeroPhone(phone: Group, gl: WebGLRenderer, scene: Scene): Promise<HeroPhone> {
  await fontsReady();
  const model = phone.children[0]!;
  const moving: Moving[] = [];
  const surfaces: Surface[][] = [[], [], [], [], []];
  const rear: MeshStandardMaterial[] = [];
  const made: MeshStandardMaterial[] = [];
  let screen: Texture | null = null;
  let back: Object3D | null = null;

  for (const name of Object.keys(PARTS) as PartName[]) {
    const node = model.getObjectByName(name);
    // The generated stand-in is one piece: it turns and wears its cases, and nothing in it comes apart.
    if (!node) continue;
    const { open, ecran, camere, placa, baterie } = PARTS[name];
    if (name === "Back") back = node;
    else moving.push({ node, open: open * MM, pull: [ecran * MM, camere * MM, placa * MM, baterie * MM] });
    const layer = LAYER[name] ?? NONE;
    // A surface that two layers share becomes two, or both would grow dark together.
    const own = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    node.traverse((child) => {
      if (!(child instanceof Mesh) || !(child.material instanceof MeshStandardMaterial)) return;
      let material = own.get(child.material);
      if (!material) {
        material = child.material.clone();
        own.set(child.material, material);
        made.push(material);
        // A light that belongs to the scene cannot be dimmed for one part of it. One of its own can.
        material.envMap = scene.environment;
        if (material.name === "Screen") {
          screen = phoneScreen();
          screen.flipY = false;
          material.emissiveMap = screen;
          material.emissive.set("#ffffff");
          // It is lit from within: the room lies on it only faintly.
          material.envMapIntensity = 0.35;
        }
        if (name === "Back") {
          material.transparent = true;
          rear.push(material);
        }
        surfaces[layer]!.push({ material, colour: material.color.clone(), glow: material.emissive.clone(), shine: material.envMapIntensity });
      }
      child.material = material;
    });
  }
  // The covers of the lenses and the display: seen last, through whatever stands behind them.
  model.getObjectByName("Glass")?.traverse((child) => {
    child.renderOrder = 1;
  });
  if (screen) {
    await nextFrame();
    gl.initTexture(screen);
  }

  const lit = [1, 1, 1, 1, 1];
  let wardrobe: ReturnType<typeof createWardrobe> | null = null;
  let gone = false;

  return {
    step(pose, dt) {
      const { open, focus } = pose;
      for (let i = 0; i < moving.length; i++) {
        const { node, open: far, pull } = moving[i]!;
        // The model's back looks along -Z.
        node.position.z = -open * (far + pull[0] * focus[0]! + pull[1] * focus[1]! + pull[2] * focus[2]! + pull[3] * focus[3]!);
      }
      const most = Math.min(1, focus[0]! + focus[1]! + focus[2]! + focus[3]!);
      for (let layer = 0; layer < 5; layer++) {
        const light = 1 - DIM * open * (most - (layer === NONE ? 0 : focus[layer]!)) * (layer === NONE ? 0.72 : 1);
        if (Math.abs(light - lit[layer]!) < 0.002 && (light !== 1 || lit[layer] === 1)) continue;
        lit[layer] = light;
        const own = surfaces[layer]!;
        for (let i = 0; i < own.length; i++) {
          const { material, colour, glow, shine } = own[i]!;
          material.color.copy(colour).multiplyScalar(light);
          material.emissive.copy(glow).multiplyScalar(light);
          material.envMapIntensity = shine * light;
        }
      }
      if (back) {
        back.visible = pose.back > 0.002;
        back.position.z = -AWAY * (1 - pose.back);
        const solid = smooth(span(pose.back, 0.05, 0.6));
        for (let i = 0; i < rear.length; i++) rear[i]!.opacity = solid;
      }
      return wardrobe?.step(pose.wear, pose.loose, pose.still, dt) ?? false;
    },
    knock: () => wardrobe?.knock() ?? 0,
    async dress(file, renderer, camera, stage) {
      const next = createWardrobe(file);
      // All four looks at once, on stand-ins, so the first change of case compiles nothing.
      const stands = next.samples();
      file.add(...stands);
      await renderer.compileAsync(file, camera, stage).catch(() => {});
      file.remove(...stands);
      for (const picture of next.pictures) {
        await nextFrame();
        if (gone) return;
        renderer.initTexture(picture);
      }
      if (gone) return;
      const holder = model.clone(false);
      holder.name = "Wardrobe";
      holder.scale.copy(model.scale);
      file.position.y = -FOOT;
      holder.add(file);
      phone.add(holder);
      wardrobe = next;
    },
    dispose() {
      gone = true;
      screen?.dispose();
      for (const material of made) material.dispose();
      wardrobe?.dispose();
    },
  };
}

import { type Material, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D, type Texture } from "three";
import { type CaseId, cases } from "@/content/hero";
import { smooth, span } from "@/lib/scrub";
import { release } from "./paint";

/** public/models/case.glb stands on the ground with its own rim, this far under the phone's: see scripts/models/case.py. */
export const FOOT = 0.0014794;
const MM = 0.001;
/** Half of the phone's width: the edge a case hinges on while it comes off. */
const HINGE = 36 * MM;

type Surface = { color: string; roughness: number; metalness?: number; grain: number; opacity?: number; woven?: boolean; lip: string; lipRoughness: number };

/** Tuned under studio.ts on the case itself. The logo in it is the same metal every time. */
const surfaces: Record<CaseId, Surface> = {
  // Lighter than black on a white page would be: on slate a case is seen by the light that runs along it.
  obsidian: { color: "#2b2d34", roughness: 0.5, grain: 0.24, lip: "#1a1b20", lipRoughness: 0.24 },
  navy: { color: "#171c39", roughness: 0.42, grain: 0.18, lip: "#12162d", lipRoughness: 0.26 },
  // The burgundy shows through. What lies under the logo does not: its dark groove is solid.
  smoke: { color: "#555a65", roughness: 0.23, grain: 0.1, opacity: 0.64, lip: "#3a3e47", lipRoughness: 0.22 },
  // Cloth all over but for a smooth seat round the logo
  carbon: { color: "#59606d", roughness: 0.32, metalness: 0.42, grain: 0.42, woven: true, lip: "#2e323a", lipRoughness: 0.24 },
};

const named = (object: Object3D, name: string) => object.getObjectByName(name);
function meshOf(object: Object3D, name: string) {
  const found = named(object, name);
  let mesh: Mesh | undefined;
  found?.traverse((child) => {
    if (child instanceof Mesh) mesh ??= child;
  });
  if (!mesh) throw new Error(`case.glb has no part named ${name}`);
  return mesh as Mesh<Mesh["geometry"], MeshStandardMaterial>;
}

/**
 * The phone's wardrobe. A case is never recoloured in view: it comes loose at one edge, leaves, and
 * the next one arrives from the other side and snaps on. `seat` is where it is on that way, 1 when
 * it sits on the phone. It runs on time, not on the scroll, so it is always crisp, and a new choice
 * in the middle of it simply turns it round.
 */
export function createWardrobe(root: Object3D) {
  const [shell, lip, seat] = [meshOf(root, "Shell"), meshOf(root, "Lip"), meshOf(root, "Seat")];
  const { normalMap: grain } = shell.material;
  if (grain) {
    grain.anisotropy = 8;
    grain.repeat.set(1.6, 1.6);
  }
  const { normalMap: weave, map: cloth } = seat.material;
  for (const picture of [weave, cloth]) {
    picture?.repeat.set(2.6, 2.6);
    if (picture) picture.anisotropy = 8;
  }
  const looks = Object.fromEntries(
    cases.map(({ id }) => {
      const { color, roughness, metalness = 0, grain: depth, woven, lip: rim, lipRoughness } = surfaces[id];
      const own = new MeshPhysicalMaterial({
        color, roughness, metalness,
        normalMap: woven ? weave : grain,
        map: woven ? cloth : null,
        clearcoat: id === "smoke" ? 0.85 : woven ? 0.44 : 0.15,
        clearcoatRoughness: id === "smoke" ? 0.16 : 0.33,
        transparent: true,
      });
      own.normalScale.set(depth, depth);
      return [id, { shell: own, lip: new MeshStandardMaterial({ color: rim, roughness: lipRoughness, transparent: true }) }];
    }),
  ) as Record<CaseId, { shell: MeshPhysicalMaterial; lip: MeshStandardMaterial }>;
  const spare: Material[] = [shell.material, lip.material];
  seat.material = new MeshStandardMaterial({ color: "#23262d", roughness: 0.42, transparent: true });

  // Drawn in this order, so a case that fades does not swallow its own logo.
  const layers: Mesh[] = [];
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    layers.push(child);
    child.renderOrder = child === shell ? 1 : child === lip ? 2 : child === seat ? 3 : /^Groove/.test(child.name) || /^Groove/.test(child.parent!.name) ? 4 : 5;
    for (const material of [child.material].flat()) material.transparent = true;
  });

  const pictures = new Set<Texture>();
  for (const layer of layers) {
    for (const material of [layer.material].flat() as MeshStandardMaterial[]) {
      for (const picture of [material.map, material.normalMap, material.roughnessMap]) if (picture) pictures.add(picture);
    }
  }

  const state = { seat: 0, side: -1, shown: -1, clicked: 0, speed: 0 };
  const wear = (index: number) => {
    state.shown = index;
    if (index < 0) return;
    const look = looks[cases[index]!.id];
    shell.material = look.shell;
    lip.material = look.lip;
    seat.visible = Boolean(surfaces[cases[index]!.id].woven);
  };

  /** Where a case is at `at`, for one that sits at 1 and is out of the way at 0. */
  const place = (at: number, side: number) => {
    // First the catch gives way, then the shell leaves.
    const loose = 1 - span(at, 0.74, 1);
    const gone = 1 - span(at, 0, 0.74);
    const angle = side * (0.085 * loose + 0.3 * gone ** 1.4);
    root.rotation.y = angle;
    // It hinges on the edge that lets go last.
    const pivot = -side * HINGE;
    const back = (1.1 * loose + 30 * gone ** 1.2) * MM;
    root.position.set(pivot - pivot * Math.cos(angle) + side * 74 * MM * gone ** 1.7, -FOOT, -back - Math.abs(pivot * Math.sin(angle)));
    const solid = 1 - smooth(span(gone, 0.42, 0.96));
    for (const layer of layers) {
      for (const material of [layer.material].flat()) {
        const full = material === shell.material ? (surfaces[cases[Math.max(0, state.shown)]!.id].opacity ?? 1) : 1;
        material.opacity = full * solid;
      }
    }
    for (const layer of layers) layer.visible = state.shown >= 0 && solid > 0.004 && (layer !== seat || Boolean(surfaces[cases[state.shown]!.id].woven));
  };
  wear(-1);
  place(0, -1);

  return {
    /** Everything it needs on the graphics chip, and one of each look to compile. */
    pictures,
    samples: () => Object.values(looks).map((look) => new Mesh(shell.geometry, look.shell)),
    /** Moves by `dt` seconds. True while there is something to see. */
    step(goal: number, loose: number, still: boolean, dt: number) {
      const before = state.seat;
      const rest = 1 - 0.2 * smooth(loose);
      if (still) {
        if (state.shown !== goal) wear(goal);
        state.seat = goal < 0 ? 0 : 1;
        state.clicked = state.speed = 0;
        place(state.seat, 1);
        return false;
      }
      if (state.shown !== goal) {
        // Off, faster and faster. One that was only just arriving goes back the way it came.
        if (state.seat === 1) state.side = 1;
        state.seat = state.shown < 0 ? 0 : Math.max(0, state.seat - dt * (3.6 + 5.2 * (1 - state.seat)));
        if (state.seat === 0) {
          wear(goal);
          state.side = -1;
        }
      } else if (goal >= 0) {
        if (state.seat < rest) {
          // On, pulled in like by a magnet
          state.seat = Math.min(rest, state.seat + dt * (2.3 + 4.6 * state.seat));
          if (state.seat === 1 && before < 0.8) state.speed = -1;
        } else {
          if (state.seat === 1 && rest < 1) state.side = 1;
          state.seat = Math.max(rest, state.seat - dt * 3);
        }
      }
      place(state.seat, state.side);
      // The phone takes the click: a small knock that dies away at once.
      // Keep spring integration stable when a frame takes 50 ms on a slower phone.
      const steps = Math.max(1, Math.ceil(dt * 120));
      const tick = dt / steps;
      for (let i = 0; i < steps; i++) {
        state.speed += (-950 * state.clicked - 30 * state.speed) * tick;
        state.clicked += state.speed * tick;
      }
      const ringing = Math.abs(state.clicked) > 0.0004 || Math.abs(state.speed) > 0.01;
      if (!ringing) state.clicked = state.speed = 0;
      // Not done until the right case sits where it should: with the shell just off, nothing has moved yet.
      return ringing || state.seat !== before || state.shown !== goal || (goal >= 0 && state.seat !== rest);
    },
    /** How much smaller the phone is for a moment as a case clicks on: at most 1.5 percent. */
    knock: () => state.clicked * 0.85,
    dispose() {
      for (const look of Object.values(looks)) for (const material of [look.shell, look.lip]) if (material !== shell.material && material !== lip.material) material.dispose();
      for (const material of spare) release(material);
    },
  };
}

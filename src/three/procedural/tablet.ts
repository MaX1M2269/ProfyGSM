import { CylinderGeometry } from "three";
import { face, Kit, slab } from "../kit";
import { display, type Paint } from "../paint";
import { rearCamera } from "../refine";
import { tabletScreen } from "../screens";

/** An 11-inch iPad Pro, with its Pencil on the long side. */
export function tablet(paint: Paint) {
  const [w, h, d, r] = [1.775, 2.495, 0.062, 0.13];
  const kit = new Kit();
  kit.add(slab(w, h, d, r, 0.012), paint.silver);
  kit.add(slab(w - 0.03, h - 0.03, 0.01, r - 0.014, 0.004), paint.glass, { at: [0, 0, d / 2] });
  kit.mesh("screen", face(w - 0.17, h - 0.17, 0.05), display(tabletScreen()), { at: [0, 0, d / 2 + 0.0062] });

  // Rear camera, the same one refine.ts gives a file that comes with a single lens
  const plateau = rearCamera();
  plateau.scale.setScalar(0.295);
  plateau.position.set(w / 2 - 0.2, h / 2 - 0.2, -d / 2);

  // Volume and power
  kit.add(slab(0.03, 0.17, 0.012, 0.014, 0.004), paint.silver, { at: [w / 2 - 0.22, h / 2 + 0.002, 0], turn: [Math.PI / 2, 0, Math.PI / 2] });

  // Pencil
  const pencil = w / 2 + 0.05;
  kit.add(new CylinderGeometry(0.046, 0.046, 1.5, 28), paint.white, { at: [pencil, 0.1, 0] });
  kit.add(new CylinderGeometry(0.046, 0.017, 0.16, 28), paint.white, { at: [pencil, -0.73, 0] });
  kit.add(new CylinderGeometry(0.0165, 0.006, 0.05, 20), paint.graphite, { at: [pencil, -0.835, 0] });
  const model = kit.build();
  model.add(plateau);
  return model;
}

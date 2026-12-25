import { BackSide, BoxGeometry, Color, Mesh, MeshBasicMaterial, PlaneGeometry, PMREMGenerator, Scene, type WebGLRenderer } from "three";

/**
 * A photo studio seen only in reflections: one large softbox above, a strip on
 * each side, a low fill in front. Rendered once into an environment map.
 */
export function createStudio(gl: WebGLRenderer) {
  const scene = new Scene();
  const room = new Mesh(new BoxGeometry(24, 14, 24), new MeshBasicMaterial({ color: new Color("#a3a5a8").multiplyScalar(0.66), side: BackSide }));
  scene.add(room);
  const light = (w: number, h: number, at: [number, number, number], color: string, strength: number) => {
    const panel = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: 2 }));
    panel.position.set(...at);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  light(11, 8, [0, 6.6, 1], "#ffffff", 5.5);
  light(2.4, 10, [-10, 1.5, 3], "#fffdf8", 9);
  light(1.6, 9, [10, 1, 1.5], "#e6f0ff", 7);
  light(9, 3, [0, -1, 11], "#ffffff", 1.1);
  light(5, 2, [3, 3, -11], "#ffffff", 4);
  // Narrow grazing lights pick up the case lip and the cabinet's rounded folds.
  light(0.75, 9.5, [-6, 1, 8.5], "#daeaff", 6.8);
  light(0.85, 7, [6.8, 1.8, -8], "#fff3de", 6.1);
  const generator = new PMREMGenerator(gl);
  const target = generator.fromScene(scene, 0.035);
  generator.dispose();
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    object.material.dispose();
  });
  return target;
}

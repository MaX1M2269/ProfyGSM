import type { Object3D } from "three";

/** Decoder files are copied here by `npm run sync-assets`, only if a model needs them. */
const DECODERS = "/decoders/";

/** Reads the extension list from the file's own JSON header. */
export function requiredExtensions(data: ArrayBuffer): string[] {
  const view = new DataView(data);
  if (view.byteLength < 20 || view.getUint32(0, true) !== 0x46546c67) throw new Error("not a binary glTF (.glb) file");
  const json = new TextDecoder().decode(new Uint8Array(data, 20, view.getUint32(12, true)));
  return (JSON.parse(json) as { extensionsRequired?: string[] }).extensionsRequired ?? [];
}

/**
 * Loads a .glb. The loader is downloaded only when a model uses it. Meshopt is
 * always ready; Draco and KTX2 are connected only when the file asks for them,
 * so an ordinary model never fetches their decoders.
 */
export async function loadGlb(url: string): Promise<Object3D> {
  const [response, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    fetch(url),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
  ]);
  if (!response.ok) throw new Error(`the server answered ${response.status}`);
  const data = await response.arrayBuffer();
  const needs = requiredExtensions(data);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const cleanup: (() => void)[] = [];

  if (needs.includes("KHR_draco_mesh_compression")) {
    const { DRACOLoader } = await import("three/examples/jsm/loaders/DRACOLoader.js");
    const draco = new DRACOLoader().setDecoderPath(`${DECODERS}draco/`);
    loader.setDRACOLoader(draco);
    cleanup.push(() => draco.dispose());
  }
  if (needs.includes("KHR_texture_basisu")) {
    const [{ KTX2Loader }, { WebGLRenderer }] = await Promise.all([
      import("three/examples/jsm/loaders/KTX2Loader.js"),
      import("three"),
    ]);
    // Only asks which compressed formats this GPU can read, then goes away.
    const probe = new WebGLRenderer();
    const ktx2 = new KTX2Loader().setTranscoderPath(`${DECODERS}basis/`).detectSupport(probe);
    probe.dispose();
    probe.forceContextLoss();
    loader.setKTX2Loader(ktx2);
    cleanup.push(() => ktx2.dispose());
  }

  try {
    return (await loader.parseAsync(data, url.slice(0, url.lastIndexOf("/") + 1))).scene;
  } finally {
    for (const done of cleanup) done();
  }
}

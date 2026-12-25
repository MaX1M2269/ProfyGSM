/**
 * Makes a .glb that Blender has written smaller, without a change that could be seen.
 *
 * Blender's exporter compresses, but leaves vertices and triangles in an order that compresses badly, and
 * writes texture places for parts that have no texture. Here every mesh is put in the order meshopt was made
 * for, directions are kept as two numbers instead of three, and what nothing reads is left out.
 */
import { MeshoptDecoder } from "meshoptimizer/decoder";
import { MeshoptEncoder } from "meshoptimizer/encoder";

const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const NAME = "EXT_meshopt_compression";
/** Bits kept of a place and of a texture coordinate: about a hundredth of a millimetre, and a quarter of a pixel. */
const BITS = { POSITION: 14, TEXCOORD_0: 13 };

export async function packGlb(file) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const long = file.readUInt32LE(12);
  const json = JSON.parse(file.toString("utf8", 20, 20 + long));
  const binary = file.subarray(28 + long);
  const { accessors, bufferViews, materials = [], meshes = [], images = [] } = json;

  const read = (index) => {
    const { bufferView, componentType, count, type } = accessors[index];
    const packed = bufferViews[bufferView].extensions?.[NAME];
    if (!packed) throw new Error("expected a file compressed by Blender");
    const bytes = new Uint8Array(packed.count * packed.byteStride);
    MeshoptDecoder.decodeGltfBuffer(bytes, packed.count, packed.byteStride, binary.subarray(packed.byteOffset ?? 0, (packed.byteOffset ?? 0) + packed.byteLength), packed.mode, packed.filter);
    const Kind = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[componentType];
    if (!Kind) throw new Error(`component type ${componentType} is not expected`);
    return new Kind(bytes.buffer, 0, count * WIDTH[type]);
  };

  const [parts, views, places] = [[], [], []];
  let at = 0;
  const append = (bytes) => {
    const from = at;
    parts.push(bytes, new Uint8Array(-bytes.length & 3));
    at += bytes.length + (-bytes.length & 3);
    return from;
  };
  /** Room that a reader without meshopt would need. Nothing is stored there. */
  let empty = 0;
  const store = (bytes, count, stride, mode, filter, accessor) => {
    const encoded = MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode);
    views.push({ buffer: 1, byteLength: count * stride, byteOffset: empty, ...(mode === "ATTRIBUTES" && { byteStride: stride }), extensions: { [NAME]: { buffer: 0, byteOffset: append(encoded), byteLength: encoded.length, byteStride: stride, count, mode, ...(filter && { filter }) } } });
    empty += Math.ceil((count * stride) / 4) * 4;
    places.push({ bufferView: views.length - 1, count, ...accessor });
    return places.length - 1;
  };
  /** A display has none either, but the page draws one on it. */
  const textured = (material) => /"(baseColor|normal|metallicRoughness|emissive|occlusion)Texture"|"name":"Screen"/.test(JSON.stringify(materials[material] ?? {}));

  for (const mesh of meshes) {
    for (const part of mesh.primitives) {
      if ((part.mode ?? 4) !== 4 || part.indices === undefined || part.targets) throw new Error("only plain triangles are expected");
      const indices = Uint32Array.from(read(part.indices));
      const [order, count] = MeshoptEncoder.reorderMesh(indices, true, true);
      const attributes = {};
      for (const [name, index] of Object.entries(part.attributes)) {
        if (name === "TEXCOORD_0" && !textured(part.material)) continue;
        if (!["POSITION", "NORMAL", "TEXCOORD_0"].includes(name)) throw new Error(`${name} is not expected`);
        const old = read(index);
        const wide = WIDTH[accessors[index].type];
        const values = new Float32Array(count * wide);
        order.forEach((to, from) => {
          if (to !== 0xffffffff) for (let k = 0; k < wide; k++) values[to * wide + k] = old[from * wide + k];
        });
        if (name === "NORMAL") {
          const four = new Float32Array(count * 4);
          for (let i = 0; i < count; i++) four.set(values.subarray(i * 3, i * 3 + 3), i * 4);
          attributes.NORMAL = store(MeshoptEncoder.encodeFilterOct(four, count, 8, 11), count, 8, "ATTRIBUTES", "OCTAHEDRAL", { componentType: 5122, normalized: true, type: "VEC3" });
          continue;
        }
        const { min, max } = accessors[index];
        const bytes = MeshoptEncoder.encodeFilterExp(values, count, wide * 4, BITS[name]);
        attributes[name] = store(bytes, count, wide * 4, "ATTRIBUTES", "EXPONENTIAL", { componentType: 5126, type: accessors[index].type, ...(name === "POSITION" && { min: min.map((v) => Number(v.toFixed(7))), max: max.map((v) => Number(v.toFixed(7))) }) });
      }
      const small = count < 65536;
      const list = small ? Uint16Array.from(indices) : indices;
      part.attributes = attributes;
      part.indices = store(new Uint8Array(list.buffer), list.length, small ? 2 : 4, "TRIANGLES", undefined, { componentType: small ? 5123 : 5125, type: "SCALAR" });
    }
  }
  for (const image of images) {
    const { byteOffset = 0, byteLength } = bufferViews[image.bufferView];
    const bytes = binary.subarray(byteOffset, byteOffset + byteLength);
    views.push({ buffer: 0, byteOffset: append(bytes), byteLength });
    image.bufferView = views.length - 1;
  }

  const needs = new Set([...(json.extensionsRequired ?? []), "KHR_mesh_quantization"]);
  const result = {
    ...json,
    extensionsUsed: [...new Set([...(json.extensionsUsed ?? []), ...needs])],
    extensionsRequired: [...needs],
    accessors: places,
    bufferViews: views,
    buffers: [{ byteLength: at }, { byteLength: empty, extensions: { [NAME]: { fallback: true } } }],
  };
  const text = Buffer.from(JSON.stringify(result));
  const head = Buffer.concat([text, Buffer.alloc(-text.length & 3, 0x20)]);
  const body = Buffer.concat(parts);
  const out = Buffer.alloc(28);
  out.write("glTF", 0);
  out.writeUInt32LE(2, 4);
  out.writeUInt32LE(28 + head.length + body.length, 8);
  out.writeUInt32LE(head.length, 12);
  out.write("JSON", 16);
  out.writeUInt32LE(body.length, 20);
  out.write("BIN\0", 24, "latin1");
  return Buffer.concat([out.subarray(0, 20), head, out.subarray(20), body]);
}

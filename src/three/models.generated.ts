/* Written by `npm run sync-assets` from the files in raw_GSM. Do not edit by hand. */

export type SyncedModel = {
  /** The hash changes with the file, so a new model is never hidden by a cached one. */
  url: string;
  /** The original it was made from, by a script in scripts/models. */
  source: string;
  bytes: number;
  triangles: number;
  /** Width, height and depth, in the model's own units. */
  size: number[];
  needs: string[];
  textures: string[];
  /** Has a display the site can draw on. */
  screen: boolean;
  sha256: string;
};

export const synced: Record<"internals" | "case", SyncedModel> = {
  internals: {
    "url": "/models/internals.glb?v=27a1c44c2b",
    "source": "raw_GSM/smartphone.glb",
    "bytes": 647876,
    "triangles": 48756,
    "size": [
      0.0729,
      0.15,
      0.0125
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp",
      "KHR_mesh_quantization"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": true,
    "sha256": "27a1c44c2bc0091dc1bb3a28718caa2dc9e4db13114e34d8ca8f05724f4d7026"
  },
  case: {
    "url": "/models/case.glb?v=7798c90d86",
    "source": "raw_GSM/smartphone.glb",
    "bytes": 223968,
    "triangles": 11225,
    "size": [
      0.0749,
      0.153,
      0.0098
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp",
      "KHR_mesh_quantization"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": false,
    "sha256": "7798c90d865113bb95911b8c3e5fddf81735b0fe8937be13804ed28cd05cb6aa"
  },
};

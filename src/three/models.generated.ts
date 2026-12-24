/* Written by `npm run sync-assets` from the files in raw_GSM. Do not edit by hand. */

export type SyncedModel = {
  /** The hash changes with the file, so a new model is never hidden by a cached one. */
  url: string;
  /** The original it was copied from, or rebuilt from by a script in scripts/models. */
  source: string;
  rebuilt: boolean;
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

export const synced: Record<"smartphone" | "tablet" | "console" | "desktop" | "audio" | "apple-tv" | "payment-terminal" | "case", SyncedModel | null> = {
  "smartphone": {
    "url": "/models/smartphone.glb?v=5ba99ec63c",
    "source": "raw_GSM/smartphone.glb",
    "rebuilt": true,
    "bytes": 508388,
    "triangles": 31736,
    "size": [
      0.0729,
      0.15,
      0.0124
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": true,
    "sha256": "5ba99ec63cbed57f48377601a0caa09c22bf41249ecb31de853d6180e8d2d286"
  },
  "tablet": {
    "url": "/models/tablet.glb?v=c8e588fd83",
    "source": "raw_GSM/tablet.glb",
    "rebuilt": false,
    "bytes": 91220,
    "triangles": 7272,
    "size": [
      0.178,
      0.2503,
      0.0086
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
    "sha256": "c8e588fd83134da8d0e13242297ec6df83a3d6803b360596e7e87ce3ac49d17c"
  },
  "console": {
    "url": "/models/console.glb?v=d1f0259c7f",
    "source": "raw_GSM/console.glb",
    "rebuilt": true,
    "bytes": 572432,
    "triangles": 35376,
    "size": [
      0.154,
      0.3587,
      0.2157
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": false,
    "sha256": "d1f0259c7f36e227dcf46b856e0d519075663ef9ed14a8b4a4f98ebb8020706f"
  },
  "desktop": {
    "url": "/models/desktop.glb?v=1764d437ca",
    "source": "raw_GSM/desktop.glb",
    "rebuilt": false,
    "bytes": 1040448,
    "triangles": 46440,
    "size": [
      0.225,
      0.465,
      0.45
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
    "sha256": "1764d437ca3405d33f8417e7199936144deb12b4938e849fea25e553224d4db1"
  },
  "audio": {
    "url": "/models/audio.glb?v=8554b56d22",
    "source": "raw_GSM/audio.glb",
    "rebuilt": false,
    "bytes": 135092,
    "triangles": 16968,
    "size": [
      0.1686,
      0.1873,
      0.0834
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
    "sha256": "8554b56d222b363c6e224d3911d414d36b0255aca5d53f43dac7f20841c69c3e"
  },
  "apple-tv": {
    "url": "/models/apple-tv.glb?v=346455902d",
    "source": "raw_GSM/apple-tv.glb",
    "rebuilt": false,
    "bytes": 56448,
    "triangles": 7473,
    "size": [
      0.1395,
      0.031,
      0.1361
    ],
    "needs": [
      "EXT_meshopt_compression",
      "KHR_mesh_quantization"
    ],
    "textures": [],
    "screen": false,
    "sha256": "346455902d69c096e4a3f6d14975135745c7b66e043537e8967d59a418e17724"
  },
  "payment-terminal": {
    "url": "/models/payment-terminal.glb?v=d7f9fcc166",
    "source": "raw_GSM/payment-terminal.glb",
    "rebuilt": true,
    "bytes": 594404,
    "triangles": 20210,
    "size": [
      0.524,
      1.4764,
      0.443
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": true,
    "sha256": "d7f9fcc1664ccac33f5c856ba6a294cc423f0764d4ad8509a5891d4fe62b24bc"
  },
  "case": {
    "url": "/models/case.glb?v=137915e1ec",
    "source": "raw_GSM/smartphone.glb",
    "rebuilt": true,
    "bytes": 318008,
    "triangles": 11925,
    "size": [
      0.0749,
      0.153,
      0.0098
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": false,
    "sha256": "137915e1ec13a689d6b9365727f55c71aad7fbe3913829026a4798affd0afaa8"
  },
};

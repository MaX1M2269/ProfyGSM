/* Written by `npm run sync-assets` from the files in raw_GSM. Do not edit by hand. */

export type SyncedModel = {
  /** The hash changes with the file, so a new model is never hidden by a cached one. */
  url: string;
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

export const synced: Record<"smartphone" | "tablet" | "laptop" | "console" | "desktop" | "audio" | "apple-tv" | "payment-terminal", SyncedModel | null> = {
  "smartphone": {
    "url": "/models/smartphone.glb?v=4f8fa8ec68",
    "source": "raw_GSM/smartphone.glb",
    "bytes": 107536,
    "triangles": 11296,
    "size": [
      0.0729,
      0.15,
      0.0124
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
    "sha256": "4f8fa8ec68b0706038fdfe455c4e9e3bb294ba402fe6922986a12f283891a816"
  },
  "tablet": {
    "url": "/models/tablet.glb?v=c8e588fd83",
    "source": "raw_GSM/tablet.glb",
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
  "laptop": {
    "url": "/models/laptop.glb?v=55d5d4638e",
    "source": "raw_GSM/laptop.glb",
    "bytes": 222224,
    "triangles": 13984,
    "size": [
      0.3128,
      0.2191,
      0.2942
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
    "sha256": "55d5d4638efbd6597af14885d66bf3a554c2b63144893466620455f2661dbe6d"
  },
  "console": {
    "url": "/models/console.glb?v=5a794fd4f5",
    "source": "raw_GSM/console.glb",
    "bytes": 112044,
    "triangles": 15376,
    "size": [
      0.154,
      0.364,
      0.216
    ],
    "needs": [
      "EXT_meshopt_compression",
      "KHR_mesh_quantization"
    ],
    "textures": [],
    "screen": false,
    "sha256": "5a794fd4f524fc35ed46f9ee3bd9e8a55975abedef584766566d59b01ae726c2"
  },
  "desktop": {
    "url": "/models/desktop.glb?v=1764d437ca",
    "source": "raw_GSM/desktop.glb",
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
    "url": "/models/payment-terminal.glb?v=28d314b160",
    "source": "raw_GSM/payment-terminal.glb",
    "bytes": 179092,
    "triangles": 9992,
    "size": [
      0.54,
      1.48,
      0.44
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
    "sha256": "28d314b160b004db8670c1cbc0a9677555d180189fd73f10f68ac8aed18b6d59"
  },
};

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

export const synced: Record<"smartphone" | "payment-terminal" | "case", SyncedModel | null> = {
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
  "payment-terminal": {
    "url": "/models/payment-terminal.glb?v=06da82fe3d",
    "source": "raw_GSM/payment-terminal.glb",
    "rebuilt": true,
    "bytes": 626676,
    "triangles": 22606,
    "size": [
      0.612,
      1.4764,
      0.486
    ],
    "needs": [
      "EXT_meshopt_compression",
      "EXT_texture_webp"
    ],
    "textures": [
      "image/webp"
    ],
    "screen": true,
    "sha256": "06da82fe3dac50b5c581aafc75ab98b92a1347f04c4a18df1d361bc803633f19"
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

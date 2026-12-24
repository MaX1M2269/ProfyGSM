/* Written by `npm run sync-scenes` from scripts/scenes. Do not edit by hand. */

export type Scene = {
  id: string;
  /** The place that must stay in view on any screen, as shares of the picture. */
  focus: { x: number; y: number };
  stins: { large: string; small: string };
  salvat: { large: string; small: string };
  /** Three greys under each other: how near, when the light arrives, where the glass is broken. */
  map: string;
  /** Where the glass was hit and how far the break reaches, or null where nothing is broken. */
  hit: { x: number; y: number; reach: number } | null;
  blur: string;
};

export const scenes: Scene[] = [
  {
    "id": "telefon",
    "focus": {
      "x": 0.77,
      "y": 0.55
    },
    "stins": {
      "large": "/images/reparam/telefon-stins.webp?v=c0fb9a37c6",
      "small": "/images/reparam/telefon-stins-small.webp?v=059a6c1b11"
    },
    "salvat": {
      "large": "/images/reparam/telefon-salvat.webp?v=fd32f6f6e9",
      "small": "/images/reparam/telefon-salvat-small.webp?v=72e5ad9fec"
    },
    "map": "/images/reparam/telefon-harta.webp?v=1b62b31e6a",
    "hit": {
      "x": 0.7946,
      "y": 0.4444,
      "reach": 0.212
    },
    "blur": "data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAAAQAgCdASoQAAkAA4BaJYgCdAEf8KTbAPB4AP7mTNl2OyN8eX9RF3EfuXcreMRifv1vneHzz10f+MUYf75EAure0Roa71qsW/TMUbKAAAA="
  },
  {
    "id": "tableta",
    "focus": {
      "x": 0.65,
      "y": 0.46
    },
    "stins": {
      "large": "/images/reparam/tableta-stins.webp?v=568c16b9f5",
      "small": "/images/reparam/tableta-stins-small.webp?v=576f3ca41e"
    },
    "salvat": {
      "large": "/images/reparam/tableta-salvat.webp?v=d86acac5ad",
      "small": "/images/reparam/tableta-salvat-small.webp?v=0782b4ea87"
    },
    "map": "/images/reparam/tableta-harta.webp?v=1406eece58",
    "hit": {
      "x": 0.5946,
      "y": 0.4778,
      "reach": 0.2008
    },
    "blur": "data:image/webp;base64,UklGRkwAAABXRUJQVlA4IEAAAACwAQCdASoQAAkAA4BaJQBYdhn2MZAAAP7miATQsuH6BfMJSq5Jt+Pi5JSBqeXqaby1KK/stY7200yKWD4yXwAA"
  },
  {
    "id": "consola",
    "focus": {
      "x": 0.6,
      "y": 0.5
    },
    "stins": {
      "large": "/images/reparam/consola-stins.webp?v=514beb00ec",
      "small": "/images/reparam/consola-stins-small.webp?v=1fdd27e606"
    },
    "salvat": {
      "large": "/images/reparam/consola-salvat.webp?v=4d0eb05373",
      "small": "/images/reparam/consola-salvat-small.webp?v=0a16248622"
    },
    "map": "/images/reparam/consola-harta.webp?v=b2306981ec",
    "hit": null,
    "blur": "data:image/webp;base64,UklGRj4AAABXRUJQVlA4IDIAAADQAQCdASoQAAkAA4BaJQBYdh6XPE8/kAD+9J6d6SxH052MmVANsQa/i12pF6FotMGAAA=="
  },
  {
    "id": "laptop",
    "focus": {
      "x": 0.66,
      "y": 0.52
    },
    "stins": {
      "large": "/images/reparam/laptop-stins.webp?v=8a31686413",
      "small": "/images/reparam/laptop-stins-small.webp?v=e856494e75"
    },
    "salvat": {
      "large": "/images/reparam/laptop-salvat.webp?v=583dc07560",
      "small": "/images/reparam/laptop-salvat-small.webp?v=58837062c6"
    },
    "map": "/images/reparam/laptop-harta.webp?v=558fc5f6b5",
    "hit": {
      "x": 0.7545,
      "y": 0.3349,
      "reach": 0.3036
    },
    "blur": "data:image/webp;base64,UklGRlQAAABXRUJQVlA4IEgAAADQAQCdASoQAAkAA4BaJQBOgB7GihLlMAD+8VFv4lu2G63rcEqfoxQIlfN2Itr+Q2DiLNG87gZHFs9giI5yCQaiH07Td7fa6AA="
  },
  {
    "id": "audio",
    "focus": {
      "x": 0.58,
      "y": 0.55
    },
    "stins": {
      "large": "/images/reparam/audio-stins.webp?v=3c790dd132",
      "small": "/images/reparam/audio-stins-small.webp?v=1f38298fbd"
    },
    "salvat": {
      "large": "/images/reparam/audio-salvat.webp?v=9b77304977",
      "small": "/images/reparam/audio-salvat-small.webp?v=6c4c26253b"
    },
    "map": "/images/reparam/audio-harta.webp?v=acfba4b9a3",
    "hit": null,
    "blur": "data:image/webp;base64,UklGRkgAAABXRUJQVlA4IDwAAACwAQCdASoQAAkAA4BaJQBOgCBu9peMAP7qMuFE+tsikNWTvbBXWz9Xw3E8jEhTzew/5ND3tkK/8CsAAAA="
  }
];

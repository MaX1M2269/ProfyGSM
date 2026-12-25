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
      "x": 0.738,
      "y": 0.5
    },
    "stins": {
      "large": "/images/reparam/telefon-stins.webp?v=05574fb701",
      "small": "/images/reparam/telefon-stins-small.webp?v=df2e4066f6"
    },
    "salvat": {
      "large": "/images/reparam/telefon-salvat.webp?v=9bc891e50c",
      "small": "/images/reparam/telefon-salvat-small.webp?v=78ef3612b8"
    },
    "map": "/images/reparam/telefon-harta.webp?v=3c3abf1b57",
    "hit": {
      "x": 0.8098,
      "y": 0.2333,
      "reach": 0.3717
    },
    "blur": "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADQAQCdASoQAAkAA4BaJYwCdAEO99AJwAD+931x5T8swFafcAvMovCNg5HKSjxrKB7XgAAA"
  },
  {
    "id": "tableta",
    "focus": {
      "x": 0.682,
      "y": 0.516
    },
    "stins": {
      "large": "/images/reparam/tableta-stins.webp?v=c3ffbf08d4",
      "small": "/images/reparam/tableta-stins-small.webp?v=addf3ca5cd"
    },
    "salvat": {
      "large": "/images/reparam/tableta-salvat.webp?v=2c5497213e",
      "small": "/images/reparam/tableta-salvat-small.webp?v=54dfdaf125"
    },
    "map": "/images/reparam/tableta-harta.webp?v=96ce1219cf",
    "hit": {
      "x": 0.5286,
      "y": 0.5317,
      "reach": 0.2705
    },
    "blur": "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAAAQAgCdASoQAAkAA4BaJYwC7AERB+vmbrEAAP74VPkCgMlbJBaVPeyLfyoLaBzn06No4WOAAAA="
  },
  {
    "id": "consola",
    "focus": {
      "x": 0.76,
      "y": 0.5
    },
    "stins": {
      "large": "/images/reparam/consola-stins.webp?v=2c4263f251",
      "small": "/images/reparam/consola-stins-small.webp?v=409b359c5a"
    },
    "salvat": {
      "large": "/images/reparam/consola-salvat.webp?v=4c489d1d8d",
      "small": "/images/reparam/consola-salvat-small.webp?v=7c553dde95"
    },
    "map": "/images/reparam/consola-harta.webp?v=8f3580fd44",
    "hit": null,
    "blur": "data:image/webp;base64,UklGRkIAAABXRUJQVlA4IDYAAADQAQCdASoQAAkAA4BaJYwCdAEO9+0mgAD+94HWXSIejEJx19mtuSEjG9QPr/0gmRPu1RkSAAA="
  },
  {
    "id": "laptop",
    "focus": {
      "x": 0.673,
      "y": 0.496
    },
    "stins": {
      "large": "/images/reparam/laptop-stins.webp?v=4b528c87f1",
      "small": "/images/reparam/laptop-stins-small.webp?v=a6081da58f"
    },
    "salvat": {
      "large": "/images/reparam/laptop-salvat.webp?v=32f5a48d03",
      "small": "/images/reparam/laptop-salvat-small.webp?v=0fe27d625d"
    },
    "map": "/images/reparam/laptop-harta.webp?v=35160e4f68",
    "hit": {
      "x": 0.8214,
      "y": 0.5746,
      "reach": 0.1284
    },
    "blur": "data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAADQAQCdASoQAAkAA4BaJQBdgCHpRYowqAD++E2/X0i/oqHYXa+d2EHWRPbckMij/UqUSE23CQMAAA=="
  },
  {
    "id": "audio",
    "focus": {
      "x": 0.665,
      "y": 0.5
    },
    "stins": {
      "large": "/images/reparam/audio-stins.webp?v=38c94cc40a",
      "small": "/images/reparam/audio-stins-small.webp?v=663c1252d6"
    },
    "salvat": {
      "large": "/images/reparam/audio-salvat.webp?v=171b68b109",
      "small": "/images/reparam/audio-salvat-small.webp?v=578760454d"
    },
    "map": "/images/reparam/audio-harta.webp?v=89cf62b134",
    "hit": null,
    "blur": "data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAACwAQCdASoQAAkAA4BaJZQCdAEO+mBgAP74TnK1ZnTrMsTXNZ0GmwrZ36vvAAAA"
  }
];

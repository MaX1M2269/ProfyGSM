/* Written by `npm run sync-assets` from the .mp4 files in raw_GSM. Do not edit by hand. */

export type Clip = {
  id: string;
  /** The hash changes with the file, so a new clip is never hidden by a cached one. */
  url: string;
  width: number;
  height: number;
  seconds: number;
  /** Which part stays in view when the frame is wider or taller than the clip. */
  focus: string;
  bytes: number;
  sha256: string;
  source: string;
  /** Of the original this copy was encoded from. The copy itself is never identical to it. */
  sourceSha256: string;
  recipe: string;
  /** The same clip with 720 lines, for phones, from the same original. */
  small: { url: string; width: number; height: number; bytes: number; sha256: string; recipe: string } | null;
};

/** In the order they play. */
export const clips: Clip[] = [
  {
    "id": "soldering",
    "url": "/videos/story-1-soldering.mp4?v=983c52f23a",
    "width": 1920,
    "height": 1080,
    "seconds": 4,
    "focus": "56% 50%",
    "bytes": 1239587,
    "sha256": "983c52f23a3ccce160660d845595fd6be891d79760c4e040d78df07c5a404df8",
    "source": "raw_GSM/Soldering_iron_on_circuit_board_41dad05a_1080p.mp4",
    "sourceSha256": "66955fc7734f49f78e0ce4dbb18388de0296e1be6495eecb3d08d63ba440a23b",
    "recipe": "d96b2f78f4ae",
    "small": {
      "url": "/videos/story-1-soldering-720.mp4?v=e88a18cfe2",
      "width": 1280,
      "height": 720,
      "bytes": 481787,
      "sha256": "e88a18cfe2cd6d8ceb8c1233c8eaf230a24e39f7fc6cc762d141eefca7daab8a",
      "recipe": "1284392155d9"
    }
  },
  {
    "id": "technician",
    "url": "/videos/story-2-technician.mp4?v=2d6b7a7e53",
    "width": 1080,
    "height": 1350,
    "seconds": 4,
    "focus": "50% 80%",
    "bytes": 1243682,
    "sha256": "2d6b7a7e530045f3bbb82493169e4a54058618470463b20b452cb4ce78ffdb46",
    "source": "raw_GSM/Technician_soldering_on_motherboard_26884cd6_1080p.mp4",
    "sourceSha256": "1a08bf89cbd0f5507656eaf4cb8bd8cc0b3592f8f0aea99b45ea4a4abff9376c",
    "recipe": "baa48dce20d9",
    "small": {
      "url": "/videos/story-2-technician-720.mp4?v=2267349dd6",
      "width": 720,
      "height": 900,
      "bytes": 473580,
      "sha256": "2267349dd6696250e1cbf1d15e70003b3fbb5ebeeed17b28133e331473f150b6",
      "recipe": "047402dd615a"
    }
  },
  {
    "id": "tweezers",
    "url": "/videos/story-3-tweezers.mp4?v=b44b2a0c6c",
    "width": 1920,
    "height": 1080,
    "seconds": 4,
    "focus": "48% 50%",
    "bytes": 1048552,
    "sha256": "b44b2a0c6c0e2bc5bcc201f6715ba3e1d8d37ded22af1506f584ccd29de39110",
    "source": "raw_GSM/Tweezers_aligning_SMD_component_…_293dfbd5_1080p.mp4",
    "sourceSha256": "08fca995afbcca023d37a39bca743e70bed370fc2ac3270c261be6079b00ebe6",
    "recipe": "1101ed3ebcac",
    "small": {
      "url": "/videos/story-3-tweezers-720.mp4?v=4e001ba9a1",
      "width": 1280,
      "height": 720,
      "bytes": 317683,
      "sha256": "4e001ba9a190601ac08ae9d3eb9c0af83172d5fc2be49576f43508252178a6be",
      "recipe": "c2fbe0388f5c"
    }
  }
];

/** The first frame of the first clip. */
export const poster = {
  "url": "/images/story/film-poster.webp?v=04366782fd",
  "width": 1920,
  "height": 1080,
  "blur": "data:image/webp;base64,UklGRtoAAABXRUJQVlA4IM4AAACwBACdASoYAA4APrVInkmnJCKhMAgA4BaJbACdAYwS1P1s0D7Ht6KcXrK6tt9AAP7y5gOs0zHsEAdmx3Rqh3/hQ4E+vUOMSqrRSQCYsSamMZxCh+EyQlFpPkz33t/QW0kAcbgbU/yJV+V+KMZOlnAIfUP+zZyMkaAnBF/gs7BTH31NpfHfuwdoARMv87l1DKYLhqZ8f3SackH1ipzI/8/iDJ97S2p+jleVYxuLVicex1BAejCh49PILbAKuxPnXG6RCYZaqkjy+gfSofwAAA==",
  "sha256": "04366782fdf9e9523fd847f4b03e524b1dd9f7ac1106f126108585c0d6976425",
  "sourceSha256": "66955fc7734f49f78e0ce4dbb18388de0296e1be6495eecb3d08d63ba440a23b"
};

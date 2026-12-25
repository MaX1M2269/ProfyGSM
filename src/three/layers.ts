/**
 * How the hero's phone comes apart: millimetres along its depth, away from where each part belongs, towards
 * the back. `open` is where a part stands once the phone is apart, and each step adds what brings its own
 * layer out from among the others. scripts/models/internals.py reads these very numbers for the still
 * pictures. No three.js in this file.
 */
export const PARTS = {
  Rings: { open: 66, ecran: 0, camere: 18, placa: 26, baterie: 0 },
  Optic1: { open: 57, ecran: 0, camere: 15, placa: 26, baterie: 0 },
  Optic2: { open: 49, ecran: 0, camere: 11, placa: 26, baterie: 0 },
  Optic3: { open: 41, ecran: 0, camere: 7, placa: 26, baterie: 0 },
  Bodies: { open: 27, ecran: 0, camere: 0, placa: 26, baterie: 0 },
  Board: { open: 13, ecran: 0, camere: 0, placa: 14, baterie: -4 },
  Die: { open: 13, ecran: 0, camere: 0, placa: 26, baterie: -4 },
  Coil: { open: 30, ecran: 0, camere: 0, placa: 0, baterie: 24 },
  Cell: { open: 13, ecran: 0, camere: 0, placa: -4, baterie: 16 },
  Foot: { open: 15, ecran: 0, camere: 0, placa: -4, baterie: 20 },
  Chassis: { open: 0, ecran: 6, camere: 0, placa: 0, baterie: 0 },
  Panel: { open: -20, ecran: -8, camere: 0, placa: 0, baterie: 0 },
  Glass: { open: -33, ecran: -17, camere: 0, placa: 0, baterie: 0 },
  Back: { open: 0, ecran: 0, camere: 0, placa: 0, baterie: 0 },
} as const;
export type PartName = keyof typeof PARTS;

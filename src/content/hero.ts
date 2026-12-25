import { site } from "./site.ts";

/**
 * The phone in the hero.
 *
 * What the page first shows is public/images/teardown/phone.webp, photographed from the 3D phone that takes
 * over from it: see scripts/models/internals.py.
 *
 * `chip` is where the processor sits, as a share of the phone's width and height, and how wide it is. Its
 * etched face (die.webp) and the last frame of the intro both land there, and the 3D phone is built around it.
 */
export const hero = {
  left: site.tagline,
  right: site.motto,
  chip: { x: 0.5, y: 0.405, size: 0.36 },
};

/**
 * The four layers a phone comes apart into, and what the shop does at each. The words keep to what a repair of
 * that part really is: a glass is only refurbished on a sound panel, True Tone lives in data that has to be
 * carried over, a camera is changed as a whole module, and unlocking is work on the logic board.
 */
export const steps = [
  {
    id: "ecran",
    name: "Ecran",
    title: "Ecran & Sticlă",
    body: "Înlocuim ansamblul OLED sau LCD. Dacă panoul e intact, recondiționăm doar sticla. Mutăm senzorii și transferăm datele True Tone, pe modelele care permit.",
  },
  {
    id: "camere",
    name: "Camere",
    title: "Camere & Optică",
    body: "Înlocuim modulul foto cu tot cu stabilizarea optică sau doar lentila de safir spartă. Apoi verificăm focalizarea pe fiecare obiectiv.",
  },
  {
    id: "placa",
    name: "Placă",
    title: "Placă de bază & Procesor",
    body: "Micro-lipituri la nivel de cip: BGA, circuite de încărcare, trasee întrerupte, plăci care au făcut baie. Tot aici recuperăm date, reinstalăm sistemul și facem decodări.",
  },
  {
    id: "baterie",
    name: "Baterie",
    title: "Baterie, MagSafe & Port încărcare",
    body: "Punem o celulă nouă, aliniem bobina wireless și magneții, schimbăm mufa sau flexul de încărcare.",
  },
] as const;

/** What the phone turns into once it is whole again. */
export const accessories = {
  id: "accesorii",
  name: "Huse",
  title: "Huse & Accesorii",
  body: "Huse, încărcătoare, cabluri și suporturi auto. Treci să le vezi.",
} as const;

/** The cases the phone tries on. How each one looks is in src/three/cases.ts. */
export const cases = [
  { id: "obsidian", name: "Obsidian mat" },
  { id: "navy", name: "Bleumarin" },
  { id: "smoke", name: "Fumuriu" },
  { id: "carbon", name: "Carbon" },
] as const;
export type CaseId = (typeof cases)[number]["id"];
/** Said under them. The four are drawn for the page, so it speaks of what the shop has and never sells these. */
export const casesNote = "Husele din magazin le alegi după modelul telefonului tău.";

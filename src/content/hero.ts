/** Processor location shared by the model artwork and the legacy stills generator. */
export const hero = { chip: { x: 0.5, y: 0.405, size: 0.36 } };

export const steps = [
  {
    id: "ecran",
    title: "Ecran și sticlă",
    body: "Sticlă spartă, dar imagine clară? Dacă panoul e intact, putem înlocui doar sticla. Altfel, schimbăm ecranul OLED sau LCD.",
  },
  {
    id: "rama",
    title: "Rama metalică",
    body: "O lovitură în colț poate deforma rama. Verificăm muchiile și punctele de prindere înainte să montăm ecranul.",
  },
  {
    id: "placa",
    title: "Placa de bază",
    body: "Când telefonul nu mai pornește, căutăm defectul sub microscop. Refacem trasee întrerupte și lucrăm direct pe cipuri.",
  },
  {
    id: "baterie",
    title: "Baterie și încărcare",
    body: "Încarcă doar dacă ții cablul într-un anumit unghi? Testăm mufa, banda flexibilă și bateria ca să aflăm ce trebuie schimbat.",
  },
  {
    id: "camere",
    title: "Camere și lentile",
    body: "Fotografii neclare? Verificăm lentilele și focalizarea. Dacă problema e în modulul foto, îl înlocuim și testăm fiecare obiectiv.",
  },
] as const;

export const accessories = {
  id: "accesorii",
  title: "Din nou în mâna ta.",
  body: "Testăm telefonul împreună, la ridicare. Tot aici găsești huse, cabluri și încărcătoare pentru modelul tău.",
} as const;

/** The cases the phone tries on. How each one looks is in src/three/cases.ts. */
export const cases = [
  { id: "obsidian", name: "Obsidian mat" },
  { id: "navy", name: "Bleumarin" },
  { id: "smoke", name: "Fumuriu" },
  { id: "carbon", name: "Carbon" },
] as const;
export type CaseId = (typeof cases)[number]["id"];

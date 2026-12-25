export const story = {
  title: "Reparăm în Iași din 1998",
  text: "Povestea magazinului, de la primul banc de lucru până astăzi.",
  /** The pictures stand beside years they were not taken in, so the page says what they are. */
  note: "Fotografiile arată magazinul și atelierul de azi.",
};

/** The shop's own history, as told on profygsm.ro. It names the shop, never a person. */
export const history = [
  {
    year: "1998",
    title: "Primul banc de lucru",
    text: "Primele reparații, în Alexandru cel Bun, între Zimbru și Minerva, „în spate la sifoane”.",
  },
  {
    year: "2000",
    title: "Primul magazin",
    text: "Se deschide lângă autogară, care nu după mult timp devine Billa.",
  },
  {
    year: "2012",
    title: "Preluăm GSMZONE",
    text: "Magazinul din Tudor Vladimirescu devine al nostru.",
  },
  {
    year: "2018",
    title: "Devine ProfyGSM",
    text: "Ne mutăm cu toată echipa la numărul 95, sub nume propriu.",
  },
  {
    year: "Azi",
    title: "Tot la numărul 95",
    text: "Nu suntem perfecți, dar încercăm să fim cei mai Profy.",
  },
] as const;

/** Where "Azi" stands on the scale of years. Written down, not read from the clock: the page is built once. Update it with the year in the footer. */
export const today = 2026;

/** Exactly what the diploma and the trophy in the photo say. */
export const trophy = {
  title: "Top 10k Business Awards",
  place: "Locul 1 la nivel județean",
  detail: "Ediția a VIII-a, clasa CAEN 9512, pentru anul 2016",
  alt: "Trofeul și diploma Top 10k Business Awards, ediția a VIII-a: locul 1 la nivel județean, PROFYGSM TEAM SRL",
};

export const diplomas = [
  {
    id: "2015",
    title: "Top Afaceri România 2015",
    text: "Locul 1 în județul Iași, la repararea echipamentelor de comunicații.",
    alt: "Diplomă înrămată: Locul 1 în Top Afaceri România 2015, PROFYGSM TEAM SRL",
  },
  {
    id: "2017",
    title: "Top Afaceri România 2017",
    text: "Locul 1 în județul Iași, la repararea echipamentelor de comunicații.",
    alt: "Diplomă înrămată: Locul 1 în Top Afaceri România 2017, PROFYGSM TEAM SRL",
  },
] as const;

export const story = {
  title: "Reparăm în Iași din 1998",
  text: "Povestea magazinului, de la primul banc de lucru până astăzi.",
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

/**
 * Exactly what the framed certificate and the trophy in the photo say. It is a ranking of companies by
 * their official financial results, so nothing here may call it a prize for quality. The trophy and the
 * 2017 diploma both rest on the results of 2016: never write "three years in a row".
 */
export const trophy = {
  title: "Top 10k Business Awards",
  place: "Locul 1 la nivel județean",
  facts: [
    { name: "Ediția", value: "a VIII-a" },
    { name: "Anul evaluat", value: "2016" },
    { name: "Categoria", value: "CAEN 9512, repararea echipamentelor de comunicații" },
    { name: "Acordat firmei", value: "PROFYGSM TEAM SRL" },
    { name: "Emis la", value: "5 octombrie 2017" },
  ],
  basis: "Clasamentul e făcut pe baza datelor oficiale publicate de Ministerul Finanțelor Publice și Registrul Comerțului.",
  zoom: "Deschide fotografia certificatului și a trofeului la mărime mare",
  alt: "Trofeul și certificatul înrămat Top 10k Business Awards, ediția a VIII-a: locul 1 la nivel județean, PROFYGSM TEAM SRL",
};

export const diplomas = [
  {
    id: "2015",
    title: "Top Afaceri România 2015",
    text: "Locul 1 în județul Iași, domeniul 9512",
    alt: "Diplomă înrămată: Locul 1 în Top Afaceri România 2015, PROFYGSM TEAM SRL",
  },
  {
    id: "2017",
    title: "Top Afaceri România 2017",
    text: "Locul 1 în județul Iași, domeniul 9512",
    alt: "Diplomă înrămată: Locul 1 în Top Afaceri România 2017, PROFYGSM TEAM SRL",
  },
] as const;

export const since = "Reparăm în Iași din 1998. Diplomele sunt pe peretele magazinului.";

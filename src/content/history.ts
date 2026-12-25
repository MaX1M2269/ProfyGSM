export const story = {
  title: "Reparăm în Iași din 1998",
  text: "De la un banc de lucru în Alexandru cel Bun la atelierul din Tudor.",
};

/** The shop's own history, as told on profygsm.ro. It names the shop, never a person. */
export const history = [
  {
    year: "1998",
    title: "Primul banc de lucru",
    text: "Am început între Zimbru și Minerva. Ieșenii știau locul drept „în spate la sifoane”.",
  },
  {
    year: "2000",
    title: "Primul magazin",
    text: "Am deschis lângă vechea autogară, acolo unde avea să apară Billa.",
  },
  {
    year: "2012",
    title: "Preluăm GSMZONE",
    text: "Am ajuns în Tudor Vladimirescu, unde am preluat magazinul GSMZONE.",
  },
  {
    year: "2018",
    title: "Un nume nou",
    text: "Ne-am mutat cu toată echipa la numărul 95. De atunci ne găsești aici, la ProfyGSM.",
  },
  {
    year: "Azi",
    title: "Tot la numărul 95",
    text: "Uneori problema se vede cu ochiul liber. Alteori o găsim sub microscop, pe un singur traseu al plăcii.",
  },
] as const;

/**
 * Exactly what the framed certificate and the trophy in the photo say. It is a ranking of companies by
 * their official financial results, so nothing here may call it a prize for quality. The trophy and the
 * 2017 diploma both rest on the results of 2016: never write "three years in a row".
 */
export const trophy = {
  title: "Top 10K Business Awards",
  place: "Locul 1 la nivel județean",
  facts: [
    { name: "Ediția", value: "a VIII-a" },
    { name: "Anul evaluat", value: "2016" },
    { name: "Categoria", value: "CAEN 9512, repararea echipamentelor de comunicații" },
    { name: "Acordat firmei", value: "PROFYGSM TEAM SRL" },
    { name: "Emis la", value: "5 octombrie 2017" },
  ],
  basis: "Clasamentul se bazează pe rezultatele financiare raportate la Ministerul Finanțelor Publice și pe datele Registrului Comerțului.",
  zoom: "Deschide fotografia certificatului și a trofeului la mărime mare",
  alt: "Trofeul și certificatul înrămat Top 10K Business Awards, ediția a VIII-a: locul 1 la nivel județean, PROFYGSM TEAM SRL",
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

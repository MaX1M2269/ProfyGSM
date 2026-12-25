/**
 * What the glass card compares. Two kinds of facts, never mixed up:
 *   ours     what holds at ProfyGSM. Confirmed by the shop on 25 December 2026: the diagnosis costs nothing, even if
 *            the repair is then declined. How long the warranty lasts is not settled, so no figure is given.
 *   market   what others publish. Each number has the page it was read on and the day. Never ProfyGSM's prices.
 *
 * To bring a number up to date, change `lei` and `read` together. `npm run verify` checks that each has a source,
 * that the note under the card names the newest day, and that what is saved is worked out from these numbers.
 */
export type Source = { lei: number; what: string; url: string; read: string };

const READ = "2026-12-25";

/** Asked by four shops for a diagnosis when the repair is declined. */
export const fees: Source[] = [
  { lei: 50, what: "ClickGSM", url: "https://clickgsm.ro/service-gsm/apple/iphone-15/", read: READ },
  { lei: 50, what: "Arron", url: "https://www.arron.ro/service-gsm", read: READ },
  { lei: 100, what: "Depanero", url: "https://www.depanero.ro/serviciile-noastre/servicii-de-diagnosticare-si-reparatie", read: READ },
  { lei: 100, what: "SmeuGSM", url: "https://smeugsm.ro/reparatii-telefoane-navodari-service-gsm-profesional/", read: READ },
];

/** One model, so that all numbers belong together: an iPhone 15 with 128 GB. The lowest price found for a new one. */
export const brandNew: Source = { lei: 3800, what: "eMAG, 3.809,81 lei", url: "https://www.emag.ro/telefon-mobil-apple-iphone-15-128gb-5g-black-mtp03rx-a/pd/DZ4H93YBM/", read: READ };

/** And the highest found for each repair of it, so that what is saved is never flattered. */
export const repairs = [
  { id: "ecran", name: "Ecran", detail: "ecran original, montat", price: { lei: 1300, what: "MobileFix", url: "https://mobilefix.ro/inlocuire-display-iphone/", read: READ } },
  { id: "baterie", name: "Baterie", detail: "baterie originală, montată", price: { lei: 580, what: "ClickGSM", url: "https://clickgsm.ro/service-gsm/apple/iphone-15/", read: READ } },
  { id: "incarcare", name: "Încărcare", detail: "modul de încărcare, montat", price: { lei: 190, what: "ClickGSM", url: "https://clickgsm.ro/service-gsm/apple/iphone-15/", read: READ } },
] as const satisfies readonly { id: string; name: string; detail: string; price: Source }[];

export const saved = (index: number) => {
  const kept = brandNew.lei - repairs[index]!.price.lei;
  return { lei: kept, share: Math.round((kept / brandNew.lei) * 100) };
};
/** "2500" as it is written here: 2.500. */
export const written = (lei: number) => String(lei).replace(/\B(?=(\d{3})+$)/g, ".");

export const value = {
  title: "Reparat corect costă mai puțin decât nou.",
  text: "Afli ce are și cât costă înainte să hotărăști. Fără taxe ascunse și fără un telefon nou cumpărat degeaba.",
  /** Behind the (i). It says what the numbers are, whose they are not, and what the pictures behind them are. */
  note: [
    "Estimări din prețuri publice din România, consultate la 25 decembrie 2026. Nu sunt prețurile ProfyGSM: pe ale noastre le afli după diagnosticare.",
    "Cadrele video sunt animate pornind de la fotografii din atelier.",
  ],
  views: [
    { id: "diagnosticare", tab: "Diagnosticare", more: "0 lei" },
    { id: "repari", tab: "Repari vs. Nou" },
    { id: "garantie", tab: "Garanție & Piese" },
  ],
  diagnosis: { ours: "la ProfyGSM, și dacă renunți la reparație", theirs: "în alte ateliere, dacă renunți" },
  repair: { ours: "rămân la tine", theirs: "același model, nou" },
  /** From the shop's own history and the five stages of a repair. No lengths of time: see above. */
  care: {
    since: "reparăm în Iași",
    tests: "verificări: la diagnostic și înainte de ridicare",
    points: [
      { name: "Piese", text: "potrivite modelului tău" },
      { name: "Test final", text: "împreună cu tine, la ridicare" },
      { name: "Garanție", text: "urmărită după bonul de service" },
    ],
  },
} as const;

/** Everything the shop repairs, in one line under the picture. */
export const devices = ["Telefoane", "Tablete", "Laptopuri", "PC", "Console", "Audio, TV & GPS"] as const;

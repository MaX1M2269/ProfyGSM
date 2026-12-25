/** Said over the first photo of Ce reparăm. */
export const promise = ["Nu reparăm doar ecrane.", "Salvăm ce contează din ele."] as const;

/**
 * What the shop repairs. `before` stands beside the first photo of a pair and `after` beside the second:
 * reparam-<slot>-inainte.jpg and reparam-<slot>-dupa.jpg, listed with their sources in
 * scripts/assets.config.mjs. The phone and the tablet are each one device, before and after its repair.
 * The other three pairs show the bench, so their words speak of the work and never of a device that is
 * not in the photo. `sight` says what is to be seen. Repairs come from profygsm.ro, except consoles,
 * which come from the project brief.
 */
export const devices: {
  id: string;
  name: string;
  slot: "telefon" | "tableta" | "consola" | "laptop" | "audio";
  before: string;
  after: string;
  sight: string;
  repairs: string;
}[] = [
  {
    id: "smartphone",
    name: "iPhone și telefoane",
    slot: "telefon",
    before: "Așa a ajuns la noi.\nÎncă pornea.",
    after: "Același telefon, cu sticla schimbată.",
    sight: "Un iPhone cu sticla spartă, pe bancul de lucru ProfyGSM. Apoi același telefon, cu sticla schimbată.",
    repairs: "Ecrane, baterii, mufe, carcase. Și plăci de bază care au făcut baie.",
  },
  {
    id: "tablet",
    name: "Tablete",
    slot: "tableta",
    before: "Geamul s-a făcut țăndări la colțuri.",
    after: "Aceeași tabletă, cu touchscreen nou.",
    sight: "Un iPad cu geamul spart la colțuri. Apoi același iPad, cu geamul schimbat.",
    repairs: "Ecran, touchscreen, baterie, suport SIM și reparații la placa de bază.",
  },
  {
    id: "console",
    name: "Console PS5",
    slot: "consola",
    before: "Apeși pe buton și nu se întâmplă nimic.",
    after: "O desfacem, o verificăm și îți spunem ce are.",
    sight: "O sursă de laborator care arată zero amperi. Apoi un tehnician ProfyGSM la microscop.",
    repairs: "PlayStation, Xbox și altele.",
  },
  {
    id: "desktop",
    name: "PC și laptopuri",
    slot: "laptop",
    before: "Predarea e luni, iar fișierele sunt înăuntru.",
    after: "Lucrăm pe placă, la microscop.",
    sight: "Stația de lipit, cu un laptop roșu desfăcut în spate. Apoi o placă văzută la microscop, pe monitorul din atelier.",
    repairs: "Gaming: reparații, modding, configurare. Laptopuri: display, tastatură, porturi, mufe. Curățăm și refacem lipiturile plăcii video.",
  },
  {
    id: "audio-tv",
    name: "Audio, TV și GPS",
    slot: "audio",
    before: "De când a tăcut, e prea liniște la tine.",
    after: "Refacem contactul, lipitură cu lipitură.",
    sight: "Vârful unui ciocan de lipit pe pinii unui circuit. Apoi o mână cu mănușă antistatică, la lucru pe placă.",
    repairs: "Aparate audio, televizoare și GPS: mufe, acumulatori, soft și hărți.",
  },
];

/** What the shop does besides repairs. In the hero each one is an act of its own, after the open phone. */
export const specialties = [
  {
    id: "decodari",
    title: "Decodări",
    body: "Vrei altă rețea sau ai uitat codul de securitate? Rezolvăm pentru Apple, Samsung, Huawei, Nokia, LG și altele.",
  },
  {
    id: "software",
    title: "Software",
    body: "Reinstalăm sisteme, facem backup și recuperăm date.",
  },
  {
    id: "accesorii",
    title: "Accesorii",
    body: "Huse, încărcătoare, cabluri și suporturi auto. Treci să le vezi.",
  },
] as const;

/** As listed on profygsm.ro, plus the consoles from the brief. Text only: no brand logos are in raw_GSM. */
export const brands = {
  phones: ["Apple", "Samsung", "Huawei", "Xiaomi", "Google", "Nokia", "Motorola", "Sony", "HTC", "LG", "Meizu", "BlackBerry"],
  computers: ["Lenovo", "Asus", "Acer", "Dell", "HP", "Toshiba", "BenQ", "Microsoft", "PlayStation", "Xbox"],
} as const;

/** The five stages every repair goes through, whatever the device. */
export const journey = [
  { id: "predare", name: "Predare aparat", text: "Ne arăți aparatul, ne spui ce s-a întâmplat și primești un bon de service." },
  { id: "diagnostic", name: "Diagnostic & Piese", text: "Îl verificăm și aflăm ce are. Dacă trebuie o piesă, o căutăm pe cea potrivită modelului tău." },
  { id: "lucru", name: "În lucru", text: "Un tehnician îl desface și face reparația, la bancul de lucru." },
  { id: "verificare", name: "Verificare finală", text: "Îl pornim și testăm din nou ce am reparat." },
  { id: "gata", name: "Gata de ridicare", text: "Vii cu bonul, îl verificăm împreună și pleci cu el." },
] as const;

export const journeyWords = {
  intro: "Orice aparat trece prin aceiași cinci pași.",
  call: "Ca să afli unde e al tău, sună-ne cu numărul de pe bonul de service.",
} as const;

/**
 * Payment-terminal partner: StartPay Services SRL, CUI 25799133, startpay.ro. The heading and
 * the terminal's screen read their words from here, its outlines and colours from brand/startpay-paths.ts.
 */
export const paymentPartner = {
  label: "Partener StartPay",
  name: "StartPay",
  intro: "Încarci creditul, plătești factura și pleci. Terminalul e în magazin.",
  /** Both slots are on the terminal, and so is the one for the receipt. */
  means: "Numerar sau card, cu chitanță",
};

export type PaymentService = {
  id: "credit" | "facturi" | "auto" | "paysafecard" | "jocuri" | "altele";
  name: string;
  detail: string;
  /** What can be paid, on the terminal's screen and beside it. */
  pays: string[];
  /** Set to false to take the service off the page. */
  enabled: boolean;
  /**
   * A note to ourselves: which part of this entry the shop has not confirmed yet. It is reported
   * by `npm run verify` and never reaches the page.
   */
  needsConfirmation?: string;
};

export const paymentServices: PaymentService[] = [
  {
    id: "credit",
    name: "Încărcare credit",
    detail: "Orange, Vodafone, Digi",
    pays: ["Orange", "Vodafone", "Digi"],
    enabled: true,
  },
  {
    id: "facturi",
    name: "Plată facturi",
    detail: "direct la terminal",
    pays: ["Facturile furnizorilor din terminal"],
    enabled: true,
    needsConfirmation: "which suppliers the terminal lists, to name them here",
  },
  {
    id: "auto",
    name: "Rovinietă & RCA",
    detail: "și amenzi de circulație",
    pays: ["Rovinietă", "RCA", "Amenzi de circulație"],
    enabled: true,
  },
  {
    id: "paysafecard",
    name: "Paysafecard",
    detail: "vouchere",
    pays: ["Vouchere paysafecard"],
    enabled: true,
    needsConfirmation: "the values on sale",
  },
  {
    id: "jocuri",
    name: "Coduri jocuri",
    detail: "Steam și altele",
    pays: ["Steam", "Alte platforme"],
    enabled: true,
    needsConfirmation: "the platforms besides Steam",
  },
  {
    id: "altele",
    name: "Alte servicii",
    detail: "întreabă în magazin",
    pays: ["Celelalte plăți din terminal"],
    enabled: true,
  },
];

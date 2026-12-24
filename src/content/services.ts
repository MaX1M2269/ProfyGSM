/** Said over the first of the five rooms in Reparăm. */
export const promise = ["Nu reparăm doar ecrane.", "Salvăm ce contează din ele."] as const;

/**
 * What the shop repairs, each told as an evening in somebody's home: `before` while the device is dead,
 * `after` once it is back. `scene` is the room it happens in (scripts/scenes), and `sight` says what is
 * to be seen there. Repairs come from profygsm.ro, except consoles, which come from the project brief.
 */
export const devices: {
  id: string;
  name: string;
  /** Where five stand side by side on a phone, if `name` is too long for it. */
  tiny?: string;
  scene: string;
  before: string;
  after: string;
  sight: string;
  repairs: string;
}[] = [
  {
    id: "smartphone",
    name: "iPhone și telefoane",
    tiny: "Telefoane",
    scene: "telefon",
    before: "Pozele de la prima ei aniversare sunt tot acolo.",
    after: "Ecranul e nou. Amintirile tale sunt aceleași.",
    sight: "Un telefon cu ecranul spart, pe noptieră. Apoi același telefon, pornit, cu poza unui tort cu o singură lumânare.",
    repairs: "Ecrane, baterii, mufe, carcase. Și plăci de bază care au făcut baie.",
  },
  {
    id: "tablet",
    name: "Tablete",
    scene: "tableta",
    before: "Desenul început cu cel mic a rămas la jumătate.",
    after: "Diseară îl termini cu el.",
    sight: "O tabletă spartă pe podea, între creioane cerate. Apoi pornită, cu un desen de copil pe ecran.",
    repairs: "Ecran, touchscreen, baterie, suport SIM și reparații la placa de bază.",
  },
  {
    id: "console",
    name: "Console PS5",
    tiny: "PS5",
    scene: "consola",
    before: "Vineri seara, meciul tău s-a oprit la pauză.",
    after: "Meciul poate continua. De unde ai rămas.",
    sight: "Un PS5 stins, lângă un televizor negru. Apoi aprins, cu meciul pe ecran.",
    repairs: "PlayStation, Xbox și altele. Le desfacem, le verificăm și îți spunem ce au.",
  },
  {
    id: "desktop",
    name: "PC și laptopuri",
    tiny: "PC, laptop",
    scene: "laptop",
    before: "Licența ta e înăuntru. Predarea e luni.",
    after: "Fișierul se deschide. Poți respira.",
    sight: "Un laptop cu ecranul crăpat, pe un birou plin de foi. Apoi deschis la ultimul capitol.",
    repairs: "Gaming: reparații, modding, configurare. Laptopuri: display, tastatură, porturi, mufe. Curățăm și refacem lipiturile plăcii video.",
  },
  {
    id: "audio-tv",
    name: "Audio, TV și GPS",
    tiny: "Audio, TV",
    scene: "audio",
    before: "De când a tăcut, e prea liniște la tine.",
    after: "Apeși play și casa ta sună din nou.",
    sight: "Căști și un radio stins, la lumina lunii. Apoi scala radioului luminează.",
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

/** The way of a repair through the shop. `print` is what the service ticket says once a stage is done, `stamp` the time on the example. */
export const journey = [
  { id: "predare", name: "Predare aparat", text: "Ne lași aparatul și primești bonul de service.", print: "Aparat primit, bon emis", stamp: "Lu 09:12" },
  { id: "diagnostic", name: "Diagnostic & Piese", text: "Căutăm defectul. Dacă trebuie o piesă, o comandăm.", print: "Defect găsit, ecran pregătit", stamp: "Lu 11:40" },
  { id: "lucru", name: "În lucru", text: "Tehnicianul lucrează la el.", print: "Ecran înlocuit", stamp: "Lu 15:05" },
  { id: "verificare", name: "Verificare finală", text: "Îl mai verificăm o dată, cap-coadă.", print: "Touch, sunet, camere, încărcare", stamp: "Ma 10:20" },
  { id: "gata", name: "Gata de ridicare", text: "E reparat. Vii și îl ridici.", print: "Te așteaptă la magazin", stamp: "Ma 10:45" },
] as const;

/** The ticket in the status section. It is an example, says so, and may never look like somebody's real one. */
export const sample = {
  kind: "Bon de service",
  mark: "Exemplu",
  device: "Telefon, ecran spart",
  done: "Gata de ridicare",
  note: ["Bonul de aici e un exemplu. Pentru aparatul tău, sună la", "și îți spunem în ce etapă e."],
} as const;

/**
 * Payment-terminal partner. QIWI Romania SRL (CUI 25799133) became StartPay Services
 * S.R.L. in August 2023. If the shop rebrands the terminal, change `label` and `name`:
 * the heading, the terminal's screen and the menu follow.
 */
export const paymentPartner = {
  label: "Partener QIWI",
  name: "QIWI",
  intro: "Încarci creditul, plătești factura și pleci. Terminalul e în magazin.",
};

export type PaymentService = {
  id: "credit" | "facturi" | "auto" | "paysafecard" | "jocuri" | "altele";
  name: string;
  detail: string;
  /** What the service's own page on the terminal says: what can be paid, and how it goes. */
  pays: string[];
  steps: [string, string, string];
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
    steps: ["Alegi rețeaua", "Scrii numărul de telefon și suma", "Plătești și păstrezi chitanța"],
    enabled: true,
    needsConfirmation: "the order of the steps",
  },
  {
    id: "facturi",
    name: "Plată facturi",
    detail: "direct la terminal",
    pays: ["Furnizorii din meniul terminalului"],
    steps: ["Aduci factura și alegi furnizorul", "Introduci datele de pe factură", "Plătești și păstrezi chitanța"],
    enabled: true,
    needsConfirmation: "which suppliers the terminal lists, to name them here",
  },
  {
    id: "auto",
    name: "Rovinietă & RCA",
    detail: "și amenzi de circulație",
    pays: ["Rovinietă", "RCA", "Amenzi de circulație"],
    steps: ["Vii cu actele mașinii", "Alegi ce vrei să plătești", "Plătești și păstrezi chitanța"],
    enabled: true,
    needsConfirmation: "which papers a client should bring",
  },
  {
    id: "paysafecard",
    name: "Paysafecard",
    detail: "vouchere",
    pays: ["Vouchere paysafecard"],
    steps: ["Alegi valoarea voucherului", "Plătești la terminal", "Primești codul"],
    enabled: true,
    needsConfirmation: "the values on sale and how the code is handed over",
  },
  {
    id: "jocuri",
    name: "Coduri jocuri",
    detail: "Steam și altele",
    pays: ["Steam", "Alte platforme de jocuri"],
    steps: ["Alegi platforma", "Alegi valoarea codului", "Plătești și primești codul"],
    enabled: true,
    needsConfirmation: "the platforms besides Steam",
  },
  {
    id: "altele",
    name: "Alte servicii",
    detail: "întreabă în magazin",
    pays: ["Restul serviciilor din terminal"],
    steps: ["Ne spui ce vrei să plătești", "Căutăm împreună în meniu", "Plătești și păstrezi chitanța"],
    enabled: true,
  },
];

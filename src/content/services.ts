export type DeviceId = "smartphone" | "tablet" | "laptop" | "console" | "desktop" | "audio-tv";

/** Repairs come from profygsm.ro, except consoles, which come from the project brief. */
export const devices: {
  id: DeviceId;
  name: string;
  /** On the selector. */
  short: string;
  /** On a phone's selector, where three stand side by side, if `short` is too long for it. */
  tiny?: string;
  repairs: string;
}[] = [
  {
    id: "smartphone",
    name: "Smartphone-uri",
    short: "iPhone și telefoane",
    tiny: "Telefoane",
    repairs: "Ecrane, baterii, mufe, carcase. Și plăci de bază care au făcut baie.",
  },
  {
    id: "tablet",
    name: "Tablete",
    short: "Tablete",
    repairs: "Ecran, touchscreen, baterie, suport SIM și reparații la placa de bază.",
  },
  {
    id: "laptop",
    name: "Laptopuri",
    short: "Laptopuri",
    repairs: "Display, tastatură, porturi și mufe. Curățăm și refacem lipiturile plăcii video.",
  },
  {
    id: "console",
    name: "Console",
    short: "Console PS5",
    repairs: "PlayStation, Xbox și altele. Le desfacem, le verificăm și îți spunem ce au.",
  },
  {
    id: "desktop",
    name: "Desktop Gaming",
    short: "Desktop Gaming",
    tiny: "PC Gaming",
    repairs: "Reparații, modding și configurare pentru calculatoare de gaming.",
  },
  {
    id: "audio-tv",
    name: "Audio, TV și GPS",
    short: "Audio și TV",
    repairs: "Aparate audio, televizoare și GPS: mufe, acumulatori, soft și hărți.",
  },
];

/** The three chapters of the pinned sequence, in order. */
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

/** The way of a repair through the shop, from left to right. */
export const journey = [
  { id: "predare", name: "Predare aparat", text: "Ne lași aparatul și primești bonul de service." },
  { id: "diagnostic", name: "Diagnostic & Piese", text: "Căutăm defectul. Dacă trebuie o piesă, o comandăm." },
  { id: "lucru", name: "În lucru", text: "Tehnicianul lucrează la el." },
  { id: "verificare", name: "Verificare finală", text: "Îl mai verificăm o dată, cap-coadă." },
  { id: "gata", name: "Gata de ridicare", text: "E reparat. Vii și îl ridici." },
] as const;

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

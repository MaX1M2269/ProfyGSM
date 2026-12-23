export type DeviceId = "smartphone" | "tablet" | "laptop" | "console" | "desktop" | "audio-tv";

/** Repairs come from profygsm.ro, except consoles, which come from the project brief. */
export const devices: { id: DeviceId; name: string; short: string; repairs: string }[] = [
  {
    id: "smartphone",
    name: "Smartphone-uri",
    short: "iPhone și telefoane",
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

/**
 * Payment-terminal partner. QIWI Romania SRL (CUI 25799133) became StartPay Services
 * S.R.L. in August 2023. If the shop rebrands the terminal, change `label` and `name`:
 * the heading, the kiosk's own display and the menu follow.
 */
export const paymentPartner = {
  label: "Partener QIWI",
  name: "QIWI",
  intro: "Încarci creditul, plătești factura și pleci. Terminalul e în magazin.",
};

export type PaymentService = {
  name: string;
  detail: string;
  /** Set to false to take the line off the page. */
  enabled: boolean;
  /** Still to be confirmed with the shop. Shown on the page, reported by `npm run verify`. */
  needsConfirmation?: boolean;
};

export const paymentServices: PaymentService[] = [
  { name: "Încărcare credit", detail: "Orange, Vodafone, Digi", enabled: true },
  { name: "Paysafecard", detail: "vouchere", enabled: true },
  { name: "Plată facturi", detail: "direct la terminal", enabled: true },
  { name: "Coduri jocuri", detail: "Steam și altele", enabled: true },
  { name: "Rovinietă și RCA", detail: "și amenzi de circulație", enabled: true },
  { name: "Alte servicii", detail: "întreabă în magazin", enabled: true },
];

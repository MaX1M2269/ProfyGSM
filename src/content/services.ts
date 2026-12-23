export type DeviceId = "phone" | "tablet" | "laptop" | "desktop" | "console" | "gps";

/** Repairs come from profygsm.ro, except consoles, which come from the project brief. */
export const devices: { id: DeviceId; name: string; repairs: string }[] = [
  {
    id: "phone",
    name: "Smartphone-uri",
    repairs:
      "Ecrane, baterii, mufe de încărcare, carcase, butoane, microfoane și difuzoare. Reparăm și plăci de bază care au avut contact cu lichide.",
  },
  {
    id: "tablet",
    name: "Tablete",
    repairs:
      "Ecrane, touchscreen, suport SIM, baterii și carcase, pe lângă resoftări, decodări și reparații la placa de bază.",
  },
  {
    id: "laptop",
    name: "Laptopuri",
    repairs:
      "Display, tastatură, porturi USB, mufe și carcasă. Curățăm, refacem lipiturile plăcii video și instalăm sistemul de operare.",
  },
  {
    id: "desktop",
    name: "PC-uri desktop",
    repairs: "Reparații, modding și configurare pentru calculatoare de gaming.",
  },
  {
    id: "console",
    name: "Console de jocuri",
    repairs: "Xbox și alte console. Spune-ne ce face sau ce nu mai face, iar noi o deschidem și o verificăm.",
  },
  {
    id: "gps",
    name: "GPS, audio și TV",
    repairs:
      "Soft și hărți pentru GPS, mufe și acumulatori. Intervenim și la stații audio HiFi, televizoare și aparate de redare.",
  },
];

export const disciplines = {
  hardware: {
    title: "Microlipire și hardware",
    body: "Chip de încărcare, chip de touch, reflow, plăci atinse de lichide. Lucrăm la nivel de componentă, sub microscop, cu stații Weller și JBC.",
  },
  software: {
    title: "Software",
    body: "Instalăm și reconfigurăm sisteme de operare pe telefon, tabletă și laptop. Facem backup, recuperăm date și aducem firmware-ul la zi.",
  },
  unlocking: {
    title: "Decodări",
    body: "Vrei să folosești telefonul cu altă rețea sau ai uitat codul de securitate? Rezolvăm pentru Apple, Samsung, Huawei, Nokia, LG și altele.",
  },
  accessories: {
    title: "Accesorii",
    body: "Huse de silicon, din piele sau flip, încărcătoare originale, cabluri de date, handsfree, suporturi auto și carduri. Sunt prea multe de înșirat, așa că treci să le vezi.",
  },
} as const;

/** As listed on profygsm.ro. Text only: no brand logos are in raw_GSM. */
export const brands = [
  "Apple", "Samsung", "Huawei", "Xiaomi", "Nokia", "Sony", "Motorola", "Google", "Microsoft", "HTC",
  "LG", "Lenovo", "Asus", "Acer", "Dell", "HP", "Toshiba", "BenQ", "Meizu", "BlackBerry",
] as const;

/**
 * Payment-terminal partner.
 *
 * QIWI Romania SRL (CUI 25799133) became StartPay Services S.R.L. in August
 * 2023. Until the shop confirms which name it uses, `label` shows both.
 */
export const paymentPartner = {
  label: "Partener StartPay (fost Qiwi)",
  receiptName: "StartPay (fost Qiwi)",
  intro: "Încarci creditul, plătești factura și pleci. Terminalul e în magazin, la numărul 95.",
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
  { name: "Bitcoin și Ethereum", detail: "întreabă în magazin", enabled: true, needsConfirmation: true },
];

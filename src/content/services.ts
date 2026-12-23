import type { ModelSlot } from "../three/models.ts";

export type DeviceId = Exclude<ModelSlot, "payment-terminal" | "smartphone-exploded">;

/** Repairs come from profygsm.ro, except consoles, which come from the project brief. */
export const devices: { id: DeviceId; name: string; repairs: string }[] = [
  {
    id: "smartphone",
    name: "Smartphone-uri",
    repairs: "Ecrane, baterii, mufe, carcase. Și plăci de bază care au făcut baie.",
  },
  {
    id: "tablet",
    name: "Tablete",
    repairs: "Ecran, touchscreen, baterie, suport SIM și reparații la placa de bază.",
  },
  {
    id: "laptop",
    name: "Laptopuri",
    repairs: "Display, tastatură, porturi și mufe. Curățăm și refacem lipiturile plăcii video.",
  },
  {
    id: "desktop",
    name: "PC-uri desktop",
    repairs: "Reparații, modding și configurare pentru calculatoare de gaming.",
  },
  {
    id: "console",
    name: "Console",
    repairs: "PlayStation, Xbox și altele. Le desfacem, le verificăm și îți spunem ce au.",
  },
  {
    id: "audio-tv",
    name: "Audio, TV și GPS",
    repairs: "Aparate audio, televizoare și GPS: mufe, acumulatori, soft și hărți.",
  },
];

export const disciplines = {
  hardware: {
    title: "Microlipire și hardware",
    body: "Chip de încărcare, chip de touch, plăci atinse de lichide. Lucrăm la nivel de componentă, sub microscop.",
  },
  unlocking: {
    title: "Decodări",
    body: "Vrei altă rețea sau ai uitat codul de securitate? Rezolvăm pentru Apple, Samsung, Huawei, Nokia, LG și altele.",
  },
  software: {
    title: "Software",
    body: "Reinstalăm sisteme, facem backup și recuperăm date.",
  },
  accessories: {
    title: "Accesorii",
    body: "Huse, încărcătoare, cabluri și suporturi auto. Treci să le vezi.",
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
  { name: "Bitcoin și Ethereum", detail: "întreabă în magazin", enabled: true, needsConfirmation: true },
];

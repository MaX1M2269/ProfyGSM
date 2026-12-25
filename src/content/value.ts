export const value = {
  title: "Reparat corect costă mai puțin decât nou.",
  text: "Mai întâi aflăm ce s-a stricat. Îți explicăm ce se poate repara și cât te costă. Tu decizi dacă mergem mai departe.",
  diagnosis: "Diagnosticare",
  price: "0 lei",
  note: "Verificarea e gratuită chiar dacă alegi să nu repari aparatul.",
} as const;

export const devices = ["Telefoane", "Tablete", "Laptopuri", "PC-uri", "Console", "Sisteme audio, TV și GPS"] as const;

// Public examples for phones when the repair is declined. Arron quotes an approximate fee.
export const diagnosticFees = [
  { lei: 50, source: "Arron", url: "https://www.arron.ro/service-gsm" },
  { lei: 100, source: "Belvedere GSM", url: "https://belvederegsm.ro/reparatii-iphone/" },
] as const;

/**
 * The grades of parts the shop offers, from the least to the most expensive, as given in the brief of
 * 26 December 2026. Only their order is known: no price is given here, because it depends on the device.
 */
export const parts = {
  title: "Variante de piese",
  text: "Alegi piesa potrivită pentru bugetul tău.",
  scale: "Cost relativ",
  tiers: [
    { name: "CH / Aftermarket", about: "Cel mai accesibil" },
    { name: "Premium / OEM", about: "Echilibru între preț și calitate" },
    { name: "Original recuperat", about: "Piesă originală, din alt aparat" },
    { name: "Original / Service Pack", about: "Piesă originală nouă" },
  ],
  note: "Cost relativ. Prețul exact îl afli după diagnosticare.",
} as const;

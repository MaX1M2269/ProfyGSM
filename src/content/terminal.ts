import { type PaymentService, paymentServices } from "./services.ts";

/** What the terminal's screen offers, on the 3D one, on its flat stand-in and to a screen reader alike. */
export const offered = paymentServices.filter((service) => service.enabled);

export const terminalWords = {
  sign: "Plăți și reîncărcări",
  kind: "Terminal de plată",
  question: "Ce vrei să plătești?",
  back: "Înapoi la meniu",
  pays: "Ce poți plăti",
  how: "Cum merge",
  show: "Arată-mi cum merge",
  again: "Încă o dată",
  notes: "BANCNOTE",
  card: "CARD",
  receipt: "CHITANȚĂ",
  /** On the paper that comes out. It must never pass for a real one. */
  demo: "DEMO",
  demoLines: ["Exemplu, fără valoare.", "Chitanța adevărată", "o primești în magazin."],
} as const;

/** Line drawings on a 24 grid. */
export const serviceIcons: Record<PaymentService["id"], string> = {
  credit: "M8 3.5h8a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 19V5A1.5 1.5 0 0 1 8 3.5ZM12 14.5V8.8M9.6 11 12 8.6l2.4 2.4M10.6 17.7h2.8",
  facturi: "M6 3.5h12v17l-2.4-1.6-1.8 1.6-1.8-1.6-1.8 1.6-1.8-1.6L6 20.5ZM9 8h6M9 11.3h6M9 14.6h3.4",
  auto: "M4 16.5v-3.4l1.9-5a2 2 0 0 1 1.9-1.3h8.4a2 2 0 0 1 1.9 1.3l1.9 5v3.4ZM4.6 12.6h14.8M7 16.5v1.9H5v-1.9M19 16.5v1.9h-2v-1.9M7.3 14.6h1.2M15.5 14.6h1.2",
  paysafecard: "M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6ZM10.2 11.2h3.6a.8.8 0 0 1 .8.8v2.2a.8.8 0 0 1-.8.8h-3.6a.8.8 0 0 1-.8-.8V12a.8.8 0 0 1 .8-.8ZM10.7 11.2v-.9a1.3 1.3 0 0 1 2.6 0v.9",
  jocuri: "M8 7.5h8c3 0 4.7 2.6 5 6.2.2 2.5-.8 3.8-2.2 3.8-1.8 0-2.5-2.7-4-2.7H9.2c-1.5 0-2.2 2.7-4 2.7-1.4 0-2.4-1.3-2.2-3.8.3-3.6 2-6.2 5-6.2ZM8.5 9.7v3M7 11.2h3M15.3 10.2h.01M17 12h.01",
  altele: "M6.5 6.5h.01M12 6.5h.01M17.5 6.5h.01M6.5 12h.01M12 12h.01M17.5 12h.01M6.5 17.5h.01M12 17.5h.01M17.5 17.5h.01",
};

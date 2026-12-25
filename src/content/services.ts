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

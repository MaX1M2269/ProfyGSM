/** As listed on profygsm.ro, plus the consoles from the brief. Text only: no brand logos are in raw_GSM. */
export const brands = {
  phones: ["Apple", "Samsung", "Huawei", "Xiaomi", "Google", "Nokia", "Motorola", "Sony", "HTC", "LG", "Meizu", "BlackBerry"],
  computers: ["Lenovo", "Asus", "Acer", "Dell", "HP", "Toshiba", "BenQ", "Microsoft", "PlayStation", "Xbox"],
} as const;

/** The five stages every repair goes through, whatever the device. */
export const journey = [
  { id: "predare", name: "La tejghea", text: "Ne arăți ce nu mai funcționează și îți dăm bonul de service." },
  { id: "diagnostic", name: "Diagnosticare", text: "Găsim cauza, verificăm ce piese sunt necesare și îți spunem cât ar costa reparația." },
  { id: "lucru", name: "Reparație", text: "Cu acordul tău, trecem la lucru. În funcție de defect, refacem un contact sau înlocuim piesa." },
  { id: "verificare", name: "Testare", text: "Repetăm testele care au scos la iveală problema, ca să ne asigurăm că am rezolvat-o." },
  { id: "gata", name: "Ridicare", text: "Vii cu bonul de service și verificăm împreună aparatul înainte să îl iei acasă." },
] as const;

export const journeyWords = {
  intro: "De la primul test până la ridicare, știi ce urmează.",
  call: "Ai lăsat deja un aparat la noi? Numărul de pe bon ne ajută să găsim rapid fișa reparației.",
} as const;

export const paymentPartner = {
  label: "Partener StartPay",
  name: "StartPay",
  intro: "Ai o factură de plătit sau o cartelă de încărcat? Găsești terminalul în magazin.",
  note: "Oferta StartPay poate varia de la un terminal la altul.",
};

export type PaymentService = {
  id: "credit" | "facturi" | "auto" | "paysafecard" | "jocuri" | "altele";
  name: string;
  detail: string;
  pays: string[];
  enabled: boolean;
};

// Examples from https://startpay.ro/servicii. The local terminal determines availability.
export const paymentServices: PaymentService[] = [
  {
    id: "credit",
    name: "Încărcare credit",
    detail: "Reîncarci o cartelă preplătită, pentru tine sau pentru cineva drag.",
    pays: ["Orange", "Vodafone", "Digi"],
    enabled: true,
  },
  {
    id: "facturi",
    name: "Plată facturi",
    detail: "Poți achita facturi de electricitate, gaze sau internet.",
    pays: ["E.ON Energie", "Hidroelectrica", "Digi"],
    enabled: true,
  },
  {
    id: "auto",
    name: "Rovinietă & RCA",
    detail: "Cumperi rovinieta, închei o poliță RCA sau plătești trecerea podului de la Fetești.",
    pays: ["Rovinietă", "RCA", "Taxa de pod la Fetești"],
    enabled: true,
  },
  {
    id: "paysafecard",
    name: "Paysafecard",
    detail: "Cumperi un cod preplătit pentru plăți online pe site-urile care acceptă Paysafecard.",
    pays: ["Voucher preplătit", "Cod PIN", "Plată fără card bancar"],
    enabled: true,
  },
  {
    id: "jocuri",
    name: "Coduri jocuri",
    detail: "Adaugi credit în contul de joc sau cumperi un card cadou pentru consolă.",
    pays: ["Steam Wallet", "PlayStation", "Xbox", "Nintendo"],
    enabled: true,
  },
  {
    id: "altele",
    name: "Alte servicii",
    detail: "Poți cumpăra și carduri cadou pentru cărți, filme sau cumpărături online.",
    pays: ["Cărturești", "Netflix", "eMAG", "IKEA"],
    enabled: true,
  },
];

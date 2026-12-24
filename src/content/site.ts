import { paymentPartner, specialties } from "./services.ts";

/** Verified business facts. Everything on the page reads from here. */

/**
 * The repair-tracking app on profygsm.ro answered 404 when checked on
 * 23 December 2026. Set this to `true` once the shop restores it: StatusAction,
 * which no section shows for now, then links straight to `links.statusApp`.
 */
export const statusAppLive: boolean = false;

export const links = {
  statusApp: "https://www.profygsm.ro/client/start.html",
  facebook: "https://www.facebook.com/profygsm/",
  googleListing: "https://www.google.com/maps?cid=10145241194401000974",
  directions:
    "https://www.google.com/maps/dir/?api=1&destination=Profy%20GSM%2C%20Bulevardul%20Tudor%20Vladimirescu%2095%2C%20700312%20Ia%C8%99i",
  privacy: "https://www.profygsm.ro/politica-de-confidentialitate/",
  mapCredit: "https://www.openstreetmap.org/copyright",
} as const;

export const site = {
  name: "ProfyGSM",
  tagline: "Service și Reparații",
  motto: "Best GSM Solutions",
  phone: { display: "0746 277 555", href: "tel:+40746277555" },
  email: "profygsm@gmail.com",
  address: {
    street: "Bulevardul Tudor Vladimirescu 95",
    detail: "Scara B, parter",
    city: "700312 Iași",
    landmark: "Vizavi de stația de autobuz din Bucșinescu.",
  },
} as const;

/** `days` uses JavaScript weekday numbers: 0 is Sunday. */
export const hours = [
  { label: "Luni – vineri", days: [1, 2, 3, 4, 5], open: "09:00", close: "18:00" },
  { label: "Sâmbătă", days: [6], open: "09:00", close: "14:00" },
  { label: "Duminică", days: [0], open: null, close: null },
] as const;

/** `within`: a place inside another section, listed under it. The hero plays the three specialties. */
export const sections: readonly { id: string; label: string; within?: string }[] = [
  { id: "acasa", label: "Acasă" },
  ...specialties.map(({ id, title }) => ({ id, label: title, within: "acasa" })),
  { id: "servicii", label: "Reparăm" },
  { id: "despre", label: "Povestea" },
  { id: "qiwi", label: paymentPartner.label },
  { id: "premii", label: "Premii" },
  { id: "recenzii", label: "Recenzii" },
  { id: "status", label: "Status reparație" },
  { id: "locatie", label: "Locație" },
  { id: "marci", label: "Mărci" },
  { id: "contact", label: "Contact" },
];

/** Places that were on the page once. Old links to them lead to what took over. */
export const moved: Readonly<Record<string, string>> = { specializari: "decodari" };

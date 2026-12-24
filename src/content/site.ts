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
  /** To the door itself: the place of number 95 on OpenStreetMap, see position in iasi.generated.ts. */
  waze: "https://www.waze.com/ul?ll=47.15861%2C27.60162&navigate=yes",
  appleMaps: "https://maps.apple.com/?daddr=47.15861,27.60162&dirflg=d",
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

/**
 * Days on which the shop is closed whatever the weekday, so that the light at the foot of the page never
 * says "Deschis" on Christmas. "MM-DD" comes back every year, "YYYY-MM-DD" is one single day.
 *
 * These are Romania's legal holidays with a fixed date. Change them to what the shop really does: take a
 * line out if it works that day, or add one for a bridge day or a holiday of its own. Not in the list,
 * because their dates move every year: Good Friday, Easter Monday and Pentecost Monday.
 */
export const closedDates: readonly string[] = [
  "01-01", "01-02", // Anul Nou
  "01-06", "01-07", // Boboteaza, Sfântul Ion
  "01-24", // Ziua Unirii Principatelor
  "05-01", // Ziua Muncii
  "06-01", // Ziua Copilului
  "08-15", // Adormirea Maicii Domnului
  "11-30", // Sfântul Andrei
  "12-01", // Ziua Națională
  "12-25", "12-26", // Crăciunul
];

/** `within`: a place inside another section, listed under it. The hero plays the three specialties. */
export const sections: readonly { id: string; label: string; within?: string }[] = [
  { id: "acasa", label: "Acasă" },
  ...specialties.map(({ id, title }) => ({ id, label: title, within: "acasa" })),
  { id: "servicii", label: "Reparăm" },
  { id: "despre", label: "Povestea" },
  { id: "qiwi", label: paymentPartner.label },
  { id: "premii", label: "Premii" },
  { id: "status", label: "Status reparație" },
  { id: "locatie", label: "Locație" },
  { id: "marci", label: "Mărci" },
  { id: "recenzii", label: "Recenzii" },
  { id: "contact", label: "Contact" },
];

/** Places that were on the page once. Old links to them lead to what took over. */
export const moved: Readonly<Record<string, string>> = { specializari: "decodari" };

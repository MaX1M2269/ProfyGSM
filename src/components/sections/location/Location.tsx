import { Logo } from "@/components/brand/Logo";
import { places } from "@/content/iasi.generated";
import { links, site } from "@/content/site";
import { CityMap } from "./CityMap";
import styles from "./Location.module.css";

/** What people in Iași steer by. `side` is where the name stands, clear of its neighbours. */
const landmarks: { id: Exclude<keyof typeof places, "shop" | "bucsinescu">; name: string; side: "up" | "down" | "left" | "right" }[] = [
  { id: "tgCucu", name: "Tg. Cucu", side: "right" },
  { id: "palas", name: "Palas", side: "up" },
  { id: "poduRos", name: "Podu Roș", side: "right" },
  { id: "podulTudor", name: "Podul Tudor", side: "left" },
  { id: "iulius", name: "Iulius Mall", side: "right" },
  { id: "campus", name: "Campusul Tudor Vladimirescu", side: "up" },
];
const near = ["iulius", "campus", "palas", "tgCucu", "poduRos"] as const;
const nameOf = (id: string) => landmarks.find((one) => one.id === id)!.name;
const far = (metres: number) => (metres < 1000 ? `${metres} m` : `${(metres / 1000).toFixed(1).replace(".", ",")} km`);
const ways = [
  { name: "Google Maps", href: links.directions },
  { name: "Waze", href: links.waze },
  { name: "Apple Maps", href: links.appleMaps },
];

/**
 * Iași around the shop, from real geometry (scripts/sync-map.mjs). The address, the way there and what is
 * nearby are plain text, there before the map is and without it. The pin is a link to the shop's own place
 * on Google Maps.
 */
export function Location() {
  const { address, name } = site;
  return (
    <section id="locatie" className={styles.location} aria-label="Locație">
      <CityMap>
        <div data-card className={styles.card}>
          <h2>La noi, în Tudor</h2>
          <address>
            <strong>{address.street}</strong>
            <br />
            {address.detail}, {address.city}
          </address>
          <p className={styles.across}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4.5h12A1.5 1.5 0 0 1 19.5 6v11H4.5V6A1.5 1.5 0 0 1 6 4.5ZM4.5 11.5h15M7 17v2.5M17 17v2.5M7.5 14.3h.01M16.5 14.3h.01" />
            </svg>
            {address.landmark}
          </p>
          <ul className={styles.ways} aria-label="Direcții">
            {ways.map(({ name: app, href }) => (
              <li key={app}>
                <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Direcții în ${app}, într-o filă nouă`}>
                  {app}
                </a>
              </li>
            ))}
          </ul>
          <dl className={styles.near}>
            {near.map((id) => (
              <div key={id}>
                <dt>{nameOf(id)}</dt>
                <dd className="mono">{far(places[id].away)}</dd>
              </div>
            ))}
          </dl>
          <p className={styles.note}>
            <span>Distanțe în linie dreaptă. </span>
            <a href={links.mapCredit} target="_blank" rel="noopener noreferrer">
              © OpenStreetMap
            </a>
          </p>
        </div>

        <div className={styles.marks}>
          {landmarks.map(({ id, name: place, side }) => (
            <span key={id} data-place={id} data-side={side} className={styles.mark} aria-hidden="true">
              <i />
              <span data-words>{place}</span>
            </span>
          ))}
          <span data-place="bucsinescu" className={styles.stop} aria-hidden="true">
            <i>
              <svg viewBox="0 0 24 24">
                <path d="M6 4.5h12A1.5 1.5 0 0 1 19.5 6v11H4.5V6A1.5 1.5 0 0 1 6 4.5ZM4.5 11.5h15M7 17v2.5M17 17v2.5" />
              </svg>
            </i>
            <span data-words>Stația Bucșinescu</span>
          </span>
          <a
            data-place="shop"
            className={styles.shop}
            href={links.googleListing}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${name}, ${address.street}, vizavi de stația Bucșinescu. Deschide în Google Maps, într-o filă nouă.`}
          >
            <span className={styles.pulse} />
            <span className={styles.marker}>
              <svg viewBox="0 0 48 60" aria-hidden="true">
                <path d="M24 59C20 50 3 40 3 23.5a21 21 0 0 1 42 0C45 40 28 50 24 59Z" />
              </svg>
              <Logo wordmark={false} />
            </span>
            <span data-words className={styles.sign}>
              <strong>{name}</strong>
              <span>nr. 95, scara B</span>
            </span>
          </a>
        </div>
      </CityMap>
    </section>
  );
}

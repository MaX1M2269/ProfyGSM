import type { CSSProperties } from "react";
import { Logo } from "@/components/brand/Logo";
import { SHEET, spots, type Street, streets } from "@/content/iasi.generated";
import { links, site } from "@/content/site";
import { Plan } from "./Plan";
import styles from "./Location.module.css";

/** When each layer starts, what its farthest street waits for, and how long one stroke takes: shares of the scroll. */
const pace: Record<keyof typeof streets, [start: number, wait: number, stroke: number]> = {
  river: [0, 0, 0.5],
  artery: [0.04, 0.34, 0.4],
  major: [0.12, 0.4, 0.34],
  minor: [0.2, 0.46, 0.3],
  boulevard: [0.34, 0.1, 0.42],
};
const place = ({ x, y }: { x: number; y: number }): CSSProperties => ({ left: `${(x * 100).toFixed(2)}%`, top: `${(y * 100).toFixed(2)}%` });

const Layer = ({ name, lines }: { name: keyof typeof streets; lines: Street[] }) => {
  const [start, wait, stroke] = pace[name];
  return (
    <g className={styles[name]}>
      {lines.map(({ d, wait: far }) => (
        <path key={d.slice(0, 24)} d={d} pathLength={1} data-from={(start + wait * far).toFixed(3)} data-for={stroke} />
      ))}
    </g>
  );
};

/**
 * Iași around the shop, from real street geometry (scripts/sync-map.mjs) and nothing else: no
 * map service, no tiles, no script of anyone's. The streets draw themselves outwards from the shop
 * as the page scrolls. The pin is a link to the shop's own place on Google Maps.
 */
export function Location() {
  const [street, landmark] = [site.address.street.replace("Bulevardul", "Bd."), site.address.landmark.replace(/\.$/, "")];
  return (
    <section id="locatie" className={`chapter ${styles.location}`} aria-label="Locație">
      <div className="wrap intro">
        <h2>Unde ne găsești</h2>
      </div>
      <Plan className={styles.view!}>
        <div className={styles.sheet}>
          <svg viewBox={`0 0 ${SHEET} ${SHEET}`} aria-hidden="true">
            {(["river", "minor", "major", "artery", "boulevard"] as const).map((name) => (
              <Layer key={name} name={name} lines={streets[name]} />
            ))}
          </svg>
          <div className={styles.names} aria-hidden="true">
            <span data-name="bahlui" style={place({ x: 0.505, y: 0.6035 })}>
              Bahlui
            </span>
            <span data-name="palas" style={place(spots.palas)}>
              <i />
              Palas
            </span>
            <span data-name="podu-ros" style={place(spots.poduRos)}>
              <i />
              Podu Roș
            </span>
            <span data-name="iulius" style={place(spots.iulius)}>
              <i />
              Iulius Mall
            </span>
          </div>
          <a
            className={styles.pin}
            style={place(spots.shop)}
            href={links.googleListing}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${site.name} · ${street}, ${landmark.toLowerCase().replace("bucșinescu", "Bucșinescu")}. Deschide în Google Maps, într-o filă nouă.`}
          >
            <span className={styles.pulse} />
            <span className={styles.marker}>
              <svg viewBox="0 0 48 60" aria-hidden="true">
                <path d="M24 59C20 50 3 40 3 23.5a21 21 0 0 1 42 0C45 40 28 50 24 59Z" />
              </svg>
              <Logo wordmark={false} />
            </span>
            <span className={styles.card}>
              <strong>
                {site.name} · {street}
              </strong>
              <span>{landmark}</span>
            </span>
          </a>
        </div>
      </Plan>
      <a className={styles.credit} href={links.mapCredit} target="_blank" rel="noopener noreferrer">
        © OpenStreetMap
      </a>
    </section>
  );
}

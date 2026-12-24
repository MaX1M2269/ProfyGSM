import { logoPaths } from "@/components/brand/logo-paths";
import { links, site } from "@/content/site";
import styles from "./Contact.module.css";
import { CopyNumber } from "./CopyNumber";
import { Curtain } from "./Curtain";
import { Hours } from "./Hours";
import { OpenNow } from "./OpenNow";
import { PhoneNumber } from "./PhoneNumber";

/** The end of the page: the light goes down, the number stays on. */
export function Contact() {
  const { address, email, phone } = site;
  return (
    <section id="contact" className={styles.contact} aria-label="Contact">
      <Curtain>
        <div className={styles.top}>
          <div>
            <OpenNow />
            <h2>Sună sau treci pe la noi.</h2>
          </div>
          <p>Spune-ne ce a pățit aparatul tău. Îți zicem cinstit ce se poate face.</p>
        </div>

        <div className={styles.number}>
          <PhoneNumber />
          <CopyNumber />
        </div>

        <div className={styles.details}>
          <div>
            <h3>Adresă</h3>
            <address>
              {address.street}
              <br />
              {address.detail}, {address.city}
            </address>
            <p>{address.landmark}</p>
          </div>
          <div>
            <h3>Program</h3>
            <Hours />
          </div>
          <div>
            <h3>E-mail</h3>
            <a className={styles.link} href={`mailto:${email}`}>
              {email}
            </a>
          </div>
          <div>
            <h3>Ne găsești</h3>
            <ul className={styles.ways}>
              <li>
                <a data-main href={phone.href}>
                  Apel
                </a>
              </li>
              <li>
                <a href={links.directions} target="_blank" rel="noopener noreferrer">
                  Direcții
                </a>
              </li>
              <li>
                <a href={links.facebook} target="_blank" rel="noopener noreferrer">
                  Facebook
                </a>
              </li>
            </ul>
          </div>
        </div>

        <footer className={styles.footer}>
          <p>© 2026 {site.name}</p>
          <a className={styles.link} href={links.privacy} target="_blank" rel="noopener noreferrer">
            Politica de confidențialitate
          </a>
        </footer>

        {/* The letters of the logo itself, from edge to edge, standing on the edge of the page. */}
        <svg className={styles.wordmark} viewBox="460 1209 788 104" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
          <defs>
            <linearGradient id="wordmark-light" x2="0" y2="1">
              <stop offset="0" stopColor="#3b4590" />
              <stop offset="1" stopColor="#1d2250" />
            </linearGradient>
          </defs>
          <path d={logoPaths.wordProfy} />
          <path d={logoPaths.wordGsm} />
        </svg>
      </Curtain>
    </section>
  );
}

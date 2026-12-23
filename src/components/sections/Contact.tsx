import action from "@/components/Action.module.css";
import { links, site } from "@/content/site";
import styles from "./Contact.module.css";
import { Hours } from "./Hours";
import { PhoneNumber } from "./PhoneNumber";

export function Contact() {
  const { address, email, phone } = site;
  return (
    <section id="contact" className={`chapter ${styles.contact}`} aria-label="Contact">
      <div className="wrap intro">
        <h2>Sună sau treci pe la noi.</h2>
      </div>
      <PhoneNumber />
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
              <a className={`${action.action} ${action.navy}`} href={phone.href}>
                Apel
              </a>
            </li>
            <li>
              <a className={`${action.action} ${action.line}`} href={links.directions} target="_blank" rel="noopener">
                Direcții
              </a>
            </li>
            <li>
              <a className={`${action.action} ${action.line}`} href={links.facebook} target="_blank" rel="noopener">
                Facebook
              </a>
            </li>
          </ul>
        </div>
      </div>
      <footer className={styles.footer}>
        <p>© 2026 {site.name}</p>
        <a className={styles.link} href={links.privacy} target="_blank" rel="noopener">
          Politica de confidențialitate
        </a>
      </footer>
    </section>
  );
}

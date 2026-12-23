import action from "@/components/Action.module.css";
import { links, site } from "@/content/site";
import styles from "./Contact.module.css";
import { Hours } from "./Hours";
import { PhoneNumber } from "./PhoneNumber";

export function Contact() {
  const { address, email, phone } = site;
  return (
    <section id="contact" className={styles.contact} aria-label="Contact">
      <div className="wrap intro">
        <h2>Sună sau treci pe la noi.</h2>
      </div>
      <PhoneNumber />
      <div className={`wrap ${styles.details}`}>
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
          <a className={styles.email} href={`mailto:${email}`}>
            {email}
          </a>
        </div>
        <div>
          <h3>Hartă și apel</h3>
          <div className={styles.actions}>
            <a className={`${action.action} ${action.navy}`} href={links.directions} target="_blank" rel="noopener">
              Arată drumul
            </a>
            <a className={`${action.action} ${action.line}`} href={phone.href}>
              Sună acum
            </a>
          </div>
        </div>
      </div>
      <footer className={styles.footer}>
        <p>© 2026 ProfyGSM</p>
        <a href={links.privacy} target="_blank" rel="noopener">
          Politica de confidențialitate
        </a>
      </footer>
    </section>
  );
}

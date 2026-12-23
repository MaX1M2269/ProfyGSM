import Image from "next/image";
import businessCards from "@/assets/shop/business-cards.jpg";
import action from "@/components/Action.module.css";
import { links, site } from "@/content/site";
import { Hours } from "./Hours";
import styles from "./Contact.module.css";

export function Contact() {
  const { address, email, phone } = site;
  return (
    <section id="contact" className={styles.contact} aria-label="Contact">
      <div className={`grid ${styles.top}`}>
        <h2>Vino cu el sau sună întâi.</h2>
      </div>
      <a className={styles.phone} href={phone.href}>
        {phone.display}
      </a>
      <div className={`grid ${styles.details}`}>
        <div className={styles.address}>
          <h3>Adresă</h3>
          <address>
            {address.street}
            <br />
            {address.detail}
            <br />
            {address.city}
          </address>
          <p>{address.landmark}</p>
          <a className={`${action.action} ${action.navy}`} href={links.directions} target="_blank" rel="noopener">
            Arată drumul pe hartă
          </a>
        </div>
        <div className={styles.hours}>
          <h3>Program</h3>
          <Hours />
          <h3 className={styles.emailTitle}>E-mail</h3>
          <a className={styles.email} href={`mailto:${email}`}>
            {email}
          </a>
        </div>
        <Image
          className={styles.cards}
          src={businessCards}
          alt="Cărți de vizită ProfyGSM pe tejgheaua magazinului"
          sizes="(max-width: 1023px) 100vw, 46vw"
        />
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

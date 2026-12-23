import action from "@/components/Action.module.css";
import { RepairStatus } from "@/components/graphics/RepairStatus";
import { StatusAction } from "@/components/StatusAction";
import { links, site } from "@/content/site";
import styles from "./News.module.css";

export function News() {
  return (
    <section id="noutati" className={styles.news} aria-label="Noutăți">
      <div className={styles.status}>
        <div className={styles.copy}>
          <h2>Poți verifica statusul reparației în timp real</h2>
          <p>
            Introdu numărul bonului și numărul tău de telefon. Afli dacă dispozitivul e în lucru, dacă a ajuns piesa sau
            dacă e gata de ridicat.
          </p>
          <div className={styles.actions}>
            <StatusAction />
            <p>
              Sau sună-ne cu numărul bonului: <a href={site.phone.href}>{site.phone.display}</a>
            </p>
          </div>
        </div>
        <RepairStatus className={styles.graphic} />
      </div>
      <div className={styles.social}>
        <h2>Ultimele noastre știri pe rețelele de socializare</h2>
        <div>
          <p>Programul de sărbători și noutățile din magazin apar pe pagina noastră de Facebook.</p>
          <a className={`${action.action} ${action.light}`} href={links.facebook} target="_blank" rel="noopener">
            Deschide Facebook
          </a>
        </div>
      </div>
    </section>
  );
}

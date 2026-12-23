import action from "@/components/Action.module.css";
import { StatusAction } from "@/components/StatusAction";
import { links, site } from "@/content/site";
import styles from "./News.module.css";
import { RepairStatus } from "./RepairStatus";

export function News() {
  return (
    <section id="noutati" className={styles.news} aria-label="Noutăți">
      <div className="wrap intro">
        <h2>Poți verifica statusul reparației în timp real</h2>
      </div>
      <RepairStatus />
      <div className={`wrap ${styles.pair}`}>
        <div>
          <h3>Verifică reparația</h3>
          <p>
            Ai nevoie de numărul bonului și de telefonul tău. Sau sună-ne:{" "}
            <a href={site.phone.href}>{site.phone.display}</a>.
          </p>
          <StatusAction />
        </div>
        <div>
          <h3>Știri pe Facebook</h3>
          <p>Programul de sărbători și noutățile din magazin apar întâi acolo.</p>
          <a className={`${action.action} ${action.light}`} href={links.facebook} target="_blank" rel="noopener">
            Deschide Facebook
          </a>
        </div>
      </div>
    </section>
  );
}

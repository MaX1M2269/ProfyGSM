import action from "@/components/Action.module.css";
import { Logo } from "@/components/brand/Logo";
import { links, site, statusAppLive } from "@/content/site";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section id="acasa" className={styles.hero} aria-label="Acasă">
      <Logo className={styles.mark} />
      <div className={styles.copy}>
        <h1>
          <span className={styles.name}>{site.name}</span> <span className={styles.tagline}>{site.tagline}</span>
        </h1>
        <p className={styles.motto} lang="en">
          {site.motto}
        </p>
        <div className={styles.actions}>
          <a className={`${action.action} ${action.navy}`} href={site.phone.href}>
            Sună {site.phone.display}
          </a>
          <a
            className={`${action.action} ${action.line}`}
            href={statusAppLive ? links.statusApp : "#noutati"}
            {...(statusAppLive && { target: "_blank", rel: "noopener" })}
          >
            Verifică reparația
          </a>
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import boardMacro from "@/assets/shop/board-macro.jpg";
import action from "@/components/Action.module.css";
import { Lens } from "@/components/brand/Lens";
import { Logo } from "@/components/brand/Logo";
import { links, site, statusAppLive } from "@/content/site";
import styles from "./Hero.module.css";

export function Hero() {
  return (
    <section id="acasa" className={styles.hero} aria-label="Acasă">
      <Lens className={styles.lens}>
        <Image
          className={styles.photo}
          src={boardMacro}
          alt="Vârfurile unei pensete pe placa de bază a unui telefon, văzute de aproape"
          fill
          preload
          sizes="(max-width: 640px) 130vw, 66vw"
        />
      </Lens>
      <Logo className={styles.logo} wordmark={false} />
      <div className={styles.copy}>
        <h1>
          <span className={styles.name}>{site.name}</span>{" "}
          <span className={styles.tagline}>{site.tagline}</span>
        </h1>
        <div className={styles.foot}>
          <p className={styles.motto} lang="en">
            {site.motto}
          </p>
          <div className={styles.actions}>
            <a className={`${action.action} ${action.navy}`} href={site.phone.href}>
              Sună {site.phone.display}
            </a>
            <a
              className={`${action.action} ${action.quiet}`}
              href={statusAppLive ? links.statusApp : "#noutati"}
              {...(statusAppLive && { target: "_blank", rel: "noopener" })}
            >
              Verifică reparația
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

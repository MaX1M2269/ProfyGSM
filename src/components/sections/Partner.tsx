import { paymentPartner } from "@/content/services";
import { Kiosk } from "./Kiosk";
import styles from "./Partner.module.css";

export function Partner() {
  return (
    <div className={`grid ${styles.partner}`}>
      <div className={styles.copy}>
        <h3>{paymentPartner.label}</h3>
        <p>{paymentPartner.intro}</p>
      </div>
      <Kiosk />
    </div>
  );
}

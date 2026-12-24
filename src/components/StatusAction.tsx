"use client";

import { useState } from "react";
import { links, site, statusAppLive } from "@/content/site";
import action from "./Action.module.css";
import styles from "./StatusAction.module.css";

const label = "Verifică reparația";
const className = `${action.action} ${action.navy}`;

/**
 * Opens the repair-tracking app. While `statusAppLive` is false in content/site.ts it says
 * so in place, with the number one tap away, instead of leading to a missing page.
 */
export function StatusAction() {
  const [open, setOpen] = useState(false);

  if (statusAppLive) {
    return (
      <a className={className} href={links.statusApp} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    );
  }
  return (
    <>
      <button type="button" className={className} aria-expanded={open} aria-controls="status-notice" onClick={() => setOpen(true)}>
        {label}
      </button>
      <div id="status-notice" className={styles.notice} role="status">
        {open && (
          <div>
            <p>
              <strong>Verificarea online nu merge momentan.</strong> Sună-ne și spune-ne numărul de pe bon. Îți spunem noi în ce
              stadiu e.
            </p>
            <a className={`${action.action} ${action.line}`} href={site.phone.href}>
              Sună {site.phone.display}
            </a>
          </div>
        )}
      </div>
    </>
  );
}

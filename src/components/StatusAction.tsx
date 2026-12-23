"use client";

import { useRef } from "react";
import { links, site, statusAppLive } from "@/content/site";
import action from "./Action.module.css";
import styles from "./StatusAction.module.css";

const label = "Verifică reparația";

/**
 * Opens the repair-tracking app, or explains why it can't while
 * `statusAppLive` is false in content/site.ts.
 */
export function StatusAction() {
  const dialog = useRef<HTMLDialogElement>(null);
  const open = () => {
    dialog.current?.showModal();
    // Start on the dialog itself: Safari would otherwise frame the first button right away.
    dialog.current?.focus();
  };
  const className = `${action.action} ${action.light}`;

  if (statusAppLive) {
    return (
      <a className={className} href={links.statusApp} target="_blank" rel="noopener">
        {label}
      </a>
    );
  }

  return (
    <>
      <button type="button" className={className} aria-haspopup="dialog" onClick={open}>
        {label}
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        tabIndex={-1}
        aria-labelledby="status-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className={styles.body}>
          <h3 id="status-title">Verificarea online nu merge momentan</h3>
          <p>Sună-ne și spune-ne numărul de pe bon. Îți spunem noi în ce stadiu e reparația.</p>
          <div className={styles.actions}>
            <a className={`${action.action} ${action.navy}`} href={site.phone.href}>
              Sună {site.phone.display}
            </a>
            <button
              type="button"
              className={`${action.action} ${action.quiet}`}
              onClick={() => dialog.current?.close()}
            >
              Închide
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

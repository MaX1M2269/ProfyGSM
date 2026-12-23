"use client";

import { useState } from "react";
import { Lens } from "@/components/brand/Lens";
import { DeviceDrawing } from "@/components/graphics/DeviceDrawing";
import { devices } from "@/content/services";
import styles from "./DevicePicker.module.css";

export function DevicePicker() {
  const [selected, setSelected] = useState(devices[0]!.id);
  const index = devices.findIndex(({ id }) => id === selected);

  return (
    <div className={`grid ${styles.picker}`}>
      <ul className={styles.list}>
        {devices.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              className={styles.device}
              aria-pressed={id === selected}
              aria-controls="device-detail"
              onClick={() => setSelected(id)}
              onFocus={() => setSelected(id)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setSelected(id);
              }}
            >
              {name}
            </button>
          </li>
        ))}
      </ul>
      <div className={styles.detail} id="device-detail" aria-live="polite">
        <Lens className={styles.lens} quiet turn={index * 36}>
          {/* One tall strip behind the glass. It moves the way the list does. */}
          <div className={styles.reel} style={{ transform: `translateY(${(index * -100) / devices.length}%)` }}>
            {devices.map(({ id }) => (
              <div key={id} className={styles.frame}>
                <DeviceDrawing id={id} />
              </div>
            ))}
          </div>
        </Lens>
        <div className={styles.repairs}>
          {devices.map(({ id, repairs }) => (
            <p key={id} data-selected={id === selected} aria-hidden={id !== selected}>
              {repairs}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

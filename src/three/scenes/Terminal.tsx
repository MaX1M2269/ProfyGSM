"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Group } from "three";
import type { PaymentService } from "@/content/services";
import { Shadow } from "../Ground";
import { models } from "../models";
import { ModelViewer } from "../ModelViewer";
import { fontsReady, terminalScreen } from "../screens";
import { Stage } from "../Stage";
import { coast, type Spin } from "../useDrag";
import type { Wake } from "../wake";

const CAMERA = { position: [0, 0.75, 10] as [number, number, number], fov: 21 };

function Kiosk({ services, chosen, spin }: { services: PaymentService[]; chosen: number; spin: RefObject<Spin> }) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const kiosk = useRef<Group>(null);
  const idle = useRef(0);
  const [fonts, setFonts] = useState(false);
  useEffect(() => {
    let open = true;
    fontsReady().finally(() => open && setFonts(true));
    return () => {
      open = false;
    };
  }, []);
  // Drawn again once the page's font is in, so the display never keeps a stand-in.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const screen = useMemo(() => terminalScreen(services, chosen), [services, chosen, fonts]);
  useEffect(() => () => screen.dispose(), [screen]);

  useLayoutEffect(() => {
    const back = Math.max(1, 0.62 / (size.width / size.height));
    camera.position.set(CAMERA.position[0], CAMERA.position[1] * back, CAMERA.position[2] * back);
    camera.lookAt(0, 0, 0);
  }, [camera, size]);

  useFrame(({ invalidate }, delta) => {
    const dt = Math.min(delta, 0.05);
    idle.current = spin.current.held ? 1 : Math.min(1, idle.current + dt / 9);
    const sway = Math.sin(idle.current * 8) * 0.2 * (1 - idle.current);
    kiosk.current!.rotation.y = (models["payment-terminal"].yaw * Math.PI) / 180 + spin.current.angle + sway;
    if (coast(spin.current, dt) || idle.current < 1) invalidate();
  });

  return (
    <group position={[0, -1.7, 0]}>
      <group ref={kiosk}>
        <Shadow width={2.3} depth={2} strength={0.5} />
        <ModelViewer slot="payment-terminal" screen={screen} />
      </group>
    </group>
  );
}

type Props = {
  services: PaymentService[];
  chosen: number;
  spin: RefObject<Spin>;
  wake: Wake;
  running: boolean;
  onLost: () => void;
};

export default function TerminalScene({ services, chosen, spin, wake, running, onLost }: Props) {
  return (
    <Stage camera={CAMERA} running={running} wake={wake} onLost={onLost}>
      <directionalLight position={[3, 5, 6]} intensity={1.5} />
      <Kiosk services={services} chosen={chosen} spin={spin} />
    </Stage>
  );
}

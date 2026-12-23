import Image, { type StaticImageData } from "next/image";
import styles from "./Frame.module.css";

type Props = { src: StaticImageData; alt: string; sizes: string; ratio: string; className?: string };

/** Every photo on the site sits in this frame: one ratio, one cut corner, one slow settle. */
export function Frame({ src, alt, sizes, ratio, className }: Props) {
  return (
    <div className={[styles.frame, className].filter(Boolean).join(" ")} style={{ aspectRatio: ratio }}>
      <Image src={src} alt={alt} sizes={sizes} fill placeholder="blur" />
    </div>
  );
}

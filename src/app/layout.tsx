import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans } from "next/font/google";
import { Intro } from "@/components/intro/Intro";
import { diePicture } from "@/lib/heroPicture";
import "./globals.css";

/** One family for everything that is read. Its width is an axis of its own: headings and years stand wide, text at 100%. */
const sans = Mona_Sans({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-sans",
  display: "swap",
});

/** Small readouts only: the opening hours, distances and hints. */
const mono = Geist_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProfyGSM, service și reparații în Iași",
  description:
    "Reparăm telefoane, tablete, laptopuri, PC-uri și console în Iași. Decodări, software, accesorii și plăți la terminal, pe Bulevardul Tudor Vladimirescu 95.",
};

export const viewport: Viewport = { themeColor: "#f3f6f9", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The intro script sets data-intro on this element before React loads.
  return (
    <html lang="ro" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Intro die={diePicture()} />
        {children}
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Geist_Mono, Mona_Sans, Special_Gothic } from "next/font/google";
import { Intro } from "@/components/intro/Intro";
import { diePicture } from "@/lib/heroPicture";
import "./globals.css";

/** Headings, years and the lines of Ce reparăm: a sturdy gothic after early print-shop lettering. Its width is an axis of its own. */
const display = Special_Gothic({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-display",
  display: "swap",
  // Next.js has no measurements for this one. Until it arrives, headings stand in Mona Sans: see globals.css.
  adjustFontFallback: false,
});

/** Everything that is read at length. */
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

export const viewport: Viewport = { themeColor: "#181a20", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The intro script sets data-intro on this element before React loads.
  return (
    <html lang="ro" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <Intro die={diePicture()} />
        {children}
      </body>
    </html>
  );
}

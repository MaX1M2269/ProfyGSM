import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Intro } from "@/components/intro/Intro";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ProfyGSM, service și accesorii în Iași",
  description:
    "Reparăm telefoane, tablete, laptopuri, PC-uri și console în Iași. Microlipire, software, decodări, accesorii și plăți la terminal, pe Bulevardul Tudor Vladimirescu 95.",
};

export const viewport: Viewport = { themeColor: "#212756", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // The intro script sets data-intro on this element before React loads.
  return (
    <html lang="ro" className={archivo.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <Intro />
        {children}
      </body>
    </html>
  );
}

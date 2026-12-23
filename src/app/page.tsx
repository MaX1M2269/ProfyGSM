import { Dial } from "@/components/nav/Dial";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { News } from "@/components/sections/News";
import { Partner } from "@/components/sections/Partner";
import { Reviews } from "@/components/sections/Reviews";
import { Services } from "@/components/sections/Services";

export default function Page() {
  return (
    <>
      <a className="skip" href="#servicii">
        Sari la conținut
      </a>
      <main>
        <Hero />
        <section id="servicii" aria-label="Servicii">
          <Services />
          <Partner />
          <Reviews />
        </section>
        <About />
        <News />
        <Contact />
      </main>
      <Dial />
    </>
  );
}

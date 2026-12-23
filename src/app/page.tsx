import { Anchors } from "@/components/nav/Anchors";
import { Dial } from "@/components/nav/Dial";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/sections/Hero";
import { News } from "@/components/sections/News";
import { Partner } from "@/components/sections/Partner";
import { Services } from "@/components/sections/Services";

export default function Page() {
  return (
    <>
      <a className="skip" href="#servicii">
        Sari la conținut
      </a>
      <Anchors />
      <main>
        <Hero />
        <Services />
        <About />
        <News />
        <Partner />
        <Contact />
      </main>
      <Dial />
    </>
  );
}

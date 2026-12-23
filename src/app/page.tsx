import { Anchors } from "@/components/nav/Anchors";
import { Dial } from "@/components/nav/Dial";
import { Awards } from "@/components/sections/Awards";
import { Brands } from "@/components/sections/Brands";
import { Contact } from "@/components/sections/Contact";
import { Opening } from "@/components/sections/Opening";
import { Partner } from "@/components/sections/Partner";
import { Reviews } from "@/components/sections/Reviews";
import { ServicePass } from "@/components/sections/ServicePass";
import { Specialties } from "@/components/sections/specialties/Specialties";
import { Story } from "@/components/sections/story/Story";
import { heroPicture } from "@/lib/heroPicture";

export default function Page() {
  return (
    <>
      <a className="skip" href="#servicii">
        Sari la conținut
      </a>
      <Anchors />
      <main>
        <Opening picture={heroPicture()} />
        <Story />
        <Partner />
        <Specialties />
        <Awards />
        <Reviews />
        <ServicePass />
        <Brands />
        <Contact />
      </main>
      <Dial />
    </>
  );
}

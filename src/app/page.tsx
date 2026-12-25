import { Anchors } from "@/components/nav/Anchors";
import { Awards } from "@/components/sections/Awards";
import { Brands } from "@/components/sections/Brands";
import { Contact } from "@/components/sections/Contact";
import { Opening } from "@/components/sections/Opening";
import { Partner } from "@/components/sections/Partner";
import { Reviews } from "@/components/sections/Reviews";
import { StatusFlow } from "@/components/sections/StatusFlow";
import { Location } from "@/components/sections/location/Location";
import { Story } from "@/components/sections/story/Story";
import { Valoare } from "@/components/sections/valoare/Valoare";
import { apartPicture, diePicture, heroPicture } from "@/lib/heroPicture";
import { extras, phone } from "@/three/models";

/** The phone and its cases, which the hero plays with: see Opening. */
const warm = [phone.glb, extras.case];

export default function Page() {
  return (
    <>
      <a className="skip" href="#servicii">
        Sari la conținut
      </a>
      <Anchors />
      <main>
        <Opening picture={heroPicture()} apart={apartPicture()} die={diePicture()} warm={warm} />
        <Valoare />
        <Story />
        <Partner />
        <Awards />
        <StatusFlow />
        <Location />
        <Brands />
        <Reviews />
        <Contact />
      </main>
    </>
  );
}

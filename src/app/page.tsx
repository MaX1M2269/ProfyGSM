import { Anchors } from "@/components/nav/Anchors";
import { Dial } from "@/components/nav/Dial";
import { Awards } from "@/components/sections/Awards";
import { Brands } from "@/components/sections/Brands";
import { Contact } from "@/components/sections/Contact";
import { Opening } from "@/components/sections/Opening";
import { Partner } from "@/components/sections/Partner";
import { Reviews } from "@/components/sections/Reviews";
import { StatusFlow } from "@/components/sections/StatusFlow";
import { Location } from "@/components/sections/location/Location";
import { Story } from "@/components/sections/story/Story";
import { diePicture, heroPicture } from "@/lib/heroPicture";
import { extras, models } from "@/three/models";

/** The phone and its cases, which the hero plays with: see Opening. */
const warm = [models.smartphone.glb, extras.case].filter((url) => url !== null);

export default function Page() {
  return (
    <>
      <a className="skip" href="#servicii">
        Sari la conținut
      </a>
      <Anchors />
      <main>
        <Opening picture={heroPicture()} die={diePicture()} warm={warm} />
        <Story />
        <Partner />
        <Awards />
        <Reviews />
        <StatusFlow />
        <Location />
        <Brands />
        <Contact />
      </main>
      <Dial />
    </>
  );
}

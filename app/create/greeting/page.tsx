import "@fontsource-variable/noto-serif-devanagari";
import { Greeting } from "@/features/Greeting";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/greeting",
  "Happy New Year 2027 Wishes & Card Maker",
  "Make a New Year card for friends, family, parents or elders. Personalise English and Hindi wishes, then download your card or share it on WhatsApp.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Greeting />
      {seo.schema}
    </>
  );
}

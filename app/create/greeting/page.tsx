import { Greeting } from "@/features/Greeting";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/greeting",
  "Happy New Year 2027 Wishes & Card Maker",
  "Find a Happy New Year wish for friends, family or someone special. Personalise a greeting card with your own words, fonts and colours, then download or share it.",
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

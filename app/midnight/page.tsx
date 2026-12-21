import { Midnight } from "@/features/midnight";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/midnight",
  "Live New Year Countdown to 2027",
  "Count down to midnight in your time zone or choose a city around the world. Make a wish and share a personalised Happy New Year 2027 card.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Midnight />
      {seo.schema}
    </>
  );
}

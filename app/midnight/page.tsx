import { Midnight } from "@/features/midnight";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/midnight",
  "Live New Year Countdown to 2027",
  "Watch the last ten seconds of 2026 tick by in your city. Celebrate midnight with fireworks, open your Wish Jar and share a Happy New Year card.",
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

import { Era } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/2027-era",
  "What’s Your 2027 Era? Personality Quiz",
  "Answer five picture questions to discover your 2027 era. Explore your result, pick a goal for the new year and share your personalised card.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Era />
      {seo.schema}
    </>
  );
}

import { Gratitude } from "@/features/reflect";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reflect/gratitude",
  "Private Gratitude Journal with PDF Download",
  "Who made today a little kinder? Save dated gratitude notes in your browser, revisit small moments from 2026 and download your journal as a PDF.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Gratitude />
      {seo.schema}
    </>
  );
}

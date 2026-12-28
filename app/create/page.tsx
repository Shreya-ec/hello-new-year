import { StudioPreview } from "@/features/StudioPreview";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create",
  "Creative New Year Tools & Templates",
  "Plan 2027 with a vision board, bucket list or letter to your future self. Design a New Year greeting, download a calendar or try a guided reset.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <StudioPreview />
      {seo.schema}
    </>
  );
}

import { Bucket } from "@/features/create";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/bucket-list",
  "2027 Bucket List Maker & Goal Ideas",
  "Find ideas for your 2027 bucket list. Add goals by category, reorder your plans, mark adventures complete and download your list as a PDF.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Bucket />
      {seo.schema}
    </>
  );
}

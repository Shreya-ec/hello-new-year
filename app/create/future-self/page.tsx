import { Letter } from "@/features/Letter";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/future-self",
  "Write a Letter to Your Future Self",
  "Write a private letter to your future self on digital stationery. Keep a PDF copy and set a calendar reminder to read it on a date you choose.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Letter />
      {seo.schema}
    </>
  );
}

import { Leave } from "@/features/reflect";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reflect/leave-it",
  "Things I’m Leaving Behind in 2026",
  "Choose what you’re leaving behind in 2026, add a thought of your own and turn your list into a card to save or share on your Instagram Story.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Leave />
      {seo.schema}
    </>
  );
}

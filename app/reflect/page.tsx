import { Reflect } from "@/features/reflect";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reflect",
  "Year-End Reflection Tools for 2026",
  "Revisit your favourite memories, record what you’re grateful for and leave something behind in 2026. Save a personal recap of your year.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Reflect />
      {seo.schema}
    </>
  );
}

import { Reset } from "@/features/reset";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reset",
  "New Year Reset Ideas for 2027",
  "Find one small change for your mind, body, digital life, space, money or habits. Save your progress and download a personal reset plan.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Reset />
      {seo.schema}
    </>
  );
}

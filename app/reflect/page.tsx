import { Reflect } from "@/features/reflect";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/reflect",
  "Year-End Reflection Tools for 2026",
  "Look back on 2026 with a photo scrapbook, a gratitude journal and a private space to let go. Start with one memory or revisit your whole year.",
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

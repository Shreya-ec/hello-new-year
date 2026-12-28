import { Games } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/party-games",
  "3 New Year’s Eve Party Games for Friends",
  "Pass one phone around for the 2026 Memory Quiz with a shared-memory round, Most Likely To and Would You Rather. Save the group’s votes and awards.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Games />
      {seo.schema}
    </>
  );
}

import { Games } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/party-games",
  "5 New Year’s Eve Party Games for Friends",
  "Play New Year’s Eve games with friends or family on one phone. Try trivia, Guess the Memory, Would You Rather and more, with rules for each round.",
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

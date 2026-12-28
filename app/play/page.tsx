import { Play } from "@/features/PlayLanding";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play",
  "New Year Games, Quizzes & Fortunes",
  "Spin the wheel to find a New Year activity. Discover your 2027 era, draw a fortune, play a party game or invite friends to fill your Wish Jar.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Play />
      {seo.schema}
    </>
  );
}

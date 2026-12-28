import Board from "@/features/Board";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/vision-board",
  "Free Online Vision Board Maker for 2027",
  "Make your own photo collage for 2027. Arrange photos, affirmations and stickers on a vision board, then download it for your phone or desktop.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Board />
      {seo.schema}
    </>
  );
}

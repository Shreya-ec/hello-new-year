import Board from "@/features/Board";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/vision-board",
  "Free Online Vision Board Maker for 2027",
  "Start with a template, add your photos, affirmations and stickers, then download your 2027 vision board for your phone or desktop. No sign-up needed.",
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

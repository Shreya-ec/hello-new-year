import { Fortune } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/fortune",
  "Draw a New Year Fortune for 2027",
  "Choose a card to reveal a playful New Year message. Save your favourite fortune, share it with a friend or draw another just for fun.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Fortune />
      {seo.schema}
    </>
  );
}

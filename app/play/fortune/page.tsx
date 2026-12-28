import { Fortune } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/fortune",
  "Draw a New Year Fortune for 2027",
  "Pick the Moon for friendship, the Sun for ambition or the Star for adventure. Flip your 2027 fortune card and share it with a friend, just for fun.",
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

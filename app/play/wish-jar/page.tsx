import { Jar } from "@/features/play";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/wish-jar",
  "Make a Private New Year Wish Jar",
  "Write down your wishes for 2027, save them in a private digital jar and draw one at random. Turn a favourite wish into a keepsake card.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Jar />
      {seo.schema}
    </>
  );
}

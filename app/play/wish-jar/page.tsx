import "@fontsource-variable/caveat";
import { WishJar } from "@/features/FriendsJar";
import { Stage } from "@/features/PlayArt";
import s from "@/features/play.module.css";
import { activities } from "@/lib/navigation";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/wish-jar",
  "New Year Wish Jar for Friends",
  "Create a private Wish Jar and share one link with friends. Read their New Year wishes at midnight or turn the collection into an Instagram Story.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Stage title={activities.wishes.label} tone={s.lilac}>
        <WishJar />
      </Stage>
      {seo.schema}
    </>
  );
}

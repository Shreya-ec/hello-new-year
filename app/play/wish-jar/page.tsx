import { WishJar } from "@/features/FriendsJar";
import { Stage } from "@/features/PlayArt";
import s from "@/features/play.module.css";
import { activities } from "@/lib/navigation";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/play/wish-jar",
  "Make a Private New Year Wish Jar",
  "Invite friends to fill your Wish Jar with private New Year notes. Read each wish privately and share the collection as an Instagram Story.",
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

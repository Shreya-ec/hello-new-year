import { Wishes } from "@/features/Wishes";
import { Stage } from "@/features/PlayArt";
import s from "@/features/play.module.css";

export const metadata = {
  title: "My wishes · Saved Work | HELLO 2027",
  description: "Revisit the personal wishes you saved in this browser.",
  robots: { index: false, follow: false },
};

export default function SavedWishes() {
  return (
    <Stage title="My wishes" tone={s.lilac}>
      <Wishes />
    </Stage>
  );
}

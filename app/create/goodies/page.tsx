import { Goodies } from "@/features/Goodies";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/create/goodies",
  "Free 2027 Calendars, Wallpapers & Planners",
  "Download a 2027 calendar, phone wallpaper, habit tracker or planner. Choose a design and save a full-resolution PNG for your screen or desk.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Goodies />
      {seo.schema}
    </>
  );
}

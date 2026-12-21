import "./home.css";
import Journey from "@/components/Journey";
import Hero from "@/components/Hero";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/",
  "New Year Countdown, Wishes & Vision Boards",
  "Peel back the last page of 2026. Make a vision board, send a Happy New Year card, play party games and count down to 2027 in your time zone.",
);
export const metadata = seo.metadata;

export default function Page() {
  return (
    <>
      <Hero />
      <Journey />
      {seo.schema}
    </>
  );
}

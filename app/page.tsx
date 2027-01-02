import "./home.css";
import Journey from "@/components/Journey";
import Hero from "@/components/Hero";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/",
  "Era Quiz, Vision Board & Bucket List",
  "Discover your 2027 era in five photos. Start January with a personal vision board and a bucket list of places to go, things to try and memories to make.",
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

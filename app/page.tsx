import "./home.css";
import Journey from "@/components/Journey";
import Hero from "@/components/Hero";
import { pageSeo } from "@/lib/seo";

const seo = pageSeo(
  "/",
  "New Year Countdown, Wish Jar & Greeting Cards",
  "Count down to 2027 in your city. Collect New Year wishes from friends in a private Wish Jar, make a vision board or send a personalised greeting card.",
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

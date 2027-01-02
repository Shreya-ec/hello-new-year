"use client";
import { useSelection } from "./ReturnPlace";
import DeveloperNote from "./DeveloperNote";
import { RewindCover } from "@/features/RewindCover";
import { StudioPreview } from "@/features/StudioPreview";
import { Play } from "@/features/PlayLanding";
import { WishJarSpotlight } from "@/features/WishJarSpotlight";
import Traditions from "./Traditions";

function World() {
  const [country, choose] = useSelection("country", 0);
  return <Traditions index={country} choose={choose} preview />;
}

export default function Journey() {
  return (
    <div className="journey">
      <section id="dream" aria-label="Create" tabIndex={-1}>
        <StudioPreview home />
      </section>
      <section id="stories" aria-label="Reflect" tabIndex={-1}>
        <RewindCover home />
      </section>
      <WishJarSpotlight />
      <section id="play" aria-label="Play" tabIndex={-1}>
        <Play home />
      </section>
      <World />
      <DeveloperNote />
    </div>
  );
}

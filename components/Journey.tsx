"use client";
import { scrollScene } from "@/lib/parallax";
import { useSelection } from "@/components/ReturnPlace";

import Image from "next/image";
import DeveloperNote from "./DeveloperNote";
import Link from "next/link";
import { ChapterLink } from "./ChapterLink";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { activities, exploreTabs, shelf } from "@/lib/navigation";
import { wishSeeds } from "@/lib/wishSeeds";
import { RewindCover } from "@/features/RewindCover";
import { StudioPreview } from "@/features/StudioPreview";
import { Play } from "@/features/PlayLanding";
import { Midnight } from "@/features/midnight";
import Traditions from "./Traditions";
import { Result } from "./Choices";
import { Reveal } from "./UI";

const wishes = [
  {
    label: "More adventure",
    photo: "/wishes/adventure.webp",
    welcome: "If you could leave on Friday, where would you go?",
    links: [
      ["Find a tradition", "#traditions"],
      ["Plan a trip", activities.bucket.href],
    ],
  },
  {
    label: "More connection",
    photo: "/wishes/connection.webp",
    welcome: "Who’s the first person you’d invite over for dinner?",
    links: [
      ["Plan a night together", exploreTabs[1].href],
      ["Send a greeting", activities.greeting.href],
    ],
  },
  {
    label: "More balance",
    photo: "/wishes/balance.webp",
    welcome: "Which evening would you keep completely free?",
    links: [
      ["Try a short reset", activities.reset.href],
      ["Remember a kindness", activities.thanks.href],
    ],
  },
  {
    label: "Personal growth",
    photo: "/wishes/growth.webp",
    welcome: "What would you love to be able to do by next December?",
    links: [
      ["Write to my future self", activities.letter.href],
      ["Make a vision board", activities.vision.href],
    ],
  },
  {
    label: "More creativity",
    photo: "/wishes/creativity.webp",
    welcome: "That idea in your notes app deserves a first draft.",
    links: [
      ["Arrange my photos", activities.vision.href],
      ["Make a card", activities.greeting.href],
    ],
  },
  {
    label: "More fun",
    photo: "/wishes/fun.webp",
    welcome: "Who makes you laugh at exactly the wrong time?",
    links: [
      ["Start a party game", activities.games.href],
      ["Pick a fortune", activities.fortune.href],
    ],
  },
] as const;

function Wishes() {
  const [mood, pick] = useSelection("wish", -1);
  const chosen = wishes[mood];
  return (
    <section id="wishing" tabIndex={-1}>
      <div className="wrap wide">
        <div className="eyebrow">Make a wish</div>
        <h2>
          What are you wishing for in <em>2027?</em>
        </h2>
        <div {...scrollScene} className="wishing">
          {wishes.map(({ label, photo }, i) => (
            <button
              type="button"
              key={label}
              aria-label={label}
              aria-pressed={mood === i}
              onClick={() => pick(i === mood ? -1 : i)}
            >
              <Image
                className="wishPrint"
                data-depth="print"
                src={photo}
                width={480}
                height={480}
                alt=""
              />
              <span className="wishLabel">
                <span>{label}</span>
                <span>{label.split(" ").at(-1)}</span>
              </span>
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {chosen && (
            <Result key={mood} focus={false}>
              <Reveal>
                <div className="forYou">
                  <h3>{chosen.welcome}</h3>
                  <div className="actions justify-center">
                    {chosen.label === "More balance" && (
                      <Link
                        className="under phoneSuggestion"
                        prefetch={false}
                        href={exploreTabs[1].href + "-cosy"}
                      >
                        Plan a quiet night{" "}
                        <ArrowUpRight size={16} aria-hidden />
                      </Link>
                    )}
                    {chosen.links.map(([label, href]) => {
                      const Destination = href.startsWith("#")
                        ? ChapterLink
                        : Link;
                      return (
                        <Destination
                          prefetch={false}
                          className={
                            href === activities.reset.href
                              ? "under desktopResource"
                              : "under"
                          }
                          href={href}
                          key={href}
                        >
                          {label} <ArrowUpRight size={16} aria-hidden />
                        </Destination>
                      );
                    })}
                    {wishSeeds[chosen.label] && (
                      <Link
                        prefetch={false}
                        className="under jarLink"
                        href={
                          shelf.wishes.href +
                          "#wish=" +
                          encodeURIComponent(chosen.label)
                        }
                      >
                        Write a personal wish{" "}
                        <ArrowUpRight size={16} aria-hidden />
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            </Result>
          )}
        </div>
        <ChapterLink
          prefetch={false}
          className="keepReading"
          data-chosen={!!chosen}
          href="#stories"
        >
          {chosen ? "Keep exploring" : "Continue without choosing"}{" "}
          <ArrowDown size={17} aria-hidden />
        </ChapterLink>
      </div>
    </section>
  );
}

function World() {
  const [country, choose] = useSelection("country", 0);
  return <Traditions index={country} choose={choose} preview />;
}

export default function Journey() {
  return (
    <div className="journey">
      <Wishes />
      <section id="stories" aria-label="Reflect" tabIndex={-1}>
        <RewindCover home />
      </section>
      <section id="dream" aria-label="Create" tabIndex={-1}>
        <StudioPreview home>
          <div className="studioExtras">
            {[activities.goodies, activities.reset].map((item) => (
              <Link key={item.href} href={item.href} prefetch={false}>
                {item.label} <ArrowUpRight size={18} aria-hidden />
              </Link>
            ))}
          </div>
        </StudioPreview>
      </section>
      <World />
      <section id="play" aria-label="Play" tabIndex={-1}>
        <Play home />
      </section>
      <section
        className="night"
        id="celebrate"
        aria-label="Midnight"
        tabIndex={-1}
      >
        <Midnight home />
      </section>
      <DeveloperNote />
    </div>
  );
}

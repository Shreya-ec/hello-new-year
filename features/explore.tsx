"use client";
import { scrollScene } from "@/lib/parallax";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { ChapterLink } from "@/components/ChapterLink";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  Paperclip,
} from "lucide-react";
import { activities, exploreTabs } from "@/lib/navigation";
import { strings, useProject } from "@/lib/storage";
import { traditions } from "@/lib/traditions";
import Traditions from "@/components/Traditions";
import { muse } from "@/components/Choices";
import styles from "./explore.module.css";

const plans = {
  cosy: {
    title: "A two-film time capsule",
    photo: 87,
    setup: "Two films, a warm drink and a notebook",
    idea: "Pick a childhood favourite and a film you discovered this year. Make something warm to drink. Between films, write down what those two versions of you would say to each other.",
  },
  friends: {
    title: "The tiny awards show",
    photo: 88,
    setup: "Paper trophies and a walk-on playlist",
    idea: "Ask everyone for a funny, kind nomination before dinner. Fold a paper trophy for each guest, cue their walk-on song and give them a minute for an acceptance speech.",
  },
  family: {
    title: "The recipe relay",
    photo: 89,
    setup: "A family recipe and a camera",
    idea: "Ask someone to teach you a dish they grew up with. Write down the tricks that never made it into the recipe, photograph the result and give everyone a copy.",
  },
  romantic: {
    title: "A year in three courses",
    photo: 90,
    setup: "A few shared memories and a favourite dessert",
    idea: "Recreate a first-date snack, cook a shared favourite and pick a dessert from a place you both want to visit. Choose one date for January together.",
  },
  solo: {
    title: "A table for one",
    photo: 91,
    setup: "Your favourite plate and a blank postcard",
    idea: "Set the table for yourself. Play twelve songs, one for each month, and write a postcard about the year. Tuck it into your January diary.",
  },
  outdoors: {
    title: "Meet the first light",
    photo: 92,
    setup: "A flask, warm layers and a light",
    idea: "Check sunrise time and choose a familiar public viewpoint. Invite a friend, pack something hot to sip and make a backup plan for bad weather.",
  },
  digital: {
    title: "A long-distance listening party",
    photo: 93,
    setup: "A shared playlist and a video call",
    idea: "Give everyone two songs on a shared playlist. Meet on a video call and guess who chose each track. Save a screenshot with everyone’s permission.",
  },
};
type Plan = keyof typeof plans;
const categories = [
  ["cosy", "Cozy at home"],
  ["solo", "Solo & peaceful"],
  ["friends", "Friends & parties"],
  ["family", "Family celebrations"],
  ["romantic", "Romantic celebrations"],
  ["outdoors", "Outdoor experiences"],
  ["rituals", "Year-end rituals"],
] as const;

function Celebration({
  slug,
  at,
  pick,
}: {
  slug: Plan | "rituals";
  at: number;
  pick: (at: number) => void;
}) {
  const category = slug === "digital" ? "friends" : slug;
  return (
    <section className={styles.ideas}>
      <h1>
        How do you want to <em>celebrate?</em>
      </h1>
      <div
        className={styles.categories}
        role="group"
        aria-label="Celebration styles"
      >
        {categories.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={category === key}
            onClick={() => {
              location.hash = "ideas-" + key;
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {slug === "rituals" ? (
        <Before at={at} pick={pick} />
      ) : (
        <PlanDetails slug={slug} />
      )}
    </section>
  );
}

function PlanDetails({ slug }: { slug: Plan }) {
  const plan = plans[slug];
  return (
    <div {...scrollScene} className={styles.inspiration}>
      <figure className={styles.print} data-depth="paper">
        <img src={muse(plan.photo)} alt="" width="480" height="480" />
        <figcaption>
          {slug === "outdoors" ? "January 1" : "December 31"}
        </figcaption>
      </figure>
      <div className={styles.description}>
        <div aria-live="polite" aria-atomic="true">
          <h2>{plan.title}</h2>
          <p>{plan.idea}</p>
          <div className={styles.setup}>
            <span>Bring along</span>
            {plan.setup}
          </div>
        </div>
        {(slug === "friends" || slug === "digital") && (
          <button
            className="under"
            onClick={() => {
              location.hash =
                slug === "digital" ? "ideas-friends" : "ideas-digital";
            }}
          >
            {slug === "digital"
              ? "Together in person? Try the awards show"
              : "Far apart? Try a listening party"}{" "}
            <ArrowRight size={16} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
const tasks = [
  "Put twelve favourite photographs in a 2026 album",
  "Clear old downloads and duplicate files",
  "Write down three achievements, however small",
  "Thank someone who made a hard day easier",
  "Finish one loose end or give it a new date",
  "Choose a word to guide your January",
  "Make space for something you love on New Year’s Day",
];
const photos = [94, 95, 96, 97, 98, 99, 100];
function Before({ at, pick }: { at: number; pick: (value: number) => void }) {
  const [done, save, ready] = useProject("before", strings, []);
  const task = tasks[at],
    marked = done.includes(task);
  const kept = tasks.filter((t) => done.includes(t));
  return (
    <section className={styles.before}>
      <div className={styles.paper}>
        <Paperclip
          className={styles.clip}
          size={52}
          strokeWidth={1.3}
          aria-hidden
        />
        <div className={styles.prompt} aria-live="polite" aria-atomic="true">
          <img src={muse(photos[at])} alt="" width={122} height={122} />
          <h2>{task}</h2>
        </div>
        <label className={styles.done}>
          <input
            disabled={!ready}
            type="checkbox"
            checked={marked}
            onChange={(e) =>
              save(
                e.target.checked
                  ? [...done, task]
                  : done.filter((t) => t !== task),
              )
            }
          />
          <Check aria-hidden size={15} />I did this
        </label>
        <div className={styles.shuffle}>
          <button
            className="under"
            onClick={() => pick((at + tasks.length - 1) % tasks.length)}
          >
            <ArrowLeft aria-hidden size={16} />
            Previous
          </button>
          <button className="btn" onClick={() => pick((at + 1) % tasks.length)}>
            Another idea <ArrowRight aria-hidden size={16} />
          </button>
        </div>
      </div>
      {kept.length > 0 && (
        <details className={styles.kept}>
          <summary>Things I’ve done</summary>
          {kept.map((t) => (
            <button key={t} onClick={() => pick(tasks.indexOf(t))}>
              {t} <ArrowUpRight aria-hidden size={16} />
            </button>
          ))}
        </details>
      )}
    </section>
  );
}

export function Explore() {
  const [hash, setHash] = useState("");
  const lastIdea = useRef("#ideas");
  const [country, choose] = useSelection("country", 0);
  const [at, pick] = useSelection("before", 0);
  useEffect(() => {
    function sync() {
      const next =
        window.location.hash === "#before"
          ? "#ideas-rituals"
          : window.location.hash;
      if (
        next.startsWith("#traditions-") &&
        history.state?.helloPlace?.selections?.country === undefined
      ) {
        const selected = traditions.findIndex(
          (t) => t.country.toLowerCase() === next.slice("#traditions-".length),
        );
        if (selected >= 0) choose(selected);
      }
      if (next === "#ideas" || next.startsWith("#ideas-"))
        lastIdea.current = next;
      setHash(next);
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [choose]);
  const slug = hash.slice("#ideas-".length);
  const tab = hash === "#ideas" || hash.startsWith("#ideas-") ? 1 : 0;
  return (
    <div className={styles.explore}>
      <div className={styles.tabs} role="group" aria-label="Celebrate">
        {exploreTabs.map(({ label, href }, i) => (
          <button
            key={href}
            aria-pressed={tab === i}
            onClick={() => {
              if (tab !== i)
                window.location.hash =
                  i === 1 ? lastIdea.current : href.split("#")[1];
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Traditions index={country} choose={choose} />
      ) : (
        <Celebration
          at={at}
          pick={pick}
          slug={
            slug === "rituals"
              ? slug
              : Object.hasOwn(plans, slug)
                ? (slug as Plan)
                : "cosy"
          }
        />
      )}
      <div className={styles.related}>
        <Link prefetch={false} href={activities.wrapped.href}>
          Rewind 2026 <ArrowUpRight aria-hidden size={17} />
        </Link>
        <ChapterLink prefetch={false} href="/#dream">
          Vision Board Studio <ArrowUpRight aria-hidden size={17} />
        </ChapterLink>
      </div>
    </div>
  );
}

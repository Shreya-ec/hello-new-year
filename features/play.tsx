"use client";
import { activities, exploreTabs, hubs } from "@/lib/navigation";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Result, muse } from "@/components/Choices";
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  Moon,
  Sun,
  Heart,
  Dice5,
  RotateCcw,
} from "lucide-react";
import { Wishes } from "./Wishes";
import { winner } from "@/lib/quiz";
import { Stage, Oracle, signs, Wheel, colours } from "./PlayArt";
import { PlayPrint } from "./PlayPrint";
import s from "./play.module.css";
export { Games } from "./Games";

export function Play() {
  const router = useRouter();
  const [pick, setPick] = useState<number | null>(null);
  useEffect(() => {
    if (pick === null) return;
    const timer = setTimeout(
      () => router.push(hubs.play[pick].href),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 920,
    );
    return () => clearTimeout(timer);
  }, [pick, router]);
  return (
    <div className={s.stage + " " + s.night}>
      <div className={s.inside}>
        <div className={s.marquee}>
          <Link href="/" aria-label="Back to Hello 2027" className={s.kicker}>
            ✦　Hello 2027　✦
          </Link>
          <h1>
            A little <em>magic</em>
          </h1>
          <p>Pick a favourite or give the wheel a spin.</p>
        </div>
        <div className={s.show}>
          <button
            className={s.wheel}
            aria-label="Spin for a surprise"
            disabled={pick !== null}
            onClick={() =>
              setPick(Math.floor(Math.random() * hubs.play.length))
            }
          >
            <Wheel spin={pick === null ? 0 : 720 - 45 * pick} />
            <span aria-live="polite">
              {pick === null ? "Surprise me" : hubs.play[pick].label}
            </span>
          </button>
          <div className={s.bill}>
            {hubs.play.map(({ href, label }, i) => {
              const Icon = [Sun, Moon, Dice5, Heart][i];
              return (
                <Link
                  href={href}
                  key={href}
                  onClick={() => setPick(null)}
                  data-picked={pick === i}
                >
                  <Icon color={colours[i]} strokeWidth={1.5} aria-hidden />
                  <div>
                    <h2>{label}</h2>
                    <p>
                      {
                        [
                          "Five snapshots to find your alter ego.",
                          "Choose a card. Get a little cosmic gossip.",
                          "Five games, one phone, your favourite people.",
                          "Tuck a wish away and open it anytime.",
                        ][i]
                      }
                    </p>
                  </div>
                  <ArrowUpRight aria-hidden />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Jar() {
  return (
    <Stage title={activities.wishes.label} tone={s.lilac}>
      <Wishes />
    </Stage>
  );
}
const fortunes = [
  "A tiny detour will introduce you to a new favourite place.",
  "The message you almost don’t send will start a lovely conversation.",
  "A skill you learn for fun will come in handy at exactly the right moment.",
  "You will hear a song that feels like someone wrote it about your life.",
  "An ordinary Tuesday will give you a story you tell for years.",
  "A recipe scribbled on scrap paper will become a new tradition.",
  "Someone will remember a small kindness you thought went unnoticed.",
  "A long-standing inside joke will turn into an actual travel plan.",
];
export function Fortune() {
  const [last, setLast] = useState(-1);
  const [sign, choose] = useState(-1);
  const [revealed, reveal] = useState(false);
  useEffect(() => {
    if (sign < 0) return;
    const timer = setTimeout(
      () => reveal(true),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 210,
    );
    return () => clearTimeout(timer);
  }, [sign]);
  return (
    <Stage title={activities.fortune.label} tone={s.night}>
      {!revealed ? (
        <div className={s.reading}>
          <h2>
            Which one <em>calls to you?</em>
          </h2>
          <p>Pick a card for your 2027 fortune.</p>
          <div className={s.fan}>
            {signs.map((name, i) => (
              <button
                key={name}
                disabled={sign >= 0}
                data-lift={sign === i}
                onClick={() => {
                  const options = fortunes
                    .map((_, j) => j)
                    .filter((j) => j !== last);
                  setLast(options[Math.floor(Math.random() * options.length)]);
                  choose(i);
                }}
              >
                <Oracle id={i} />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <p>Just for fun. The stars can’t predict your future.</p>
        </div>
      ) : (
        <Result>
          <div className={s.reading}>
            <PlayPrint id={sign} message={fortunes[last]} />
            <button
              className={s.textButton}
              onClick={() => {
                choose(-1);
                reveal(false);
              }}
            >
              <RotateCcw size={16} /> Draw another
            </button>
          </div>
        </Result>
      )}
    </Stage>
  );
}
const eras = [
  [
    "Soft Life",
    "You’re the friend who finds the sunny table and orders a second pot of tea. In 2027, the best thing on your calendar might be a perfectly empty square.",
    "Keep a morning free each week.",
    "Rest belongs in my plans.",
    "Plan a slow weekend by the sea.",
  ],
  [
    "Adventure",
    "Someone says “we could go someday” and you’ve already checked the train times. This is your year to get the group chat out the door.",
    "Visit one unfamiliar place every month.",
    "I can find my way as I go.",
    "Take a train to a town you’ve never visited.",
  ],
  [
    "Growth",
    "You collect first attempts. A wobbly bowl, three chords, a whole conversation in a new language. Imagine where attempt number ten takes you.",
    "Practise one skill for ten minutes a day.",
    "I can learn difficult things.",
    "Finish a course and teach a friend one lesson.",
  ],
  [
    "Creative",
    "You photograph shadows and save ticket stubs for a project you haven’t invented yet. This year, give that glorious mess a place to become something.",
    "Fill a sketchbook without judging it.",
    "My ideas deserve a first draft.",
    "Host a tiny exhibition at home.",
  ],
  [
    "Main Character",
    "You know every word to the song. In 2027, take the mic. Your friends have been waiting for the rest of the room to see what they see.",
    "Share one thing you’re proud of each month.",
    "My voice belongs in the room.",
    "Read at an open mic.",
  ],
  [
    "Balance",
    "You want the big project and the long lunch. Your secret talent is knowing which invitations deserve a yes and when it’s time to head home.",
    "Choose a regular time to wrap up work.",
    "I can choose what gets my attention.",
    "Spend a whole weekend offline.",
  ],
];
const quiz = [
  [
    "A free Sunday. Where are you?",
    "Under a blanket",
    "On an unfamiliar trail",
    "At a workshop",
    "Behind a camera",
    "Hosting brunch",
    "Walking with a friend",
  ],
  [
    "Pick a gift to yourself.",
    "Linen sheets",
    "A rail pass",
    "Language lessons",
    "A pottery class",
    "Concert tickets",
    "A quiet retreat",
  ],
  [
    "What would you love more of?",
    "Ease",
    "Surprises",
    "Confidence in my skills",
    "Time to make things",
    "A chance to lead",
    "A steady rhythm",
  ],
  [
    "Your dream January project?",
    "A reading nook",
    "A map of day trips",
    "A study group",
    "A handmade zine",
    "A launch party",
    "A screen-free evening routine",
  ],
  [
    "Pick a word to keep close.",
    "Gentle",
    "Explore",
    "Learn",
    "Imagine",
    "Shine",
    "Enough",
  ],
];
const routes = [
  ["Write a quiet letter", activities.letter.href],
  ["Find a New Year tradition", exploreTabs[0].href],
  ["Collect an ambition", activities.bucket.href],
  ["Make a collage", activities.vision.href],
  ["Host a game", activities.games.href],
  ["Try a reset", activities.reset.href],
];
const eraPictures = [
  [0, 6, 2, 10, 7, 9],
  [13, 3, 2, 8, 11, 9],
  [0, 11, 12, 8, 7, 13],
  [13, 3, 7, 8, 11, 9],
  [1, 6, 2, 8, 11, 9],
];
export function Era() {
  const [answers, set] = useState<number[]>([]);
  const [selected, select] = useState<number | null>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const n = answers.length,
    picks = answers.filter((i) => i >= 0),
    id = winner(picks);
  const [name, desc, goal, affirm, idea] = eras[id];
  const order = Array.from({ length: 6 }, (_, i) => (i + 2 * n) % 6);
  useEffect(() => {
    if (selected === null) return;
    const timer = setTimeout(
      () => {
        set((prev) => [...prev, selected]);
        select(null);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 230,
    );
    return () => clearTimeout(timer);
  }, [selected]);
  const previous = useRef(n);
  useEffect(() => {
    if (n !== previous.current && question.current) {
      const el = question.current;
      el.focus({ preventScroll: true });
      if (el.getBoundingClientRect().top < 45)
        el.scrollIntoView({ block: "start" });
    }
    previous.current = n;
  }, [n]);
  const controls = (
    <div className={s.controls}>
      {n > 0 && (
        <button
          disabled={selected !== null}
          onClick={() => set(answers.slice(0, -1))}
        >
          Previous
        </button>
      )}
      {n < quiz.length ? (
        <button
          disabled={selected !== null}
          onClick={() => set([...answers, -1])}
        >
          Skip
        </button>
      ) : (
        <button onClick={() => set([])}>
          <RotateCcw size={16} /> Play again
        </button>
      )}
    </div>
  );
  return (
    <Stage title={activities.era.label} tone={s.quiz}>
      {n < quiz.length ? (
        <div className={s.scene}>
          <div className={s.kicker}>
            Scene {n + 1} of {quiz.length}
            <span aria-hidden>
              {quiz.map((q, j) => (
                <b key={q[0]} data-lit={j <= n}>
                  ✦
                </b>
              ))}
            </span>
          </div>
          <div key={n} className={s.enter}>
            <h2 tabIndex={-1} ref={question}>
              {quiz[n][0]}
            </h2>
            <div className={s.pictures}>
              {order.map((i) => (
                <button
                  key={i}
                  data-chosen={selected === i}
                  disabled={selected !== null}
                  onClick={() => select(i)}
                >
                  <img src={muse(eraPictures[n][i])} alt="" />
                  <span>{quiz[n][i + 1]}</span>
                  {selected === i && <Check aria-hidden />}
                </button>
              ))}
            </div>
          </div>
          {controls}
        </div>
      ) : (
        <Result>
          {picks.length ? (
            <div className={s.outcome}>
              <PlayPrint era={name} id={id} message={affirm} />
              <div className={s.reveal}>
                <span className={s.kicker}>Welcome to your</span>
                <h2>
                  {name} <em>Era</em>
                </h2>
                <p>{desc}</p>
                <dl>
                  <dt>Your first move</dt>
                  <dd>{goal}</dd>
                  <dt>For the bucket list</dt>
                  <dd>{idea}</dd>
                </dl>
                <Link href={routes[id][1]} className="btn">
                  {routes[id][0]} <ArrowRight />
                </Link>
                {controls}
              </div>
            </div>
          ) : (
            <div className={s.scene}>
              <h2>Pick at least one picture to discover your era.</h2>
              {controls}
            </div>
          )}
        </Result>
      )}
    </Stage>
  );
}

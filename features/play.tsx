"use client";
import { cardLinks } from "@/lib/shareLinks";
import { CopyText } from "@/components/CopyText";
import { insight } from "@/lib/insights";
import { activities, exploreTabs } from "@/lib/navigation";
import { useState, useEffect, useRef } from "react";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { Result, muse } from "@/components/Choices";
import { ArrowRight, Check, RotateCcw, Share2, X } from "lucide-react";
import { winner } from "@/lib/quiz";
import { Stage, Oracle, signs } from "./PlayArt";
import { PlayPrint } from "./PlayPrint";
import s from "./play.module.css";
export { Games } from "./Games";

const fortunes = {
  Moon: [
    "A voice note you almost delete will turn into a two-hour call.",
    "A rainy Friday will bring your old group chat back to life.",
    "An old friend will remember the tiny detail you thought everyone forgot.",
    "Somebody will send you a song that feels like coming home.",
  ],
  Sun: [
    "A hobby you picked up for fun will earn you your first paying customer.",
    "Your loudest cheer will come from someone you helped get started.",
    "Someone will ask for your autograph on a book you wrote.",
    "The idea hiding in your notes app will finally get a launch date.",
  ],
  Star: [
    "That trip in the group chat will finally have a booking number.",
    "A wrong turn will lead you to a place you’ll bring everyone back to.",
    "A last-minute train ticket will give you a new favourite city.",
    "You’ll go to a concert alone and leave with plans for the next one.",
  ],
};

export function Fortune() {
  const [last, setLast] = useState("");
  const [sign, choose] = useState(-1);
  const [revealed, reveal] = useState(false);
  useEffect(() => {
    if (sign < 0) return;
    const timer = setTimeout(
      () => {
        insight("done");
        reveal(true);
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 460,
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
          <p aria-live="polite">
            {sign < 0
              ? "Moon for friendship, Sun for ambition, Star for adventure."
              : "Turning over the " + signs[sign] + "…"}
          </p>
          <div className={s.fan}>
            {signs.map((name, i) => (
              <button
                key={name}
                disabled={sign >= 0}
                data-lift={sign === i}
                onClick={() => {
                  const options = fortunes[name].filter(
                    (message) => message !== last,
                  );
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
            <PlayPrint id={sign} message={last} />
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
function ShareEraText({ text }: { text: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  async function share() {
    insight("share");
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if ((error as Error)?.name === "AbortError") return;
        insight("shareFail");
      }
    }
    dialog.current?.showModal();
  }
  return (
    <>
      <button type="button" className="btn" onClick={share}>
        <Share2 aria-hidden /> Share as text
      </button>
      <dialog ref={dialog} className={s.textPreview} aria-label="Share as text">
        <div className="dialogBar">
          Share as text
          <form method="dialog">
            <button className="icon" aria-label="Close">
              <X aria-hidden />
            </button>
          </form>
        </div>
        <p>{text}</p>
        <CopyText inline text={text} label="Copy result and quiz link" />
      </dialog>
    </>
  );
}

export function Era() {
  const [answers, set] = useSelection("era", []);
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
  }, [selected, set]);
  const previous = useRef(n);
  useEffect(() => {
    if (
      n === quiz.length &&
      previous.current < n &&
      answers.some((v) => v >= 0)
    )
      insight("done");
    if (n !== previous.current && question.current) {
      const el = question.current;
      el.focus({ preventScroll: true });
      if (el.getBoundingClientRect().top < 45)
        el.scrollIntoView({ block: "start" });
    }
    previous.current = n;
  }, [n, answers]);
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
                  <img src={muse(15 + n * 6 + i)} alt="" />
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
              <div className={s.reveal}>
                <span className={s.welcome}>Welcome to your</span>
                <h2 data-long={name.length > 10 || undefined}>
                  {name} <em>Era</em>
                </h2>
                <p>{desc}</p>
                <dl>
                  <dt>Your first move</dt>
                  <dd>{goal}</dd>
                  <dt>For the bucket list</dt>
                  <dd>{idea}</dd>
                </dl>
                <ShareEraText
                  text={[
                    "Welcome to your " + name + " Era",
                    desc,
                    "Your first move\n" + goal,
                    "For the bucket list\n" + idea,
                    cardLinks.era.prompt + " " + cardLinks.era.url,
                  ].join("\n\n")}
                />
              </div>
              <PlayPrint era={name} id={id} message={affirm} />
              <div className={s.eraFooter}>
                {routes[id][1] === activities.reset.href && (
                  <Link
                    href={exploreTabs[1].href + "-cosy"}
                    className="under phoneSuggestion"
                  >
                    Plan a quiet night <ArrowRight />
                  </Link>
                )}
                <Link
                  href={routes[id][1]}
                  className={
                    routes[id][1] === activities.reset.href
                      ? "under desktopResource"
                      : "under"
                  }
                >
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

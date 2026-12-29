"use client";
import { insight } from "@/lib/insights";
import { activities } from "@/lib/navigation";
import { useSelection } from "@/components/ReturnPlace";
import css from "./create.module.css";
import { muse, Pages } from "@/components/Choices";
import { Sheet, Reveal } from "@/components/UI";
import { strings, useProject } from "@/lib/storage";
import { pdf } from "@/lib/export";
const plans = [
  [
    "Clear your mind",
    "Write down one thing you can let go of",
    "Fill half a page without editing yourself",
    "Spend a quiet minute noticing sounds around you",
    "Pick one screen-free part of the day",
  ],
  [
    "Rest and recharge",
    "Choose a time to start winding down tonight",
    "Plan a movement break you enjoy",
    "Put a glass of water where you’ll see it",
    "Leave something ready for tomorrow’s breakfast",
  ],
  [
    "Declutter your devices",
    "Sort the five largest files in Downloads",
    "Favourite one photo from each month",
    "Unsubscribe from three unread newsletters",
    "Review screen time and mute one distracting app",
  ],
  [
    "Tidy your space",
    "Return five things to their proper rooms",
    "Fill one small bag to donate",
    "Clear your desk and wipe it down",
    "Make a home for your keys and everyday essentials",
  ],
  [
    "Review your spending",
    "Compare last month’s plans with actual spending",
    "Name a savings goal and why it matters",
    "Check the next renewal date of every subscription",
    "Collect important bills in one private folder",
  ],
  [
    "Build a small habit",
    "Choose a two-minute version of a new routine",
    "Pair it with something you already do",
    "Remove one cue for a habit you want to drop",
    "Mark your first day and set a date to check in",
  ],
];
const topics = plans.map(([name]) => name);
const needs = [
  "Journaling and screen breaks",
  "Sleep, movement and meals",
  "Files, inbox and notifications",
  "One drawer or desk at a time",
  "Bills, subscriptions and savings",
  "One change you can repeat",
];
const covers = [109, 110, 111, 112, 113, 114];
const pauses = [
  "Try starting with “I don’t have to…” on a scrap of paper.",
  "Imagine the last few minutes before bed. What would make them quieter?",
  "Sort by size and move just one file you want to keep into a folder.",
  "Choose a corner you pass every day. Picture it with a little more room.",
  "Start with one date or one small pile of paperwork. Keep your details private.",
  "Choose something you could do while the kettle boils.",
];
export function Reset() {
  const [tab, pick] = useSelection("reset", -1),
    [i, go] = useSelection("step", 0),
    [saved, save, ready] = useProject("reset", strings, []);
  const tasks = plans[tab]?.slice(1) ?? [],
    kept = tasks.filter((t) => saved.includes(t));
  function summary() {
    pdf(
      "My reset",
      plans.map(([name, ...items]) => [
        name,
        items.map((t) => (saved.includes(t) ? "☑ " : "☐ ") + t).join("\n"),
      ]),
    );
  }
  function begin(n: number) {
    pick(n);
    const next = plans[n].slice(1).findIndex((t) => !saved.includes(t));
    go(next === -1 ? 4 : next);
  }
  return (
    <Sheet
      title={activities.reset.label}
      tone={"reset " + css.lounge}
      wide
      sub={
        tab < 0
          ? "What would make life feel a little lighter right now?"
          : undefined
      }
    >
      {tab < 0 ? (
        <fieldset disabled={!ready} className="stack revealContent">
          <div className={"pictures " + css.needs}>
            {topics.map((topic, n) => (
              <button
                key={topic}
                aria-label={topic}
                aria-describedby={"need-" + n}
                onClick={() => begin(n)}
              >
                <img alt="" src={muse(covers[n])} />
                <span>
                  <b>{topic}</b>
                  <small id={"need-" + n}>{needs[n]}</small>
                </span>
              </button>
            ))}
          </div>
          <p className="text-center">
            Pick one place to start. One small action is enough.
          </p>
        </fieldset>
      ) : (
        <div
          key={tab}
          className={"rest panel stack text-center revealContent " + css.action}
        >
          <img alt="" src={muse(covers[tab])} />
          <div className="eyebrow">{topics[tab]}</div>
          {i < 4 ? (
            <>
              <Pages count={4} index={i} go={go} />
              <Reveal key={i}>
                <div className="stack">
                  <h2 aria-live="polite">{tasks[i]}.</h2>
                  {i === 0 && <p>{pauses[tab]}</p>}
                </div>
              </Reveal>
              <div className="actions justify-center">
                {i > 0 && (
                  <button className="under" onClick={() => go(i - 1)}>
                    Back
                  </button>
                )}
                <button
                  className="btn"
                  onClick={() => {
                    if (!saved.includes(tasks[i])) save([...saved, tasks[i]]);
                    if (i === 3) insight("done");
                    go(i + 1);
                  }}
                >
                  {saved.includes(tasks[i]) ? "Next" : "I did it"}
                </button>
                {saved.includes(tasks[i]) ? (
                  <button
                    className="under"
                    onClick={() => save(saved.filter((t) => t !== tasks[i]))}
                  >
                    Undo
                  </button>
                ) : (
                  <button className="under" onClick={() => go(i + 1)}>
                    Skip
                  </button>
                )}
              </div>
              <button
                className="under justify-self-center"
                onClick={() => go(4)}
              >
                Finish here
              </button>
            </>
          ) : (
            <Reveal>
              <div className="stack">
                <h2>
                  {kept.length
                    ? "A little more room for you."
                    : "A pause is enough for today."}
                </h2>
                {kept.map((t) => (
                  <p key={t}>✦ {t}</p>
                ))}
                <div className="actions justify-center">
                  <button className="chip" onClick={() => go(0)}>
                    Revisit this reset
                  </button>
                  <button className="btn" onClick={() => pick(-1)}>
                    Choose another reset
                  </button>
                </div>
                <div
                  className={css.review}
                  aria-label="Reset options"
                  role="group"
                >
                  {topics.map((topic, n) => (
                    <button
                      key={topic}
                      className="chip"
                      onClick={() => {
                        pick(n);
                        go(0);
                      }}
                    >
                      {topic} ·{" "}
                      {
                        plans[n].slice(1).filter((t) => saved.includes(t))
                          .length
                      }
                      /4
                    </button>
                  ))}
                </div>
                {!!saved.length && (
                  <button
                    className="under justify-self-center"
                    onClick={summary}
                  >
                    Download reset summary PDF
                  </button>
                )}
              </div>
            </Reveal>
          )}
          {i < 4 && (
            <button
              className="under justify-self-center"
              onClick={() => pick(-1)}
            >
              Choose another reset
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

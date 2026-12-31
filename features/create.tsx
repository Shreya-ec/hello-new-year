"use client";
import { insight } from "@/lib/insights";
import { activities } from "@/lib/navigation";
import css from "./bucket.module.css";
import {
  ArrowUp,
  ArrowDown,
  ChevronRight,
  Check,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { useContext, useEffect, useRef, useState } from "react";
import { CanReturn, savePosition } from "@/components/ReturnPlace";
import { z } from "zod";
import { Sheet } from "@/components/UI";
import { muse, Result } from "@/components/Choices";
import { useProject } from "@/lib/storage";
import { pdf } from "@/lib/export";
const categories = [
  "Travel",
  "Career",
  "Relationships",
  "Health",
  "Money",
  "Learning",
  "Experiences",
  "Personal growth",
];
const list = z.array(
  z.object({
    goal: z.string(),
    category: z.number().int().min(0).max(7),
    done: z.boolean(),
  }),
);
const covers = [101, 102, 103, 104, 105, 106, 107, 108];
const seeds = [
  ["Ride a night train somewhere new", "Take a picnic to the coast"],
  ["Show someone my favourite project", "Shadow someone whose work I admire"],
  ["Host a reunion dinner", "Write a postcard to an old friend"],
  ["Watch the sunrise on a morning walk", "Try a dance class with a friend"],
  ["Start a jar for a weekend trip", "Plan a free day out with friends"],
  ["Make my first clay bowl", "Learn a song by ear"],
  ["Spend a night under the stars", "Go to a gig on my own"],
  ["Read a book in another language", "Keep a sketch diary for a month"],
];
const tones = [
  ["#deeff6", "#235578"],
  ["#e6e2fa", "#4a377c"],
  ["#fae0e6", "#873754"],
  ["#deefdf", "#255541"],
  ["#fbebbd", "#735016"],
  ["#d8eeee", "#195761"],
  ["#ffdfca", "#8b4027"],
  ["#efdfed", "#733967"],
];
function palette(n: number) {
  return { backgroundColor: tones[n][0], color: tones[n][1] };
}
const fragments = categories.map(
  (name) => "#" + name.toLowerCase().replaceAll(" ", "-"),
);

export function Bucket() {
  const [wishes, persist, ready, exists] = useProject("bucket", list, []);
  const [status, report] = useState("");
  const revision = useRef(0);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [category, choose] = useState(-1);
  const canReturn = useContext(CanReturn);
  const goal = drafts[category] ?? "";
  function setGoal(text: string) {
    setDrafts((current) => ({ ...current, [category]: text }));
  }
  useEffect(() => {
    function sync() {
      choose(fragments.indexOf(location.hash));
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function open(n: number) {
    savePosition();
    window.location.assign(fragments[n]);
  }
  // One history entry for the whole run, so Back always returns to the grid.
  function nextCategory() {
    const next = (category + 1) % categories.length;
    history.replaceState(history.state, "", fragments[next]);
    choose(next);
  }
  async function save(next: typeof wishes) {
    const version = ++revision.current;
    report("Saving…");
    const ok = await persist(next);
    if (version === revision.current)
      report(
        ok
          ? "Saved in this browser"
          : "Couldn’t save. Download your list before leaving.",
      );
  }
  const saved = (
    <p role="status" className={css.status}>
      {status ||
        (exists
          ? "Saved in this browser"
          : "Wishes save in this browser when you add them.")}
    </p>
  );
  const groups = categories.map((_, n) =>
    wishes.flatMap((wish, i) => (wish.category === n ? [i] : [])),
  );
  function add(value: string) {
    const text = value.trim();
    if (!text) return;
    insight("category", category);
    insight("done");
    void save([{ goal: text, category, done: false }, ...wishes]);
  }
  function swap(i: number, j: number) {
    const next = wishes.slice();
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  }
  const suggestions = seeds[category]?.filter(
    (s) => !groups[category].some((i) => wishes[i].goal === s),
  );
  const download = (
    <button
      className="chip"
      onClick={() =>
        pdf(
          "My 2027 bucket list",
          groups.flatMap((ids, n) =>
            ids.length
              ? [
                  [
                    categories[n],
                    ids
                      .map(
                        (i) => (wishes[i].done ? "✓ " : "• ") + wishes[i].goal,
                      )
                      .join("\n"),
                  ],
                ]
              : [],
          ),
        )
      }
    >
      Download list PDF
    </button>
  );
  return (
    <Sheet
      title={activities.bucket.label}
      sub="What would make a good story this time next year?"
      tone="lilac"
      wide
    >
      <fieldset disabled={!ready} className="stack text-center">
        {category < 0 ? (
          <div className="stack revealContent">
            {saved}
            {wishes.length > 0 && (
              <div className="actions justify-center">{download}</div>
            )}
            <div className={css.grid}>
              {categories.map((name, n) => (
                <article key={name} style={palette(n)} className={css.card}>
                  <button aria-label={name} onClick={() => open(n)}>
                    <img src={muse(covers[n])} alt="" />
                    <span>
                      {name}
                      <ChevronRight size={17} aria-hidden />
                    </span>
                  </button>
                  {groups[n].length > 0 && (
                    <ul>
                      {groups[n].map((i) => (
                        <li key={i}>
                          {wishes[i].done ? (
                            <s>
                              <span className="sr-only">Done </span>
                              {wishes[i].goal}
                            </s>
                          ) : (
                            wishes[i].goal
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
            <p>Choose a category to add wishes.</p>
          </div>
        ) : (
          <Result key={category}>
            {!canReturn && (
              <button
                className="under"
                onClick={() => {
                  history.replaceState(
                    history.state,
                    "",
                    location.pathname + location.search,
                  );
                  choose(-1);
                }}
              >
                <ArrowLeft size={16} aria-hidden /> Back
              </button>
            )}
            <article
              className={css.open + " revealContent"}
              style={palette(category)}
            >
              <h2>{categories[category]}</h2>
              {suggestions.length > 0 && (
                <div className="actions justify-center">
                  {suggestions.map((s) => (
                    <button key={s} className="chip" onClick={() => add(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              <form
                className={css.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  add(goal);
                  setGoal("");
                }}
              >
                <input
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  maxLength={160}
                  placeholder="Or add a wish of your own…"
                  aria-label="My wish"
                />
                <button className="btn" disabled={!goal.trim()}>
                  Add wish
                </button>
              </form>
              {groups[category].length > 0 && (
                <>
                  <ol
                    className={css.wishes}
                    aria-label={categories[category] + " wishes"}
                  >
                    {groups[category].map((i, pos) => {
                      const w = wishes[i];
                      return (
                        <li key={i}>
                          <button
                            aria-label={w.done ? "I did it!" : "Mark as done"}
                            aria-pressed={w.done}
                            onClick={() =>
                              save(
                                wishes.map((t, j) =>
                                  i === j ? { ...w, done: !w.done } : t,
                                ),
                              )
                            }
                          >
                            <span>
                              {w.done && <Check size={16} aria-hidden />}
                            </span>
                          </button>
                          <h3>{w.done ? <s>{w.goal}</s> : w.goal}</h3>
                          <button
                            aria-label="Remove wish"
                            title="Remove wish"
                            onClick={() =>
                              save(wishes.filter((_, j) => j !== i))
                            }
                          >
                            <Trash2 size={17} aria-hidden />
                          </button>
                          {groups[category].length > 1 && (
                            <div>
                              <button
                                aria-label="Earlier"
                                disabled={!pos}
                                onClick={() =>
                                  swap(i, groups[category][pos - 1])
                                }
                              >
                                <ArrowUp size={17} />
                              </button>
                              <button
                                aria-label="Later"
                                disabled={pos === groups[category].length - 1}
                                onClick={() =>
                                  swap(i, groups[category][pos + 1])
                                }
                              >
                                <ArrowDown size={17} />
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  {download}
                </>
              )}
              {saved}
            </article>
            <button className={"btn " + css.next} onClick={nextCategory}>
              Next category <ChevronRight size={17} aria-hidden />
            </button>
          </Result>
        )}
      </fieldset>
    </Sheet>
  );
}

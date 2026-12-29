"use client";
import { insight } from "@/lib/insights";
import { activities } from "@/lib/navigation";
import css from "./bucket.module.css";
import { ArrowUp, ArrowDown, ChevronRight, Check } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { Sheet, Field } from "@/components/UI";
import { muse, Result } from "@/components/Choices";
import { useProject, notice } from "@/lib/storage";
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
export function Bucket() {
  const [wishes, save, ready] = useProject("bucket", list, []);
  const [goal, set] = useState("");
  const [category, choose] = useState(-1);
  const [editing, edit] = useState(-1);
  const [destination, moveTo] = useState(0);
  const [filter, filterBy] = useState(-1);
  const groups = categories.map((_, n) =>
    wishes.flatMap((wish, i) => (wish.category === n ? [i] : [])),
  );
  function select(n: number) {
    choose(n);
    edit(-1);
    set("");
  }
  function add(value: string) {
    const text = value.trim();
    if (!text) return;
    const target = editing < 0 ? category : destination;
    if (editing < 0) {
      insight("category", target);
      insight("done");
    }
    const wish = {
      goal: text,
      category: target,
      done: wishes[editing]?.done ?? false,
    };
    save(
      editing < 0
        ? [wish, ...wishes]
        : wishes.map((w, i) => (i === editing ? wish : w)),
    );
    notice(editing < 0 ? "Added to " + categories[target] : "Wish updated");
    if (filter !== -1) filterBy(target);
    select(target);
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
            {wishes.length > 0 && (
              <div className="actions justify-center">
                <Field
                  label="Show category"
                  items={["All categories", ...categories]}
                  value={filter + 1}
                  change={(n) => filterBy(n - 1)}
                />
                {download}
              </div>
            )}
            <div className={css.grid}>
              {categories.map((name, n) =>
                filter >= 0 && filter !== n ? null : (
                  <article key={name} style={palette(n)} className={css.card}>
                    <button aria-label={name} onClick={() => select(n)}>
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
                ),
              )}
            </div>
            <p>Choose a category to add or edit wishes.</p>
          </div>
        ) : (
          <Result key={category}>
            <article
              className={css.open + " revealContent"}
              style={palette(category)}
            >
              <h2>{categories[category]}</h2>
              {editing < 0 && suggestions.length > 0 && (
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
                }}
              >
                {editing >= 0 && (
                  <Field
                    label="Move goal"
                    items={categories}
                    value={destination}
                    change={moveTo}
                  />
                )}
                <input
                  value={goal}
                  onChange={(e) => set(e.target.value)}
                  maxLength={160}
                  placeholder="Or add a wish of your own…"
                  aria-label={editing < 0 ? "My wish" : "Edit goal"}
                />
                <div className="actions justify-center">
                  <button
                    type="button"
                    className="under"
                    onClick={() => select(editing < 0 ? -1 : category)}
                  >
                    {editing < 0 ? "All categories" : "Cancel"}
                  </button>
                  <button className="btn" disabled={!goal.trim()}>
                    {editing < 0 ? "Add wish" : "Save changes"}
                  </button>
                  {editing >= 0 && (
                    <button
                      type="button"
                      className="under"
                      onClick={() => {
                        if (wishes.length === 1) filterBy(-1);
                        save(wishes.filter((_, k) => k !== editing));
                        select(category);
                        notice("Wish removed");
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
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
                            className="under"
                            onClick={() => {
                              edit(i);
                              set(w.goal);
                              moveTo(category);
                              requestAnimationFrame(() =>
                                document
                                  .querySelector<HTMLInputElement>(
                                    '[aria-label="Edit goal"]',
                                  )
                                  ?.focus(),
                              );
                            }}
                          >
                            Edit
                          </button>
                          {groups[category].length > 1 && (
                            <div>
                              <button
                                aria-label="Earlier"
                                disabled={editing >= 0 || !pos}
                                onClick={() =>
                                  swap(i, groups[category][pos - 1])
                                }
                              >
                                <ArrowUp size={17} />
                              </button>
                              <button
                                aria-label="Later"
                                disabled={
                                  editing >= 0 ||
                                  pos === groups[category].length - 1
                                }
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
            </article>
          </Result>
        )}
      </fieldset>
    </Sheet>
  );
}

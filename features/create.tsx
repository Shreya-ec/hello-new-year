"use client";
import { activities } from "@/lib/navigation";
import { useState } from "react";
import { z } from "zod";
import { Sheet, Field } from "@/components/UI";
import { Choices, muse, Result } from "@/components/Choices";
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
export function Bucket() {
  const [a, save, ready] = useProject("bucket", list, []),
    [goal, set] = useState(""),
    [category, choose] = useState(-1),
    [editing, edit] = useState(-1),
    [filter, filterBy] = useState(-1);
  const visible = a.flatMap((v, i) =>
    filter < 0 || v.category === filter ? [i] : [],
  );
  function select(i: number) {
    choose(i);
    set("");
    edit(-1);
  }
  function add(s: string) {
    if (!s.trim()) return;
    const card = { category, goal: s.trim(), done: a[editing]?.done ?? false };
    save(
      editing < 0 ? [card, ...a] : a.map((v, i) => (i === editing ? card : v)),
    );
    notice(editing < 0 ? "Added to your collection" : "Wish updated");
    if (filter !== -1) filterBy(category);
    select(-1);
    requestAnimationFrame(() =>
      document
        .querySelector(".collection")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  function move(i: number, j: number) {
    const next = a.slice();
    [next[i], next[j]] = [next[j], next[i]];
    save(next);
  }
  return (
    <Sheet
      title={activities.bucket.label}
      sub="What would make a good story this time next year?"
      tone="lilac"
      wide
    >
      <fieldset disabled={!ready} className="stack text-center">
        {category < 0 ? (
          <Choices
            labels={categories}
            photos={covers}
            style="categories"
            pick={select}
          />
        ) : (
          <Result>
            <div className="panel stack max-w-2xl w-full mx-auto">
              {editing < 0 ? (
                <>
                  <h2>{categories[category]}</h2>
                  <div className="actions justify-center">
                    {seeds[category].map((s) => (
                      <button key={s} className="chip" onClick={() => add(s)}>
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <Field
                  label="Move goal"
                  items={categories}
                  value={category}
                  change={choose}
                />
              )}
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  add(goal);
                }}
              >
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
                    onClick={() => select(-1)}
                  >
                    Back
                  </button>
                  <button className="btn" disabled={!goal.trim()}>
                    {editing < 0 ? "Add wish" : "Save changes"}
                  </button>
                  {editing >= 0 && (
                    <button
                      type="button"
                      className="under"
                      onClick={() => {
                        save(a.filter((_, k) => k !== editing));
                        select(-1);
                        filterBy(-1);
                        notice("Wish removed");
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>
              </form>
            </div>
          </Result>
        )}
        {a.length === 0 && category < 0 && (
          <p>Pick a photo to collect an idea or add your own wish.</p>
        )}
        {a.length > 0 && category < 0 && (
          <>
            <div className="actions justify-center mt-5">
              <h2>My collection</h2>
              <button
                className="chip"
                onClick={() =>
                  pdf(
                    "My 2027 bucket list",
                    a.map((v) => [
                      categories[v.category] + (v.done ? " · Done" : ""),
                      v.goal,
                    ]),
                  )
                }
              >
                Download list PDF
              </button>
            </div>
            <div className="max-w-xs w-full mx-auto text-left">
              <Field
                label="Show category"
                items={["All categories", ...categories]}
                value={filter + 1}
                change={(n) => filterBy(n - 1)}
              />
            </div>
            {!visible.length && (
              <p>
                No wishes here yet. Pick {categories[filter]} above to add one.
              </p>
            )}
            <div className="collection">
              {visible.map((i, position) => {
                const v = a[i];
                return (
                  <article key={i} className="souvenir">
                    <img src={muse(covers[v.category])} alt="" />
                    <div className="eyebrow">{categories[v.category]}</div>
                    <h3>{v.goal}</h3>
                    <div className="actions justify-center">
                      <button
                        className="chip"
                        aria-pressed={v.done}
                        onClick={() => {
                          save(
                            a.map((t, j) =>
                              i === j ? { ...v, done: !v.done } : t,
                            ),
                          );
                          notice(
                            v.done
                              ? "Back on your wish list"
                              : "A wish came true!",
                          );
                        }}
                      >
                        {v.done ? "✦ I did it!" : "Mark as done"}
                      </button>
                      <button
                        className="under"
                        onClick={() => {
                          choose(v.category);
                          edit(i);
                          set(v.goal);
                        }}
                      >
                        Edit
                      </button>
                    </div>
                    {visible.length > 1 && (
                      <div className="actions justify-center">
                        <button
                          className="under"
                          disabled={position === 0}
                          onClick={() => move(i, visible[position - 1])}
                        >
                          Earlier
                        </button>
                        <button
                          className="under"
                          disabled={position === visible.length - 1}
                          onClick={() => move(i, visible[position + 1])}
                        >
                          Later
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </>
        )}
      </fieldset>
    </Sheet>
  );
}

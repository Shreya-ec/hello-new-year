"use client";

import { insight } from "@/lib/insights";
import { useState } from "react";
import LeaveStory from "./LeaveStory";
import { Result } from "./Choices";
import { Feather, Check, Plus, X } from "lucide-react";

const choices = [
  "Comparing my timeline with everyone else’s",
  "Unrealistic expectations",
  "Feeling guilty about taking a break",
  "Thinking I have to fix my entire life by January",
  "Saying yes to everything and regretting it later",
  "The pressure to have it all figured out",
];

export default function LetGo({ custom = false }: { custom?: boolean }) {
  const [selected, select] = useState<string[]>([]);
  const [note, write] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [story, finish] = useState<string[] | null>(null);
  const draft = note.trim().replace(/\s+/g, " ");
  const options = [...choices, ...extras];
  function add() {
    if (!draft) return selected;
    const existing = options.find(
      (t) => t.toLowerCase() === draft.toLowerCase(),
    );
    const value = existing ?? draft;
    if (!existing) setExtras([...extras, value]);
    const next = selected.includes(value) ? selected : [...selected, value];
    select(next);
    write("");
    return next;
  }
  function remove(value: string) {
    setExtras(extras.filter((t) => t !== value));
    select(selected.filter((t) => t !== value));
  }
  if (story)
    return (
      <Result>
        <div className="releaseNote released">
          <h2>
            Your <em>Story card</em>
          </h2>
          <p role="status">
            {story.length === 1
              ? "One thing left in 2026."
              : story.length + " things left in 2026."}
          </p>
          <LeaveStory items={story} />
          <div className="storyLinks">
            <button className="under" onClick={() => finish(null)}>
              Edit list
            </button>
            <button
              className="under"
              onClick={() => {
                select([]);
                write("");
                setExtras([]);
                finish(null);
              }}
            >
              Let go of another
            </button>
          </div>
        </div>
      </Result>
    );
  return (
    <div className="releaseNote">
      <Feather size={29} aria-hidden />
      <h2>
        Things I’m not carrying <em>into 2027</em>
      </h2>
      <p>Cross things off to make a Story card. Your list isn’t saved.</p>
      <div className="releaseList">
        {options.map((choice) => (
          <div key={choice} className="releaseRow">
            <label>
              <input
                type="checkbox"
                checked={selected.includes(choice)}
                onChange={(e) =>
                  select(
                    e.target.checked
                      ? [...selected, choice]
                      : selected.filter((t) => t !== choice),
                  )
                }
              />
              <Check aria-hidden size={22} />
              <span>{choice}</span>
            </label>
            {extras.includes(choice) && (
              <button
                type="button"
                className="icon"
                aria-label={"Remove " + choice}
                onClick={() => remove(choice)}
              >
                <X size={18} />
              </button>
            )}
          </div>
        ))}
      </div>
      <form
        className="newThought"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <textarea
          aria-label="Add your own"
          rows={1}
          maxLength={160}
          value={note}
          placeholder="Add your own…"
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              add();
            }
          }}
        />
        <button className="icon" aria-label="Add to list" disabled={!draft}>
          <Plus aria-hidden size={22} />
        </button>
      </form>
      <button
        type="button"
        className="btn"
        disabled={!selected.length && !draft}
        onClick={() => {
          const next = add();
          insight("done");
          finish(
            [...new Set([...options, ...next])].filter((t) => next.includes(t)),
          );
        }}
      >
        {custom ? "Let it go" : "Leave it in 2026"}
      </button>
    </div>
  );
}

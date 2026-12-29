"use client";
import { insight } from "@/lib/insights";
import dynamic from "next/dynamic";
import { useState, useRef, useEffect } from "react";
import { Sheet, Loading } from "@/components/UI";
import { useProject } from "@/lib/storage";
import {
  styles,
  templates,
  schema,
  preset,
  Sample,
  type BoardData,
} from "./boardArtwork";
import css from "./create.module.css";

const BoardEditor = dynamic(() => import("./BoardEditor"), {
  loading: () => <Loading>Opening your board…</Loading>,
});

export default function Board() {
  const [saved, persist, ready, exists] = useProject(
    "vision",
    schema,
    preset(),
  );
  const [sample, setSample] = useState<BoardData | null>(null);
  const current = (!exists && sample) || saved;
  const [studio, enter] = useState(false),
    [suggested, suggest] = useState<number | null>(null),
    [status, report] = useState(""),
    [undo, remember] = useState<BoardData[]>([]),
    [redo, forward] = useState<BoardData[]>([]);
  const revision = useRef(0);
  useEffect(() => {
    const match = location.hash.match(/^#template-(\d+)$/);
    if (!ready || !match || !styles.includes(Number(match[1]))) return;
    const t = Number(match[1]);
    suggest(t);
    if (!exists) {
      setSample(preset(t));
      enter(true);
    }
  }, [ready, exists]);
  async function store(next: BoardData, explicit = false) {
    const version = ++revision.current;
    report("Saving…");
    const ok = await persist(next);
    if (explicit && ok) insight("done");
    if (version === revision.current)
      report(ok ? "Saved in this browser" : "Unsaved · Download a copy");
  }
  function save(next: BoardData) {
    remember((stack) => [...stack.slice(-7), current]);
    forward([]);
    void store(next);
  }
  function restore(back: boolean) {
    const stack = back ? undo : redo;
    if (!stack.length) return;
    (back ? remember : forward)(stack.slice(0, -1));
    (back ? forward : remember)((v) => [...v, current]);
    void store(stack[stack.length - 1]);
  }
  function reset(t: number, l: number) {
    if (
      exists &&
      !confirm(
        "Replace this board with the selected layout? Download a copy first if you want to keep it.",
      )
    )
      return;
    save(preset(t, current.format, l));
    enter(true);
    return true;
  }
  if (!studio)
    return (
      <Sheet
        title="Vision Board Studio"
        tone={"lilac " + css.templates}
        wide
        sub="Choose a layout for your collage, then add your own photos and words."
      >
        <fieldset className="stack" disabled={!ready}>
          {exists && (
            <button
              className="btn justify-self-center"
              onClick={() => enter(true)}
            >
              Continue my board
            </button>
          )}
          {suggested !== null && (
            <button
              className="btn alt justify-self-center"
              onClick={() => reset(suggested, 0)}
            >
              Start with {templates[suggested]}
            </button>
          )}
          <div className={css.samples}>
            {styles.map((t) => (
              <button
                key={t}
                aria-label={templates[t]}
                onClick={() => reset(t, 0)}
              >
                <Sample template={t} />
                <span>{templates[t]}</span>
              </button>
            ))}
          </div>
          <button
            className="under justify-self-center"
            onClick={() => reset(0, 2)}
          >
            Start with a blank canvas
          </button>
        </fieldset>
      </Sheet>
    );
  return (
    <BoardEditor
      current={current}
      save={save}
      reset={reset}
      close={() => enter(false)}
      canUndo={!!undo.length}
      canRedo={!!redo.length}
      restore={restore}
      store={(next) => store(next, true)}
      status={
        status ||
        (exists ? "Saved in this browser" : "Edit or save to keep this board")
      }
    />
  );
}

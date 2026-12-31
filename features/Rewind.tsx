"use client";
import { insight } from "@/lib/insights";
import Link from "next/link";
import { CanReturn, useSelection } from "@/components/ReturnPlace";
import { useContext, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { set } from "idb-keyval";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Feather,
  LockKeyhole,
  Stars,
} from "lucide-react";
import { Entry, Loading } from "@/components/UI";
import { RewindCover } from "./RewindCover";
import { Choices } from "@/components/Choices";
import { database } from "@/lib/database";
import { pdf } from "@/lib/export";
import { activities } from "@/lib/navigation";
import { notice, strings, useProject } from "@/lib/storage";
import {
  chapters,
  pages,
  quickPages,
  draftSchema,
  fromRecap,
  oldNotes,
  journalLabels,
  recapLabels,
  gallerySchema,
  type Draft,
  type Memory,
} from "./rewind-data";
import Recap from "./RewindRecap";
import s from "./rewind.module.css";

const noPhotos: Memory[] = [];
const blank: Draft = { step: 0, answers: {} };
export function Reflect() {
  const [draft, , , saved] = useProject("rewind", draftSchema, blank);
  const [old] = useProject("wrapped", oldNotes, []);
  const [notes] = useProject("journal", oldNotes, []);
  const [photos] = useProject("museum", gallerySchema, []);
  const started = saved || old.some((v) => v.trim());
  return (
    <RewindCover
      started={started}
      firstPhoto={photos.find((v) => v.src && !v.omitted)?.src}
      hasRecap={
        photos.length > 0 ||
        pages.some((p) => draft.answers[p.id]?.trim()) ||
        old.some((v) => v.trim())
      }
      hasJournal={notes.some((v) => v.trim())}
    />
  );
}

function Release() {
  // This input lives only on this page. Never pass its value to the book.
  const [released, release] = useState(false);
  const [note, write] = useState("");
  useEffect(() => {
    const clear = () => write("");
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);
  return (
    <div className={s.release}>
      {released ? (
        <div className={s.dissolve} role="status">
          <div aria-hidden>
            {Array.from({ length: 16 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 96) + "%",
                  top: ((i * 23) % 88) + "%",
                  animationDelay: i * 30 + "ms",
                }}
              >
                ✦
              </i>
            ))}
          </div>
          <Feather aria-hidden size={38} strokeWidth={1.2} />
          <h3>Let it rest here.</h3>
          <p>Your words are gone. Take a breath.</p>
          <button className="under" onClick={() => release(false)}>
            Release another note
          </button>
        </div>
      ) : (
        <>
          <p>
            <LockKeyhole size={16} aria-hidden /> Private. This note disappears
            when you release it or leave this page. It’s never saved or added to
            your recap.
          </p>
          <textarea
            aria-label="Private note"
            placeholder="I’m ready to let go of…"
            autoComplete="off"
            spellCheck={false}
            autoCorrect="off"
            value={note}
            onChange={(e) => write(e.target.value)}
          />
          <button
            className="btn"
            disabled={!note.trim()}
            onClick={() => {
              write("");
              release(true);
            }}
          >
            Let it go <Feather aria-hidden />
          </button>
        </>
      )}
    </div>
  );
}

export function Wrapped() {
  return <Rewind />;
}
export function Journal() {
  return <Rewind archiveFirst />;
}

// Existing journal bookmarks open the same book at chapter IV.
export function Gratitude() {
  return <Rewind gratitudeFirst />;
}

function Rewind({
  archiveFirst = false,
  gratitudeFirst = false,
}: {
  archiveFirst?: boolean;
  gratitudeFirst?: boolean;
}) {
  const [draft, save, ready, saved] = useProject("rewind", draftSchema, blank);
  const [old, saveOld, oldReady] = useProject("wrapped", oldNotes, []);
  const [journal, saveJournal, journalReady] = useProject(
    "journal",
    oldNotes,
    [],
  );
  const [photos, savePhotos, photosReady] = useProject(
    "museum",
    gallerySchema,
    [],
  );
  const [thanks, saveThanks, thanksReady] = useProject("thanks", strings, []);
  const [view, setView] = useSelection("rewind", null);
  const [entry, chooseEntry] = useState("");
  const [saving, busy] = useState(false);
  const canReturn = useContext(CanReturn);
  const heading = useRef<HTMLHeadingElement>(null);
  const contents = useRef<HTMLElement>(null);
  const openingChapters = useRef(false);
  const book = saved ? draft : fromRecap(old);
  const { step: bookmarkStep, answers, quickStep = 0 } = book;
  const quick = view === "quick" || view === "quickRecap";
  const journalOpen = gratitudeFirst && view === null;
  const step = quick
    ? quickStep
    : journalOpen
      ? chapters[3].start
      : bookmarkStep;
  const prompts = quick ? quickPages : pages;
  const page = prompts[step];
  const chapter = chapters.findLastIndex((c) => c.start <= step);
  const current = chapters[chapter];
  const last = step === prompts.length - 1;
  const answer = answers[page.id] ?? "";
  const archive = [
    {
      key: "journal",
      values: journal,
      labels: journalLabels,
      change: saveJournal,
    },
    { key: "wrapped", values: old, labels: recapLabels, change: saveOld },
  ].flatMap((group) =>
    group.values.flatMap((value, i) =>
      value.trim() || entry === group.key + i
        ? [{ ...group, id: group.key + i, i, label: group.labels[i], value }]
        : [],
    ),
  );
  const selected = archive.find((item) => item.id === entry) ?? archive[0];
  const mode = view ?? (archiveFirst && selected ? "archive" : "book");
  const loaded =
    ready && oldReady && journalReady && photosReady && thanksReady;
  useEffect(() => {
    if (location.hash === "#recap") setView("recap");
    if (location.hash === "#quick") setView("quick");
  }, [setView]);
  useEffect(() => {
    if (!loaded || view === null) return;
    if (openingChapters.current && contents.current) {
      openingChapters.current = false;
      const nav = contents.current;
      const select = nav.querySelector("select");
      const control = select?.getClientRects().length
        ? select
        : nav.querySelector<HTMLElement>('[aria-current="step"]');
      control?.focus({ preventScroll: true });
      const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth";
      if (
        control &&
        control.getBoundingClientRect().bottom + scrollY > innerHeight
      )
        control.scrollIntoView({ block: "nearest", behavior });
      else window.scrollTo({ top: 0, behavior });
      nav.dataset.revealed = "";
      const clear = () => delete nav.dataset.revealed;
      const timer = window.setTimeout(clear, 2400);
      return () => {
        window.clearTimeout(timer);
        clear();
      };
    }
    const h = heading.current;
    h?.focus({ preventScroll: true });
    if (quick) {
      // A fragment entry from halfway down the homepage can retain its scroll
      // offset. Keep the title and return control in view on every short page.
      window.scrollTo({ top: 0, behavior: "instant" });
    } else if (h && (h.getBoundingClientRect().top < 0 || window.scrollY > 100))
      h.scrollIntoView({
        block: "start",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [step, view, loaded, quick]);
  function switchLength() {
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search + (quick ? "" : "#quick"),
    );
    openingChapters.current = quick;
    setView(quick ? "book" : "quick");
  }
  function show(next: "book" | "recap" | "archive" | "quick" | "quickRecap") {
    if (location.hash === "#recap" && next !== "recap")
      history.replaceState(history.state, "", location.pathname);
    if (
      (next === "recap" || next === "quickRecap") &&
      ((!quick && photos.some((p) => !p.omitted)) ||
        prompts.some((p) => answers[p.id]?.trim()))
    )
      insight("done");
    setView(next);
  }
  function turn(index: number) {
    if (index >= prompts.length) {
      show(quick ? "quickRecap" : "recap");
      return;
    }
    function advance() {
      save(quick ? { ...book, quickStep: index } : { ...book, step: index });
      show(quick ? "quick" : "book");
    }
    if (
      (mode !== "book" && mode !== "quick") ||
      index === step ||
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      advance();
      return;
    }
    const root = document.documentElement;
    root.setAttribute("data-rewind-turn", index < step ? "back" : "next");
    const transition = document.startViewTransition(() => flushSync(advance));
    transition.finished.finally(() => {
      root.removeAttribute("data-rewind-turn");
    });
  }
  function write(value: string) {
    save({
      ...book,
      step: quick ? bookmarkStep : step,
      answers: { ...answers, [page.id]: value },
    });
  }
  async function bookmark() {
    busy(true);
    try {
      await set(
        "rewind",
        { ...book, step: quick ? bookmarkStep : step, quickStep },
        database(),
      );
      notice("Bookmark saved in this browser");
      if (canReturn) history.back();
      else busy(false);
    } catch {
      busy(false);
      notice("Couldn’t save. Keep this tab open or download your recap.");
    }
  }
  return (
    <div className={s.desk}>
      <div className={s.toolbar}>
        <div aria-hidden />
        <h1>
          Rewind <em>2026</em>
        </h1>
        <button disabled={!loaded || saving} onClick={bookmark}>
          <Bookmark size={17} aria-hidden />
          {canReturn ? "Save & return" : "Save progress"}
        </button>
      </div>
      <div
        className={s.spread}
        data-quick={quick || undefined}
        aria-busy={!loaded}
      >
        {!quick && (
          <aside ref={contents} className={s.contents} inert={!loaded}>
            <p className={s.kicker}>Chapters</p>
            <div className={s.index}>
              {chapters.map((c, i) => (
                <button
                  key={c.title}
                  aria-current={
                    mode === "book" && chapter === i ? "step" : undefined
                  }
                  onClick={() => turn(c.start)}
                >
                  <span>{c.numeral}</span>
                  {c.title}
                </button>
              ))}
            </div>
            <select
              aria-label="Choose a chapter"
              className={s.select}
              value={mode === "book" ? chapter : ""}
              onChange={(e) => turn(chapters[Number(e.target.value)].start)}
            >
              <option value="" disabled>
                Chapters
              </option>
              {chapters.map((c, i) => (
                <option value={i} key={c.title}>
                  {c.numeral} · {c.title}
                </option>
              ))}
            </select>
            <div className={s.extras}>
              {!archiveFirst && !gratitudeFirst && (
                <button onClick={switchLength}>Quick Rewind</button>
              )}
              {selected && (
                <button onClick={() => show("archive")}>
                  <BookOpen aria-hidden size={17} />
                  Earlier notes
                </button>
              )}
              <button
                className={s.recapLink}
                onClick={() => show(mode === "recap" ? "book" : "recap")}
              >
                <Stars aria-hidden size={18} />
                {mode === "recap" ? "Edit memories" : "See my recap"}
              </button>
            </div>
          </aside>
        )}
        <section key={mode + step} className={s.leaf + " revealContent"}>
          {!loaded ? (
            <>
              <h2>Your 2026 in memories</h2>
              <p>
                Revisit your favourite memories, the people who made them
                special and the lessons you want to keep. Choose any chapter and
                save your year in review as a picture or a PDF journal.
              </p>
              <Loading>Opening your book…</Loading>
            </>
          ) : mode === "recap" || mode === "quickRecap" ? (
            <>
              <h2 ref={heading} tabIndex={-1}>
                {quick ? "Your 2026 in a snapshot" : "Your keepsake"}
              </h2>
              <Recap
                answers={answers}
                quick={quick}
                photos={quick ? noPhotos : photos}
                savePhotos={savePhotos}
                edit={() => (quick ? turn(0) : show("book"))}
              />
              {quick && quickPages.some((p) => answers[p.id]?.trim()) && (
                <button className="under" onClick={() => turn(0)}>
                  Edit answers
                </button>
              )}
            </>
          ) : mode === "archive" && selected ? (
            <>
              <h2 ref={heading} tabIndex={-1}>
                Earlier notes
              </h2>
              <p>
                From your original journal and recap. Changes here stay in the
                original copy.
              </p>
              <select
                aria-label="Saved entry"
                value={selected.id}
                onChange={(e) => chooseEntry(e.target.value)}
              >
                {archive.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <textarea
                aria-label={selected.label}
                rows={6}
                value={selected.value}
                onChange={(e) => {
                  chooseEntry(selected.id);
                  if (!saved) save({ step, answers });
                  selected.change(
                    selected.values.map((v, i) =>
                      i === selected.i ? e.target.value : v,
                    ),
                  );
                }}
              />
              <div className="actions justify-center">
                <button className="btn" onClick={() => show("book")}>
                  Return to Rewind
                </button>
                {page.id !== "release" && selected.value.trim() && (
                  <button
                    className="under"
                    onClick={() => {
                      write(
                        [answer, selected.value].filter(Boolean).join("\n"),
                      );
                      show("book");
                    }}
                  >
                    Add to “{page.label}”
                  </button>
                )}
                <button
                  className="under"
                  onClick={() =>
                    pdf(
                      "My 2026 reflection",
                      archive
                        .filter((a) => a.key === selected.key && a.value.trim())
                        .map((a) => [a.label, a.value]),
                    )
                  }
                >
                  Download{" "}
                  {selected.key === "journal" ? "journal" : "original recap"}{" "}
                  PDF
                </button>
              </div>
            </>
          ) : (
            <>
              <div className={s.folio}>
                <span className={s.kicker}>
                  {quick
                    ? "Quick Rewind"
                    : "Chapter " + current.numeral + " · " + current.title}
                </span>
                <span>
                  {quick ? step + 1 : step - current.start + 1} /{" "}
                  {quick
                    ? prompts.length
                    : (chapters[chapter + 1]?.start ?? pages.length) -
                      current.start}
                </span>
              </div>
              <h2 ref={heading} tabIndex={-1} aria-live="polite">
                {page.question}
              </h2>
              {page.id === "release" ? (
                <Release />
              ) : (
                <div key={page.id} className={s.prompt}>
                  {quick && last ? (
                    <div className={s.quickChoices}>
                      {page.choices.map((choice) => (
                        <button
                          key={choice}
                          aria-pressed={answer === choice}
                          onClick={() => write(answer === choice ? "" : choice)}
                        >
                          {choice}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <Choices
                      labels={page.choices}
                      photos={page.photos}
                      value={page.choices.indexOf(answer)}
                      pick={(i) =>
                        write(answer === page.choices[i] ? "" : page.choices[i])
                      }
                    />
                  )}
                  {chapter === 3 && thanks.some((v) => v.trim()) && (
                    <select
                      aria-label="Add from gratitude journal"
                      className="mt-5"
                      onChange={(e) => {
                        const text = thanks[Number(e.target.value)];
                        write([answer, text].filter(Boolean).join("\n"));
                      }}
                      value=""
                    >
                      <option value="" disabled>
                        Add from my gratitude journal…
                      </option>
                      {thanks.map((v, i) =>
                        v.trim() ? (
                          <option key={i} value={i}>
                            {v}
                          </option>
                        ) : null,
                      )}
                    </select>
                  )}
                  {quick && last && (
                    <p className={s.tip}>Optional · Shown on your card</p>
                  )}
                  <textarea
                    aria-label={page.question}
                    rows={2}
                    placeholder={
                      page.id === "word"
                        ? "Or choose your own word…"
                        : "Or write it in your own words…"
                    }
                    value={answer}
                    onChange={(e) => write(e.target.value)}
                  />
                </div>
              )}
              <div className={s.controls}>
                {step > 0 ? (
                  <button onClick={() => turn(step - 1)}>
                    <ArrowLeft size={16} aria-hidden />
                    Back
                  </button>
                ) : null}
                {!answer.trim() && !quick && (
                  <button onClick={() => turn(step + 1)}>Skip</button>
                )}
                <button className="btn" onClick={() => turn(step + 1)}>
                  {last ? "Reveal recap" : "Continue"}{" "}
                  <ArrowRight aria-hidden />
                </button>
              </div>
              {quick && !last && (
                <p className={s.tip}>
                  Pick a photo, write a line or continue without answering.
                </p>
              )}
              {!quick && chapter === 0 && (
                <p className={s.tip}>
                  Choose a picture or write your own memory. Both are optional.
                </p>
              )}
              {chapter === 3 && (
                <details
                  className={s.gratitude}
                  open={journalOpen || undefined}
                >
                  <summary>
                    Gratitude Journal
                    {thanks.length ? " (" + thanks.length + ")" : ""}
                  </summary>
                  <div className="stack">
                    <p>
                      Private notes stay here unless you add them to a Rewind
                      answer.
                    </p>
                    <Entry
                      label="Save a thought"
                      placeholder="Today I’m grateful for…"
                      add={async (text) => {
                        const saved = await saveThanks([
                          new Date().toLocaleDateString() + "  ·  " + text,
                          ...thanks,
                        ]);
                        if (saved) notice("Thought added to your journal");
                        return saved;
                      }}
                    />
                    {thanks.length > 0 && (
                      <button
                        className="under"
                        onClick={() =>
                          pdf(
                            "Small kindnesses",
                            thanks.map((note) => ["✦", note]),
                          )
                        }
                      >
                        Download gratitude journal
                      </button>
                    )}
                    {thanks.map((note, index) => (
                      <p key={index}>{note}</p>
                    ))}
                  </div>
                </details>
              )}
              {chapter === 4 && (
                <Link className={s.hint} href={activities.leave.href}>
                  Make a separate “Leave It in 2026” card{" "}
                  <ArrowRight size={16} aria-hidden />
                </Link>
              )}
            </>
          )}
        </section>
      </div>
      {quick && loaded && (
        <button className={s.fullBook} onClick={switchLength}>
          <BookOpen size={17} aria-hidden /> Open all six chapters
        </button>
      )}
    </div>
  );
}

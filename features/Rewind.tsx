"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { set } from "idb-keyval";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Feather,
  Images,
  LockKeyhole,
  Stars,
} from "lucide-react";
import { BackLink, Loading } from "@/components/UI";
import { Choices, muse } from "@/components/Choices";
import { database } from "@/lib/database";
import { pdf } from "@/lib/export";
import { activities } from "@/lib/navigation";
import { notice, strings, useProject } from "@/lib/storage";
import {
  chapters,
  pages,
  draftSchema,
  fromRecap,
  oldNotes,
  journalLabels,
  recapLabels,
  gallerySchema,
  type Draft,
} from "./rewind-data";
import Recap from "./RewindRecap";
import s from "./rewind.module.css";

const book = activities.wrapped.href;
const blank: Draft = { step: 0, answers: {} };
export function Reflect() {
  const [draft, , , saved] = useProject("rewind", draftSchema, blank);
  const [old] = useProject("wrapped", oldNotes, []);
  const [notes] = useProject("journal", oldNotes, []);
  const [photos] = useProject("museum", gallerySchema, []);
  const started = saved || old.some((v) => v.trim());
  const picture = photos.find((v) => v.src && !v.omitted)?.src;
  return (
    <div className={s.desk}>
      <div className={s.cover}>
        <div className={s.art} aria-hidden="true">
          <div className={s.album}>
            <span>JAN — DEC</span>
            <div className={s.backPrint}>
              <img src={muse(7)} alt="" />
            </div>
            <figure>
              <img
                src={picture || muse(10)}
                onError={(e) => {
                  if (!e.currentTarget.src.endsWith(muse(10)))
                    e.currentTarget.src = muse(10);
                }}
                alt=""
              />
              <figcaption>Little things I kept</figcaption>
            </figure>
            <b>2026</b>
          </div>
        </div>
        <div className={s.invite}>
          <p className={s.kicker}>
            Reflect &nbsp; / &nbsp; A personal scrapbook
          </p>
          <h1>
            Rewind <em>2026</em>
          </h1>
          <p>
            Think of a laugh you can still hear. A day you’d live twice. A
            little win that only you noticed.
          </p>
          <p>
            Take any of the six chapters in any order. Leave as many pages blank
            as you like.
          </p>
          <div className="actions">
            <Link className="btn" href={book}>
              {started ? "Resume my book" : "Turn the first page"}{" "}
              <ArrowRight aria-hidden />
            </Link>
            {(photos.length > 0 ||
              Object.keys(draft.answers).length > 0 ||
              old.some((v) => v.trim())) && (
              <Link className="under" href={book + "/#recap"}>
                See my recap
              </Link>
            )}
          </div>
          <small>
            <Bookmark size={15} aria-hidden />{" "}
            {started
              ? "Your place is kept in this browser."
              : "You can save your place in this browser."}
          </small>
        </div>
      </div>
      <div className={s.keepsakes}>
        <span className={s.kicker}>Open separately</span>
        {[
          activities.museum,
          activities.thanks,
          activities.leave,
          ...(notes.some((v) => v.trim()) ? [activities.journal] : []),
        ].map((a) => (
          <Link href={a.href} key={a.href}>
            {a.label}
            <ArrowRight size={17} aria-hidden />
          </Link>
        ))}
      </div>
    </div>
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

function Rewind({ archiveFirst = false }: { archiveFirst?: boolean }) {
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
  const [thanks] = useProject("thanks", strings, []);
  const [view, setView] = useState<"book" | "recap" | "archive" | null>(null);
  const [entry, chooseEntry] = useState("");
  const [saving, busy] = useState(false);
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const { step, answers } = saved ? draft : fromRecap(old);
  const page = pages[step];
  const chapter = chapters.findLastIndex((c) => c.start <= step);
  const current = chapters[chapter];
  const last = step === pages.length - 1;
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
  const loaded = ready && oldReady && journalReady && photosReady;
  useEffect(() => {
    if (location.hash === "#recap") setView("recap");
  }, []);
  useEffect(() => {
    if (!loaded || view === null) return;
    const h = heading.current;
    h?.focus({ preventScroll: true });
    if (h && (h.getBoundingClientRect().top < 0 || window.scrollY > 100))
      h.scrollIntoView({ block: "start" });
  }, [step, view, loaded]);
  function show(next: "book" | "recap" | "archive") {
    if (location.hash === "#recap" && next !== "recap")
      history.replaceState(history.state, "", location.pathname);
    setView(next);
  }
  function turn(index: number) {
    if (index >= pages.length) {
      show("recap");
      return;
    }
    save({ answers, step: index });
    show("book");
  }
  function write(value: string) {
    save({ step, answers: { ...answers, [page.id]: value } });
  }
  async function bookmark() {
    busy(true);
    try {
      await set("rewind", { step, answers }, database());
      notice("Bookmark saved in this browser");
      router.push("/reflect");
    } catch {
      busy(false);
      notice("Couldn’t save. Keep this tab open or download your recap.");
    }
  }
  return (
    <div className={s.desk}>
      <div className={s.toolbar}>
        <BackLink />
        <h1>
          Rewind <em>2026</em>
        </h1>
        <button disabled={!loaded || saving} onClick={bookmark}>
          <Bookmark size={17} aria-hidden />
          Save &amp; return
        </button>
      </div>
      {!loaded ? (
        <Loading>Opening your book…</Loading>
      ) : (
        <div className={s.spread}>
          <aside className={s.contents}>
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
              <Link href={activities.museum.href}>
                <Images aria-hidden size={17} />
                Memory Scrapbook
                {photos.length ? " (" + photos.length + ")" : ""}
              </Link>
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
          <section className={s.leaf}>
            {mode === "recap" ? (
              <>
                <h2 ref={heading} tabIndex={-1}>
                  Your keepsake
                </h2>
                <Recap
                  answers={answers}
                  photos={photos}
                  savePhotos={savePhotos}
                  edit={() => show("book")}
                />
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
                          .filter(
                            (a) => a.key === selected.key && a.value.trim(),
                          )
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
                    Chapter {current.numeral} · {current.title}
                  </span>
                  <span>
                    {step - current.start + 1} /{" "}
                    {(chapters[chapter + 1]?.start ?? pages.length) -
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
                    <Choices
                      labels={page.choices}
                      photos={page.photos}
                      value={page.choices.indexOf(answer)}
                      pick={(i) =>
                        write(answer === page.choices[i] ? "" : page.choices[i])
                      }
                    />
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
                  ) : (
                    <Link href="/reflect">
                      <ArrowLeft size={16} aria-hidden />
                      Back
                    </Link>
                  )}
                  {!answer.trim() && (
                    <button onClick={() => turn(step + 1)}>Skip</button>
                  )}
                  <button className="btn" onClick={() => turn(step + 1)}>
                    {last ? "Reveal recap" : "Continue"}{" "}
                    <ArrowRight aria-hidden />
                  </button>
                </div>
                {chapter === 0 && (
                  <p className={s.tip}>
                    Choose a picture or write your own memory. Both are
                    optional.
                  </p>
                )}
                {chapter === 3 && (
                  <Link className={s.hint} href={activities.thanks.href}>
                    Open my gratitude journal{" "}
                    <ArrowRight size={16} aria-hidden />
                  </Link>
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
      )}
    </div>
  );
}

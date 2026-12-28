"use client";
import { useState, useEffect, useRef } from "react";
import { Result } from "@/components/Choices";
import { Card } from "@/components/Card";
import { LockKeyhole, Mail, Shuffle, Star } from "lucide-react";
import { strings, useProject, notice } from "@/lib/storage";
import { wishSeeds } from "@/lib/wishSeeds";
import s from "./play.module.css";

export function Wishes() {
  const [w, save, ready] = useProject("wishes", strings, []),
    [open, pick] = useState(-1),
    [dropped, drop] = useState(-1);
  const lastOpen = useRef(open);
  const shelf = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (lastOpen.current >= 0 && open < 0) {
      const target = shelf.current?.querySelector<HTMLButtonElement>(
        '[data-wish="' + lastOpen.current + '"]',
      );
      (target ?? shelf.current?.querySelector("select"))?.focus();
    }
    lastOpen.current = open;
  }, [open]);
  const [draft, write] = useState("");
  useEffect(() => {
    const seed = new URLSearchParams(location.hash.slice(1)).get("wish");
    if (seed && Object.hasOwn(wishSeeds, seed)) {
      // The fragment carries a preset, so there is no anchor for Next to scroll to.
      window.scrollTo({ top: 0, behavior: "instant" });
      write(wishSeeds[seed as keyof typeof wishSeeds]);
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    }
  }, []);
  async function add(text: string) {
    pick(-1);
    drop(w.length);
    if (await save([...w, text])) notice("Wish saved in Saved Work");
  }
  const offset = Math.max(0, w.length - 18);
  return (
    <div className={s.wishing}>
      <div className={s.shelf} ref={shelf}>
        <div
          className={s.glass}
          role="group"
          aria-label={w.length + " saved wishes"}
        >
          <Star aria-hidden />
          {w.slice(offset).map((_, i) => {
            const index = offset + i;
            return (
              <button
                key={index}
                className={dropped === index ? s.drop : undefined}
                data-wish={index}
                aria-pressed={open === index}
                aria-label={"Open wish " + (index + 1)}
                style={{ rotate: ((i * 57) % 36) - 18 + "deg" }}
                onClick={() => pick(index)}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 44 36"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="38" height="28" rx="3" />
                  <path fill="none" d="M4 6L22 20L40 6" />
                </svg>
              </button>
            );
          })}
          {ready && !w.length && <span>Your first wish goes here</span>}
        </div>
        {w.length > 0 && (
          <>
            {(open < 0 || w.length > 1) && (
              <button
                className={s.textButton}
                onClick={() => {
                  const count = w.length - (open < 0 ? 0 : 1);
                  pick(
                    (open + 1 + Math.floor(Math.random() * count)) % w.length,
                  );
                }}
              >
                <Shuffle size={17} /> Open a random wish
              </button>
            )}
            <label>
              {w.length} {w.length === 1 ? "wish" : "wishes"}
              <select value={open} onChange={(e) => pick(+e.target.value)}>
                <option value={-1}>Choose a wish</option>
                {w.map((text, i) => (
                  <option key={i} value={i}>
                    {i + 1}. {text.slice(0, 38)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
      {open >= 0 ? (
        <Result key={open}>
          <div className={s.openNote}>
            <Card
              personal
              artwork="/muse159.webp"
              title="A wish for 2027"
              body={w[open]}
              theme={2}
            />
            <button className={s.textButton} onClick={() => pick(-1)}>
              Fold it back up
            </button>
          </div>
        </Result>
      ) : (
        <form
          className={s.note}
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim() || !ready) return;
            add(draft.trim());
            write("");
          }}
        >
          <span className={s.kicker}>Saved Work · Personal wishes</span>
          <h2>
            Dear <em>2027,</em>
          </h2>
          <textarea
            required
            disabled={!ready}
            aria-label="My wish for 2027"
            value={draft}
            onChange={(e) => write(e.target.value)}
            maxLength={160}
            placeholder="I hope this is the year I…"
          />
          <button className="btn" disabled={!ready || !draft.trim()}>
            <Mail />
            Save wish
          </button>
          <p>
            <LockKeyhole size={15} aria-hidden />
            Saved only in this browser.
          </p>
        </form>
      )}
    </div>
  );
}

import { ambientMotion } from "@/components/useInView";
import { Check, LockKeyhole } from "lucide-react";
import { paperStyle } from "./wishPaper";
import { Envelope } from "./Envelope";
import s from "./friendsJar.module.css";

export type Note = { id: string; body: string; sender: string; opened: number };
export const examples = [
  "Wishing you and your family good health, peace of mind and a very happy 2027.",
  "May the new year bring you good news, old friends at your door and plenty of reasons to celebrate.",
  "Wherever life takes you this year, remember how proud I am of you. You’ll always have a place at my table.",
  "You’ve spent so many years making our dreams possible. I hope 2027 gives you time for a few of your own.",
  "Here’s to more Sunday lunches together, longer phone calls and a house full of laughter.",
  "I hope we’re still saying “one last song” at 2 a.m. when we’re 80.",
  "May 2027 be the year that trip finally makes it out of our group chat.",
  "I hope one day you see yourself the way we see you when you walk into a room.",
  "More long drives, missed turns and the two of us getting every lyric wrong.",
  "Here’s to a year of good news you can’t wait to call me about.",
];

// Non-interactive slips behind the six reachable envelopes. Fill from the
// base towards the neck without rendering a button for every message.
const pile = [
  [28, 14, 28],
  [55, 12, -30],
  [22, 27, -36],
  [65, 23, 33],
  [43, 30, 24],
  [14, 39, -19],
  [51, 41, -32],
  [32, 39, 27],
  [63, 37, 17],
  [25, 47, -14],
  [42, 46, 14],
  [59, 45, -31],
  [16, 43, 16],
  [32, 52, -22],
  [49, 50, 32],
  [25, 51, 14],
  [55, 49, -25],
  [39, 55, 8],
  [31, 54, -10],
  [45, 55, 18],
];

export function JarArt({
  mode,
  writing,
  draw,
  slot = 0,
  notes = [],
  open,
  busy,
}: {
  mode: "sample" | "guest" | "sent" | "owner" | "sealed";
  writing?: boolean;
  draw?: number;
  slot?: number;
  notes?: Note[];
  open?: (n: Note) => void;
  busy?: boolean;
}) {
  const sample = mode === "sample",
    sent = mode === "sent";
  return (
    <span ref={ambientMotion} className={s.art} data-mode={mode}>
      <span className={s.air} aria-hidden>
        <i />
        <i />
        <i />
        <i />
        {sample && (
          <>
            <span className={s.flyLeft}>
              <Envelope />
            </span>
            <span className={s.flyRight}>
              <Envelope />
            </span>
          </>
        )}
      </span>
      <svg viewBox="0 0 280 284" className={s.bottle} aria-hidden>
        <use href="/wish-jar.svg#vessel" />
        <use
          key={draw}
          href="/wish-jar.svg#cap"
          className={s.lid}
          data-pop={draw || undefined}
        />
        <use href="/wish-jar.svg#ribbon" />
      </svg>
      {!!draw && (
        <span
          key={draw}
          className={s.outgoing}
          aria-hidden
          style={paperStyle(slot)}
          ref={(el) => {
            if (!el) return;
            const jar = el.parentElement!;
            const slip = jar.querySelector<HTMLElement>(
              '[data-slip="' + slot + '"]',
            );
            if (!slip) return;
            const a = slip.getBoundingClientRect(),
              b = jar.getBoundingClientRect();
            el.style.setProperty(
              "--from-x",
              a.left + a.width / 2 - b.left - b.width / 2 + "px",
            );
            el.style.setProperty(
              "--from-y",
              a.top + a.height / 2 - b.top - b.height * 0.205 + "px",
            );
          }}
        >
          <Envelope />
        </span>
      )}
      {writing && (
        <span className={s.draft} aria-hidden>
          <Envelope />
        </span>
      )}
      {mode === "owner" && notes.length > 6 && (
        <span className={s.pile} aria-hidden>
          {pile
            .slice(0, 1 + Math.floor((6 * Math.sqrt(notes.length - 7)) / 3))
            .map(([x, y, tilt], i) => (
              <span
                key={i}
                style={{
                  ...paperStyle(i + 2),
                  left: x + "%",
                  bottom: y + "%",
                  rotate: tilt + "deg",
                }}
              >
                <Envelope />
              </span>
            ))}
        </span>
      )}
      {mode === "sealed" ? (
        <LockKeyhole className={s.padlock} aria-label="Sealed" />
      ) : (
        <span className={s.slips}>
          {Array.from(
            { length: sample ? 5 : sent ? 1 : Math.min(6, notes.length) },
            (_, i) => {
              const n = notes[i];
              const slip = <Envelope />;
              return n ? (
                <button
                  key={n.id}
                  data-slip={i}
                  style={paperStyle(i)}
                  disabled={busy}
                  aria-label={
                    "Open received wish " +
                    (notes.length - i) +
                    (n.opened ? "" : ", unread")
                  }
                  onClick={() => open?.(n)}
                  data-read={!!n.opened}
                >
                  {slip}
                  {!!n.opened && <Check size={14} />}
                </button>
              ) : (
                <span key={i} data-slip={i} style={paperStyle(i)}>
                  {slip}
                </span>
              );
            },
          )}
        </span>
      )}
    </span>
  );
}

import { useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  Ellipsis,
  List,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { Envelope } from "./Envelope";
import type { Note } from "./JarArt";
import { openFromJar, paperStyle } from "./wishPaper";
import { WishStory } from "./WishStory";
import s from "./friendsJar.module.css";

type ReaderProps = {
  start: string;
  notes: Note[];
  busy: boolean;
  error: string;
  onRead: (note: Note) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
};

export function WishReader({
  start,
  notes,
  busy,
  error,
  onRead,
  onRemove,
  onClose,
}: ReaderProps) {
  // Freeze the sequence for this visit. A read receipt should never move a
  // letter halfway through a swipe, or change what "previous" means.
  const [order] = useState(() =>
    notes
      .map((_, i) => i)
      .sort(
        (a, b) =>
          Number(notes[b].id === start) - Number(notes[a].id === start) ||
          notes[a].opened - notes[b].opened,
      ),
  );
  const [index, choose] = useState(0);
  const [listing, list] = useState(start === "all");
  const [sharing, share] = useState<string[]>();
  const [removing, confirm] = useState(false);
  const [leaving, slide] = useState<{ slot: number; reverse: boolean }>();
  const dialog = useRef<HTMLDialogElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const listTop = useRef(0);
  const rows = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const slot = order[index];
  const note = notes[slot];
  const last = index === order.length - 1;
  const multiple = order.length > 1;

  useLayoutEffect(() => {
    const el = dialog.current!;
    if (!el.open) {
      if (listing) el.showModal();
      else openFromJar(el, slot % 6);
    }
    el.scrollTop = 0;
    if (listing && rows.current) {
      rows.current.scrollTop = listTop.current;
      rows.current.focus({ preventScroll: true });
    } else if (!sharing) {
      el.querySelector<HTMLElement>("[data-current]")?.focus({
        preventScroll: true,
      });
    } else {
      el.querySelector<HTMLButtonElement>("button")?.focus({
        preventScroll: true,
      });
    }
  }, [listing, slot, sharing]);

  function move(next: number) {
    if (busy || removing || next < 0 || next >= order.length) return;
    if (menu.current) menu.current.open = false;
    if (listing) {
      listTop.current = rows.current?.scrollTop ?? 0;
      list(false);
    } else if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slide({ slot, reverse: next < index });
    }
    choose(next);
    onRead(notes[order[next]]);
  }
  function close() {
    dialog.current?.close();
  }
  function showList() {
    slide(undefined);
    list(true);
    confirm(false);
  }
  return (
    <dialog
      ref={dialog}
      className={s.reader}
      aria-label={
        sharing ? "Wish Jar Story" : listing ? "All wishes" : "Received wish"
      }
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={(event) => {
        if (menu.current?.open || removing || sharing) {
          event.preventDefault();
          if (menu.current) menu.current.open = false;
          confirm(false);
          share(undefined);
        }
      }}
      onPointerDown={(e) => {
        if (menu.current && !menu.current.contains(e.target as Node))
          menu.current.open = false;
      }}
      onKeyDown={(e) => {
        if (listing || sharing || removing || menu.current?.open) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(index + (e.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      <div className={s.bar}>
        {sharing ? (
          <button className={s.backWish} onClick={() => share(undefined)}>
            <ArrowLeft size={17} aria-hidden /> Back to wish
          </button>
        ) : listing ? (
          <span>All wishes · {notes.length}</span>
        ) : (
          <>
            {multiple && (
              <button
                className="icon"
                aria-label="View all wishes"
                onClick={showList}
              >
                <List />
              </button>
            )}
            <span className={s.position} aria-live="polite">
              {index + 1} of {order.length}
            </span>
            <details
              className={s.more}
              ref={menu}
              onBlur={(e) => {
                if (
                  e.relatedTarget &&
                  !e.currentTarget.contains(e.relatedTarget as Node)
                )
                  e.currentTarget.open = false;
              }}
            >
              <summary className="icon" aria-label="Wish options">
                <Ellipsis />
              </summary>
              <button
                className={s.link}
                disabled={busy}
                onClick={() => {
                  menu.current!.open = false;
                  confirm(true);
                }}
              >
                <Trash2 size={16} aria-hidden /> Remove this wish
              </button>
            </details>
          </>
        )}
        <button
          className="icon"
          aria-label={
            sharing
              ? "Close Story"
              : listing
                ? "Close collection"
                : "Close wish"
          }
          onClick={close}
        >
          <X />
        </button>
      </div>
      {sharing ? (
        <WishStory messages={sharing} />
      ) : listing ? (
        <div className={s.rows} ref={rows} tabIndex={-1}>
          {order.map((i, pos) => {
            const n = notes[i];
            return (
              <button
                key={n.id}
                disabled={busy}
                onClick={() => move(pos)}
                style={paperStyle(i)}
              >
                <Envelope />
                <span>
                  <strong>
                    {n.opened ? n.sender || "Unsigned" : "Unopened wish"}
                  </strong>
                  {!!n.opened && <small>{n.body}</small>}
                </span>
                <small>{pos + 1}</small>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          <div
            className={s.stack}
            onTouchStart={(e) => {
              const t = e.touches[0];
              touch.current =
                e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
            }}
            onTouchCancel={() => {
              touch.current = null;
            }}
            onTouchEnd={(e) => {
              const start = touch.current;
              touch.current = null;
              if (!start || e.touches.length) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - start.x;
              if (
                Math.abs(dx) > 44 &&
                Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5
              )
                move(index + (dx < 0 ? 1 : -1));
            }}
          >
            {leaving && (
              <div
                key={"out" + leaving.slot}
                className={s.depart}
                aria-hidden
                data-reverse={leaving.reverse}
                onAnimationEnd={(e) => {
                  if (e.target === e.currentTarget) slide(undefined);
                }}
              >
                <Letter note={notes[leaving.slot]} slot={leaving.slot} />
              </div>
            )}
            <Letter key={note.id} note={note} slot={slot} current />
          </div>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          {removing ? (
            <div className={s.confirm}>
              <p>Delete this wish permanently?</p>
              <button disabled={busy} onClick={() => onRemove(note.id)}>
                Delete wish
              </button>
              <button onClick={() => confirm(false)}>Cancel</button>
            </div>
          ) : (
            <>
              {multiple && (
                <div className={s.turn}>
                  <button
                    className="icon"
                    aria-label="Previous wish"
                    disabled={busy || !index}
                    onClick={() => move(index - 1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="btn"
                    disabled={busy}
                    onClick={() => (last ? close() : move(index + 1))}
                  >
                    {last ? (
                      <>
                        Done <Check size={17} />
                      </>
                    ) : (
                      <>
                        Next wish <ArrowRight size={17} />
                      </>
                    )}
                  </button>
                </div>
              )}
              <button
                className={multiple ? s.link : "btn"}
                onClick={() => {
                  slide(undefined);
                  share([note.body]);
                }}
              >
                <Share2 size={16} aria-hidden /> Share this wish
              </button>
            </>
          )}
        </>
      )}
    </dialog>
  );
}

function Letter({
  note,
  slot,
  current,
}: {
  note: Note;
  slot: number;
  current?: boolean;
}) {
  return (
    <div className={s.letter} data-paper="" style={paperStyle(slot)}>
      <div
        className={s.sheetText}
        data-current={current}
        tabIndex={current ? -1 : undefined}
      >
        <Envelope />
        <p data-long={note.body.length > 130 || undefined} dir="auto">
          {note.body}
        </p>
        <small>{note.sender ? "From " + note.sender : "Unsigned"}</small>
      </div>
    </div>
  );
}

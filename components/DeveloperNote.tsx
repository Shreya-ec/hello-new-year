"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Heart, Mail, Send, X } from "lucide-react";
import { feedbackEnabled, feedbackId, submitFeedback } from "@/lib/feedback";
import { reasons } from "@/lib/truth.mjs";
import s from "./DeveloperNote.module.css";

const browserKey = "hello-2027:feedback";
const heartKey = browserKey + ":heart";
let fallbackId: string | undefined;
function responseId() {
  try {
    const saved = localStorage.getItem(browserKey);
    if (saved && /^[0-9a-f]{32}$/.test(saved)) return saved;
    const id = (fallbackId ??= feedbackId());
    localStorage.setItem(browserKey, id);
    return id;
  } catch {
    return (fallbackId ??= feedbackId());
  }
}
function failure(status: number) {
  return status === 429
    ? "Please wait a minute before trying again."
    : "Delivery couldn’t be confirmed. Please try again.";
}

export default function DeveloperNote() {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<string | null>(null);
  const [enabled, enable] = useState(false);
  const [sentNow, celebrate] = useState(false);
  const [hearted, heart] = useState(false);
  const [sending, busy] = useState<"heart" | "note" | null>(null);
  const [heartError, setHeartError] = useState("");
  const [text, write] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    void feedbackEnabled().then(enable);
    try {
      heart(localStorage.getItem(heartKey) === "sent");
    } catch {
      /* Storage is optional. */
    }
  }, []);
  if (!enabled) return null;

  async function sendHeart() {
    if (sending || hearted) return;
    busy("heart");
    setHeartError("");
    const status = await submitFeedback({
      kind: "heart",
      visitor: responseId(),
    });
    busy(null);
    if (status !== 204) return setHeartError(failure(status));
    heart(true);
    celebrate(true);
    try {
      localStorage.setItem(heartKey, "sent");
    } catch {
      /* Keep the acknowledgement in memory. */
    }
  }
  async function sendNote(event: FormEvent) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    busy("note");
    setError("");
    // A retry after a lost response uses the original receipt.
    request.current ??= feedbackId();
    const status = await submitFeedback({
      kind: "note",
      visitor: responseId(),
      id: request.current,
      text: text.trim(),
    });
    busy(null);
    if (status !== 204) return setError(failure(status));
    request.current = null;
    write("");
    setSent(true);
  }
  return (
    <aside className={s.signoff} aria-label="A little love for the developer">
      <div className={s.line}>
        <h2>
          <em>P.S.</em> Did this make you smile?
        </h2>
        <div className={s.actions}>
          <button
            type="button"
            className={s.heart}
            onClick={sendHeart}
            disabled={hearted || !!sending}
          >
            <Heart
              size={18}
              aria-hidden
              fill={hearted ? "currentColor" : "none"}
            />
            {sentNow && (
              <Heart
                aria-hidden
                size={21}
                className={s.flying}
                fill="currentColor"
                onAnimationEnd={() => celebrate(false)}
              />
            )}
            {hearted
              ? "Heart sent"
              : sending === "heart"
                ? "Sending…"
                : "Send a heart"}
          </button>
          <button
            type="button"
            className={s.open}
            onClick={() => dialog.current?.showModal()}
            aria-haspopup="dialog"
          >
            Leave me a note
          </button>
          <HonestFeedback />
        </div>
      </div>
      <div role="status" className={s.status}>
        {heartError || (hearted ? "Thank you for the love!" : "")}
      </div>
      <dialog
        ref={dialog}
        className={s.letter}
        aria-labelledby="developer-heading"
        onClose={() => setSent(false)}
      >
        <div className="dialogBar">
          <span>
            <Mail size={18} aria-hidden /> HELLO 2027
          </span>
          <button
            type="button"
            className="icon"
            aria-label="Close note"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden />
          </button>
        </div>
        <h2 id="developer-heading">
          {sent ? "Your note arrived." : "Dear developer,"}
        </h2>
        {sent ? (
          <div role="status">
            <p>Thank you for leaving a little of your year with me.</p>
            <button className="btn" onClick={() => dialog.current?.close()}>
              Done <Check aria-hidden />
            </button>
          </div>
        ) : (
          <form onSubmit={sendNote}>
            <label htmlFor="developer-note">
              Leave a New Year wish or tell me your favourite part.
            </label>
            <textarea
              id="developer-note"
              value={text}
              maxLength={400}
              required
              readOnly={sending === "note"}
              rows={5}
              placeholder="The moment that made me smile was…"
              onChange={(event) => {
                write(event.target.value);
                request.current = null;
                setError("");
              }}
              aria-describedby="developer-privacy"
            />
            <p id="developer-privacy">
              Only this message goes to the developer’s inbox. Please leave out
              personal details.
            </p>
            {error && <p role="alert">{error}</p>}
            <div className={s.send}>
              <span>{text.length} / 400</span>
              <button
                className="btn"
                type="submit"
                disabled={!text.trim() || !!sending}
              >
                {sending === "note" ? "Sending…" : "Send note"}
                <Send aria-hidden />
              </button>
            </div>
          </form>
        )}
      </dialog>
    </aside>
  );
}

function HonestFeedback() {
  const dialog = useRef<HTMLDialogElement>(null);
  const receipt = useRef<string | null>(null);
  const [reason, choose] = useState("");
  const [text, write] = useState("");
  const [sending, busy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const valid = reason && (reason !== "other" || text.trim());

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid || sending) return;
    busy(true);
    setError("");
    receipt.current ??= feedbackId();
    const status = await submitFeedback({
      kind: "truth",
      id: receipt.current,
      reason,
      text: text.trim(),
    });
    busy(false);
    if (status !== 204) return setError(failure(status));
    write("");
    choose("");
    setSent(true);
  }
  return (
    <>
      <button
        type="button"
        className={s.honest}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {sent ? "Thanks for being honest" : "Didn’t love it? Be honest."}
      </button>
      <dialog ref={dialog} className={s.letter} aria-labelledby="honest-title">
        <div className="dialogBar">
          <span>HELLO 2027</span>
          <button
            type="button"
            className="icon"
            aria-label="Close feedback"
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden />
          </button>
        </div>
        <h2 id="honest-title">
          {sent ? "Thanks for being honest." : "What didn’t work for you?"}
        </h2>
        {sent ? (
          <div role="status">
            <p>Your feedback went straight to my private inbox.</p>
            <button className="btn" onClick={() => dialog.current?.close()}>
              Done <Check aria-hidden />
            </button>
          </div>
        ) : (
          <form
            onSubmit={submit}
            onChange={() => {
              receipt.current = null;
              setError("");
            }}
          >
            <fieldset disabled={sending} className={s.reasons}>
              <legend className="sr-only">Pick one reason</legend>
              {Object.entries(reasons).map(([key, label]) => (
                <label key={key}>
                  <input
                    type="radio"
                    name="reason"
                    value={key}
                    required
                    checked={reason === key}
                    onChange={() => choose(key)}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <label htmlFor="honest-text">
              {reason === "other"
                ? "Tell me what happened"
                : "Anything else? (optional)"}
            </label>
            <textarea
              id="honest-text"
              maxLength={400}
              rows={2}
              readOnly={sending}
              required={reason === "other"}
              value={text}
              onChange={(e) => write(e.target.value)}
              aria-describedby="honest-privacy"
            />
            <p id="honest-privacy">
              Anonymous and only visible to me. Please leave out personal
              details.
            </p>
            {error && <p role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={!valid || sending}>
              {sending ? "Sending…" : "Send feedback"} <Send aria-hidden />
            </button>
          </form>
        )}
      </dialog>
    </>
  );
}

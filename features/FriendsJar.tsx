"use client";

import { useEffect, useRef, useState } from "react";
import {
  Images,
  Check,
  Copy,
  LockKeyhole,
  Mail,
  RefreshCw,
  Share2,
  Shuffle,
  RotateCw,
  Trash2,
  X,
} from "lucide-react";
import { shelf } from "@/lib/navigation";
import { copyJarText, RecoverJar, SaveKey } from "./JarAccess";
import { notice } from "@/lib/notice";
import { Envelope } from "./Envelope";
import { WishStory } from "./WishStory";
import s from "./friendsJar.module.css";

type Note = { id: string; body: string; sender: string; opened: number };
type Inbox = {
  id: string;
  name: string;
  notes: Note[];
  paused: number;
  count: number;
  sealed: boolean;
  opens: number;
};
type ResponseData = {
  jar?: Inbox | null;
  name?: string;
  key?: string;
  code?: string;
  error?: string;
};
type Data = Record<string, string | boolean>;
const offline = "Couldn’t reach the jar. Check your connection and try again.";

async function request(action: string, data: Data = {}): Promise<ResponseData> {
  const result = await fetch("/api/jar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
    cache: "no-store",
    credentials:
      action === "invite" || action === "send" ? "omit" : "same-origin",
  }).catch(() => null);
  const json = await result?.json().catch(() => null);
  if (!result?.ok || !json) throw Error(json?.error || offline);
  return json;
}

export function WishJar() {
  const [view, setView] = useState<string | null>(null);
  useEffect(() => {
    function sync() {
      const hash = location.hash;
      if (hash === "#mine" || hash.startsWith("#wish=")) {
        location.replace(shelf.wishes.href + (hash === "#mine" ? "" : hash));
        return;
      }
      setView(hash.startsWith("#jar=") ? hash.slice(1) : "friends");
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  if (view === null)
    return (
      <p role="status" className={s.loading}>
        Opening the jar…
      </p>
    );
  return (
    <FriendsJar
      key={view}
      invite={view === "friends" ? undefined : view.slice(4)}
    />
  );
}

// Only load verification on the two public forms when configured on Pages.
type Widget = {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
function Challenge({
  siteKey,
  change,
}: {
  siteKey: string;
  change: (token: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const browser = window as Window & { turnstile?: Widget };
    let id: string | undefined;
    const script = document.createElement("script");
    const start = () => {
      if (!box.current || !browser.turnstile) return;
      id = browser.turnstile.render(box.current, {
        sitekey: siteKey,
        size: "flexible",
        callback: change,
        "expired-callback": () => change(""),
        "error-callback": () => {
          change("");
          fail(true);
        },
      });
    };
    if (browser.turnstile) start();
    else {
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.onload = start;
      script.onerror = () => fail(true);
      document.head.append(script);
    }
    return () => {
      script.onload = null;
      script.remove();
      if (id) browser.turnstile?.remove(id);
      change("");
    };
  }, [siteKey, change]);
  return (
    <>
      <div ref={box} />
      {failed && (
        <p role="alert">Verification unavailable. Reload and try again.</p>
      )}
    </>
  );
}

function FriendsJar({ invite }: { invite?: string }) {
  const guest = invite !== undefined;
  const [jar, setJar] = useState<Inbox | null>(null);
  const [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [key, setKey] = useState(""),
    [challenge, verify] = useState(""),
    [attempt, retry] = useState(0);
  const [name, setName] = useState(""),
    [seal, setSeal] = useState(false);
  const [message, write] = useState(""),
    [sender, sign] = useState(""),
    [sent, finish] = useState(false);
  const [recover, recovering] = useState(false),
    [code, protect] = useState("");
  const [selected, select] = useState(""),
    [confirm, ask] = useState("");
  const [story, showStory] = useState<string[]>();
  const noteId = useRef("");
  const [zone, setZone] = useState("");
  const reader = useRef<HTMLDialogElement>(null);
  const note = jar?.notes.find((n) => n.id === selected);
  const loading = useRef(0);
  useEffect(() => {
    if ((note || story) && !reader.current?.open) reader.current?.showModal();
    if (!note && !story) reader.current?.close();
  }, [note, story]);
  useEffect(() => {
    if (Date.now() < new Date(2027, 0, 1).getTime())
      setZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "");
    let active = true;
    request(guest ? "invite" : "inbox", guest ? { id: invite } : {})
      .then((result) => {
        if (!active) return;
        setJar(result.jar ?? null);
        setName(result.name ?? "");
        setKey(result.key ?? "");
        setReady(true);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [guest, invite]);
  const activeId = jar?.id;
  const opens = jar?.sealed ? jar.opens : 0;
  useEffect(() => {
    if (!activeId || busy || story) return;
    let active = true;
    function refresh() {
      if (document.hidden) return;
      const ticket = ++loading.current;
      request("inbox")
        .then((result) => {
          if (!active || ticket !== loading.current) return;
          if (!result.jar || result.jar.id !== activeId) {
            location.reload();
            return;
          }
          setJar(result.jar);
        })
        .catch(() => {
          if (active) setError(offline);
        });
    }
    const timer =
      opens && opens - Date.now() < 2147482000
        ? window.setTimeout(refresh, Math.max(1000, opens - Date.now() + 500))
        : undefined;
    document.addEventListener("visibilitychange", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [activeId, opens, busy, story]);
  async function run(action: string, data: Data = {}) {
    if (busy) return;
    setError("");
    setBusy(true);
    loading.current++;
    try {
      const result = await request(action, {
        id: invite ?? jar?.id ?? "",
        ...data,
      });
      if (result.code) {
        protect(result.code);
        window.scrollTo({ top: 0, behavior: "instant" });
      }
      if (action === "send") {
        finish(true);
        write("");
        sign("");
        window.scrollTo({ top: 0, behavior: "instant" });
        return;
      }
      if (action === "logout" || action === "deleteJar") {
        setJar(null);
        location.reload();
        return;
      }
      if (action === "read") {
        select(data.note as string);
        setJar(
          (current) =>
            current && {
              ...current,
              notes: current.notes.map((n) =>
                n.id === data.note ? { ...n, opened: 1 } : n,
              ),
            },
        );
      } else if (action !== "newCode") {
        const response = action === "inbox" ? result : await request("inbox");
        if (!response.jar)
          throw Error(
            "Allow cookies for this site, then reopen your jar with your private code.",
          );
        setJar(response.jar);
        recovering(false);
        if (action === "remove") select("");
        if (action === "inbox") {
          if (data.preview) {
            if (
              response.jar.id !== jar?.id ||
              response.jar.sealed ||
              response.jar.notes.length < 2
            )
              return;
            // Freeze exactly what is previewed, even if another wish arrives while sharing.
            showStory(response.jar.notes.map((n) => n.body));
          } else notice("Wishes refreshed");
        }
      }
      ask("");
    } catch (e) {
      setError(e instanceof Error ? e.message : offline);
      if (key) {
        verify("");
        retry((a) => a + 1);
      }
    } finally {
      setBusy(false);
    }
  }
  const alert = error && (
    <p role="alert" className={s.error}>
      {error}
    </p>
  );
  const widget = key && (
    <Challenge key={attempt} siteKey={key} change={verify} />
  );
  const blocked = busy || !!(key && !challenge);
  if (!ready)
    return (
      <div className={s.loading}>
        {alert || <p role="status">Opening the jar…</p>}
        {error && (
          <button className="under" onClick={() => location.reload()}>
            Try again
          </button>
        )}
      </div>
    );
  if (guest)
    return (
      <section className={s.friends} data-guest>
        <JarArt mode={sent ? "sent" : "guest"} writing={!!message.trim()} />
        {sent ? (
          <div className={s.column} role="status">
            <h2>
              Your wish is in <em>{name}’s jar.</em>
            </h2>
            <p>It’s tucked away for {name} to open.</p>
            <a className="btn" href="#friends">
              Create your own Wish Jar
            </a>
          </div>
        ) : (
          <form
            className={s.column}
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteId.current)
                noteId.current = Array.from(
                  crypto.getRandomValues(new Uint8Array(16)),
                  (n) => n.toString(16).padStart(2, "0"),
                ).join("");
              void run("send", {
                sender,
                body: message,
                note: noteId.current,
                challenge,
              });
            }}
          >
            <h2>
              A little wish for <em>{name}</em>
            </h2>
            <div className={s.paper}>
              <textarea
                required
                aria-label="Your wish"
                maxLength={320}
                rows={4}
                placeholder="An inside joke, a favourite memory, or a hope for 2027…"
                value={message}
                onChange={(e) => write(e.target.value)}
              />
              <input
                aria-label="Your name (optional)"
                maxLength={32}
                placeholder="From … (optional)"
                value={sender}
                onChange={(e) => sign(e.target.value)}
              />
            </div>
            <p className={s.fine}>
              <LockKeyhole size={15} /> Your friend can share the collection
              without signatures. Leave out private details.
            </p>
            {widget}
            {alert}
            <button className="btn" disabled={blocked || !message.trim()}>
              <Mail size={18} />
              {busy ? "Folding…" : "Drop it in the jar"}
            </button>
          </form>
        )}
      </section>
    );
  if (code)
    return (
      <SaveKey code={code}>
        {alert}
        <button
          className="btn"
          disabled={busy}
          onClick={() => {
            protect("");
            if (!jar) location.reload();
          }}
        >
          I’ve saved my code
        </button>
      </SaveKey>
    );
  if (!jar)
    return (
      <section className={s.friends}>
        <JarPreview />
        <div className={s.column}>
          {recover ? (
            <RecoverJar busy={busy} onOpen={(code) => run("recover", { code })}>
              {alert}
            </RecoverJar>
          ) : (
            <form
              className={s.column}
              onSubmit={(e) => {
                e.preventDefault();
                void run("create", { name, zone: seal ? zone : "", challenge });
              }}
            >
              <h2>
                A little <em>midnight mail</em>
              </h2>
              <p>
                Send one link to your friends. They’ll fill your jar with notes
                only you can open.
              </p>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                aria-label="First name or nickname"
                placeholder="First name or nickname"
                autoComplete="given-name"
                required
                maxLength={32}
              />
              {zone && (
                <label className={s.seal}>
                  <input
                    type="checkbox"
                    checked={seal}
                    onChange={(e) => setSeal(e.target.checked)}
                  />
                  <span>
                    Seal until midnight
                    <small>1 January 2027 · {zone.replaceAll("_", " ")}</small>
                  </span>
                </label>
              )}
              {widget}
              {alert}
              <button className="btn" disabled={blocked || !name.trim()}>
                {busy ? "Making your jar…" : "Create my Wish Jar"}
              </button>
              <p className={s.fine}>
                Guests see your name. Replies are saved on this site for you to
                open privately.
              </p>
            </form>
          )}
          <button
            className={s.link}
            disabled={busy}
            onClick={() => {
              recovering(!recover);
              setError("");
            }}
          >
            {recover ? "Create a new jar" : "Already have a jar? Use your key"}
          </button>
        </div>
      </section>
    );
  const unread = jar.notes.filter((n) => !n.opened).length;
  const open = (n: Note) => {
    ask("");
    setError("");
    if (n.opened) select(n.id);
    else void run("read", { note: n.id });
  };
  function draw() {
    if (!jar || jar.sealed || !jar.notes.length) return;
    const choices = unread ? jar.notes.filter((n) => !n.opened) : jar.notes;
    open(choices[Math.floor(Math.random() * choices.length)]);
  }
  return (
    <section className={s.friends}>
      <div className={s.shelf}>
        <JarArt
          mode={jar.sealed ? "sealed" : "owner"}
          notes={jar.notes}
          open={open}
          busy={busy}
        />
        {!jar.sealed && jar.notes.length > 1 && (
          <button
            type="button"
            className={s.draw}
            onClick={draw}
            disabled={busy}
          >
            <Shuffle size={16} aria-hidden />
            {unread ? "Draw an unopened wish" : "Draw a wish"}
          </button>
        )}
        {jar.notes.length > 6 && (
          <select
            aria-label="Choose a received wish"
            value=""
            disabled={busy}
            onChange={(e) => open(jar.notes[Number(e.target.value)])}
          >
            <option value="" disabled>
              All {jar.count} wishes
            </option>
            {jar.notes.map((n, i) => (
              <option key={n.id} value={i}>
                {jar.count - i} ·{" "}
                {n.opened ? n.sender || "Unsigned" : "Unopened wish"}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className={s.column}>
        <h2>
          <em>{jar.name}’s</em> jar
        </h2>
        <div className={s.count}>
          <span aria-live="polite">
            {jar.count} {jar.count === 1 ? "wish" : "wishes"}
            {unread > 0 && " · " + unread + " unopened"}
          </span>
          <button
            aria-label="Refresh wishes"
            className="icon"
            disabled={busy}
            onClick={() => run("inbox")}
          >
            <RefreshCw size={17} />
          </button>
        </div>
        {jar.sealed ? (
          <p>
            <LockKeyhole size={16} className="inline" /> Sealed until{" "}
            {new Date(jar.opens).toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            on this device.
          </p>
        ) : jar.count ? (
          <p>
            Tap an envelope to read it privately.
            {jar.count === 1 && " Stories start with two wishes."}
          </p>
        ) : (
          <p>Who made your year? Send them the first invitation.</p>
        )}
        {!jar.sealed && jar.notes.length >= 2 && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => run("inbox", { preview: true })}
          >
            <Images size={18} aria-hidden />
            Preview all wishes as a Story
          </button>
        )}
        {jar.paused ? (
          <p>Invitations paused.</p>
        ) : (
          <Invitation id={jar.id} secondary={jar.notes.length >= 2} />
        )}
        {!note && alert}
        <details className={s.manage} onToggle={() => ask("")}>
          <summary>Manage private jar</summary>
          <p className={s.fine}>
            Up to 100 wishes. Anyone with the link can send a note. Sign out on
            shared devices and keep your recovery code safe.
          </p>
          <button
            disabled={busy}
            onClick={() => run("pause", { paused: !jar.paused })}
          >
            {jar.paused ? "Resume invitations" : "Pause invitations"}
          </button>
          {(["newCode", "logout", "deleteJar"] as const).map((action, i) =>
            confirm === action ? (
              <div key={action} className={s.confirm}>
                <p>
                  {
                    [
                      "The old code and any saved key files will stop working. Other devices will be signed out.",
                      "You’ll need your key file or private code to get back in.",
                      "Permanently delete this jar, all its messages and its link?",
                    ][i]
                  }
                </p>
                <button disabled={busy} onClick={() => run(action)}>
                  Confirm
                </button>
                <button onClick={() => ask("")}>Cancel</button>
              </div>
            ) : (
              <button key={action} disabled={busy} onClick={() => ask(action)}>
                {["Replace recovery code", "Sign out", "Delete jar"][i]}
              </button>
            ),
          )}
        </details>
      </div>
      <dialog
        ref={reader}
        className={s.reader}
        aria-label={story ? "Wish Jar Story" : "Received wish"}
        onClose={(event) => {
          // Closing a nested share or copy dialog must leave this wish open.
          if (event.target !== event.currentTarget) return;
          select("");
          showStory(undefined);
          ask("");
          setError("");
        }}
      >
        <div className={s.bar}>
          <span>
            {story
              ? "All " + story.length + " wishes"
              : "A note for " + jar.name}
          </span>
          <button
            className="icon"
            aria-label={story ? "Close Story" : "Close wish"}
            onClick={() => reader.current?.close()}
          >
            <X />
          </button>
        </div>
        {story && <WishStory messages={story} />}
        {note && (
          <>
            <div className={s.letter}>
              <Envelope />
              <p>{note.body}</p>
              <small>{note.sender ? "From " + note.sender : "Unsigned"}</small>
            </div>
            {alert}
            {confirm === "remove" ? (
              <div className={s.confirm}>
                <p>Delete this wish permanently?</p>
                <button
                  disabled={busy}
                  onClick={() => run("remove", { note: note.id })}
                >
                  Delete wish
                </button>
                <button onClick={() => ask("")}>Cancel</button>
              </div>
            ) : (
              <button className={s.link} onClick={() => ask("remove")}>
                <Trash2 size={15} /> Remove this wish
              </button>
            )}
          </>
        )}
      </dialog>
    </section>
  );
}

function Invitation({ id, secondary }: { id: string; secondary: boolean }) {
  const url = location.origin + "/play/wish-jar/#jar=" + id;
  const [manual, show] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (manual) field.current?.select();
  }, [manual]);
  async function copy() {
    if (await copyJarText(url)) {
      notice("Invitation link copied");
    } else {
      show(true);
      field.current?.select();
    }
  }
  async function share() {
    if (!navigator.share) {
      show(true);
      return;
    }
    try {
      await navigator.share({
        title: "Fill my Wish Jar",
        text: "Leave me a little wish for 2027",
        url,
      });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") show(true);
    }
  }
  return (
    <div className={s.invite}>
      <button className={secondary ? "btn alt" : "btn"} onClick={share}>
        <Share2 size={17} />
        Invite friends
      </button>
      <button className={s.link} onClick={copy}>
        <Copy size={16} /> Copy invite link
      </button>
      {manual && (
        <label>
          Copy this invitation and send it to friends
          <input
            ref={field}
            readOnly
            aria-label="Invitation link"
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
            value={url}
          />
        </label>
      )}
    </div>
  );
}

const examples = [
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

function JarPreview() {
  const [sample, setSample] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <div className={s.peek}>
      <button
        type="button"
        className={s.tryJar}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <JarArt mode="sample" />
        <span className={s.caption}>
          <Mail size={15} aria-hidden /> Open a sample wish
        </span>
      </button>
      <dialog ref={dialog} className={s.reader} aria-label="Sample wish">
        <div className={s.bar}>
          <span>Sample wish</span>
          <button
            type="button"
            className="icon"
            aria-label="Close sample"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <div aria-live="polite">
          <div key={sample} className={s.letter}>
            <Envelope />
            <p>{examples[sample]}</p>
          </div>
        </div>
        <button
          type="button"
          className={s.link}
          onClick={() => setSample((sample + 1) % examples.length)}
        >
          <RotateCw size={16} aria-hidden /> Another sample
        </button>
      </dialog>
    </div>
  );
}

function JarArt({
  mode,
  writing,
  notes = [],
  open,
  busy,
}: {
  mode: "sample" | "guest" | "sent" | "owner" | "sealed";
  writing?: boolean;
  notes?: Note[];
  open?: (n: Note) => void;
  busy?: boolean;
}) {
  const sample = mode === "sample",
    sent = mode === "sent";
  return (
    <span className={s.art} data-mode={mode}>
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
        <use href="/wish-jar.svg#cap" className={s.lid} />
        <use href="/wish-jar.svg#ribbon" />
      </svg>
      {writing && (
        <span className={s.draft} aria-hidden>
          <Envelope />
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
                <span key={i}>{slip}</span>
              );
            },
          )}
        </span>
      )}
    </span>
  );
}

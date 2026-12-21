"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUp,
  ArrowUpRight,
  LockKeyhole,
  Menu,
  MoonStar,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { clear, get, keys } from "idb-keyval";
import { primary, sectionFor, shelf } from "@/lib/navigation";
import { notice } from "@/lib/notice";
import { database } from "@/lib/database";
export function Logo() {
  return (
    <Link prefetch={false} href="/" className="brand">
      <svg width="34" height="38" viewBox="0 0 40 44" aria-hidden>
        <path
          d="M20 0Q21 21 40 22Q21 23 20 44Q19 23 0 22Q19 21 20 0"
          fill="currentColor"
        />
        <path d="M7 9L33 35M7 35L33 9" stroke="currentColor" />
      </svg>
      HELLO <span>2027</span>
    </Link>
  );
}
function Sound() {
  const audio = useRef<AudioContext | null>(null);
  const [on, set] = useState(false);
  useEffect(
    () => () => {
      audio.current?.close();
    },
    [],
  );
  async function toggle() {
    if (audio.current) {
      audio.current.close();
      audio.current = null;
      set(false);
      return;
    }
    try {
      const ctx = new AudioContext();
      audio.current = ctx;
      await ctx.resume();
      if (audio.current !== ctx) return;
      const master = ctx.createGain();
      master.gain.value = 0;
      master.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2);
      master.connect(ctx.destination);
      [146.83, 220, 293.66, 369.99, 440.4, 554.37].forEach((hz, i) => {
        const wave = ctx.createOscillator(),
          v = ctx.createGain(),
          lfo = ctx.createOscillator(),
          depth = ctx.createGain();
        wave.frequency.value = hz;
        v.gain.value = depth.gain.value = 0.42 / (1 + i * 0.5);
        lfo.frequency.value = 0.033 + i * 0.013;
        lfo.connect(depth).connect(v.gain);
        wave.connect(v).connect(master);
        lfo.start();
        wave.start();
      });
      set(true);
    } catch {
      audio.current?.close();
      audio.current = null;
      set(false);
      notice("Sound couldn’t start. Check the audio settings in your browser.");
    }
  }
  return (
    <button
      className="icon"
      aria-label="Ambient sound"
      data-hint={on ? "Turn sound off" : "Turn sound on"}
      aria-pressed={on}
      onClick={toggle}
    >
      {on ? <Volume2 /> : <VolumeX />}
    </button>
  );
}
export function Frame({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    [open, set] = useState(false),
    dialog = useRef<HTMLDialogElement>(null),
    [toast, show] = useState("");
  useEffect(() => {
    let id: number;
    function notify(e: Event) {
      show((e as CustomEvent).detail);
      clearTimeout(id);
      id = window.setTimeout(() => show(""), 4400);
    }
    window.addEventListener("notice", notify);
    return () => {
      clearTimeout(id);
      window.removeEventListener("notice", notify);
    };
  }, []);
  useEffect(() => {
    if (open)
      document
        .querySelector<HTMLAnchorElement>("#main-nav a")
        ?.focus({ preventScroll: true });
  }, [open]);
  useEffect(() => {
    set(false);
  }, [path]);
  const section = sectionFor(path);
  const night = [
    "/midnight",
    "/play",
    "/play/fortune",
    "/reflect/leave-it",
  ].includes(path.replace(/\/$/, ""));
  const [projects, list] = useState<string[]>([]),
    [savedCities, setSavedCities] = useState<string[]>([]),
    [confirming, ask] = useState(false),
    [error, fail] = useState("");
  const cancel = useRef<HTMLButtonElement>(null);
  async function library() {
    set(false);
    ask(false);
    fail("");
    setSavedCities([]);
    list([]);
    try {
      const cities = await get("places", database());
      setSavedCities(
        Array.isArray(cities)
          ? cities.filter((c) => typeof c === "string")
          : [],
      );
      list(
        (await keys(database()))
          .map(String)
          .filter(
            (k, _, all) =>
              Object.hasOwn(shelf, k) &&
              !(k === "wrapped" && all.includes("rewind")),
          ),
      );
    } catch {
      fail("Unable to read saved projects in this browser.");
    }
    dialog.current?.showModal();
  }
  async function erase() {
    try {
      await clear(database());
      location.reload();
    } catch {
      fail("Unable to clear storage. Check your browser settings.");
    }
  }
  return (
    <div
      onPointerDown={(e) => {
        if (open && !(e.target as Element).closest("header")) set(false);
      }}
      data-mode={night ? "night" : "day"}
      className={path.startsWith("/midnight") ? "night shell" : "shell"}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          set(false);
          document.querySelector<HTMLButtonElement>(".menu")?.focus();
        }
      }}
    >
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header
        className={path === "/" ? "coverNav" : undefined}
        onBlur={(e) => {
          if (
            open &&
            e.relatedTarget &&
            !e.currentTarget.contains(e.relatedTarget)
          )
            set(false);
        }}
        onClick={(e) => {
          if ((e.target as Element).closest("a")) set(false);
        }}
      >
        {path !== "/" && <Logo />}
        <nav id="main-nav" aria-label="Main" className={open ? "open" : ""}>
          {primary.map((item) => (
            <Link
              prefetch={false}
              key={item.href}
              aria-current={section === item ? "page" : undefined}
              href={item.href}
            >
              {item.label}
            </Link>
          ))}
          {path === "/" && (
            <button className="under" onClick={library}>
              Saved work
            </button>
          )}
        </nav>
        <div className="tools">
          <Sound />
          {path !== "/" && (
            <Link
              prefetch={false}
              href="/midnight"
              className="mid"
              aria-current={path.startsWith("/midnight") ? "page" : undefined}
            >
              <MoonStar size={18} />
              Midnight
            </Link>
          )}
          <button
            aria-label="Menu"
            aria-controls="main-nav"
            aria-expanded={open}
            className="menu icon"
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
            {path === "/" && <span>Menu</span>}
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <footer>
        <Logo />
        <button className="privacy" onClick={library}>
          <LockKeyhole size={16} aria-hidden />
          Privacy & saved work
        </button>
        <button
          className="toTop"
          onClick={() => {
            window.scrollTo({
              top: 0,
              behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
                ? "instant"
                : "smooth",
            });
            document
              .querySelector<HTMLElement>("#main")
              ?.focus({ preventScroll: true });
          }}
        >
          Back to top
          <ArrowUp size={16} aria-hidden />
        </button>
      </footer>
      <dialog ref={dialog} aria-label="Privacy and saved work">
        <div className="dialogBar">
          <span>
            <LockKeyhole size={15} aria-hidden />
            On this device
          </span>
          <button
            className="icon"
            aria-label="Close saved work"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <h2>{confirming ? "Clear all saved work?" : "Your saved work"}</h2>
        <p>
          Your answers, creations and photos stay in this browser. Clearing site
          data or leaving a private session may erase them. Download anything
          you want to keep.
        </p>
        {error && <p role="alert">{error}</p>}
        {!confirming && !error && (
          <div className="savedLinks">
            {savedCities.length > 0 && (
              <p>Favourite cities · {savedCities.join(", ")}</p>
            )}
            {projects.length
              ? projects.map((key) => {
                  const { href, label } = shelf[key];
                  // Next's client router skips hashchange for same-page links.
                  const ProjectLink = href.startsWith(
                    path.replace(/\/$/, "") + "/#",
                  )
                    ? "a"
                    : Link;
                  return (
                    <ProjectLink
                      className="savedLink"
                      onClick={() => dialog.current?.close()}
                      key={key}
                      href={href}
                    >
                      {label}
                      <ArrowUpRight size={16} aria-hidden />
                    </ProjectLink>
                  );
                })
              : !savedCities.length && (
                  <div className="emptyLibrary">
                    <p>No projects here yet. Start with a memory or a wish.</p>
                    <Link
                      prefetch={false}
                      className="savedLink"
                      href={shelf.museum.href}
                      onClick={() => dialog.current?.close()}
                    >
                      Memory Scrapbook
                      <ArrowUpRight size={16} aria-hidden />
                    </Link>
                    <Link
                      prefetch={false}
                      className="savedLink"
                      href={shelf.wishes.href}
                      onClick={() => dialog.current?.close()}
                    >
                      Wish Jar
                      <ArrowUpRight size={16} aria-hidden />
                    </Link>
                  </div>
                )}
          </div>
        )}
        {confirming && (
          <p>
            Clear all HELLO 2027 projects on this browser? This cannot be
            undone.
          </p>
        )}
        <div className="actions dialogActions">
          <button
            ref={cancel}
            className="btn"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button
            className="btn alt"
            onClick={() => {
              if (confirming) erase();
              else {
                ask(true);
                cancel.current?.focus();
              }
            }}
          >
            {confirming ? "Permanently clear" : "Clear all work"}
          </button>
        </div>
      </dialog>
      <div role="status" aria-atomic="true" className={toast ? "toast" : ""}>
        {toast}
      </div>
    </div>
  );
}

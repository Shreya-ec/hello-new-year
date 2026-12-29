"use client";
import type { Game } from "@/features/Games";
import { CanReturn, CurrentGame, useReturnPlace } from "./ReturnPlace";
import Link from "next/link";
import { ChapterLink } from "./ChapterLink";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  ArrowLeft,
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
import {
  observePage,
  optedOut,
  privacySignal,
  setOptOut,
} from "@/lib/insights";
import { feedbackEnabled } from "@/lib/feedback";
export function Logo() {
  const home = usePathname() === "/";
  const HomeLink = home ? ChapterLink : Link;
  return (
    <HomeLink prefetch={false} href={home ? "/#main" : "/"} className="brand">
      <svg className="brandPage" viewBox="0 0 64 64" aria-hidden>
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M10 7h30C53 24 33 39 26 47c8 1 17 4 22 10H10Z M26 13Q27 24 36 25Q27 26 26 37Q25 26 16 25Q25 24 26 13Z"
        />
        <path
          fill="var(--page-fold)"
          d="M44 9c12 14 10 33 10 47-5-7-13-10-22-11 9-11 17-24 12-36Z"
        />
      </svg>
      <span className="sr-only">HELLO </span>
      <svg className="brandHello" viewBox="-2 0 168 72" aria-hidden>
        <g
          stroke="currentColor"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="5.4"
        >
          <path d="M31 10Q16 37 10 60M59 7C52 23 38 50 40 57C42 63 53 53 58 47M3 42C13 36 36 32 58 30" />
          <path d="M55 49C65 48 78 39 72 35C63 29 49 60 66 59C86 58 109 8 100 7C88 5 72 62 88 59C107 57 134 5 124 6C114 7 97 60 112 59Q118 59 125 50M141 37C132 31 116 59 130 59C144 59 149 33 141 35C133 38 145 55 161 40" />
        </g>
      </svg>
      <span className="brandYear">2027</span>
    </HomeLink>
  );
}
function Copyright() {
  // Keep the edition year before launch and advance even in a tab left open at midnight.
  const [year, setYear] = useState(2027);
  useEffect(() => {
    let timer: number;
    function refresh() {
      const now = new Date();
      setYear(Math.max(2027, now.getFullYear()));
      const tomorrow = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timer = window.setTimeout(refresh, tomorrow.getTime() - now.getTime());
    }
    refresh();
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <small className="copyright">
      © 2026–{year} Shreya · Made with love for new beginnings.
    </small>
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
  const canReturn = useReturnPlace();
  const game = useRef<Game | null>(null);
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
  useEffect(() => {
    const compact = matchMedia(
      path === "/"
        ? "(max-width: 740px), (max-width: 960px) and (max-height: 500px) and (pointer: coarse)"
        : "(max-width: 960px)",
    );
    const closeMenu = () => set(false);
    compact.addEventListener("change", closeMenu);
    return () => compact.removeEventListener("change", closeMenu);
  }, [path]);
  const section = sectionFor(path);
  const [reading, read] = useState<string | null>(null);
  useEffect(() => {
    if (path !== "/") return;
    const sections = document.querySelectorAll<HTMLElement>(
      ".journey > section[id]",
    );
    const journey = sections[0];
    let frame = 0;
    function update() {
      frame = 0;
      // The first section starts exactly at the bottom of the hero.
      // Allow subpixel rounding when jumping to the first chapter.
      if (
        !journey?.getClientRects().length ||
        journey.getBoundingClientRect().top > 0.5
      ) {
        set(false);
        read(null);
        return;
      }
      const line = Math.min(160, innerHeight * 0.28);
      let current = journey.id;
      for (const section of sections) {
        if (section && section.getBoundingClientRect().top <= line)
          current = section.id;
      }
      read(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [path]);
  const home = path === "/";
  const collection =
    section && path.replace(/\/$/, "") !== section.href ? section : null;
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
  const [paused, pause] = useState(false);
  const [privacyLocked, lock] = useState(false);
  useEffect(() => {
    pause(optedOut());
    lock(privacySignal());
  }, []);
  useEffect(() => {
    if (!paused) return observePage(path);
  }, [path, paused]);
  const [hasInbox, setHasInbox] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  async function library() {
    void feedbackEnabled().then(setHasInbox);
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
        className={home ? "coverNav" : undefined}
        data-reading={home ? reading : undefined}
        inert={home && !reading}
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
        <div className="brandGroup">
          {canReturn && (
            <button
              aria-label="Back"
              className="icon returnButton"
              onClick={() => history.back()}
            >
              <ArrowLeft aria-hidden size={20} />
            </button>
          )}
          <Logo />
        </div>
        <nav id="main-nav" aria-label="Main" className={open ? "open" : ""}>
          {primary.map((item) => (
            <ChapterLink
              prefetch={false}
              key={item.href}
              aria-current={
                path === "/"
                  ? (reading === "wish-jar" ? "play" : reading) === item.anchor
                    ? "location"
                    : undefined
                  : section === item
                    ? "page"
                    : undefined
              }
              href={"/#" + item.anchor}
            >
              {item.label}
            </ChapterLink>
          ))}
          {home && (
            <button className="menuSaved" onClick={library}>
              Saved work <Bookmark size={17} aria-hidden />
            </button>
          )}
        </nav>
        <div className="tools">
          {home && (
            <button
              className="savedShortcut"
              aria-label="Saved work"
              onClick={library}
            >
              <Bookmark size={15} aria-hidden />
              <span>Saved work</span>
            </button>
          )}
          <Sound />
          {path !== "/" && (
            <ChapterLink
              prefetch={false}
              href="/#celebrate"
              className="mid"
              aria-current={path.startsWith("/midnight") ? "page" : undefined}
            >
              <MoonStar size={18} aria-hidden />
              <span>Midnight</span>
            </ChapterLink>
          )}
          <button
            aria-label="Menu"
            aria-controls="main-nav"
            aria-expanded={open}
            className="menu icon"
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <CanReturn.Provider value={canReturn}>
          <CurrentGame.Provider value={game}>{children}</CurrentGame.Provider>
        </CanReturn.Provider>
      </main>
      <footer>
        <Logo />
        {collection && (
          <Link
            className="collectionLink"
            href={collection.href}
            prefetch={false}
          >
            {collection.label === "Reflect"
              ? "All reflection activities"
              : collection.label === "Create"
                ? "All creative tools"
                : "All games & wishes"}
            <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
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
        <Copyright />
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
        <p>
          Wishes from friends are stored separately on the server. Manage or
          delete them in your Wish Jar. Keep your private code before clearing
          cookies.
        </p>
        {hasInbox && (
          <p>
            We count completed page turns. If you send a heart or a note, a
            random browser ID helps count responses once. Clearing saved work
            won’t remove feedback you’ve sent to the developer. Honest
            feedback is separate and does not include the browser ID.
          </p>
        )}
        {hasInbox && (
          <details>
            <summary>Anonymous usage counts</summary>
            <p>
              To improve HELLO, we count visits, broad screen size, country,
              referral source, page speed, active time, scroll depth, unfinished
              activities, rapid repeat taps and reported action failures.
              Your last active minute stays in this browser to estimate return
              visits. Reports contain totals only. No names, private content,
              tracking IDs or full links are sent with these counts.
            </p>
            <button
              className="under"
              disabled={privacyLocked}
              onClick={() => {
                setOptOut(!paused);
                pause(optedOut());
              }}
            >
              {privacyLocked
                ? "Off by browser preference"
                : paused
                  ? "Allow anonymous counts"
                  : "Turn off anonymous counts"}
            </button>
          </details>
        )}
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
                      href={shelf.rewind.href}
                      onClick={() => dialog.current?.close()}
                    >
                      Rewind 2026
                      <ArrowUpRight size={16} aria-hidden />
                    </Link>
                    <Link
                      prefetch={false}
                      className="savedLink"
                      href={shelf.wishes.href}
                      onClick={() => dialog.current?.close()}
                    >
                      My wishes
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

import { observeFriction } from "./friction";
import { routes, sections, sources } from "./insight-keys.mjs";
import { submitFeedback } from "./feedback";

const offKey = "hello:insights-off";
const lastKey = "hello:last-active-minute";
const expiry = 30;
let measuredLoad = false;
const minute = 60000;
export function privacySignal() {
  return (
    navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl === true
  );
}
export function optedOut() {
  try {
    return privacySignal() || localStorage.getItem(offKey) === "1";
  } catch {
    return true;
  }
}
export function setOptOut(off: boolean) {
  try {
    if (off) {
      localStorage.setItem(offKey, "1");
      localStorage.removeItem(lastKey);
    } else localStorage.removeItem(offKey);
  } catch {
    /* Storage denied already disables collection. */
  }
}
function referral() {
  const known = new URLSearchParams(location.search)
    .get("utm_source")
    ?.toLowerCase();
  if (known && sources.includes(known)) return known;
  if (!document.referrer) return "direct";
  try {
    const host = new URL(document.referrer).hostname;
    if (host === location.hostname) return "direct";
    for (const key of sources.slice(0, 5)) {
      if (host === key + ".com" || host.endsWith("." + key + ".com"))
        return key;
    }
    if (host === "lnkd.in") return "linkedin";
    if (host === "wa.me") return "whatsapp";
    if (/^(www\.)?google\.[a-z]{2,3}(\.[a-z]{2})?$/.test(host)) return "google";
  } catch {
    return "direct";
  }
  return "other";
}
type EventKind =
  | "exportFail"
  | "shareFail"
  | "uploadFail"
  | "turned"
  | "done"
  | "download"
  | "share"
  | "theme"
  | "category"
  | "game"
  | "tradition";
let report: ((kind: EventKind, value?: number) => void) | undefined;
export function insight(kind: EventKind, value?: number) {
  report?.(kind, value);
}

// The local minute is a visit boundary, never sent. No cookies or tracking ID.
export function observePage(path: string) {
  if (
    location.hostname !== "hellonewyear.pages.dev" ||
    optedOut() ||
    navigator.webdriver
  )
    return;
  const page = (routes as Record<string, string>)[
    path.replace(/\/$/, "") || "/"
  ];
  if (!page) return;
  let pending: Record<string, number> = {};
  let timer = 0,
    opened = false,
    visible = false,
    active = 0,
    at = 0,
    lastAction = 0;
  let section = page;
  const reached = new Set<string>();
  function add(key: string, n = 1) {
    if ((pending[key] || 0) + n > 120) flush();
    pending[key] = (pending[key] || 0) + n;
    if (!timer) timer = window.setTimeout(flush, opened ? 4500 : 1200);
  }
  function flush() {
    clearTimeout(timer);
    timer = 0;
    if (!Object.keys(pending).length) return;
    if (!optedOut()) void submitFeedback({ kind: "metrics", counts: pending });
    pending = {};
  }
  function visit() {
    if (optedOut()) return;
    try {
      const now = Math.floor(Date.now() / minute);
      const last = Number(localStorage.getItem(lastKey));
      if (!last || now - last >= expiry) {
        const screen =
          innerWidth < 680 ? "phone" : innerWidth < 1024 ? "tablet" : "desktop";
        add(
          "visit_" +
            (last ? "return" : "new") +
            "_" +
            screen +
            "_" +
            referral(),
        );
      }
      if (now !== last) localStorage.setItem(lastKey, String(now));
    } catch {
      /* No identifier or fallback tracking. */
    }
  }
  function tick() {
    const now = performance.now();
    active += Math.max(0, Math.min(now, lastAction + minute) - at);
    at = now;
  }
  function action() {
    if (!visible) return;
    const now = performance.now();
    if (now - lastAction < 1000) return;
    if (now - lastAction >= minute) tick();
    if (now - lastAction >= expiry * minute) visit();
    lastAction = now;
  }
  function checkpoint() {
    if (!visible || optedOut()) return;
    tick();
    const seconds = Math.floor(active / 1000);
    if (seconds) {
      add("seconds", Math.min(120, seconds));
      active -= seconds * 1000;
      if (performance.now() - lastAction < minute) visit();
    }
  }
  function show() {
    if (visible || document.hidden || optedOut()) return;
    visible = true;
    friction ??= observeFriction(page, add, () => visible);
    at = lastAction = performance.now();
    visit();
    if (!measuredLoad) {
      measuredLoad = true;
      const navigation = performance.getEntriesByType?.("navigation")?.[0] as
        PerformanceNavigationTiming | undefined;
      if (navigation?.domInteractive)
        add(
          "ready",
          Math.max(
            1,
            Math.min(120, Math.round(navigation.domInteractive / 100)),
          ),
        );
    }
    if (!opened) {
      add("open_" + page);
      opened = true;
    }
  }
  // Count visible views only, including ones restored from the browser cache.
  let friction: ReturnType<typeof observeFriction> | undefined;
  function leave() {
    if (!opened || optedOut()) return;
    friction?.finish(true);
    friction?.dispose();
    friction = undefined;
    hide();
    flush();
  }
  function hide() {
    if (!visible) return;
    checkpoint();
    visible = false;
    add("exit_" + section);
    flush();
  }
  function visibility() {
    if (document.hidden) hide();
    else show();
  }
  function preference(e: StorageEvent) {
    if (e.key === offKey && e.newValue === "1") {
      pending = {};
      visible = false;
    }
  }
  let observer: IntersectionObserver | undefined;
  function watch() {
    if (!observer) return;
    for (const id of Object.keys(sections)) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    const cover = document.querySelector(".book");
    if (cover) observer.observe(cover);
  }
  function watchSections() {
    observer?.disconnect();
    observer = new IntersectionObserver(
      (entries) => {
        for (const item of entries) {
          if (!visible || !item.isIntersecting) continue;
          section =
            (sections as Record<string, string>)[item.target.id] || "home";
          if (section !== "home" && !reached.has(section)) {
            reached.add(section);
            add("reach_" + section);
          }
        }
      },
      { rootMargin: "-" + Math.round(innerHeight * 0.36) + "px 0px" },
    );
    watch();
  }
  if (page === "home" && "IntersectionObserver" in window) {
    watchSections();
    window.addEventListener("orientationchange", watchSections);
  }
  report = (kind, value) => {
    if (!visible) return;
    if (kind === "turned") return friction?.turn();
    if (kind === "exportFail" || kind === "shareFail" || kind === "uploadFail")
      return friction?.issue(kind);
    if (
      kind === "done" ||
      kind === "download" ||
      (kind === "tradition" && page === "world")
    )
      friction?.complete();
    add(kind + "_" + (value ?? page));
    if (kind === "download" && ["cards", "prints", "album"].includes(page))
      add("done_" + page);
    if (kind === "tradition" && page === "world") add("done_world");
    if (Object.keys(pending).length >= 24) flush();
  };
  show();
  const interval = window.setInterval(() => {
    checkpoint();
    flush();
  }, minute);
  window.addEventListener("pageshow", show);
  window.addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("storage", preference);
  const actions = ["pointerdown", "keydown", "scroll"];
  for (const type of actions)
    window.addEventListener(type, action, { passive: true });
  return () => {
    report = undefined;
    checkpoint();
    // Count a finished activity view on an internal navigation, without
    // treating a tab switch or navigation to another activity as a quick exit.
    if (opened && !optedOut()) friction?.finish(false);
    friction?.dispose();
    flush();
    clearInterval(interval);
    observer?.disconnect();
    window.removeEventListener("orientationchange", watchSections);
    window.removeEventListener("pageshow", show);
    window.removeEventListener("pagehide", leave);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("storage", preference);
    for (const type of actions) window.removeEventListener(type, action);
  };
}

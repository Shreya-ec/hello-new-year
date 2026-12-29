import { depths, measuredActivities } from "./insight-keys.mjs";

// All transient state belongs to a single page view. Only fixed counts leave it.
export function observeFriction(
  page: string,
  add: (key: string) => void,
  active: () => boolean,
) {
  const device =
    innerWidth < 680 ? "phone" : innerWidth < 1024 ? "tablet" : "desktop";
  const activity = measuredActivities.includes(page);
  const home = page === "home";
  const cover = home ? document.querySelector(".book") : null;
  const beganCovered = !!cover && cover.getAttribute("data-sheet") !== "night";
  const startedAt = performance.now();
  let finished = false,
    started = false,
    result = false,
    turned = false;
  let taps = 0,
    last = 0,
    previous: EventTarget | null = null;
  let depth = 0,
    issueSeen = false;
  function issue(kind: string) {
    if (!active() || finished) return;
    add(kind + "_" + page);
    if (!issueSeen) add("trouble_" + device);
    issueSeen = true;
  }
  function interact(event: Event) {
    if (!active() || finished || !(event.target instanceof Element)) return;
    const el = event.target;
    if (!el.closest("main") || el.closest("nav,aside,a,dialog,summary")) return;
    if (
      activity &&
      (event.type === "input" || el.closest('button,[role="button"]'))
    )
      started = true;
    // Exclude intentional rapid inputs, games, galleries, editors and controls.
    if (
      event.type !== "click" ||
      (event as MouseEvent).detail === 0 ||
      el.closest(
        "button,label,input,textarea,select,canvas,svg,[role],[contenteditable],.book",
      )
    ) {
      taps = 0;
      return;
    }
    const now = performance.now();
    taps = previous === el && now - last <= 400 ? taps + 1 : 1;
    last = now;
    previous = el;
    if (taps === 3) issue("repeat");
  }
  function measure() {
    if (!home || finished || !active()) return;
    if (cover?.getAttribute("data-sheet") === "night") turned = true;
    if (!turned) return;
    const distance = document.documentElement.scrollHeight - innerHeight;
    if (distance <= 0) return;
    for (const mark of depths) {
      if (mark > depth && scrollY + 2 >= (distance * mark) / 100) {
        depth = mark;
        add("depth_" + mark);
      }
    }
  }
  let timer = 0;
  function scroll() {
    if (timer || depth === 100 || !active()) return;
    timer = window.setTimeout(() => {
      timer = 0;
      measure();
    }, 200);
  }
  document.addEventListener("click", interact, true);
  document.addEventListener("input", interact, true);
  if (home) window.addEventListener("scroll", scroll, { passive: true });
  add("view_" + device);
  return {
    issue,
    turn() {
      turned = true;
    },
    complete() {
      result = true;
    },
    finish(leaving: boolean) {
      if (finished) return;
      measure();
      finished = true;
      if (leaving) {
        add("departure_" + page);
        if (performance.now() - startedAt < 5000) add("quick_" + page);
      }
      if (beganCovered) add(turned ? "cover_opened" : "cover_closed");
      if (activity && (started || result))
        add((result ? "finished_" : "unfinished_") + page);
    },
    dispose() {
      clearTimeout(timer);
      window.removeEventListener("scroll", scroll);
      document.removeEventListener("click", interact, true);
      document.removeEventListener("input", interact, true);
      previous = null;
    },
  };
}

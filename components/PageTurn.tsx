"use client";
import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { phoneFold, type Grip } from "@/lib/phoneFold";
import { scrollToChapter, watchChapterWheel } from "./ChapterLink";
import { CanReturn, useSelection } from "./ReturnPlace";
import { pullVelocity, samplePull, type PullPoint } from "@/lib/pull";
import { insight, optedOut } from "@/lib/insights";
import { countTurn } from "@/lib/feedback";
import { trackScene } from "@/lib/parallax";
import { desktopFold } from "@/lib/desktopFold";

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const ease = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function linkedChapter() {
  const target = document.getElementById(
    location.hash === "#wishing" ? "stories" : location.hash.slice(1),
  );
  return target?.closest<HTMLElement>(".journey > section");
}

// Nudge once on arrival and again if a touch misses the folded corner.
// Never change the peel progress or take control of a real drag.
function useCurlHint() {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const phone = matchMedia(
      "(max-width: 580px) and (prefers-reduced-motion: no-preference), (max-height: 500px) and (pointer: coarse) and (prefers-reduced-motion: no-preference)",
    );
    if (!phone.matches) return;
    let frame = 0;
    let delay = window.setTimeout(nudge, 1100);
    function nudge() {
      const start = performance.now();
      function tick(now: number) {
        const elapsed = now - start;
        if (elapsed >= 1200) {
          frame = 0;
          setLift(0);
          return;
        }
        setLift(
          ease(clamp(elapsed < 480 ? elapsed / 480 : (1200 - elapsed) / 720)),
        );
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }
    function onPress(event: PointerEvent) {
      const target = event.target;
      if (
        event.pointerType === "touch" &&
        target instanceof Element &&
        target.closest('.book[data-sheet="day"]') &&
        !target.closest(".pageGrip, .printedYear")
      ) {
        if (!frame) {
          clearTimeout(delay);
          delay = window.setTimeout(nudge, 160);
        }
        return;
      }
      stop();
    }
    function stop() {
      clearTimeout(delay);
      cancelAnimationFrame(frame);
      setLift(0);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("keydown", stop, true);
      phone.removeEventListener("change", stop);
    }
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("keydown", stop, true);
    phone.addEventListener("change", stop);
    return stop;
  }, []);
  return lift;
}

export default function PageTurn({
  front,
  back,
}: {
  front: (split: boolean) => ReactNode;
  back: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null),
    button = useRef<HTMLButtonElement>(null),
    heading = useRef<HTMLHeadingElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    p: number;
    tilt: number;
    direct: boolean;
    axis: "x" | "y" | null;
    bounds: DOMRect;
    samples: PullPoint[];
  } | null>(null);
  const [state, set] = useState<{ p: number; tilt: number; grip: Grip | null }>(
    {
      p: 0,
      tilt: 0,
      grip: null,
    },
  );
  const [previous, remember] = useSelection("peel", 0);
  const hint = useCurlHint();
  const returning = useContext(CanReturn);
  const visible = useRef(state);
  const animation = useRef(0),
    locked = useRef(false);
  const [layout, setLayout] = useState<string | null>(null),
    [aspect, ratio] = useState(0.48);
  const { p, tilt } = state,
    turned = p === 1,
    desktop = layout === "desktop";
  useEffect(() => {
    if (!turned || !root.current) return;
    const stopDepth = trackScene(root.current);
    const stopWheel = watchChapterWheel(root.current);
    return () => {
      stopDepth?.();
      stopWheel();
    };
  }, [turned]);
  useLayoutEffect(() => {
    // Use the actual sheet bounds so the fold keeps its proportions on rotation.
    const update = () => {
      ratio(root.current!.offsetWidth / root.current!.offsetHeight);
      setLayout(
        getComputedStyle(root.current!).getPropertyValue("--fold").trim(),
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      cancelAnimationFrame(animation.current);
    };
  }, []);
  function paint(next: typeof state) {
    visible.current = next;
    set(next);
  }
  useLayoutEffect(() => {
    // Back and chapter links from inner pages return to the open book.
    if (visible.current.p !== 0 || locked.current) return;
    const restored = previous || (returning && linkedChapter() ? 1 : 0);
    if (restored) {
      visible.current = { p: restored, tilt: 0, grip: null };
      set(visible.current);
      if (!previous) remember(restored);
    }
  }, [previous, returning, remember]);
  useLayoutEffect(() => {
    // The browser cannot jump to a chapter while it is display:none.
    // Restore an exact history position in preference to the section start.
    if (!turned || history.state?.helloPlace?.y !== undefined) return;
    const chapter = linkedChapter();
    if (!chapter) return;
    const frame = requestAnimationFrame(() => scrollToChapter(chapter));
    return () => cancelAnimationFrame(frame);
  }, [turned]);
  function settle(
    to: -1 | 0 | 1,
    from = visible.current.p,
    bend = visible.current.tilt,
    velocity = 0,
  ) {
    if (locked.current) return;
    const grip = visible.current.grip;
    locked.current = true;
    drag.current = null;
    const height = root.current?.offsetHeight || 1;
    const mobileTurn = to === 1 && !desktop;
    const start = performance.now(),
      duration =
        from === to || matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 0
          : mobileTurn
            ? Math.max(360, (520 + 240 * (1 - from)) / (1 + velocity * 0.2))
            : to === 1
              ? 700 + 380 * (1 - from)
              : Math.min(860, 300 + 480 * Math.abs(to - from));
    const focus = document.activeElement === button.current;
    function frame(now: number) {
      const t = duration ? clamp((now - start) / duration) : 1;
      const u =
        to === 1 && (from >= 0.35 || velocity) ? 1 - (1 - t) ** 2 : ease(t);
      // Continue along the direction of the pull with exponential drag.
      // Blend into the free roll gradually so the tip never snaps off the finger.
      const glide =
        (velocity * 125 * (1 - Math.exp((-t * duration) / 125))) / height;
      paint({
        grip:
          grip && t < 1
            ? {
                x: grip.x,
                y: grip.y + glide,
                weight: 1 - (mobileTurn ? ease(t) : u),
              }
            : null,
        p: t === 1 ? to : mix(from, to, u),
        tilt: bend * (1 - u) - Math.sin(t * Math.PI) * 0.085,
      });
      if (t < 1) animation.current = requestAnimationFrame(frame);
      else {
        locked.current = false;
        remember(to);
        if (to === 1) {
          root.current?.setAttribute("data-shine", "");
          insight("turned");
          if (!optedOut()) void countTurn();
        }
        if (focus && !(to === 1 && linkedChapter()))
          requestAnimationFrame(() =>
            (to === 1 ? heading : button).current?.focus({
              preventScroll: true,
            }),
          );
      }
    }
    animation.current = requestAnimationFrame(frame);
  }
  function point(e: ReactPointerEvent, r: DOMRect) {
    return {
      x: clamp((e.clientX - r.left) / r.width),
      y: clamp((e.clientY - r.top) / r.height),
    };
  }
  function begin(e: ReactPointerEvent<HTMLDivElement>) {
    if (
      !e.isPrimary ||
      e.button !== 0 ||
      locked.current ||
      turned ||
      !(e.target as Element).closest(".pageGrip, .paper .printedYear")
    )
      return;
    // Capture on the book so a drag survives either sheet becoming inert.
    e.currentTarget.setPointerCapture(e.pointerId);
    const bounds = e.currentTarget.getBoundingClientRect();
    drag.current = {
      id: e.pointerId,
      bounds,
      ...point(e, bounds),
      p,
      tilt,
      direct:
        !desktop &&
        (layout === "portrait" ||
          layout === "landscape" ||
          e.pointerType === "touch"),
      axis: null,
      samples: [{ x: e.clientX, y: e.clientY, time: e.timeStamp }],
    };
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || locked.current) return;
    if (d.direct)
      samplePull(d.samples, { x: e.clientX, y: e.clientY, time: e.timeStamp });
    const { x, y } = point(e, d.bounds);
    const dx = d.x - x,
      dy = y - d.y;
    if (
      !d.axis &&
      Math.hypot(dx * d.bounds.width, dy * d.bounds.height) < (d.direct ? 6 : 4)
    )
      return;
    // Direction is only used to measure release progress. A touch can change
    // direction mid-drag without locking either coordinate of the corner.
    if (!d.axis || d.direct) {
      // Respect vertical drags on tall screens.
      d.axis =
        layout === "portrait" &&
        Math.abs(dy) * d.bounds.height > Math.abs(dx) * d.bounds.width * 1.2 &&
        !(dx > 0 && dy < 0)
          ? "y"
          : Math.abs(dx) >= Math.abs(dy) ||
              (dx > 0.1 && dy < 0 && dx >= -dy * 0.75)
            ? "x"
            : "y";
    }
    const horizontal = d.axis === "x";
    const start = horizontal ? 1 - d.x : d.y;
    const delta = horizontal ? dx : dy;
    let progress: number;
    if (d.p === 0 && delta < 0) {
      progress = delta / Math.max(0.08, Math.min(start, 0.46));
    } else if (
      d.p === 0 &&
      layout === "portrait" &&
      !horizontal &&
      start >= 0.16 &&
      start < 0.41
    ) {
      // Use the screen midpoint and release line even when the initial
      // contact is partway down the page.
      progress = y < 0.5 ? (0.5 * delta) / (0.5 - start) : y;
    } else if (d.p === 0) {
      progress =
        start < 0.36
          ? delta < 0.5 - start
            ? (0.5 * delta) / (0.5 - start)
            : start + delta
          : delta / Math.max(0.08, 1 - start);
    } else if (d.p < 0) {
      progress = d.p + (2 * delta) / Math.max(0.08, 1 - start);
    } else {
      progress =
        d.p +
        delta *
          (delta < 0
            ? Math.max(1, d.p / Math.max(start, 0.01))
            : Math.max(1, (1 - d.p) / Math.max(1 - start, 0.01)));
    }
    progress = Math.max(-1, Math.min(1, progress));
    const bend = Math.max(
      -0.12,
      Math.min(0.12, d.tilt + (horizontal ? dy : -dx) * 0.36),
    );
    // Render the pointer sample immediately. No easing or frame queue
    // between the finger and the page. A parked fold retains this exact grip.
    const grip = d.direct ? { x, y, weight: 1 } : null;
    const autoBack = d.p === 0 && progress <= -0.6 + 1e-6;
    const autoForward = progress >= 0.6 - 1e-6;
    if (autoBack || autoForward) {
      // Start the automatic turn from the release line. Never let a single
      // long swipe skip straight to the end of the animation.
      const boundary = autoForward ? 0.6 : -0.6;
      if (grip) paint({ p: boundary, tilt: bend, grip });
      settle(
        autoBack ? (desktop ? -1 : 0) : 1,
        boundary,
        bend,
        autoForward ? pullVelocity(d.samples, d.bounds.height) : 0,
      );
    } else {
      paint({
        grip,
        p: progress,
        tilt: progress === 0 || progress === 1 ? 0 : bend,
      });
    }
    return progress;
  }
  function release(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const final =
      (e.type === "pointerup" ? move(e) : undefined) ?? visible.current.p;
    drag.current = null;
    if (locked.current) return;
    if (!d.axis && e.type === "pointerup") settle(1);
    else if (final < 0) settle(desktop && final <= -0.3 ? -1 : 0, final);
    else if (final === 0 && visible.current.grip) settle(0);
    else if (final > d.p && d.direct && e.type === "pointerup") {
      const velocity = pullVelocity(d.samples, d.bounds.height);
      if (velocity) settle(1, final, visible.current.tilt, velocity);
    }
  }
  const split = desktop && p >= 0;
  // Keep the exposed digits stationary under the pointer. Only the release
  // animation moves the new year to the center of the night sheet.
  const gap = desktop ? 1 - ease(clamp((Math.abs(p) - 0.6) / 0.4)) : 0;
  const f = desktop
    ? desktopFold(p, tilt)
    : phoneFold(p, tilt, aspect, state.grip, p === 0 ? hint : 0);
  const bottomEdge = clamp(f.along(1));
  // Leave a thumb-width grip along the right edge of a parked sheet.
  const gripEdge = Math.min(
    state.grip?.weight ? 0.875 : 0.92,
    bottomEdge - 0.035,
  );
  const pt = (x: number, y: number) => 100 * x + "% " + 100 * y + "%";
  return (
    <div
      className="book"
      data-scene=""
      ref={root}
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      data-cover={layout === null ? "initial" : desktop ? "wide" : "compact"}
      style={
        {
          "--spread": gap,
          "--join": ease(clamp(Math.abs(p) / 0.4)),
        } as React.CSSProperties
      }
      data-progress={Math.round(p * 100)}
      data-sheet={
        turned ? "night" : p > 0 ? "turning" : p < 0 ? "previous" : "day"
      }
    >
      {/* Read the two printed layers as one heading, even before layout is measured. */}
      <h1 className="sr-only" ref={heading} tabIndex={-1}>
        {layout === null
          ? "Goodbye 2026, Hello 2027"
          : turned || split
            ? "Hello 2027"
            : "Goodbye 2026"}
      </h1>
      <div className="nextSheet" inert={!turned} aria-hidden={!turned}>
        <div className="hero night centered">{back}</div>
      </div>
      {/* Let the same media query choose the printed cover on first paint,
          before the pointer layout can be measured. Keep only that sheet afterwards. */}
      {layout === null && (
        <Paper
          key="wide"
          desktop
          split
          turned={false}
          front={front}
          f={desktopFold(0, 0)}
          prefix="initial-"
        />
      )}
      <Paper
        key={desktop ? "wide" : "compact"}
        desktop={desktop}
        split={split}
        turned={turned}
        front={front}
        f={f}
      />
      {!turned && (
        <button
          ref={button}
          type="button"
          className="pageGrip"
          aria-label="Turn the page to the midnight sky"
          aria-describedby="turn-help"
          style={{
            clipPath:
              "polygon(" +
              [
                pt(f.top - 0.04, 0),
                pt(f.x - (desktop ? 0.035 : 0.075), f.y - 0.06),
                pt(f.x - (desktop ? 0.035 : 0.075), f.y + 0.05),
                pt(gripEdge, Math.min(1, f.end + 0.04)),
                pt(gripEdge, 1),
                pt(1, 1),
                pt(1, 0),
              ].join(",") +
              ")",
          }}
          onClick={(e) => {
            if (e.detail === 0) settle(1);
          }}
          onKeyDown={(e) => {
            if (locked.current) return;
            if (e.key === "Home" || e.key === "Escape") {
              e.preventDefault();
              settle(0);
            }
            if (e.key === "End") {
              e.preventDefault();
              settle(1);
            }
            if (
              ["ArrowLeft", "ArrowDown", "ArrowRight", "ArrowUp"].includes(
                e.key,
              )
            ) {
              e.preventDefault();
              const amount = Math.max(
                -1,
                Math.round(
                  p * 10 +
                    (e.key === "ArrowLeft" || e.key === "ArrowDown" ? 1 : -1),
                ) / 10,
              );
              if (amount >= 0.6) settle(1);
              else if (desktop && amount <= -0.6 && amount < p) settle(-1);
              else if (!desktop && amount <= 0) settle(0);
              else {
                paint({
                  p: amount,
                  tilt,
                  grip: null,
                });
              }
            }
          }}
        >
          <span
            className="gripFocus"
            style={{ left: f.x * 100 + "%", top: f.y * 100 + "%" }}
          />
        </button>
      )}
      <span id="turn-help" className="sr-only">
        {desktop
          ? "Drag the curl right for 2026 or left to reveal 2027."
          : "Pull the upper-right corner down or left. Flick down to turn the whole page."}
        Use the arrow keys to turn in steps. Pause before 60 percent or keep
        going to release the page. Press Enter to finish or Home to close.
      </span>
    </div>
  );
}

function Paper({
  front,
  desktop,
  split,
  turned,
  f,
  prefix = "",
}: {
  front: (split: boolean) => ReactNode;
  desktop: boolean;
  split: boolean;
  turned: boolean;
  f: ReturnType<typeof desktopFold> | ReturnType<typeof phoneFold>;
  prefix?: string;
}) {
  const { roll } = f;
  return (
    <>
      <div
        data-paper={desktop ? "wide" : "compact"}
        className={split ? "hero paper splitCover" : "hero paper centered"}
        inert={turned}
        aria-hidden={turned}
        style={{
          clipPath: `url(#${prefix}paper-front)`,
          visibility: turned ? "hidden" : "visible",
        }}
      >
        {front(split)}
      </div>
      <svg
        data-paper={desktop ? "wide" : "compact"}
        className="paperArt"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath
            id={prefix + "paper-front"}
            clipPathUnits="objectBoundingBox"
          >
            <path d={f.face} />
          </clipPath>
          <linearGradient
            id={prefix + "paper-gold"}
            gradientUnits="userSpaceOnUse"
            x1={f.x}
            y1={f.y}
            x2={roll.gx}
            y2={roll.gy}
          >
            <stop stopColor="#fff9db" />
            <stop offset=".22" stopColor="#ffe7a1" />
            <stop offset=".55" stopColor="#f4c86f" />
            <stop offset=".78" stopColor="#d29542" />
            <stop offset=".92" stopColor="#ebb859" />
            <stop offset=".985" stopColor="#ffdd88" />
            <stop offset="1" stopColor="#fff1bc" />
          </linearGradient>
          <linearGradient
            id={prefix + "paper-light"}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1={0}
            x2="0"
            y2={f.end}
          >
            <stop stopColor="#9d5c1b" stopOpacity=".5" />
            <stop offset=".23" stopColor="#ffe7a1" stopOpacity=".18" />
            <stop offset=".67" stopColor="#fff2a9" stopOpacity=".12" />
            <stop offset=".94" stopColor="#d48627" stopOpacity=".21" />
            <stop offset="1" stopColor="#673409" stopOpacity=".6" />
          </linearGradient>
          <linearGradient
            id={prefix + "roll-shade"}
            gradientUnits="userSpaceOnUse"
            x1={roll.ax}
            y1={roll.ay}
            x2={roll.ax + roll.darkWidth}
            y2={roll.ay - roll.slope * roll.darkWidth}
          >
            <stop stopColor="#10061f" stopOpacity=".73" />
            <stop offset=".35" stopColor="#180924" stopOpacity=".36" />
            <stop offset="1" stopColor="#261337" stopOpacity="0" />
          </linearGradient>
          <linearGradient
            id={prefix + "shade-fade"}
            x1="0"
            x2="0"
            y1="0"
            y2="1"
          >
            <stop stopColor="white" stopOpacity="0" />
            <stop offset=".14" stopColor="white" />
            <stop offset=".86" stopColor="white" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id={prefix + "shade-ends"} maskContentUnits="objectBoundingBox">
            <rect width="1" height="1" fill={`url(#${prefix}shade-fade)`} />
          </mask>
          <radialGradient
            id={prefix + "lift-shadow"}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#331f13" stopOpacity=".3" />
            <stop offset=".39" stopColor="#433126" stopOpacity=".14" />
            <stop offset=".75" stopColor="#563b26" stopOpacity=".045" />
            <stop offset="1" stopColor="#784823" stopOpacity="0" />
          </radialGradient>
        </defs>
        {!turned && (
          <g>
            <path
              d={f.seam + " h .24 L " + (roll.ax + 0.24) + " " + roll.ay + " Z"}
              fill={`url(#${prefix}roll-shade)`}
              mask={desktop ? `url(#${prefix}shade-ends)` : undefined}
            />
            <circle
              transform={roll.tip}
              r="1"
              opacity=".45"
              fill={`url(#${prefix}lift-shadow)`}
            />
            <circle
              transform={roll.left}
              r="1"
              fill={`url(#${prefix}lift-shadow)`}
            />
            <circle
              transform={roll.bottom}
              r="1"
              fill={`url(#${prefix}lift-shadow)`}
            />
            <path d={f.flap} fill={`url(#${prefix}paper-gold)`} />
            <path d={f.flap} fill={`url(#${prefix}paper-light)`} />
            <path
              d={f.curve}
              fill="none"
              stroke="#ffea9c"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
      </svg>
    </>
  );
}

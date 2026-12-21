"use client";
import { useEffect, useRef, type ReactNode } from "react";
export function Result({
  children,
  focus = true,
}: {
  children: ReactNode;
  focus?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (focus) el.focus({ preventScroll: true });
    const rect = el.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > innerHeight)
      el.scrollIntoView({
        block: rect.height > innerHeight ? "start" : "nearest",
        behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
          ? "instant"
          : "smooth",
      });
  }, [focus]);
  return (
    <div ref={ref} className="result" tabIndex={-1}>
      {children}
    </div>
  );
}

export const muse = (n: number) => "/muse" + n + ".webp";
export function Choices({
  labels,
  photos,
  pick,
  value,
  style = "",
}: {
  labels: string[];
  photos: number[];
  pick: (i: number) => void;
  value?: number;
  style?: string;
}) {
  return (
    <div className={"pictures " + style}>
      {labels.map((s, i) => (
        <button
          type="button"
          key={s}
          aria-label={s}
          aria-pressed={value === undefined ? undefined : i === value}
          onClick={() => pick(i)}
        >
          <img loading="lazy" alt="" src={muse(photos[i])} />
          <span>{s}</span>
        </button>
      ))}
    </div>
  );
}
export function Pages({
  count,
  index,
  go,
}: {
  count: number;
  index: number;
  go: (n: number) => void;
}) {
  return (
    <div className="leaves" aria-label="Pages">
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          aria-label={"Page " + (i + 1) + " of " + count}
          aria-current={index === i ? "step" : undefined}
          onClick={() => go(i)}
        >
          <span />
        </button>
      ))}
    </div>
  );
}

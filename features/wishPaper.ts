import type { CSSProperties } from "react";

// Match the folded notes in the jar. Keep paper and ink legible after unfolding.
const papers = [
  ["#f3aebd", "#ffe2e7", -3],
  ["#fada91", "#fff0c8", 2],
  ["#cabbec", "#eee6ff", -1.5],
  ["#f7c099", "#ffebda", 3],
  ["#a6d7c8", "#def4ea", -2],
  ["#b7cdef", "#e5efff", 1.5],
] as const;
export function paperStyle(slot: number) {
  const [envelope, paper, tilt] = papers[slot % papers.length];
  return {
    "--envelope": envelope,
    "--paper-tone": paper,
    "--angle": tilt + "deg",
    "--side": tilt > 0 ? 1 : -1,
  } as CSSProperties;
}

export function sampleSlot(target: EventTarget, previous: number) {
  const slip =
    target instanceof Element && target.closest<HTMLElement>("[data-slip]");
  return slip ? Number(slip.dataset.slip) : (previous + 2) % 5;
}

// Measure only on a draw. The native dialog lives in the top layer, so both
// rectangles use viewport coordinates even when the page has been scrolled.
export function openFromJar(dialog: HTMLDialogElement, slot: number) {
  const source = dialog.parentElement?.querySelector<HTMLElement>(
    '[data-slip="' + slot + '"]',
  );
  const initial = !dialog.open;
  if (initial) dialog.showModal();
  if (
    !source ||
    !dialog.animate ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const card = initial
    ? dialog
    : dialog.querySelector<HTMLElement>("[data-paper]");
  if (!card) return;
  const start = source.getBoundingClientRect();
  const end = card.getBoundingClientRect();
  const x = start.left + start.width / 2 - end.left - end.width / 2;
  const y = start.top + start.height / 2 - end.top - end.height / 2;
  const side = slot % 2 ? 1 : -1;
  const scale = Math.min(0.32, start.width / end.width);
  card.animate(
    [
      {
        transform: `translate(${x}px,${y}px) rotate(${side * 13}deg) scale(${scale},${scale * 0.65})`,
        opacity: 0,
      },
      {
        transform: `translate(${x * 0.55 + side * 22}px,${y * 0.5 - 34}px) rotate(${-side * 7}deg) scale(.48,.32)`,
        opacity: 1,
        offset: 0.42,
      },
      { transform: "translateY(-4px) scale(1.012)", offset: 0.82 },
      { transform: "none", opacity: 1 },
    ],
    { duration: 480, easing: "cubic-bezier(.22,.66,.34,1)" },
  );
}

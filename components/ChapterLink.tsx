"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

export function scrollToChapter(section: HTMLElement) {
  section.focus({ preventScroll: true });
  section.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}

// A single mouse-wheel notch can fall short of the browser's snap threshold
// and bounce back. Keep touch and fine-grained trackpad gestures native.
export function watchChapterWheel(book: HTMLElement) {
  const desktop = matchMedia(
    "(pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  let previous = -Infinity;
  let lastStep = -Infinity;
  let handled = false;
  function wheel(event: WheelEvent) {
    if (
      !desktop.matches ||
      !event.cancelable ||
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
      (event.target as Element).closest("dialog, select, textarea, nav.open")
    )
      return;

    const continuing = event.timeStamp - previous < 180;
    previous = event.timeStamp;
    if (continuing && (!handled || event.timeStamp - lastStep < 700)) {
      if (handled) event.preventDefault();
      return;
    }
    handled = event.deltaMode !== 0 || Math.abs(event.deltaY) >= 48;
    if (!handled) return;

    event.preventDefault();
    lastStep = event.timeStamp;
    const stops = [0];
    for (const chapter of document.querySelectorAll(".journey > section")) {
      const rect = chapter.getBoundingClientRect();
      const offset = parseFloat(getComputedStyle(chapter).scrollMarginTop);
      const top = rect.top + scrollY - offset;
      stops.push(top);
      // Keep reading stops out of the preceding section's snap area.
      const overflow = rect.height - innerHeight;
      if (overflow > 24) stops.push(top + Math.max(offset, overflow));
    }
    stops.push(document.documentElement.scrollHeight - innerHeight);
    const direction = Math.sign(event.deltaY);
    if (direction < 0) stops.reverse();
    const next = stops.find((y) => (y - scrollY) * direction > 2);
    if (next === undefined) return;
    const top =
      Math.abs(next - scrollY) > innerHeight + 24
        ? scrollY + direction * Math.max(innerHeight - 90, 240)
        : next;
    window.scrollTo({ top, behavior: "smooth" });
  }
  const shell = book.closest<HTMLElement>(".shell")!;
  function sync() {
    shell.removeEventListener("wheel", wheel);
    if (desktop.matches)
      shell.addEventListener("wheel", wheel, { passive: false });
  }
  sync();
  desktop.addEventListener("change", sync);
  return () => {
    desktop.removeEventListener("change", sync);
    shell.removeEventListener("wheel", wheel);
  };
}

// Let the router own history, but give each tap just one scroll. From an
// activity the chapter becomes visible only after PageTurn opens the book.
export function ChapterLink({
  href,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "onNavigate" | "scroll"> & {
  href: string;
}) {
  const hash = href.slice(href.indexOf("#"));
  return (
    <Link
      {...props}
      href={href}
      scroll={false}
      onNavigate={(event) => {
        if (location.pathname !== "/") return;
        const section = document.getElementById(hash.slice(1));
        if (!section) return;
        if (location.hash === hash) event.preventDefault();
        scrollToChapter(section);
      }}
    />
  );
}

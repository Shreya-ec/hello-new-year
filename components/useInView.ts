import { useEffect, useRef, useState } from "react";

// Reserve the artwork frame in the layout, but only start drawing near it.
export function useInView() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "600px" },
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return [ref, visible] as const;
}

// Ref callbacks keep motion local to the artwork. No React updates or
// scroll handlers, and no animation is needed to make the content visible.
export function enterOnce(node: HTMLElement | null) {
  if (!node || node.hasAttribute("data-entered")) return;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.intersectionRatio >= 0.25)) return;
      observer.disconnect();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        node.setAttribute("data-entered", "");
    },
    { threshold: 0.25 },
  );
  observer.observe(node);
  return () => observer.disconnect();
}

export function ambientMotion(node: HTMLElement | null) {
  if (!node) return;
  // Adjacent chapters touch the viewport edge at a scroll snap. Wait for
  // visible artwork before animating the jar or the Midnight sky.
  const threshold = 0.08;
  const observer = new IntersectionObserver(
    (entries) => {
      node.toggleAttribute(
        "data-in-view",
        entries[entries.length - 1].intersectionRatio >= threshold,
      );
    },
    { threshold },
  );
  observer.observe(node);
  return () => observer.disconnect();
}

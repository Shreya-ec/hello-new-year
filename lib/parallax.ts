// Native view timelines handle the usual case. Older desktops only track visible
// scenes, measuring the stationary frame rather than the moving artwork.
export function trackScene(scene: HTMLElement | null) {
  if (!scene || CSS.supports("animation-timeline: view()")) return;
  const motion = matchMedia(
    "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
  );
  let visible = false;
  let frame = 0;

  function paint() {
    frame = 0;
    const { top, height } = scene!.getBoundingClientRect();
    const progress = (innerHeight - top) / (innerHeight + height);
    const offset = Math.max(-1, Math.min(1, progress * 2 - 1));
    scene!.style.setProperty("--pass", offset.toFixed(4));
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  }
  function sync() {
    stop();
    if (!visible || !motion.matches) return;
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { rootMargin: "100px" },
  );
  motion.addEventListener("change", sync);
  observer.observe(scene);
  return () => {
    stop();
    observer.disconnect();
    motion.removeEventListener("change", sync);
    scene.style.removeProperty("--pass");
  };
}

export const scrollScene = { "data-scene": "", ref: trackScene };

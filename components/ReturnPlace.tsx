"use client";
import type { Game } from "@/features/Games";
import {
  createContext,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";

// Store presentation only, never form answers or uploaded content. Each visit
// gets its own bookmark, even if a URL occurs twice in the same history stack.
export const CanReturn = createContext(false);
export const CurrentGame = createContext<RefObject<Game | null> | null>(null);
type Selections = {
  peel: number;
  reflectMenu: boolean;
  createMenu: boolean;
  wish: number;
  country: number;
  before: number;
  template: number;
  reset: number;
  step: number;
  print: number;
  palette: number;
  era: number[];
  party: number;
  rewind: "book" | "recap" | "archive" | null;
  recap: number;
  midnight: "wish" | "card" | null;
};
type Place = { back: boolean; y?: number; selections?: Partial<Selections> };
// Only the first bookmark read belongs to the document navigation. Subsequent
// visits in the same tab (especially Back) must restore their own position.
let initialVisit = true;
function place(): Place | undefined {
  if (initialVisit) {
    initialVisit = false;
    const navigation = performance.getEntriesByType("navigation")[0] as
      PerformanceNavigationTiming | undefined;
    if (location.pathname === "/" && navigation?.type === "reload") {
      const saved: Place | undefined = history.state?.helloPlace;
      const helloPlace: Place = {
        back: saved?.back ?? false,
        selections: { ...saved?.selections, peel: 0 },
      };
      // A chapter fragment would immediately send the reopened book past the hero.
      history.replaceState(
        { ...history.state, helloPlace },
        "",
        location.pathname + location.search,
      );
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }
  return history.state?.helloPlace;
}
function mark(data: Place, route = history.state) {
  history.replaceState({ ...route, helloPlace: data }, "");
}
const selections: Partial<Selections> = {};
export function savePosition() {
  mark({
    back: false,
    ...place(),
    y: window.scrollY,
    selections: { ...selections },
  });
}
export function useSelection<K extends keyof Selections>(
  key: K,
  initial: Selections[K],
) {
  const [selection, choose] = useState(initial);
  useLayoutEffect(() => {
    const value = place()?.selections?.[key];
    if (value !== undefined) choose(value);
  }, [key]);
  useLayoutEffect(() => {
    selections[key] = selection;
    return () => {
      delete selections[key];
    };
  }, [key, selection]);
  return [selection, choose] as const;
}

export function useReturnPlace() {
  const path = usePathname();
  const visited = useRef(false);
  const [back, setBack] = useState(false);
  useLayoutEffect(() => {
    let frame = 0;
    // Native fragment jumps create entries without the router's state. Keep
    // the current route metadata so traversal doesn't reload the document.
    const route = history.state;
    function enter() {
      const state = place() ?? { back: visited.current };
      if (!place()) mark(state, history.state ?? route);
      visited.current = true;
      setBack(state.back);
      if (state.y === undefined) return;
      const y = state.y;
      // Wait for route focus and for lazy content to fill the previous viewport.
      let attempts = 0;
      function restore() {
        window.scrollTo({ top: y, behavior: "instant" });
        if (++attempts < 2 || (attempts < 30 && Math.abs(scrollY - y) > 1))
          frame = requestAnimationFrame(restore);
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(restore);
    }
    function capture(e: MouseEvent) {
      if (
        (e.target as Element).closest(
          'a[href]:not([download]):not([target="_blank"]), header button[aria-label="Back"],[role="group"][aria-label="Celebrate"] button, [aria-label="Celebration styles"] button',
        )
      )
        savePosition();
    }
    enter();
    window.addEventListener("hashchange", enter);
    document.addEventListener("click", capture, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", enter);
      document.removeEventListener("click", capture, true);
    };
  }, [path]);
  return back;
}

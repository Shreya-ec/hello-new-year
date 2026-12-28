"use client";
import { useEffect, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useSelection } from "./ReturnPlace";

// The same links stay in the page layout on wider screens. Remember the
// expanded section with its history entry so Back lands on the original link.
export function ActivityMenu({
  area,
  label,
  children,
}: {
  area: "reflectMenu" | "createMenu";
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useSelection(area, false);
  useEffect(() => {
    // Deep links such as /#leave-behind still open inside the correct chapter.
    function revealTarget() {
      if (document.getElementById(area)?.querySelector(":target"))
        setOpen(true);
    }
    revealTarget();
    window.addEventListener("hashchange", revealTarget);
    return () => window.removeEventListener("hashchange", revealTarget);
  }, [area, setOpen]);
  return (
    <>
      <button
        type="button"
        className="activityToggle"
        aria-controls={area}
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          if (!open) {
            requestAnimationFrame(() => {
              document.getElementById(area)?.scrollIntoView({
                block: "nearest",
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            });
          }
        }}
      >
        {label}
        <ChevronDown size={17} aria-hidden />
      </button>
      <div className="activityLinks" id={area}>
        {children}
      </div>
    </>
  );
}

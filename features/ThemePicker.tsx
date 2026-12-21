"use client";
import { ArrowUp } from "lucide-react";
import { Field } from "@/components/UI";
import { themes } from "@/lib/greetingThemes";
import css from "./ThemePicker.module.css";

export function ThemePicker({
  value,
  choose,
}: {
  value: number;
  choose: (index: number) => void;
}) {
  function showCard() {
    const card = document.querySelector<HTMLCanvasElement>(".greeting canvas");
    card?.scrollIntoView({
      block: "center",
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
    card?.focus({ preventScroll: true });
  }
  return (
    <div className={css.picker}>
      <Field
        label="Theme & palette"
        items={themes}
        value={value}
        change={choose}
      />
      <button type="button" className="under" onClick={showCard}>
        View card <ArrowUp size={15} aria-hidden />
      </button>
    </div>
  );
}

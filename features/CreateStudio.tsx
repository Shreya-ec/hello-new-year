"use client";
import Link from "next/link";
import { ArrowRight, Leaf } from "lucide-react";
import { activities } from "@/lib/navigation";
import { muse } from "@/components/Choices";
import { MiniPrint } from "./Goodies";
import { StudioPreview } from "./StudioPreview";
import s from "./create.module.css";

export function Create() {
  const { goodies, reset } = activities;
  return (
    <StudioPreview>
      <div className={s.bottomPair + " desktopResource"}>
        <Link
          prefetch={false}
          href={goodies.href}
          aria-label={goodies.label}
          className={s.goodies}
        >
          <div aria-hidden>
            <MiniPrint index={1} />
            <MiniPrint index={0} />
            <MiniPrint index={4} source={1} />
          </div>
          <h2>
            {goodies.label} <ArrowRight aria-hidden />
          </h2>
          <p>Pick up a wallpaper, a planner or a fresh calendar.</p>
        </Link>
        <Link
          prefetch={false}
          href={reset.href}
          aria-label={reset.label}
          className={s.reset}
        >
          <img src={muse(119)} alt="" />
          <div>
            <Leaf aria-hidden />
            <h2>
              {reset.label} <ArrowRight aria-hidden />
            </h2>
            <p>Pick one thing to sort out before January.</p>
          </div>
        </Link>
      </div>
    </StudioPreview>
  );
}

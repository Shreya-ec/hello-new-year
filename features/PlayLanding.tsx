"use client";
import { activities, hubs } from "@/lib/navigation";
import { useState, useEffect } from "react";
import { savePosition } from "@/components/ReturnPlace";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChapterLink } from "@/components/ChapterLink";
import { ArrowUp, ArrowUpRight, Moon, Sun, Dice5 } from "lucide-react";
import Image from "next/image";
import { Envelope } from "./Envelope";
import { Wheel, colours } from "./PlayArt";
import s from "./play.module.css";

const spinMs = 1340;
const invitations = {
  [activities.era.href]: "Discover your era",
  [activities.fortune.href]: "Reveal your fortune",
  [activities.games.href]: activities.games.label,
  [activities.wishes.href]: activities.wishes.label,
};

export function Play({ home = false }: { home?: boolean }) {
  const Heading = home ? "h2" : "h1";
  const Title = home ? "h3" : "h2";
  const router = useRouter();
  const [pick, setPick] = useState<number | null>(null);
  const [landed, reveal] = useState(false);
  const spinLabel = home ? "Spin the wheel" : "Spin for a surprise";
  const result = landed && pick !== null ? hubs.play[pick] : null;
  useEffect(() => {
    if (pick === null) return;
    const timer = setTimeout(
      () => reveal(true),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : spinMs,
    );
    return () => clearTimeout(timer);
  }, [pick]);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      savePosition();
      router.push(result.href);
      setPick(null);
      reveal(false);
    }, 2600);
    return () => clearTimeout(timer);
  }, [result, router]);
  return (
    <div className={s.stage + " " + s.night}>
      <div className={s.inside}>
        <div className={s.marquee}>
          <Heading>
            {home ? (
              <>
                Play <em>something</em>
              </>
            ) : (
              <>
                A little <em>magic</em>
              </>
            )}
          </Heading>
          {!home && <p>Pick a game or spin for a surprise.</p>}
        </div>
        <div className={s.show}>
          <button
            className={s.wheel}
            aria-label={spinLabel}
            disabled={pick !== null}
            onClick={() =>
              setPick(Math.floor(Math.random() * hubs.play.length))
            }
          >
            <Wheel
              spin={pick === null ? 0 : 1080 - 45 * pick}
              duration={spinMs}
            />
            <span>
              {pick === null
                ? home
                  ? spinLabel
                  : "Surprise me"
                : result
                  ? "Opening…"
                  : "Spinning…"}
            </span>
            <output aria-live="polite" aria-atomic="true">
              {result && (
                <strong className={s.landed}>
                  <small>You landed on</small>
                  <b>{home ? invitations[result.href] : result.label}</b>
                  {result.detail}
                </strong>
              )}
            </output>
          </button>
          <div className={s.bill}>
            {(home
              ? [activities.fortune, activities.era, activities.games]
              : hubs.play
            ).map((item) => {
              const { href, label } = item;
              const i = hubs.play.indexOf(item);
              const jar = href === activities.wishes.href;
              const title = home ? invitations[href] : label;
              const Icon = [Sun, Moon, Dice5][i];
              return (
                <Link
                  prefetch={false}
                  href={href}
                  aria-label={title}
                  key={href}
                  onClick={() => {
                    setPick(null);
                    reveal(false);
                  }}
                  className={jar ? s.jarInvite : undefined}
                  data-picked={!!result && pick === i}
                >
                  {jar ? (
                    <span className={s.miniJar} aria-hidden>
                      <Image
                        src="/wish-jar.svg"
                        width={84}
                        height={85}
                        alt=""
                      />
                      <Envelope />
                      <Envelope />
                    </span>
                  ) : (
                    <Icon color={colours[i]} strokeWidth={1.5} aria-hidden />
                  )}
                  <div>
                    <Title>{title}</Title>
                    <p>
                      {
                        [
                          "Pick five photos to find your 2027 era.",
                          "Flip a card. What’s coming your way?",
                          "Who remembers 2026 best?",
                          "Collect notes from your favourite people.",
                        ][i]
                      }
                    </p>
                  </div>
                  <ArrowUpRight aria-hidden />
                </Link>
              );
            })}
          </div>
        </div>
        {home && (
          <ChapterLink
            className={s.upNext}
            href="#wish-jar"
            prefetch={false}
            aria-label="Wish Jar"
            onClick={() => {
              setPick(null);
              reveal(false);
            }}
          >
            <span>Back to</span> Wish Jar <ArrowUp size={18} aria-hidden />
          </ChapterLink>
        )}
      </div>
    </div>
  );
}

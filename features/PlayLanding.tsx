"use client";
import { activities, hubs } from "@/lib/navigation";
import { useState, useEffect } from "react";
import { savePosition } from "@/components/ReturnPlace";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Moon, Sun, Dice5 } from "lucide-react";
import Image from "next/image";
import { Envelope } from "./Envelope";
import { Wheel, colours } from "./PlayArt";
import s from "./play.module.css";

export function Play({ home = false }: { home?: boolean }) {
  const Heading = home ? "h2" : "h1";
  const Title = home ? "h3" : "h2";
  const router = useRouter();
  const [pick, setPick] = useState<number | null>(null);
  const [landed, reveal] = useState(false);
  const result = landed && pick !== null ? hubs.play[pick] : null;
  useEffect(() => {
    if (pick === null) return;
    const timer = setTimeout(
      () => reveal(true),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900,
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
          {home && <p className="chapterName">Play</p>}
          <Heading>
            A little <em>magic</em>
          </Heading>
          <p>Pick your favourite or let the wheel decide.</p>
        </div>
        <div className={s.show}>
          <button
            className={s.wheel}
            aria-label="Spin for a surprise"
            disabled={pick !== null}
            onClick={() =>
              setPick(Math.floor(Math.random() * hubs.play.length))
            }
          >
            <Wheel spin={pick === null ? 0 : 720 - 45 * pick} />
            <span>
              {pick === null
                ? "Surprise me"
                : result
                  ? "Opening…"
                  : "Spinning…"}
            </span>
            <output aria-live="polite" aria-atomic="true">
              {result && (
                <strong className={s.landed}>
                  <small>You landed on</small>
                  <b>{result.label}</b>
                  {result.detail}
                </strong>
              )}
            </output>
          </button>
          <div className={s.bill}>
            {hubs.play.map(({ href, label }, i) => {
              const jar = href === activities.wishes.href;
              const Icon = [Sun, Moon, Dice5][i];
              return (
                <Link
                  prefetch={false}
                  href={href}
                  aria-label={label}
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
                    <Title>{label}</Title>
                    <p>
                      {
                        [
                          "Pick five pictures. Find your era.",
                          "Choose the moon, sun or star to draw a fortune.",
                          "Who in the group chat knows you best?",
                          "Collect little notes from your favourite people.",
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
      </div>
    </div>
  );
}

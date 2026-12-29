"use client";
import { useState, useMemo, useEffect } from "react";
import { target, remaining } from "@/lib/time";
export function useClock(zone?: string) {
  const [now, setNow] = useState(0);
  const [localZone, setLocalZone] = useState<string>();
  const selectedTarget = useMemo(
    () => (zone ? target(zone) : undefined),
    [zone],
  );
  const end = selectedTarget ?? target();
  useEffect(() => {
    let timer: number;
    function sync() {
      clearTimeout(timer);
      if (document.hidden) return;
      const time = Date.now();
      setNow(time);
      timer = window.setTimeout(sync, 1000 - (time % 1000));
    }
    function resume() {
      if (!zone && !document.hidden)
        setLocalZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      sync();
    }
    resume();
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("pageshow", resume);
    window.addEventListener("focus", resume);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("focus", resume);
    };
  }, [zone]);
  const digits = now ? remaining(end, now) : ["––", "––", "––", "––"];
  return {
    now,
    timeZone: zone ?? localZone,
    digits,
    done: now >= end,
    finalSeconds: now < end && end - now <= 10000,
  };
}

export function Clock({
  clock,
  animate = false,
}: {
  clock: ReturnType<typeof useClock>;
  animate?: boolean;
}) {
  return clock.done ? (
    <h2 role="status">Happy New Year!</h2>
  ) : (
    <div className="digits" role="timer" data-nosnippet="">
      {clock.digits.map((v, i) => (
        <div key={i}>
          {animate ? (
            <span className="counterValue">
              {[...v].map((digit, place) => (
                <span key={place + ":" + digit}>{digit}</span>
              ))}
            </span>
          ) : (
            v
          )}
          <small>{["Days", "Hours", "Minutes", "Seconds"][i]}</small>
        </div>
      ))}
    </div>
  );
}

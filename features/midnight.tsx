"use client";
import { useEffect, useRef } from "react";
import { useSelection } from "@/components/ReturnPlace";
import Link from "next/link";
import { LockKeyhole, Mail, Stars, X } from "lucide-react";
import dynamic from "next/dynamic";
import { Entry, Loading } from "@/components/UI";
import { shelf } from "@/lib/navigation";
import { useMidnightDrafts } from "./midnightDraft";
import { MidnightStage, type Panel } from "./MidnightStage";
import s from "./midnight.module.css";

const CelebrationCard = dynamic(() => import("./CelebrationCard"), {
  loading: () => <Loading>Opening card…</Loading>,
});

export function Midnight() {
  const { wish, signature, submit } = useMidnightDrafts();
  const [panel, show] = useSelection("midnight", null);
  const drawer = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function openSharedCard() {
      if (location.hash !== "#card") return;
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
      show("card");
    }
    openSharedCard();
    window.addEventListener("hashchange", openSharedCard);
    return () => window.removeEventListener("hashchange", openSharedCard);
  }, [show]);
  useEffect(() => {
    if (!panel) return;
    drawer.current?.focus({ preventScroll: true });
    drawer.current?.scrollIntoView({ block: "nearest" });
  }, [panel]);

  function close() {
    show(null);
    trigger.current?.focus();
  }
  function open(which: Panel, button: HTMLButtonElement) {
    trigger.current = button;
    if (panel === which) close();
    else show(which);
  }
  return (
    <MidnightStage
      panel={panel}
      close={close}
      actions={(done) => (
        <>
          <button
            className={done ? "btn alt" : "btn"}
            aria-expanded={panel === "wish"}
            onClick={(e) => open("wish", e.currentTarget)}
          >
            <Stars />
            Make a wish
          </button>
          <button
            className="btn alt"
            aria-expanded={panel === "card"}
            onClick={(e) => open("card", e.currentTarget)}
          >
            <Mail />
            Celebration card
          </button>
        </>
      )}
    >
      {() =>
        panel && (
          <section
            key={panel}
            className={s.drawer}
            tabIndex={-1}
            ref={drawer}
            aria-labelledby="midnight-panel"
          >
            <div className={s.title}>
              <h2 id="midnight-panel">
                {panel === "wish" ? "My midnight wish" : "Celebration card"}
              </h2>
              <button className="icon" aria-label="Close" onClick={close}>
                <X />
              </button>
            </div>
            {panel === "wish" ? (
              <>
                <p className={s.private}>
                  <LockKeyhole size={16} aria-hidden />
                  Save a personal wish under Saved Work in this browser. Your
                  card won’t include it.
                </p>
                <Entry
                  label="Add a wish"
                  placeholder="I hope this is the year I…"
                  draft={wish}
                  add={submit}
                />
                <Link className={s.jar} href={shelf.wishes.href}>
                  View my saved wishes
                </Link>
              </>
            ) : (
              <CelebrationCard name={signature.text} sign={signature.change} />
            )}
          </section>
        )
      }
    </MidnightStage>
  );
}

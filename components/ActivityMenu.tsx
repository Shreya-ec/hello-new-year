import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Feather,
  HeartHandshake,
  Image as Picture,
  ListChecks,
  Mail,
  Sparkles,
} from "lucide-react";
import { activities } from "@/lib/navigation";
import styles from "./ActivityMenu.module.css";

const { bucket, letter, greeting, goodies, reset, leave, journal } = activities;
const cards = [greeting, HeartHandshake, "Send a wish on WhatsApp"] as const;
const note = [letter, Mail, "A note to open later"] as const;
const list = [bucket, ListChecks, "Make a list of firsts for 2027"] as const;
const featured = [list, note, cards] as const;
const create = [
  cards,
  note,
  list,
  [goodies, Picture, "Save a design or calendar"],
  [reset, Sparkles, "Pick one small change"],
] as const;
const reflect = [
  [leave, Feather, "Turn your list into a Story card"],
  [journal, BookOpen, "Read your earlier notes"],
] as const;

export function ActivityMenu({
  area,
  hasJournal,
  home,
}: {
  area: "create" | "reflect";
  hasJournal?: boolean;
  home?: boolean;
}) {
  const options =
    area === "reflect"
      ? reflect.slice(0, hasJournal ? 2 : 1)
      : home
        ? featured
        : create;
  const heading = area === "create" ? "Creative tools" : "Also in Reflect";
  return (
    <div
      role="group"
      id={area === "create" && !home ? "tools" : undefined}
      className={styles.menu}
      data-area={area}
      data-preview={home || undefined}
      aria-label={heading}
    >
      {(home || area === "reflect") && (
        <div className={styles.heading}>
          {home ? (
            <Link href="/create/#tools" prefetch={false}>
              All creative tools <ArrowRight size={15} aria-hidden />
            </Link>
          ) : (
            <p>{heading}</p>
          )}
        </div>
      )}
      <div className={styles.options}>
        {options.map(([item, Icon, detail], index) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            id={item === leave ? "leave-behind" : undefined}
            aria-label={item.label}
            aria-describedby={area + "-choice-" + index}
          >
            <span className={styles.print} aria-hidden>
              <Icon size={23} strokeWidth={1.65} />
            </span>
            <span className={styles.copy}>
              <strong>{item.label}</strong>
              <span id={area + "-choice-" + index}>{detail}</span>
            </span>
            <ArrowRight size={18} aria-hidden />
          </Link>
        ))}
      </div>
    </div>
  );
}

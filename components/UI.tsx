"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { hubs, sectionFor } from "@/lib/navigation";
import { ArrowLeft, Check } from "lucide-react";
export function BackLink() {
  const path = usePathname().replace(/\/$/, "");
  const section = sectionFor(path);
  const parent = section && section.href !== path ? section : undefined;
  const label = parent?.label ?? "Hello 2027";
  return (
    <Link
      prefetch={false}
      className="backLink"
      href={parent?.href ?? "/"}
      aria-label={"Back to " + label}
    >
      <ArrowLeft size={17} aria-hidden />
      {label}
    </Link>
  );
}

export function Loading({ children }: { children: ReactNode }) {
  return (
    <p className="loadingNote" role="status">
      {children}
    </p>
  );
}

export function Sheet({
  title,
  sub,
  children,
  tone = "",
  wide = false,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  tone?: string;
  wide?: boolean;
}) {
  return (
    <div className={"sheet " + tone}>
      <div className={"wrap " + (wide ? "wide" : "")}>
        <div className="heading">
          <BackLink />
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
export function Hub({
  title,
  section,
  photo,
  sub,
}: {
  title: string;
  section: keyof typeof hubs;
  photo: number;
  sub: string;
}) {
  return (
    <Sheet title={title} sub={sub} tone={section} wide>
      <div className="split hub">
        <div className="polaroids">
          <figure>
            <img src={"/muse" + photo + ".webp"} alt="" />
            <figcaption>
              {section === "reflect"
                ? "The little things, 2026"
                : "Hello, 2027"}
            </figcaption>
          </figure>
        </div>
        <div>
          {hubs[section].map(({ href, label, detail }) => (
            <Link prefetch={false} key={href} href={href}>
              <h2>{label}</h2>
              <p>{detail}</p>
            </Link>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
export function Tabs({
  items,
  value,
  change,
}: {
  items: readonly string[];
  value: number;
  change: (n: number) => void;
}) {
  return (
    <div className="tabs">
      {items.map((t, i) => (
        <button key={t} onClick={() => change(i)} aria-pressed={value === i}>
          {t}
        </button>
      ))}
    </div>
  );
}
export function Progress({ n, total }: { n: number; total: number }) {
  return (
    <div className="progress">
      <progress value={n} max={total || 1} aria-label="Progress" />
      <span>
        {n} / {total}
      </span>
    </div>
  );
}
export function List({
  items,
  done,
  save,
}: {
  items: string[];
  done: string[];
  save: (v: string[]) => void;
}) {
  return (
    <div>
      <Progress
        n={items.filter((t) => done.includes(t)).length}
        total={items.length}
      />
      {items.map((t) => (
        <label className="check" key={t}>
          <input
            type="checkbox"
            checked={done.includes(t)}
            onChange={(e) =>
              save(
                e.target.checked ? [...done, t] : done.filter((v) => v !== t),
              )
            }
          />
          {t}
        </label>
      ))}
    </div>
  );
}
export function Entry({
  label,
  add,
  draft,
  max = 160,
  placeholder,
}: {
  label: string;
  add: (s: string) => Promise<boolean | void>;
  draft?: { text: string; change: (value: string) => void };
  max?: number;
  placeholder?: string;
}) {
  const [local, set] = useState("");
  const s = draft?.text ?? local;
  const [pending, submit] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!s.trim() || pending) return;
        submit(true);
        try {
          if ((await add(s.trim())) !== false && !draft)
            set((current) => (current === s ? "" : current));
        } finally {
          submit(false);
        }
      }}
    >
      <textarea
        aria-label={label}
        value={s}
        placeholder={placeholder || label}
        maxLength={max}
        onChange={(e) => (draft?.change ?? set)(e.target.value)}
        required
      />
      <button className="btn" disabled={pending || !s.trim()}>
        <Check />
        {label}
      </button>
    </form>
  );
}
export function Reveal({ children }: { children: ReactNode }) {
  return <div className="revealContent">{children}</div>;
}
export function Field({
  label,
  items,
  value,
  change,
}: {
  label: string;
  items: readonly string[];
  value: number;
  change: (n: number) => void;
}) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(+e.target.value)}
      >
        {items.map((v, i) => (
          <option key={v} value={i}>
            {v}
          </option>
        ))}
      </select>
    </label>
  );
}

"use client";
import { cardLinks } from "@/lib/shareLinks";
import { insight } from "@/lib/insights";
import { activities } from "@/lib/navigation";
import { z } from "zod/mini";
import { Sheet, Field, Tabs } from "@/components/UI";
import { useProject } from "@/lib/storage";
import { audiences, elders, hindiWishes, wishes } from "@/lib/greetings";
import { papers } from "@/lib/stationery";
import {
  Shuffle,
  Flower,
  Sun,
  House,
  BookOpen,
  HeartHandshake,
  Mail,
  Citrus,
  Plane,
  ReceiptText,
  Flower2,
  Stars,
  Heart,
} from "lucide-react";
import { ThemePicker } from "./ThemePicker";
import { themes, classicCount, signature } from "@/lib/greetingThemes";
import { Card } from "@/components/Card";
const motifs = [Citrus, Plane, ReceiptText, Flower2, Stars, Heart];
const elderMotifs = [Flower, House, HeartHandshake, BookOpen, Sun, Mail];
const greeting = z.object({
  autoPalette: z.optional(z.boolean()),
  paper: z.optional(z.int().check(z.minimum(0), z.maximum(6))),
  draft: z.optional(z.string()),
  audience: z.int().check(z.minimum(0), z.maximum(audiences.length - 1)),
  hindi: z.optional(z.boolean()),
  to: z.string(),
  from: z.string(),
  message: z.string(),
  theme: z.int().check(z.minimum(0), z.maximum(themes.length - 1)),
  useIllustration: z.optional(z.boolean()),
  font: z.int().check(z.minimum(0), z.maximum(3)),
  decor: z.int().check(z.minimum(0), z.maximum(3)),
  back: z.boolean(),
});
export function Greeting() {
  const [v, save, ready] = useProject("greeting", greeting, {
    audience: 4,
    to: "",
    from: "",
    autoPalette: true,
    message: wishes[4][0][1],
    paper: 0,
    theme: 3,
    font: 0,
    decor: 0,
    back: false,
  });
  const parents = v.audience === elders;
  const hindi = parents && !!v.hindi;
  const options = hindi ? hindiWishes : wishes[v.audience];
  const styled = v.theme >= classicCount;
  const paper = styled && !v.useIllustration ? signature : (v.paper ?? 6);
  function applyTheme(theme: number) {
    insight("theme", theme);
    save({
      ...v,
      theme,
      autoPalette: false,
      useIllustration: theme === v.theme ? v.useIllustration : false,
    });
  }
  const active = options.findIndex(([, text]) => text === v.message);
  function choose(index: number, audience = v.audience) {
    const traditional = audience === elders;
    const templates = traditional && v.hindi ? hindiWishes : wishes[audience];
    const automatic = v.autoPalette || (traditional && !parents);
    save({
      ...v,
      audience,
      paper: traditional ? 6 : index,
      ...(automatic && {
        autoPalette: true,
        theme: traditional
          ? themes.indexOf(index % 2 ? "Marigold" : "Lotus & Gold")
          : [3, 2, 3, 1, 0, 1][index],
        useIllustration: false,
        back: !traditional && index === 4,
      }),
      message: templates[index][1],
      draft: active < 0 && v.message.trim() ? v.message : v.draft,
    });
  }
  return (
    <Sheet
      title={activities.greeting.label}
      sub="Choose a wish, add a personal note and send it to someone you love."
      tone="lilac greetingSheet"
      wide
    >
      <div className="split greeting">
        <fieldset disabled={!ready} className="panel stack">
          <div className="wishAudience">
            <Field
              label="For"
              items={audiences}
              value={v.audience}
              change={(audience) =>
                active < 0 && audience !== elders
                  ? save({ ...v, audience })
                  : choose(0, audience)
              }
            />
            <button
              type="button"
              className="btn alt"
              aria-label="Surprise me"
              onClick={() =>
                choose(
                  (active +
                    1 +
                    Math.floor(
                      Math.random() * (options.length - (active >= 0 ? 1 : 0)),
                    )) %
                    options.length,
                )
              }
            >
              <Shuffle size={17} aria-hidden />
              <span>Surprise me</span>
            </button>
          </div>
          {parents && (
            <div
              className="wishLanguage tabs"
              role="group"
              aria-label="Card language"
            >
              {["English", "हिन्दी"].map((label, i) => (
                <button
                  key={label}
                  type="button"
                  lang={i ? "hi" : "en"}
                  aria-pressed={hindi === !!i}
                  onClick={() => {
                    if (hindi === !!i) return;
                    if (active < 0) save({ ...v, hindi: !!i });
                    else
                      save({
                        ...v,
                        hindi: !!i,
                        message: (i ? hindiWishes : wishes[elders])[active][1],
                      });
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <ThemePicker value={v.theme} choose={applyTheme} />
          <div
            className="wishStyles"
            lang={hindi ? "hi" : "en"}
            role="group"
            aria-label="Choose a wish"
          >
            {options.map(([label], i) => {
              const Icon = (parents ? elderMotifs : motifs)[i];
              return (
                <button
                  type="button"
                  aria-pressed={active === i}
                  key={label}
                  onClick={() => choose(i)}
                >
                  <Icon size={19} aria-hidden />
                  {label}
                </button>
              );
            })}
          </div>
          {v.draft && v.draft !== v.message && (
            <button
              className="under"
              onClick={() =>
                save({ ...v, message: v.draft!, draft: undefined })
              }
            >
              Restore my message
            </button>
          )}
          <span className="sr-only" role="status" lang={hindi ? "hi" : "en"}>
            {v.message}
          </span>
          <details>
            <summary>Personalise the message</summary>
            <div className="stack">
              <label>
                Recipient
                <input
                  maxLength={35}
                  value={v.to}
                  onChange={(e) => save({ ...v, to: e.target.value })}
                />
              </label>
              <label>
                Message
                <textarea
                  lang={hindi ? "hi" : "en"}
                  maxLength={300}
                  value={v.message}
                  onChange={(e) =>
                    save({
                      ...v,
                      message: e.target.value.replace(/\n{3,}/g, "\n\n"),
                    })
                  }
                />
              </label>
              <label>
                Sender
                <input
                  maxLength={35}
                  value={v.from}
                  onChange={(e) => save({ ...v, from: e.target.value })}
                />
              </label>
            </div>
          </details>
          <details>
            <summary>Style the card</summary>
            <div className="stack">
              <Field
                label="Illustration"
                items={styled ? [...papers, "Theme artwork"] : papers}
                value={paper}
                change={(next) =>
                  save(
                    next === signature
                      ? { ...v, useIllustration: false }
                      : { ...v, paper: next, useIllustration: true },
                  )
                }
              />
              <Field
                label="Typography"
                items={["Theme pairing", "Modern", "Classic", "Editorial"]}
                value={v.font}
                change={(font) => save({ ...v, font })}
              />
              <Field
                label="Decoration"
                items={["Star", "Hearts", "Moon", "None"]}
                value={v.decor}
                change={(decor) => save({ ...v, decor })}
              />
              <Tabs
                items={["Photograph", "Solid colour"]}
                value={v.back ? 0 : 1}
                change={(n) => save({ ...v, back: !n, autoPalette: false })}
              />
            </div>
          </details>
        </fieldset>
        <Card
          shareLink={cardLinks.greeting}
          title={hindi ? "शुभ नववर्ष" : "Happy New Year!"}
          hindi={hindi}
          whatsapp={parents}
          paper={paper}
          recipient={v.to}
          body={v.message}
          foot={
            v.from
              ? (hindi
                  ? "सादर, "
                  : parents
                    ? "With love and respect, "
                    : v.audience === 3
                      ? "Best wishes, "
                      : "With love, ") + v.from
              : "HELLO 2027"
          }
          theme={v.theme}
          font={v.font}
          back={v.back}
          decor={["✦", "♡ ♡", "☾", ""][v.decor]}
        />
      </div>
    </Sheet>
  );
}

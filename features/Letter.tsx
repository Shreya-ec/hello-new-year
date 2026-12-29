"use client";
import { insight } from "@/lib/insights";
import { activities } from "@/lib/navigation";
import { useState } from "react";
import { z } from "zod";
import { Sheet, Reveal } from "@/components/UI";
import { useProject } from "@/lib/storage";
import { download, pdf } from "@/lib/export";
const letter = z.object({
  date: z.iso.date().catch(""),
  open: z.iso.date().catch(""),
  text: z.string(),
});
export function Letter() {
  const [v, save, ready] = useProject("letter", letter, {
      date: "",
      open: "2027-12-31",
      text: "",
    }),
    [preview, show] = useState(false);
  function reminder() {
    // Wi-Fi previews over HTTP don't expose randomUUID.
    const uid = Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
      part.toString(16).padStart(8, "0"),
    ).join("");
    const d = v.open.replaceAll("-", ""),
      stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    download(
      new Blob(
        [
          [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Hello 2027//EN",
            "BEGIN:VEVENT",
            "UID:" + uid + "@hello2027",
            "DTSTAMP:" + stamp,
            "DTSTART;VALUE=DATE:" + d,
            "SUMMARY:Open my letter to my future self",
            "DESCRIPTION:Find your saved HELLO 2027 letter PDF.",
            "BEGIN:VALARM",
            "TRIGGER:PT0S",
            "ACTION:DISPLAY",
            "DESCRIPTION:Read your letter",
            "END:VALARM",
            "END:VEVENT",
            "END:VCALENDAR",
            "",
          ].join("\r\n"),
        ],
        { type: "text/calendar" },
      ),
      "Open-my-letter.ics",
    );
  }
  return (
    <Sheet
      title={activities.letter.label}
      sub="What do you want to remember? Your draft stays in this browser."
      tone="rose"
    >
      <fieldset className="panel stack stationery" disabled={!ready}>
        <div className="writing">Dear future me,</div>
        {preview ? (
          <Reveal>
            <p className="whitespace-pre-wrap handwritten">{v.text}</p>
            <p className="text-end mt-6">
              {[v.date, v.open && "Open on " + v.open]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </Reveal>
        ) : (
          <>
            <textarea
              aria-label="Dear future me,"
              className="handwritten"
              rows={8}
              value={v.text}
              onChange={(e) => save({ ...v, text: e.target.value })}
              placeholder="Right now, I’m sitting in…"
            />
            {!v.text && (
              <div className="actions">
                {["I hope you still…", "I never want to forget…"].map((s) => (
                  <button
                    key={s}
                    className="chip"
                    onClick={() => save({ ...v, text: s.slice(0, -1) + " " })}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <details>
              <summary>Letter dates · optional</summary>
              <div className="grid sm:grid-cols-2 gap-4">
                <label>
                  Written on
                  <input
                    type="date"
                    value={v.date}
                    onChange={(e) => save({ ...v, date: e.target.value })}
                  />
                </label>
                <label>
                  Open on
                  <input
                    type="date"
                    value={v.open}
                    onChange={(e) => save({ ...v, open: e.target.value })}
                  />
                </label>
              </div>
            </details>
          </>
        )}
        <div className="actions">
          <button
            className="btn"
            disabled={!v.text.trim()}
            onClick={() => {
              if (!preview && v.text.trim()) insight("done");
              show(!preview);
            }}
          >
            {preview ? "Edit letter" : "Preview"}
          </button>
          <button
            className="btn alt"
            disabled={!v.text.trim()}
            onClick={() =>
              pdf("Dear future me", [
                [
                  [v.date, v.open && "Open on " + v.open]
                    .filter(Boolean)
                    .join("   ·   "),
                  v.text,
                ],
              ])
            }
          >
            Download letter PDF
          </button>
          {preview && (
            <button className="chip" disabled={!v.open} onClick={reminder}>
              Calendar reminder
            </button>
          )}
        </div>
        {preview && (
          <p className="text-sm">
            Keep the PDF and import the reminder into your calendar. Your letter
            stays private and won’t be sent automatically.
          </p>
        )}
      </fieldset>
    </Sheet>
  );
}

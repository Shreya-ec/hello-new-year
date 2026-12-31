"use client";
import { Copy } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { notice } from "@/lib/storage";

function selectText(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  dialog.querySelector("textarea")?.select();
}

export function CopyText({
  text,
  inline = false,
  label = "Copy text",
}: {
  text: string;
  inline?: boolean;
  label?: string;
}) {
  const [manual, setManual] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      notice("Copied to clipboard");
    } catch {
      // Canvas text cannot be selected directly on HTTP or with clipboard access blocked.
      setManual(true);
    }
  }
  return (
    <>
      <button
        type="button"
        className={inline ? "under" : "icon"}
        aria-label={label}
        data-hint={inline ? undefined : label}
        onClick={copy}
      >
        {inline ? label : <Copy size={18} />}
      </button>
      {manual &&
        createPortal(
          <dialog
            aria-label={label}
            onClose={() => setManual(false)}
            onKeyDown={(event) => event.stopPropagation()}
            ref={selectText}
          >
            <h2>{label}</h2>
            <p>
              Automatic copying is unavailable. Use your device’s Copy command
              on the selected text.
            </p>
            <textarea
              aria-label="Text to copy"
              readOnly
              rows={6}
              value={text}
            />
            <form method="dialog" className="actions mt-4">
              <button className="btn">Close</button>
            </form>
          </dialog>,
          document.body,
        )}
    </>
  );
}

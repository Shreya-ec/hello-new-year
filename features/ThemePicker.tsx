"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Expand, X } from "lucide-react";
import { Field } from "@/components/UI";
import { themes } from "@/lib/greetingThemes";
import css from "./ThemePicker.module.css";

export function ThemePicker({
  value,
  choose,
}: {
  value: number;
  choose: (index: number) => void;
}) {
  const [preview, setPreview] = useState<HTMLCanvasElement | null>(null);
  function showCard() {
    setPreview(document.querySelector<HTMLCanvasElement>(".greeting canvas"));
  }
  return (
    <div className={css.picker}>
      <Field
        label="Theme & palette"
        items={themes}
        value={value}
        change={choose}
      />
      <button
        type="button"
        className="under"
        aria-haspopup="dialog"
        onClick={showCard}
      >
        View card <Expand size={15} aria-hidden />
      </button>
      {preview &&
        createPortal(
          <dialog
            ref={(dialog) => dialog?.showModal()}
            aria-label="Card preview"
            className={css.preview}
            onClose={() => setPreview(null)}
          >
            <div className="dialogBar">
              Card preview
              <form method="dialog">
                <button className="icon" aria-label="Close card preview">
                  <X aria-hidden />
                </button>
              </form>
            </div>
            <canvas
              width={preview.width}
              height={preview.height}
              role="img"
              aria-label={preview.getAttribute("aria-label") ?? "Greeting card"}
              ref={(canvas) =>
                canvas?.getContext("2d")?.drawImage(preview, 0, 0)
              }
            />
          </dialog>,
          document.body,
        )}
    </div>
  );
}

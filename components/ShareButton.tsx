"use client";

import { insight } from "@/lib/insights";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Copy, Share2, X } from "lucide-react";
import { png } from "@/lib/export";
import { notice } from "@/lib/notice";
import { publicSite } from "@/lib/site";

// Only link to public destinations. A visitor's URL can contain a jar invite.
export function shareCaption() {
  const origin = publicSite?.origin ?? "https://hellonewyear.pages.dev";
  switch (location.pathname.replace(/\/$/, "")) {
    case "/create/greeting":
      return (
        "Create and share your own New Year wish at " +
        origin +
        "/create/greeting/"
      );
    case "/play/wish-jar":
      return "Start your own Wish Jar at " + origin + "/play/wish-jar/";
    default:
      return "Celebrate the New Year with me at " + origin + "/";
  }
}

// Return false only when the caller should offer a manual fallback.
export async function shareFiles(files: File[]) {
  insight("share");
  try {
    if (!navigator.share || !navigator.canShare?.({ files })) return false;
    const data = { files, text: shareCaption() };
    await navigator.share(navigator.canShare(data) ? data : { files });
    return true;
  } catch (error) {
    if ((error as Error)?.name === "AbortError") return true;
    insight("shareFail");
    return false;
  }
}

type ShareSource =
  | { file: File | undefined }
  | { canvas: RefObject<HTMLCanvasElement | null>; name: string };

export function ShareButton(
  props: ShareSource & {
    className?: string;
    disabled?: boolean;
    story?: boolean;
  },
) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<File>();

  async function share() {
    setBusy(true);
    try {
      // Use pre-rendered files directly so the native sheet opens during the tap.
      let file: File | undefined;
      if ("file" in props) file = props.file;
      else if (props.canvas.current) {
        const image = await png(props.canvas.current);
        file = new File([image], props.name + ".png", { type: "image/png" });
      }
      if (!file) return;
      if (await shareFiles([file])) return;
      // A blocked or unavailable share sheet must never initiate a download.
      setPreview(file);
    } catch {
      insight("shareFail");
      notice("Couldn’t prepare the image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={props.className}
        disabled={busy || props.disabled || ("file" in props && !props.file)}
        onClick={share}
      >
        <Share2 aria-hidden size={16} />
        <span>{props.story ? "Share story" : "Share"}</span>
      </button>
      {preview &&
        createPortal(
          <SharePreview file={preview} close={() => setPreview(undefined)} />,
          document.body,
        )}
    </>
  );
}

function SharePreview({ file, close }: { file: File; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [message, setMessage] = useState("");
  const touch = matchMedia("(any-pointer: coarse)").matches;
  useEffect(() => {
    const url = URL.createObjectURL(file);
    image.current!.src = url;
    dialog.current!.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function copy() {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ [file.type]: file }),
      ]);
      setMessage("Image copied. Paste it into your chat or story.");
    } catch {
      setMessage("Your browser blocked copying. Use the image menu instead.");
    }
  }

  return (
    <dialog
      ref={dialog}
      className="sharePreview"
      aria-label="Share image"
      onKeyDown={(e) => e.stopPropagation()}
      onClose={close}
    >
      <div className="dialogBar">
        <span>
          <Share2 size={16} aria-hidden />
          Share image
        </span>
        <button
          className="icon"
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <X aria-hidden />
        </button>
      </div>
      <img ref={image} alt="Full resolution card" />
      <p className="shareCaption">{shareCaption()}</p>
      <p role="status">
        {message ||
          (touch
            ? "Press and hold the image, then choose Share or Copy from your phone’s menu."
            : "Right-click the image and choose Copy Image, then paste it into a message.")}
      </p>
      {typeof ClipboardItem !== "undefined" &&
        typeof navigator.clipboard?.write === "function" && (
          <button type="button" className="btn" onClick={copy}>
            <Copy size={16} aria-hidden />
            Copy image
          </button>
        )}
    </dialog>
  );
}

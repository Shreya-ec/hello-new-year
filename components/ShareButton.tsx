"use client";

import { CopyText } from "./CopyText";
import { insight } from "@/lib/insights";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Copy, Share2, X } from "lucide-react";
import { png } from "@/lib/export";
import { notice } from "@/lib/notice";
import type { ShareLink } from "@/lib/shareLinks";

export function ShareCaption({ link }: { link: ShareLink }) {
  return (
    <div className="text-center">
      <p className="shareCaption">
        {link.prompt}{" "}
        <a
          className="underline"
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {link.url}
        </a>
      </p>
      <CopyText text={link.url} inline label="Copy link" />
    </div>
  );
}

// Some mobile share sheets accept the image but reject a caption.
// In that case keep the link available for copying separately.
export async function shareFiles(files: File[], link: ShareLink) {
  insight("share");
  try {
    if (!navigator.share || !navigator.canShare?.({ files })) return "manual";
    const data = { files, text: link.prompt + " " + link.url };
    const withCaption = navigator.canShare(data);
    await navigator.share(withCaption ? data : { files });
    return withCaption ? "shared" : "imageOnly";
  } catch (error) {
    if ((error as Error)?.name === "AbortError") return "cancelled";
    insight("shareFail");
    return "manual";
  }
}

type ShareSource =
  | { file: File | undefined }
  | { canvas: RefObject<HTMLCanvasElement | null>; name: string };

export function ShareButton(
  props: ShareSource & {
    link: ShareLink;
    className?: string;
    disabled?: boolean;
    story?: boolean;
  },
) {
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<File>();
  const [imageOnly, setImageOnly] = useState(false);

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
      const result = await shareFiles([file], props.link);
      setImageOnly(result === "imageOnly");
      // A blocked or unavailable share sheet must never initiate a download.
      if (result === "manual") setPreview(file);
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
      {imageOnly && <CopyText text={props.link.url} inline label="Copy link" />}
      {preview &&
        createPortal(
          <SharePreview
            file={preview}
            link={props.link}
            close={() => setPreview(undefined)}
          />,
          document.body,
        )}
    </>
  );
}

function SharePreview({
  file,
  link,
  close,
}: {
  file: File;
  link: ShareLink;
  close: () => void;
}) {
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
      <ShareCaption link={link} />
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

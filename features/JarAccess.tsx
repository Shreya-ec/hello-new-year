import { useRef, useState, type ReactNode } from "react";
import { Check, Copy, Download, FileKey, KeyRound } from "lucide-react";
import { download } from "@/lib/export";
import s from "./friendsJar.module.css";

// The LAN preview may lack the Clipboard API. Try a user-initiated selection
// copy there. If the browser denies access, let the visitor copy by hand.
export async function copyJarText(text: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  const field = document.createElement("input");
  field.readOnly = true;
  field.value = text;
  field.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
  const previous = document.activeElement;
  document.body.append(field);
  try {
    field.focus({ preventScroll: true });
    field.select();
    field.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    field.remove();
    if (previous instanceof HTMLElement)
      previous.focus({ preventScroll: true });
  }
}

const fileHeader =
  "HELLO · Private Wish Jar key\nKeep this file private. Anyone with it can manage your jar.\n\n";
const normalize = (text: string) => text.replace(/[\s-]/g, "").toLowerCase();

export function SaveKey({
  code,
  children,
}: {
  code: string;
  children: ReactNode;
}) {
  const [status, report] = useState<"copied" | "manual" | "saved" | null>(null);
  const key = useRef<HTMLElement>(null);
  async function copy() {
    if (await copyJarText(code)) {
      report("copied");
    } else {
      if (key.current) window.getSelection()?.selectAllChildren(key.current);
      report("manual");
    }
  }
  function save() {
    download(
      new Blob([fileHeader, code, "\n"], { type: "text/plain;charset=utf-8" }),
      "HELLO-private-jar-key.txt",
    );
    report("saved");
  }
  return (
    <div className={s.private}>
      <KeyRound aria-hidden />
      <h2>Save your jar key</h2>
      <p>
        Save the file or copy this code into your password manager. Either opens
        your jar on another device.
      </p>
      <div className={s.code}>
        <code ref={key}>
          {code.match(/.{4}/g)?.map((part, i) => (
            <span key={i}>{part}</span>
          ))}
        </code>
        <button type="button" className={s.link} onClick={copy}>
          {status === "copied" ? <Check size={16} /> : <Copy size={16} />} Copy
          code
        </button>
      </div>
      <button type="button" className="btn alt" onClick={save}>
        <Download size={17} /> Save key file
      </button>
      <p className={s.fine} role="status">
        {status === "manual"
          ? "Copy is blocked here. Use Copy on the selected code or save the key file."
          : status === "copied"
            ? "Code copied. Save it somewhere private."
            : status === "saved"
              ? "Check your downloads for HELLO-private-jar-key.txt before continuing."
              : "The file contains the code in plain text. Anyone with it can read and manage your jar."}
      </p>
      {children}
    </div>
  );
}

export function RecoverJar({
  busy,
  onOpen,
  children,
}: {
  busy: boolean;
  onOpen: (code: string) => void;
  children: ReactNode;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const [code, enter] = useState("");
  const [fileStatus, report] = useState<"loaded" | "invalid" | null>(null);
  const [loading, setLoading] = useState(false);
  async function read(file: File) {
    setLoading(true);
    try {
      if (file.size > 512) throw Error();
      const contents = (await file.text()).replace(/\r\n/g, "\n");
      const value = normalize(
        contents.startsWith(fileHeader)
          ? contents.slice(fileHeader.length)
          : contents,
      );
      if (!/^[0-9a-f]{32}$/.test(value)) throw Error();
      enter(value);
      report("loaded");
    } catch {
      report("invalid");
    } finally {
      setLoading(false);
    }
  }
  const validCode = normalize(code);
  const canOpen = !busy && !loading && fileStatus !== "invalid" && !!validCode;
  return (
    <form
      className={s.column}
      onSubmit={(event) => {
        event.preventDefault();
        if (canOpen) onOpen(validCode);
      }}
    >
      <h2>
        Welcome <em>back</em>
      </h2>
      <input
        ref={picker}
        type="file"
        hidden
        accept=".txt,text/plain"
        aria-label="Private key file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void read(file);
        }}
      />
      <button
        type="button"
        className="btn alt"
        disabled={busy || loading}
        onClick={() => picker.current?.click()}
      >
        <FileKey size={17} /> Choose key file
      </button>
      {fileStatus && (
        <p role="status" className={s.fine}>
          {fileStatus === "loaded"
            ? "Key loaded. Tap Open my jar to continue."
            : "Couldn’t read that key. Choose your Wish Jar .txt file or paste the code."}
        </p>
      )}
      <label className={s.codeEntry}>
        {fileStatus === "loaded"
          ? "Private code from your key file"
          : "Or paste your private code"}
        <input
          aria-label="Private recovery code"
          type="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Private recovery code"
          required
          disabled={busy || loading}
          value={code}
          onChange={(event) => {
            report(null);
            enter(event.target.value);
          }}
        />
      </label>
      {children}
      <button className="btn" disabled={!canOpen}>
        Open my jar
      </button>
    </form>
  );
}

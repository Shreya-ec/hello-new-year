import { insight } from "@/lib/insights";
import { useCallback, useEffect, useRef, useState } from "react";
import { del, get, promisifyRequest, set } from "idb-keyval";
import { database } from "@/lib/database";
import { notice, strings } from "@/lib/storage";

const wishKey = "midnight-wish-draft";
const signatureKey = "midnight-signature-draft";

function useDraft(key: string, limit: number) {
  const [text, display] = useState("");
  const edited = useRef(false);
  const warned = useRef(false);

  useEffect(() => {
    let active = true;
    async function restore() {
      try {
        const saved = await get(key, database());
        // Never overwrite typing while the database is opening.
        if (
          active &&
          !edited.current &&
          typeof saved === "string" &&
          saved.length <= limit
        )
          display(saved);
      } catch {
        // The form remains usable. Warn on the first attempted edit.
      }
    }
    restore();
    return () => {
      active = false;
    };
  }, [key, limit]);

  const change = useCallback(
    async (value: string) => {
      edited.current = true;
      display(value);
      try {
        // Start the transaction on input, without waiting for blur or page unload.
        if (value) await set(key, value, database());
        else await del(key, database());
        warned.current = false;
      } catch {
        if (!warned.current)
          notice(
            "Draft not saved on this device. Copy your text before leaving.",
          );
        warned.current = true;
      }
    },
    [key],
  );
  return { text, change, display };
}

export function useMidnightDrafts() {
  const wish = useDraft(wishKey, 160);
  const signature = useDraft(signatureKey, 32);
  async function submit(text: string) {
    try {
      // Commit both changes together. Stay inside the request callback so even
      // engines that close inactive transactions early see both writes.
      await database()("readwrite", (store) => {
        const jar = store.get("wishes");
        const draft = store.get(wishKey);
        draft.onsuccess = () => {
          const saved = strings.safeParse(
            jar.result === undefined ? [] : jar.result,
          );
          if (!saved.success) {
            store.transaction.abort();
            return;
          }
          store.put([...saved.data, text], "wishes");
          if (draft.result === wish.text) store.delete(wishKey);
        };
        return promisifyRequest(store.transaction);
      });
      wish.display((current) => (current === wish.text ? "" : current));
      insight("done");
      notice("Wish saved in Saved Work");
      return true;
    } catch {
      notice("Could not save your wish. Copy the text before leaving.");
      return false;
    }
  }
  return { wish, signature, submit };
}

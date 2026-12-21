import { useEffect, useState } from "react";
import { get, set } from "idb-keyval";
import { database } from "./database";
import { notice } from "./notice";
export { notice };
type Schema<T> = {
  safeParse: (
    value: unknown,
  ) => { success: true; data: T } | { success: false };
};

export const strings: Schema<string[]> = {
  safeParse(value) {
    return Array.isArray(value) &&
      value.every((item) => typeof item === "string")
      ? { success: true, data: value }
      : { success: false };
  },
};

export function useProject<T>(key: string, schema: Schema<T>, initial: T) {
  const [data, update] = useState(initial),
    [ready, loaded] = useState(false),
    [exists, remember] = useState(false);
  useEffect(() => {
    let active = true;
    async function read() {
      try {
        const raw = await get(key, database());
        if (!active) return;
        if (raw !== undefined) {
          const result = schema.safeParse(raw);
          if (result.success) {
            update(result.data);
            remember(true);
          } else
            notice(
              "This saved project could not be opened. You can start again.",
            );
        }
      } catch {
        notice("Storage unavailable. Download your work before leaving.");
      }
      if (active) loaded(true);
    }
    read();
    return () => {
      active = false;
    };
  }, [key, schema]);
  async function save(value: T) {
    update(value);
    remember(true);
    if (!ready) return false;
    try {
      // Opening IndexedDB can throw synchronously when storage is blocked.
      await set(key, value, database());
      return true;
    } catch {
      notice("Could not save on this device. Download a copy before leaving.");
      return false;
    }
  }
  return [data, save, ready, exists] as const;
}

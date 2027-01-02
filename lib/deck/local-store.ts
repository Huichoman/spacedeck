import { NO_CHANGES, parseChanges, serializeChanges, type LocalChanges } from "./local";

export type KeyValueStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export type ChangesStore = {
  subscribe: (listener: () => void) => () => void;
  /** The same object until the stored text changes, which is what `useSyncExternalStore` needs. */
  read: () => LocalChanges;
  /** Throws when the browser refuses; nothing is kept and nobody is told in that case. */
  write: (changes: LocalChanges) => void;
  clear: () => void;
};

/**
 * A visitor's changes, kept under one key of the browser's storage. `storage` is a function because
 * a browser that blocks site data throws on reaching for `localStorage` itself, not only on using it.
 */
export function createChangesStore(storage: () => KeyValueStorage, key: string): ChangesStore {
  const listeners = new Set<() => void>();
  const tell = () => listeners.forEach((listener) => listener());
  let seen: { text: string | null; changes: LocalChanges } | null = null;
  let warnedBlocked = false;

  function storedText(): string | null {
    try {
      return storage().getItem(key);
    } catch (cause) {
      // Reading goes on as if nothing were stored; the visitor is told when a write is refused.
      if (!warnedBlocked) console.warn("This browser blocks storage: demo changes cannot be kept.", cause);
      warnedBlocked = true;
      return null;
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    read() {
      const text = storedText();
      if (seen && seen.text === text) return seen.changes;
      const parsed = text === null ? NO_CHANGES : parseChanges(text);
      if (parsed === null) console.warn(`Ignoring what is stored under "${key}": it is not demo changes.`);
      seen = { text, changes: parsed ?? NO_CHANGES };
      return seen.changes;
    },
    write(changes) {
      storage().setItem(key, serializeChanges(changes));
      tell();
    },
    clear() {
      storage().removeItem(key);
      tell();
    },
  };
}

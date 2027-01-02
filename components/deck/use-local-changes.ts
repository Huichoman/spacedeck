"use client";

import { useSyncExternalStore } from "react";
import { NO_CHANGES } from "@/lib/deck/local";
import { createChangesStore } from "@/lib/deck/local-store";
import type { Space } from "@/lib/deck/model";

// The version is part of the key: a later shape of the layer takes a new key instead of misreading this one.
const KEY = "spacedeck.demo.v1";

const store = createChangesStore(() => window.localStorage, KEY);

function subscribe(listener: () => void) {
  const leave = store.subscribe(listener);
  // The browser sends `storage` to the other tabs of a write, so two open tabs show the same deck.
  // Its key is null when a tab cleared everything.
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    leave();
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * A visitor's changes to the demo. The server renders the demo alone, and so does the first render
 * in the browser; what the browser holds comes in right after, which keeps the two renders equal.
 */
export function useLocalChanges() {
  const changes = useSyncExternalStore(subscribe, store.read, () => NO_CHANGES);
  return {
    changes,
    /** Throws when the browser refuses to keep it. */
    addSpace(space: Space) {
      // Read again instead of using `changes`: another tab may have written since this render.
      const current = store.read();
      store.write({ ...current, spaces: [...current.spaces, space] });
    },
    /** Throws when the browser refuses. */
    reset: store.clear,
  };
}

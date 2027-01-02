import { afterEach, describe, expect, it, vi } from "vitest";
import { NO_CHANGES, serializeChanges, type LocalChanges } from "./local";
import { createChangesStore, type KeyValueStorage } from "./local-store";

const KEY = "test-key";

const GARDEN: LocalChanges = {
  spaces: [
    {
      id: "garden",
      name: "Garden",
      slug: "garden",
      icon: "leaf",
      color: "mint",
      is_default: false,
      sort_order: 1,
      last_used_at: "2027-01-01T12:00:00.000Z",
    },
  ],
};

function fakeStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  const storage: KeyValueStorage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
  return { items, storage };
}

const REFUSED = new Error("The browser refused.");

afterEach(() => vi.restoreAllMocks());

describe("the store of a visitor's changes", () => {
  it("reads nothing changed from an empty browser", () => {
    const store = createChangesStore(() => fakeStorage().storage, KEY);

    expect(store.read()).toBe(NO_CHANGES);
  });

  it("reads what the browser already holds", () => {
    const { storage } = fakeStorage({ [KEY]: serializeChanges(GARDEN) });

    expect(createChangesStore(() => storage, KEY).read()).toEqual(GARDEN);
  });

  it("answers with the same object until the stored text changes, even from another tab", () => {
    const { items, storage } = fakeStorage({ [KEY]: serializeChanges(GARDEN) });
    const store = createChangesStore(() => storage, KEY);
    const first = store.read();

    expect(store.read()).toBe(first);
    items.set(KEY, serializeChanges({ spaces: [] }));
    expect(store.read()).toEqual({ spaces: [] });
  });

  it("keeps a write and tells whoever listens, until they leave", () => {
    const { items, storage } = fakeStorage();
    const store = createChangesStore(() => storage, KEY);
    const listener = vi.fn();
    const leave = store.subscribe(listener);

    store.write(GARDEN);

    expect(items.get(KEY)).toBe(serializeChanges(GARDEN));
    expect(store.read()).toEqual(GARDEN);
    expect(listener).toHaveBeenCalledTimes(1);

    leave();
    store.write({ spaces: [] });

    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("lets a refused write throw, tells nobody and keeps what was there", () => {
    const { storage } = fakeStorage({ [KEY]: serializeChanges(GARDEN) });
    storage.setItem = () => {
      throw REFUSED;
    };
    const store = createChangesStore(() => storage, KEY);
    const listener = vi.fn();
    store.subscribe(listener);

    expect(() => store.write({ spaces: [] })).toThrow(REFUSED);
    expect(listener).not.toHaveBeenCalled();
    expect(store.read()).toEqual(GARDEN);
  });

  it("clears the changes and tells whoever listens", () => {
    const { items, storage } = fakeStorage({ [KEY]: serializeChanges(GARDEN), other: "kept" });
    const store = createChangesStore(() => storage, KEY);
    const listener = vi.fn();
    store.subscribe(listener);

    store.clear();

    expect([...items.keys()]).toEqual(["other"]);
    expect(store.read()).toBe(NO_CHANGES);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("reads nothing changed, with one warning, from a browser that blocks storage", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const store = createChangesStore(() => {
      throw REFUSED;
    }, KEY);

    expect(store.read()).toBe(NO_CHANGES);
    expect(store.read()).toBe(NO_CHANGES);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("reads nothing changed, with a warning, from text it cannot understand", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { storage } = fakeStorage({ [KEY]: "{not json" });

    expect(createChangesStore(() => storage, KEY).read()).toBe(NO_CHANGES);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

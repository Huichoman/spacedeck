import { describe, expect, it } from "vitest";
import {
  NO_CHANGES,
  SPACE_NAME_LIMIT,
  hasChanges,
  newId,
  newSpace,
  parseChanges,
  serializeChanges,
  withLocal,
  type LocalChanges,
} from "./local";
import { orderSpaces, type Deck, type Space } from "./model";

const NOW = new Date("2027-01-01T12:00:00.000Z");

function space(id: string, over: Partial<Space> = {}): Space {
  return {
    id,
    name: id,
    slug: id,
    icon: "folder",
    color: "slate",
    is_default: false,
    sort_order: 0,
    last_used_at: null,
    ...over,
  };
}

function made(name: string, existing: Space[] = [], id = "new"): Space {
  const result = newSpace({ name, icon: "leaf", color: "mint" }, existing, id, NOW);
  if (!result.ok) throw new Error(`Expected a Space, got ${result.problem}.`);
  return result.space;
}

describe("newSpace", () => {
  it("makes a Space with the name trimmed, the icon and color picked, used just now", () => {
    const existing = [space("general", { sort_order: 0 }), space("work", { sort_order: 3 })];

    expect(made("  Garden plans ", existing, "abc")).toEqual({
      id: "abc",
      name: "Garden plans",
      slug: "garden-plans",
      icon: "leaf",
      color: "mint",
      is_default: false,
      sort_order: 4,
      last_used_at: "2027-01-01T12:00:00.000Z",
    });
  });

  it("refuses a name that is empty or only spaces", () => {
    expect(newSpace({ name: "   ", icon: "leaf", color: "mint" }, [], "id", NOW)).toEqual({
      ok: false,
      problem: "name-missing",
    });
  });

  it("accepts a name at the limit and refuses one past it", () => {
    const atLimit = "a".repeat(SPACE_NAME_LIMIT);

    expect(made(atLimit).name).toBe(atLimit);
    expect(newSpace({ name: `${atLimit}a`, icon: "leaf", color: "mint" }, [], "id", NOW)).toEqual({
      ok: false,
      problem: "name-too-long",
    });
  });

  it("gives a second Space of the same name its own slug", () => {
    const first = made("Work", [space("work")]);
    const second = made("Work", [space("work"), first]);

    expect([first.slug, second.slug]).toEqual(["work-2", "work-3"]);
  });

  it("writes a slug without accents, symbols or capitals", () => {
    expect(made("Café & Música!").slug).toBe("cafe-musica");
  });

  it("still gives a slug to a name with no letters or digits", () => {
    expect(made("🎸").slug).toBe("space");
  });
});

describe("newId", () => {
  const bytes = <T extends ArrayBufferView | null>(array: T): T => {
    if (array instanceof Uint8Array) array.forEach((_, index) => (array[index] = index * 17));
    return array;
  };

  it("uses the browser's own unique ids when it has them", () => {
    expect(newId({ getRandomValues: bytes, randomUUID: () => "from-the-browser" })).toBe("from-the-browser");
  });

  it("still makes an id on a page served over plain HTTP, where the browser has none", () => {
    expect(newId({ getRandomValues: bytes })).toBe("00112233445566778899aabbccddeeff");
  });
});

describe("withLocal", () => {
  const deck: Deck = {
    spaces: [
      space("general", { is_default: true }),
      space("work", { last_used_at: "2026-12-31T09:00:00.000Z" }),
    ],
    folders: [
      { id: "docs", space_id: "work", parent_folder_id: null, name: "Docs", icon: "folder", color: "sky", sort_order: 0 },
    ],
    bookmarks: [],
  };

  it("adds the visitor's Spaces to the demo's, the newest right after General, and keeps the rest", () => {
    const merged = withLocal(deck, { spaces: [made("Garden", deck.spaces, "garden")] });

    expect(orderSpaces(merged.spaces).map((one) => one.id)).toEqual(["general", "garden", "work"]);
    expect(merged.folders).toEqual(deck.folders);
    expect(withLocal(deck, NO_CHANGES)).toEqual(deck);
  });
});

describe("hasChanges", () => {
  it("is true once the visitor has made a Space", () => {
    expect([hasChanges(NO_CHANGES), hasChanges({ spaces: [made("Garden")] })]).toEqual([false, true]);
  });
});

describe("parseChanges", () => {
  it("reads back what serializeChanges wrote", () => {
    const changes: LocalChanges = { spaces: [made("Garden"), made("Reading", [], "other")] };

    expect(parseChanges(serializeChanges(changes))).toEqual(changes);
  });

  it("answers null for text that is not the layer's own", () => {
    const endless = serializeChanges({ spaces: [made("Garden")] }).replace(/"sort_order":\d+/, '"sort_order":1e999');
    const texts = ["", "{", "[]", "null", '{"spaces":"none"}', '{"spaces":[{"id":"only-an-id"}]}', endless];

    expect(endless).toContain("1e999");
    for (const text of texts) {
      expect(parseChanges(text), text).toBeNull();
    }
  });

  it("never lets a stored Space pass as the General Space", () => {
    const stored = JSON.stringify({ spaces: [{ ...made("Garden"), is_default: true }] });

    expect(parseChanges(stored)?.spaces[0].is_default).toBe(false);
  });

  it("keeps only the fields of a Space", () => {
    const stored = JSON.stringify({ spaces: [{ ...made("Garden"), extra: "dropped" }] });

    expect(parseChanges(stored)?.spaces[0]).toEqual(made("Garden"));
  });
});

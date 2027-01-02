import { describe, expect, it } from "vitest";
import {
  contentsOf,
  itemCount,
  monogram,
  orderSpaces,
  pathTo,
  placeOf,
  type Bookmark,
  type Deck,
  type Folder,
  type Space,
} from "./model";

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

function folder(id: string, over: Partial<Folder> = {}): Folder {
  return { id, space_id: "work", parent_folder_id: null, name: id, icon: "folder", color: "sky", sort_order: 0, ...over };
}

function bookmark(id: string, over: Partial<Bookmark> = {}): Bookmark {
  return {
    id,
    space_id: "work",
    folder_id: null,
    url: `https://${id}.example.com`,
    title: id,
    favicon_url: null,
    open_count: 0,
    is_archived: false,
    created_at: "2027-01-01T00:00:00Z",
    ...over,
  };
}

const names = (rows: { id: string }[]) => rows.map((row) => row.id);

describe("orderSpaces", () => {
  it("puts the default Space first, then the most recently used, then by sort order", () => {
    const ordered = orderSpaces([
      space("never-used-b", { sort_order: 2 }),
      space("used-last-week", { last_used_at: "2026-12-25T10:00:00Z" }),
      space("never-used-a", { sort_order: 1 }),
      space("general", { is_default: true, sort_order: 9 }),
      space("used-today", { last_used_at: "2027-01-01T09:00:00Z" }),
    ]);

    expect(names(ordered)).toEqual(["general", "used-today", "used-last-week", "never-used-a", "never-used-b"]);
  });
});

describe("contentsOf", () => {
  const deck: Deck = {
    spaces: [space("general", { is_default: true }), space("work")],
    folders: [
      folder("docs", { sort_order: 2 }),
      folder("api", { sort_order: 1 }),
      folder("runbooks", { parent_folder_id: "api" }),
      folder("elsewhere", { space_id: "general" }),
    ],
    bookmarks: [
      bookmark("root-link"),
      bookmark("archived-link", { is_archived: true }),
      bookmark("api-link", { folder_id: "api" }),
      bookmark("runbook-link", { folder_id: "runbooks" }),
      bookmark("other-space-link", { space_id: "general" }),
    ],
  };

  it("shows the root of a Space: its top folders in order and its unarchived links that are in no folder", () => {
    const contents = contentsOf(deck, "work", null);

    expect(names(contents.folders)).toEqual(["api", "docs"]);
    expect(names(contents.bookmarks)).toEqual(["root-link"]);
  });

  it("shows what is directly inside a folder, not what is deeper", () => {
    const contents = contentsOf(deck, "work", "api");

    expect(names(contents.folders)).toEqual(["runbooks"]);
    expect(names(contents.bookmarks)).toEqual(["api-link"]);
  });

  it("shows the default Space's 20 most opened shortcuts, most opened first", () => {
    const shortcuts = Array.from({ length: 23 }, (_, index) =>
      bookmark(`shortcut-${index}`, { space_id: "general", open_count: index }),
    );

    const contents = contentsOf({ ...deck, bookmarks: shortcuts }, "general", null);

    expect(contents.bookmarks).toHaveLength(20);
    expect(contents.bookmarks[0].id).toBe("shortcut-22");
    expect(names(contents.bookmarks)).not.toContain("shortcut-2");
  });

  it("does not cap the links of any other Space", () => {
    const links = Array.from({ length: 23 }, (_, index) => bookmark(`link-${index}`));

    expect(contentsOf({ ...deck, bookmarks: links }, "work", null).bookmarks).toHaveLength(23);
  });
});

describe("itemCount", () => {
  it("counts the subfolders and the links directly inside a folder, without the archived ones", () => {
    const deck: Deck = {
      spaces: [space("work")],
      folders: [folder("api"), folder("runbooks", { parent_folder_id: "api" })],
      bookmarks: [
        bookmark("a", { folder_id: "api" }),
        bookmark("b", { folder_id: "api" }),
        bookmark("gone", { folder_id: "api", is_archived: true }),
        bookmark("deep", { folder_id: "runbooks" }),
      ],
    };

    expect(itemCount(deck, "api")).toBe(3);
  });
});

describe("pathTo", () => {
  const deck: Deck = {
    spaces: [space("work")],
    folders: [folder("api"), folder("runbooks", { parent_folder_id: "api" }), folder("on-call", { parent_folder_id: "runbooks" })],
    bookmarks: [],
  };

  it("lists the folders from the top of the Space down to the one that is open, and none at the root", () => {
    expect(names(pathTo(deck, "on-call"))).toEqual(["api", "runbooks", "on-call"]);
    expect(pathTo(deck, null)).toEqual([]);
  });
});

describe("placeOf", () => {
  const deck: Deck = {
    spaces: [space("work", { name: "Work" })],
    folders: [folder("api", { name: "API" }), folder("runbooks", { name: "Runbooks", parent_folder_id: "api" })],
    bookmarks: [],
  };

  it("names where a link is: its Space, then the folders down to its own", () => {
    expect(placeOf(deck, "work", "runbooks")).toEqual(["Work", "API", "Runbooks"]);
    expect(placeOf(deck, "work", null)).toEqual(["Work"]);
  });

  it("names nothing for a Space the deck does not have", () => {
    expect(placeOf(deck, "gone", "runbooks")).toEqual([]);
  });
});

describe("monogram", () => {
  it.each([
    ["https://docs.example.com/guide", "D"],
    ["https://www.example.org", "E"],
    ["http://metrics.example.net:8080/x", "M"],
    ["not a url", "?"],
  ])("of %s is %s", (url, letter) => {
    expect(monogram(url)).toBe(letter);
  });
});

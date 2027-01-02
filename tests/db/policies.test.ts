import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, api, closeAdmin, deleteUser, signUp, type Caller } from "./stack";

type Row = { id: string; [column: string]: unknown };
type User = Exclude<Caller, "anon">;

const TABLES = ["spaces", "folders", "bookmarks", "notes"] as const;
// The column each table shows as its text, used to try to change a row.
const TEXT = { spaces: "name", folders: "name", bookmarks: "title", notes: "content" } as const;

let ana: User;
let ben: User;

// Demo rows are written by the admin role only, as the seed will do.
const demo = { space: randomUUID(), folder: randomUUID(), bookmark: randomUUID(), note: randomUUID() };
// What Ana owns, created through the Data API as herself.
const anas = { space: "", folder: "", subfolder: "", bookmark: "", deepBookmark: "", note: "" };

const look = { icon: "folder", color: "slate" };

async function create(caller: Caller, table: string, row: Record<string, unknown>): Promise<Row> {
  const answer = await api<Row>(caller, "POST", table, row);
  expect(answer, `creating a row in ${table}`).toMatchObject({ status: 201 });
  return answer.rows[0];
}

async function exists(table: string, id: string): Promise<boolean> {
  return (await admin(`select 1 from public.${table} where id = $1`, [id])).length === 1;
}

beforeAll(async () => {
  ana = await signUp("ana");
  ben = await signUp("ben");

  await admin(
    `insert into public.spaces (id, user_id, is_demo, name, slug, icon, color)
     values ($1, null, true, 'Demo work', $2, 'folder', 'slate')`,
    [demo.space, `demo-${demo.space}`],
  );
  await admin(
    `insert into public.folders (id, user_id, is_demo, space_id, name, icon, color)
     values ($1, null, true, $2, 'Demo folder', 'folder', 'slate')`,
    [demo.folder, demo.space],
  );
  await admin(
    `insert into public.bookmarks (id, user_id, is_demo, space_id, folder_id, url, title)
     values ($1, null, true, $2, $3, 'https://docs.example.com', 'Demo docs')`,
    [demo.bookmark, demo.space, demo.folder],
  );
  await admin(
    `insert into public.notes (id, user_id, is_demo, space_id, content, color)
     values ($1, null, true, $2, 'Demo note', 'yellow')`,
    [demo.note, demo.space],
  );

  anas.space = (await create(ana, "spaces", { name: "Work", slug: "work", ...look })).id;
  anas.folder = (await create(ana, "folders", { space_id: anas.space, name: "Docs", ...look })).id;
  anas.subfolder = (
    await create(ana, "folders", {
      space_id: anas.space,
      parent_folder_id: anas.folder,
      name: "API",
      ...look,
    })
  ).id;
  anas.bookmark = (
    await create(ana, "bookmarks", {
      space_id: anas.space,
      folder_id: anas.folder,
      url: "https://docs.example.com/guide",
      title: "Guide",
    })
  ).id;
  anas.deepBookmark = (
    await create(ana, "bookmarks", {
      space_id: anas.space,
      folder_id: anas.subfolder,
      url: "https://docs.example.com/api",
      title: "API reference",
    })
  ).id;
  anas.note = (await create(ana, "notes", { space_id: anas.space, content: "Ship it", color: "yellow" })).id;
});

afterAll(async () => {
  // Each test row by its key: the users' rows go with the users, the demo rows with their Space.
  if (ana) deleteUser(ana);
  if (ben) deleteUser(ben);
  await admin("delete from public.spaces where id = $1", [demo.space]);
  await closeAdmin();
});

describe("a visitor without a session", () => {
  it.each([
    ["spaces", () => demo.space, () => anas.space],
    ["folders", () => demo.folder, () => anas.folder],
    ["bookmarks", () => demo.bookmark, () => anas.bookmark],
    ["notes", () => demo.note, () => anas.note],
  ])("reads the demo rows of %s and nobody's own rows", async (table, demoId, ownedId) => {
    const answer = await api<Row>("anon", "GET", `${table}?select=id,is_demo`);

    expect(answer.status).toBe(200);
    const ids = answer.rows.map((row) => row.id);
    expect(ids).toContain(demoId());
    expect(ids).not.toContain(ownedId());
    expect(answer.rows.every((row) => row.is_demo === true)).toBe(true);
  });

  it.each(TABLES)("cannot write to %s", async (table) => {
    const insert = await api("anon", "POST", table, { [TEXT[table]]: "Mine" });
    const update = await api("anon", "PATCH", `${table}?id=eq.${demo[demoKey(table)]}`, {
      [TEXT[table]]: "Defaced",
    });
    const remove = await api("anon", "DELETE", `${table}?id=eq.${demo[demoKey(table)]}`);

    for (const answer of [insert, update, remove]) {
      expect(answer).toMatchObject({ status: 401, code: "42501" });
    }
    expect(await exists(table, demo[demoKey(table)])).toBe(true);
  });
});

describe("a signed-in user", () => {
  it.each([
    ["spaces", () => anas.space, () => demo.space],
    ["folders", () => anas.folder, () => demo.folder],
    ["bookmarks", () => anas.bookmark, () => demo.bookmark],
    ["notes", () => anas.note, () => demo.note],
  ])("reads their own rows of %s and not the demo rows", async (table, ownedId, demoId) => {
    const answer = await api<Row>(ana, "GET", `${table}?select=id`);

    expect(answer.status).toBe(200);
    const ids = answer.rows.map((row) => row.id);
    expect(ids).toContain(ownedId());
    expect(ids).not.toContain(demoId());
  });

  it("owns what they create without saying so", async () => {
    const [space] = await admin("select user_id, is_demo from public.spaces where id = $1", [anas.space]);

    expect(space).toEqual({ user_id: ana.id, is_demo: false });
  });

  it.each([
    ["spaces", () => anas.space],
    ["folders", () => anas.folder],
    ["bookmarks", () => anas.bookmark],
    ["notes", () => anas.note],
  ] as const)("cannot read, change or delete another user's rows of %s", async (table, id) => {
    const read = await api(ben, "GET", `${table}?id=eq.${id()}`);
    const update = await api(ben, "PATCH", `${table}?id=eq.${id()}`, { [TEXT[table]]: "Defaced" });
    const remove = await api(ben, "DELETE", `${table}?id=eq.${id()}`);

    expect(read).toMatchObject({ status: 200, rows: [] });
    expect(update.rows).toEqual([]);
    expect(remove.rows).toEqual([]);
    const [row] = await admin(`select ${TEXT[table]} as text from public.${table} where id = $1`, [id()]);
    expect(row?.text).toBeDefined();
    expect(row.text).not.toBe("Defaced");
  });

  it("cannot put a folder, a bookmark or a note into another user's Space", async () => {
    const folder = await api(ben, "POST", "folders", { space_id: anas.space, name: "Sneak", ...look });
    const bookmark = await api(ben, "POST", "bookmarks", {
      space_id: anas.space,
      url: "https://sneak.example.org",
      title: "Sneak",
    });
    const note = await api(ben, "POST", "notes", { space_id: anas.space, content: "Sneak", color: "red" });

    for (const answer of [folder, bookmark, note]) expect(answer.status).toBe(409);
    const [{ count }] = await admin(
      `select (select count(*) from public.folders where space_id = $1 and user_id = $2)
            + (select count(*) from public.bookmarks where space_id = $1 and user_id = $2)
            + (select count(*) from public.notes where space_id = $1 and user_id = $2) as count`,
      [anas.space, ben.id],
    );
    expect(Number(count)).toBe(0);
  });

  it("cannot create a row in another user's name, nor hand their own Space to another user", async () => {
    const forged = await api(ben, "POST", "spaces", { user_id: ana.id, name: "Forged", slug: "forged", ...look });
    const handedOver = await api(ana, "PATCH", `spaces?id=eq.${anas.space}`, { user_id: ben.id });

    expect(forged.status).toBe(409);
    expect(handedOver.status).toBe(409);
    expect(await admin("select 1 from public.spaces where slug = 'forged'")).toEqual([]);
    const [space] = await admin("select user_id from public.spaces where id = $1", [anas.space]);
    expect(space.user_id).toBe(ana.id);
  });

  it("cannot create or change demo rows", async () => {
    const created = await api(ana, "POST", "spaces", { is_demo: true, name: "Fake demo", slug: "fake", ...look });
    const changed = await api(ana, "PATCH", `spaces?id=eq.${demo.space}`, { name: "Defaced" });

    expect(created.status).not.toBe(201);
    expect(await admin("select 1 from public.spaces where slug = 'fake'")).toEqual([]);
    expect(changed.rows).toEqual([]);
    const [space] = await admin("select name from public.spaces where id = $1", [demo.space]);
    expect(space.name).toBe("Demo work");
  });
});

// These run last and in this order: the final two delete what the tests above read.
describe("the hierarchy", () => {
  it("keeps a slug unique for one user and free for another", async () => {
    const again = await api(ana, "POST", "spaces", { name: "Work again", slug: "work", ...look });
    const bens = await api<Row>(ben, "POST", "spaces", { name: "Work", slug: "work", ...look });

    expect(again.status).toBe(409);
    expect(bens.status).toBe(201);
  });

  it("allows one default Space for each user", async () => {
    const first = await api<Row>(ana, "POST", "spaces", { name: "General", slug: "general", is_default: true, ...look });
    const second = await api(ana, "POST", "spaces", { name: "Other", slug: "other", is_default: true, ...look });

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
  });

  it("refuses a subfolder or a bookmark whose folder is in another Space", async () => {
    const side = await create(ana, "spaces", { name: "Side project", slug: "side", ...look });

    const subfolder = await api(ana, "POST", "folders", {
      space_id: side.id,
      parent_folder_id: anas.folder,
      name: "Misplaced",
      ...look,
    });
    const bookmark = await api(ana, "POST", "bookmarks", {
      space_id: side.id,
      folder_id: anas.folder,
      url: "https://misplaced.example.net",
      title: "Misplaced",
    });

    expect(subfolder.status).toBe(409);
    expect(bookmark.status).toBe(409);
  });

  it("deleting a folder deletes its subfolders and moves every bookmark under them to the Space root", async () => {
    const removed = await api<Row>(ana, "DELETE", `folders?id=eq.${anas.folder}`);

    expect(removed.rows.map((row) => row.id)).toEqual([anas.folder]);
    expect(await exists("folders", anas.subfolder)).toBe(false);
    const bookmarks = await admin(
      "select id, folder_id, space_id from public.bookmarks where id = any($1) order by title",
      [[anas.bookmark, anas.deepBookmark]],
    );
    expect(bookmarks).toEqual([
      { id: anas.deepBookmark, folder_id: null, space_id: anas.space },
      { id: anas.bookmark, folder_id: null, space_id: anas.space },
    ]);
  });

  it("deleting a Space deletes its folders, bookmarks and notes", async () => {
    const removed = await api<Row>(ana, "DELETE", `spaces?id=eq.${anas.space}`);

    expect(removed.rows.map((row) => row.id)).toEqual([anas.space]);
    expect(await exists("bookmarks", anas.bookmark)).toBe(false);
    expect(await exists("bookmarks", anas.deepBookmark)).toBe(false);
    expect(await exists("notes", anas.note)).toBe(false);
  });
});

function demoKey(table: (typeof TABLES)[number]): keyof typeof demo {
  return { spaces: "space", folders: "folder", bookmarks: "bookmark", notes: "note" }[table] as keyof typeof demo;
}

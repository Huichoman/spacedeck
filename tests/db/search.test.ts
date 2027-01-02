import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { api, closeAdmin, deleteUser, signUp, type Caller } from "./stack";

type Found = { title: string; score: number; [column: string]: unknown };
type User = Exclude<Caller, "anon">;

let ana: User;
let ben: User;

async function search(caller: Caller, query: string, maxResults?: number): Promise<Found[]> {
  const answer = await api<Found>(caller, "POST", "rpc/search_bookmarks", {
    query,
    ...(maxResults === undefined ? {} : { max_results: maxResults }),
  });
  expect(answer, `searching "${query}"`).toMatchObject({ status: 200 });
  return answer.rows;
}

async function titles(caller: Caller, query: string, maxResults?: number): Promise<string[]> {
  return (await search(caller, query, maxResults)).map((row) => row.title);
}

async function create(caller: Caller, table: string, row: Record<string, unknown>): Promise<{ id: string }> {
  const answer = await api<{ id: string }>(caller, "POST", table, row);
  expect(answer, `creating a row in ${table}`).toMatchObject({ status: 201 });
  return answer.rows[0];
}

beforeAll(async () => {
  ana = await signUp("ana");
  ben = await signUp("ben");
  // "Kiln" and "pottery" appear nowhere in the demo data, so only Ana's rows can answer for them.
  const space = await create(ana, "spaces", { name: "Pottery", slug: "pottery", icon: "folder", color: "sand" });
  const link = { space_id: space.id, tags: ["pottery"] };
  await create(ana, "bookmarks", { ...link, url: "https://kiln.example.com/schedule", title: "Kiln firing schedule" });
  await create(ana, "bookmarks", {
    ...link,
    url: "https://kiln.example.com/invoice",
    title: "Kiln repair invoice",
    is_archived: true,
  });
});

afterAll(async () => {
  for (const user of [ana, ben]) if (user) deleteUser(user);
  await closeAdmin();
});

// The demo rows these tests search are the ones the seed migration writes.
describe("a visitor without a session searching the demo links", () => {
  it("finds a link by a word of its title", async () => {
    expect(await titles("anon", "lisbon")).toEqual(["Lisbon itinerary"]);
  });

  it("finds a link by a word of its note, of its summary or by a tag", async () => {
    expect(await titles("anon", "spike")).toEqual(["Vector search notes"]);
    expect(await titles("anon", "replication")).toEqual(["Data-intensive apps notes"]);
    expect(await titles("anon", "a11y")).toEqual(["Accessibility checklist"]);
  });

  it("puts a link with the word in its title above one with it elsewhere", async () => {
    expect(await titles("anon", "metrics")).toEqual(["Metrics", "Error budget report"]);
  });

  it("finds a link from the start of a word, as it is being typed", async () => {
    expect(await titles("anon", "itiner")).toEqual(["Lisbon itinerary"]);
    // "lis" starts Lisbon and list alike; both titles match in full, so the alphabet orders them.
    expect(await titles("anon", "lis")).toEqual(["Lisbon itinerary", "Packing list", "Accessibility checklist"]);
  });

  it("forgives a typing mistake", async () => {
    expect(await titles("anon", "metrcs")).toEqual(["Metrics", "Error budget report"]);
    expect(await titles("anon", "dashbord")).toEqual(["Dashboard teardown", "Staging dashboard"]);
  });

  it("asks for every word, wherever each one is", async () => {
    expect(await titles("anon", "design review")).toEqual(["Accessibility checklist"]);
    expect(await titles("anon", "lisbon zzzzqq")).toEqual([]);
  });

  it("reads the first eight words of a long query and no more", async () => {
    const seven = "lisbon ".repeat(7);

    expect(await titles("anon", `${seven}zzzzqq`)).toEqual([]);
    expect(await titles("anon", `${seven}itinerary zzzzqq`)).toEqual(["Lisbon itinerary"]);
  });

  it("finds nothing for a word no link has, or for no words at all", async () => {
    expect(await titles("anon", "zzzzqq")).toEqual([]);
    expect(await titles("anon", "   ")).toEqual([]);
    expect(await titles("anon", "")).toEqual([]);
  });

  it("answers with what the list of results shows, and not the embedding", async () => {
    const [found] = await search("anon", "graveyard");

    expect(found).toMatchObject({
      title: "The link graveyard",
      url: "https://essays.example.com/link-graveyard",
      user_note: "Why I keep saving and never reading",
      ai_summary: "An essay on bookmarks nobody opens again.",
      tags: ["reading"],
      favicon_url: null,
    });
    expect(Object.keys(found).sort()).toEqual(
      ["ai_summary", "favicon_url", "folder_id", "id", "score", "space_id", "tags", "title", "url", "user_note"].sort(),
    );
  });

  it("answers with no more links than it was asked for", async () => {
    expect(await titles("anon", "the", 3)).toHaveLength(3);
    expect(await titles("anon", "the", 0)).toHaveLength(1);
  });

  it("does not find a user's links", async () => {
    expect(await titles("anon", "kiln")).toEqual([]);
  });
});

describe("a signed-in user searching", () => {
  it("finds their own links, and not the archived ones", async () => {
    expect(await titles(ana, "kiln")).toEqual(["Kiln firing schedule"]);
    expect(await titles(ana, "pottery")).toEqual(["Kiln firing schedule"]);
  });

  it("does not find another user's links", async () => {
    expect(await titles(ben, "kiln")).toEqual([]);
  });

  it("does not find the demo links", async () => {
    expect(await titles(ana, "lisbon")).toEqual([]);
  });
});

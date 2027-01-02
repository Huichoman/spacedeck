import { afterEach, describe, expect, it, vi } from "vitest";
import { answerSearch } from "./answer";
import type { LinkResult } from "./model";

const FOUND: LinkResult[] = [
  {
    id: "1",
    space_id: "work",
    folder_id: null,
    url: "https://runbooks.example.net/deploy",
    title: "Deploy checklist",
    favicon_url: null,
    user_note: null,
    ai_summary: "The steps before, during and after a production deploy.",
    tags: ["ops"],
  },
];

afterEach(() => vi.restoreAllMocks());

describe("answerSearch", () => {
  it("answers with the links found for the words asked, tidied", async () => {
    const search = vi.fn(async () => FOUND);

    const response = await answerSearch("  deploy   checklist ", search);

    expect(search).toHaveBeenCalledWith("deploy checklist");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ results: FOUND });
  });

  it("answers with no links, without searching, when there is too little to search for", async () => {
    const search = vi.fn(async () => FOUND);

    for (const input of [null, "", " a "]) {
      const response = await answerSearch(input, search);

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ results: [] });
    }
    expect(search).not.toHaveBeenCalled();
  });

  it("says the search is unavailable when it fails, and keeps the reason in the log", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const cause = new Error("connect ECONNREFUSED 10.0.0.12:5432");

    const response = await answerSearch("deploy", async () => {
      throw cause;
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('{"error":"search-unavailable"}');
    expect(logged).toHaveBeenCalledWith("Link search failed.", cause);
  });

  it("is never cached, found or not", async () => {
    const answers = [
      await answerSearch("deploy", async () => FOUND),
      await answerSearch("", async () => FOUND),
    ];

    expect(answers.map((response) => response.headers.get("cache-control"))).toEqual(["no-store", "no-store"]);
  });
});

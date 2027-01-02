import { linksQuery, type LinkResult } from "./model";

export type LinkSearch = (query: string) => Promise<LinkResult[]>;

const NEVER_CACHED = { "cache-control": "no-store" };

/** What `/api/search` answers for the text of its `q` parameter. */
export async function answerSearch(input: string | null, search: LinkSearch): Promise<Response> {
  const query = linksQuery(input ?? "");
  if (query === null) return Response.json({ results: [] }, { headers: NEVER_CACHED });
  try {
    return Response.json({ results: await search(query) }, { headers: NEVER_CACHED });
  } catch (cause) {
    // The reason stays in the server log: it can name hosts and tables the caller has no use for.
    console.error("Link search failed.", cause);
    return Response.json({ error: "search-unavailable" }, { status: 503, headers: NEVER_CACHED });
  }
}

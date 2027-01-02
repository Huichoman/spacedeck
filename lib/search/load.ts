import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import { RESULT_LIMIT, type LinkResult } from "./model";

/**
 * The links that match, best first. The client carries no session, so the search runs as `anon`
 * and row level security lets it find the demo links and nothing else.
 */
export async function searchLinks(query: string): Promise<LinkResult[]> {
  const backend = createClientFromEnv();
  const answer = await backend.rpc("search_bookmarks", { query, max_results: RESULT_LIMIT });
  // An error must not read as "nothing found": the list would look like a working search.
  if (answer.error) throw new Error("Could not search the links.", { cause: answer.error });
  // An answer without a list (an empty body from something in between) is a failure too.
  if (!Array.isArray(answer.data)) throw new Error("The link search answered without a list.");
  return answer.data as LinkResult[];
}

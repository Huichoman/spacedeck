import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js";
import type { Bookmark, Deck, Folder, Space } from "./model";

// Columns are named one by one: `*` would also send each bookmark's 1024-number embedding.
const SPACE_COLUMNS = "id,name,slug,icon,color,is_default,sort_order,last_used_at";
const FOLDER_COLUMNS = "id,space_id,parent_folder_id,name,icon,color,sort_order";
const BOOKMARK_COLUMNS = "id,space_id,folder_id,url,title,favicon_url,open_count,is_archived,created_at";

/**
 * What a visitor without a session sees. The client carries no session, so it calls the Data API
 * as `anon`, and row level security returns the demo rows and nothing else.
 */
export async function loadDemoDeck(): Promise<Deck> {
  const backend = createClientFromEnv();
  const [spaces, folders, bookmarks] = await Promise.all([
    backend.from("spaces").select(SPACE_COLUMNS),
    backend.from("folders").select(FOLDER_COLUMNS),
    backend.from("bookmarks").select(BOOKMARK_COLUMNS),
  ]);
  for (const [table, answer] of Object.entries({ spaces, folders, bookmarks })) {
    // An error here must not render as an empty deck: that would look like a working page.
    if (answer.error) throw new Error(`Could not read ${table}.`, { cause: answer.error });
  }
  return {
    spaces: spaces.data as Space[],
    folders: folders.data as Folder[],
    bookmarks: bookmarks.data as Bookmark[],
  };
}

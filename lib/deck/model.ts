export type Space = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  color: string;
  is_default: boolean;
  sort_order: number;
  last_used_at: string | null;
};

export type Folder = {
  id: string;
  space_id: string;
  parent_folder_id: string | null;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
};

export type Bookmark = {
  id: string;
  space_id: string;
  folder_id: string | null;
  url: string;
  title: string;
  favicon_url: string | null;
  open_count: number;
  is_archived: boolean;
  created_at: string;
};

export type Deck = { spaces: Space[]; folders: Folder[]; bookmarks: Bookmark[] };

export type Contents = { folders: Folder[]; bookmarks: Bookmark[] };

export const GENERAL_SHORTCUT_LIMIT = 20;

export function orderSpaces(spaces: Space[]): Space[] {
  return [...spaces].sort(
    (a, b) =>
      Number(b.is_default) - Number(a.is_default) ||
      lastUsed(b) - lastUsed(a) ||
      a.sort_order - b.sort_order ||
      a.name.localeCompare(b.name),
  );
}

function lastUsed(space: Space): number {
  return space.last_used_at ? Date.parse(space.last_used_at) : 0;
}

/** What the grid shows for one place: the root of a Space (`folderId` null) or one of its folders. */
export function contentsOf(deck: Deck, spaceId: string, folderId: string | null): Contents {
  const folders = deck.folders
    .filter((folder) => folder.space_id === spaceId && folder.parent_folder_id === folderId)
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
  const bookmarks = deck.bookmarks.filter(
    (bookmark) => bookmark.space_id === spaceId && bookmark.folder_id === folderId && !bookmark.is_archived,
  );
  const space = deck.spaces.find((candidate) => candidate.id === spaceId);
  if (space?.is_default && folderId === null) {
    // The General Space is the start page's shortcut grid: the links opened most, up to the limit.
    return { folders, bookmarks: byMostOpened(bookmarks).slice(0, GENERAL_SHORTCUT_LIMIT) };
  }
  return { folders, bookmarks: bookmarks.sort((a, b) => a.created_at.localeCompare(b.created_at)) };
}

function byMostOpened(bookmarks: Bookmark[]): Bookmark[] {
  return [...bookmarks].sort((a, b) => b.open_count - a.open_count || a.created_at.localeCompare(b.created_at));
}

/** The number a folder shows: what is directly inside it, subfolders and links alike. */
export function itemCount(deck: Deck, folderId: string): number {
  const subfolders = deck.folders.filter((folder) => folder.parent_folder_id === folderId).length;
  const links = deck.bookmarks.filter((bookmark) => bookmark.folder_id === folderId && !bookmark.is_archived).length;
  return subfolders + links;
}

/** The breadcrumb: the folders from the top of the Space down to the open one. */
export function pathTo(deck: Deck, folderId: string | null): Folder[] {
  const path: Folder[] = [];
  const byId = new Map(deck.folders.map((folder) => [folder.id, folder]));
  // Stops at a folder already seen, so a cycle in the data cannot hang the page.
  for (let id = folderId; id !== null && path.every((folder) => folder.id !== id); ) {
    const folder = byId.get(id);
    if (!folder) break;
    path.unshift(folder);
    id = folder.parent_folder_id;
  }
  return path;
}

/** Where a link is, in names: its Space, then the folders down to its own. */
export function placeOf(deck: Deck, spaceId: string, folderId: string | null): string[] {
  const space = deck.spaces.find((candidate) => candidate.id === spaceId);
  if (!space) return [];
  return [space.name, ...pathTo(deck, folderId).map((folder) => folder.name)];
}

/** The letter shown in place of a site's icon: the initial of its domain. */
export function monogram(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.charAt(0).toUpperCase() || "?";
  } catch {
    return "?";
  }
}

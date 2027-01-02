/** One link in the list of results, as `public.search_bookmarks` answers. */
export type LinkResult = {
  id: string;
  space_id: string;
  folder_id: string | null;
  url: string;
  title: string;
  favicon_url: string | null;
  user_note: string | null;
  ai_summary: string | null;
  tags: string[];
};

/** Below this the search does not run: one letter finds a third of the links. */
export const QUERY_MIN_LENGTH = 2;
export const QUERY_MAX_LENGTH = 200;
/** What the floating list holds without scrolling on a laptop screen. */
export const RESULT_LIMIT = 8;

/** Where the "Web" mode sends the words typed (PRD 4.2), or null when there are none. */
export function webSearchUrl(input: string): string | null {
  const words = input.trim();
  return words === "" ? null : `https://www.google.com/search?q=${encodeURIComponent(words)}`;
}

/** The words "My Links" searches for, or null while there is too little to search. */
export function linksQuery(input: string): string | null {
  const words = input.trim().replace(/\s+/g, " ").slice(0, QUERY_MAX_LENGTH);
  return words.length < QUERY_MIN_LENGTH ? null : words;
}

/** The site a link goes to, as a result shows it. */
export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Whether opening the address from code is safe. A saved link is whatever text was saved as its
 * address, and `javascript:` would run in the page instead of leaving it.
 */
export function isWebAddress(url: string): boolean {
  return /^https?:\/\//i.test(url);
}

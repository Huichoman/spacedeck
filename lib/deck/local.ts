import type { Deck, Space } from "./model";

/** What a visitor without a session has made. It lives in their browser, as a layer over the demo. */
export type LocalChanges = { spaces: Space[] };

export const NO_CHANGES: LocalChanges = { spaces: [] };

/** Whether there is anything a reset of the demo would remove. */
export function hasChanges(changes: LocalChanges): boolean {
  return changes.spaces.length > 0;
}

export const SPACE_NAME_LIMIT = 40;

export type SpaceDraft = { name: string; icon: string; color: string };

export type NewSpace = { ok: true; space: Space } | { ok: false; problem: "name-missing" | "name-too-long" };

export type IdSource = Pick<Crypto, "getRandomValues"> & { randomUUID?: () => string };

/**
 * An id for something made in the browser. `randomUUID` exists only on pages served over HTTPS or
 * from localhost; over plain HTTP, as from a phone on the local network, the random bytes still do.
 */
export function newId(source: IdSource = crypto): string {
  if (source.randomUUID) return source.randomUUID();
  const bytes = source.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** The Space a draft becomes, next to the ones the visitor already sees. */
export function newSpace(draft: SpaceDraft, existing: Space[], id: string, now: Date): NewSpace {
  const name = draft.name.trim();
  if (name === "") return { ok: false, problem: "name-missing" };
  if ([...name].length > SPACE_NAME_LIMIT) return { ok: false, problem: "name-too-long" };
  return {
    ok: true,
    space: {
      id,
      name,
      slug: freeSlug(name, existing),
      icon: draft.icon,
      color: draft.color,
      is_default: false,
      sort_order: Math.max(-1, ...existing.map((space) => space.sort_order)) + 1,
      // Used just now: the carousel orders by last use, so the new Space shows right after General.
      last_used_at: now.toISOString(),
    },
  };
}

function freeSlug(name: string, existing: Space[]): string {
  const base =
    name
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "space";
  const taken = new Set(existing.map((space) => space.slug));
  if (!taken.has(base)) return base;
  for (let number = 2; ; number += 1) {
    if (!taken.has(`${base}-${number}`)) return `${base}-${number}`;
  }
}

/** The deck a visitor sees: the demo's records with their own changes on top. */
export function withLocal(deck: Deck, changes: LocalChanges): Deck {
  return { ...deck, spaces: [...deck.spaces, ...changes.spaces] };
}

export function serializeChanges(changes: LocalChanges): string {
  return JSON.stringify(changes);
}

/**
 * Reads back what `serializeChanges` wrote, or null when the text is not that. The text comes from
 * the browser, where anything can have edited it, so every field is checked and nothing else is kept.
 */
export function parseChanges(text: string): LocalChanges | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isRecord(value) || !Array.isArray(value.spaces)) return null;
  const spaces = value.spaces.map(toSpace);
  return spaces.every((space) => space !== null) ? { spaces } : null;
}

function toSpace(value: unknown): Space | null {
  if (!isRecord(value)) return null;
  const { id, name, slug, icon, color, sort_order, last_used_at } = value;
  if (![id, name, slug, icon, color].every((field) => typeof field === "string")) return null;
  // Finite: JSON reads 1e999 as Infinity and writes Infinity back as null, which would not read again.
  if (typeof sort_order !== "number" || !Number.isFinite(sort_order)) return null;
  if (typeof last_used_at !== "string" && last_used_at !== null) return null;
  return {
    id: id as string,
    name: name as string,
    slug: slug as string,
    icon: icon as string,
    color: color as string,
    // A visitor's Space is never the General one: there is one, and it is the demo's.
    is_default: false,
    sort_order,
    last_used_at,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

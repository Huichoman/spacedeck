"use client";

import { ChevronRight, CornerLeftUp } from "lucide-react";
import { useState } from "react";
import { contentsOf, itemCount, monogram, type Bookmark, type Deck, type Folder, type Space } from "@/lib/deck/model";
import { colorFor, toColor } from "@/lib/deck/palette";
import { DeckIcon } from "./icon";

export function DeckGrid({
  deck,
  space,
  path,
  onOpenFolder,
}: {
  deck: Deck;
  space: Space;
  path: Folder[];
  onOpenFolder: (folderId: string | null) => void;
}) {
  const open = path.at(-1) ?? null;
  const { folders, bookmarks } = contentsOf(deck, space.id, open?.id ?? null);
  const empty = folders.length === 0 && bookmarks.length === 0;

  return (
    <section aria-label={open ? open.name : space.name} className="-mt-2">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <Breadcrumb space={space} path={path} onOpenFolder={onOpenFolder} />
        {open && (
          <button
            type="button"
            onClick={() => onOpenFolder(open.parent_folder_id)}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1.5 text-[13px] font-medium backdrop-blur-xl outline-offset-2 hover:bg-white focus-visible:outline-2 focus-visible:outline-ink"
          >
            <CornerLeftUp aria-hidden className="size-3.5" />
            Up one level
          </button>
        )}
      </div>

      {folders.length > 0 && (
        <ul className="mt-5 grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
          {folders.map((folder) => (
            <li key={folder.id}>
              <FolderTile folder={folder} count={itemCount(deck, folder.id)} onOpen={() => onOpenFolder(folder.id)} />
            </li>
          ))}
        </ul>
      )}

      {bookmarks.length > 0 && (
        <ul className="-mx-4 mt-8 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-x-2 gap-y-6">
          {bookmarks.map((bookmark) => (
            <li key={bookmark.id}>
              <LinkTile bookmark={bookmark} />
            </li>
          ))}
        </ul>
      )}

      {empty && (
        <p className="mt-10 px-1.5 text-[15px] text-ink-soft">
          {open ? "This folder is empty." : "This Space has no links yet."}
        </p>
      )}
    </section>
  );
}

function Breadcrumb({
  space,
  path,
  onOpenFolder,
}: {
  space: Space;
  path: Folder[];
  onOpenFolder: (folderId: string | null) => void;
}) {
  const crumb = "rounded-md px-1.5 py-0.5 outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink";
  return (
    <nav aria-label="Folder path" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-0.5 text-[15px]">
        <li>
          {path.length === 0 ? (
            <h1 className="px-1.5 text-[22px] font-semibold tracking-tight">{space.name}</h1>
          ) : (
            <button type="button" onClick={() => onOpenFolder(null)} className={`${crumb} text-ink-soft hover:text-ink`}>
              {space.name}
            </button>
          )}
        </li>
        {path.map((folder, index) => {
          const last = index === path.length - 1;
          return (
            <li key={folder.id} className="flex items-center gap-0.5">
              <ChevronRight aria-hidden className="size-3.5 text-ink-soft" />
              {last ? (
                <h1 aria-current="page" className="px-1.5 font-semibold tracking-tight">
                  {folder.name}
                </h1>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder.id)}
                  className={`${crumb} text-ink-soft hover:text-ink`}
                >
                  {folder.name}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function FolderTile({ folder, count, onOpen }: { folder: Folder; count: number; onOpen: () => void }) {
  return (
    <button
      type="button"
      data-color={toColor(folder.color)}
      onClick={onOpen}
      className="group flex w-full items-center gap-3 rounded-2xl bg-tint p-3 text-left outline-offset-2 transition-colors duration-200 hover:bg-fill focus-visible:outline-2 focus-visible:outline-on-fill"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-fill text-on-fill transition-colors duration-200 group-hover:bg-white/70">
        <DeckIcon name={folder.icon} className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-medium tracking-tight">{folder.name}</span>
        <span className="block text-[13px] text-on-fill">{count === 1 ? "1 item" : `${count} items`}</span>
      </span>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-on-fill" />
    </button>
  );
}

function LinkTile({ bookmark }: { bookmark: Bookmark }) {
  return (
    <a
      href={bookmark.url}
      className="group flex flex-col items-center gap-2 rounded-2xl px-1 py-2 text-center outline-offset-2 focus-visible:outline-2 focus-visible:outline-ink"
    >
      <LinkIcon bookmark={bookmark} />
      <span className="line-clamp-2 text-[13px] leading-tight">{bookmark.title}</span>
    </a>
  );
}

function LinkIcon({ bookmark }: { bookmark: Bookmark }) {
  // A site's icon can fail to load at any time; the monogram is what is left then.
  const [failed, setFailed] = useState(false);
  const frame =
    "grid size-14 place-items-center overflow-hidden rounded-[1.1rem] shadow-[0_1px_2px_rgb(28_28_30/0.08)] transition-transform duration-200 group-hover:-translate-y-0.5 motion-reduce:transition-none";

  if (bookmark.favicon_url && !failed) {
    return (
      <span className={`${frame} bg-white`}>
        {/* The icon's host is whatever site the user saved, so next/image's fixed host list does not fit. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bookmark.favicon_url} alt="" className="size-8" onError={() => setFailed(true)} />
      </span>
    );
  }
  return (
    <span data-color={colorFor(bookmark.url)} aria-hidden className={`${frame} bg-fill text-[22px] font-semibold text-on-fill`}>
      {monogram(bookmark.url)}
    </span>
  );
}

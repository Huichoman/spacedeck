"use client";

import { useMemo, useState } from "react";
import { hasChanges, withLocal } from "@/lib/deck/local";
import { orderSpaces, pathTo, type Deck } from "@/lib/deck/model";
import { toColor } from "@/lib/deck/palette";
import { DeckGrid } from "./deck-grid";
import { DemoNotice } from "./demo-notice";
import { SearchBox } from "@/components/search/search-box";
import { NewSpaceDialog } from "./new-space-dialog";
import { SpacesCarousel } from "./spaces-carousel";
import { useLocalChanges } from "./use-local-changes";

/** The start page of a visitor without a session: the demo's records under their own changes. */
export function DeckView({ deck: demo }: { deck: Deck }) {
  const { changes, addSpace, reset } = useLocalChanges();
  const deck = useMemo(() => withLocal(demo, changes), [demo, changes]);
  const spaces = useMemo(() => orderSpaces(deck.spaces), [deck.spaces]);
  const [spaceId, setSpaceId] = useState(spaces[0]?.id ?? null);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const changed = hasChanges(changes);

  const open = (id: string) => {
    setSpaceId(id);
    setFolderId(null);
  };

  // A Space that is gone, after a reset here or in another tab, leaves the first one open.
  const space = spaces.find((candidate) => candidate.id === spaceId) ?? spaces[0];
  if (!space) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
        <h1 className="text-[22px] font-semibold tracking-tight">No Spaces yet</h1>
        <p className="mt-2 text-[15px] text-ink-soft">A Space groups the links of one project or part of your life.</p>
      </main>
    );
  }

  return (
    <div data-color={toColor(space.color)} className="deck-room min-h-screen overflow-x-clip">
      <div className="mx-auto max-w-5xl px-5 pb-24 pt-8 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <span className="text-[15px] font-semibold tracking-tight">SpaceDeck</span>
          {/* The key starts the notice over when the changes go, here or in another tab: a question left
              open about changes that no longer exist must not come back with the next ones. */}
          <DemoNotice key={String(changed)} changed={changed} onReset={reset} />
        </header>

        <SearchBox deck={deck} />

        <SpacesCarousel spaces={spaces} activeId={space.id} onSelect={open} onCreate={() => setCreating(true)} />

        <DeckGrid deck={deck} space={space} path={pathTo(deck, folderId)} onOpenFolder={setFolderId} />
      </div>

      {creating && (
        <NewSpaceDialog
          spaces={spaces}
          onCreate={(created) => {
            addSpace(created);
            open(created.id);
          }}
          onClose={() => setCreating(false)}
        />
      )}
    </div>
  );
}

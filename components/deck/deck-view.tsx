"use client";

import { useMemo, useState } from "react";
import { orderSpaces, pathTo, type Deck } from "@/lib/deck/model";
import { toColor } from "@/lib/deck/palette";
import { DeckGrid } from "./deck-grid";
import { SpacesCarousel } from "./spaces-carousel";

export function DeckView({ deck }: { deck: Deck }) {
  const spaces = useMemo(() => orderSpaces(deck.spaces), [deck.spaces]);
  const [spaceId, setSpaceId] = useState(spaces[0]?.id ?? null);
  const [folderId, setFolderId] = useState<string | null>(null);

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
        <header className="flex items-center">
          <span className="text-[15px] font-semibold tracking-tight">SpaceDeck</span>
        </header>

        <SpacesCarousel
          spaces={spaces}
          activeId={space.id}
          onSelect={(id) => {
            setSpaceId(id);
            setFolderId(null);
          }}
        />

        <DeckGrid deck={deck} space={space} path={pathTo(deck, folderId)} onOpenFolder={setFolderId} />
      </div>
    </div>
  );
}

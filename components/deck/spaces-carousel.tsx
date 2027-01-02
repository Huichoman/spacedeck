"use client";

import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Space } from "@/lib/deck/model";
import { toColor } from "@/lib/deck/palette";
import { DeckIcon } from "./icon";

export function SpacesCarousel({
  spaces,
  activeId,
  onSelect,
  onCreate,
}: {
  spaces: Space[];
  activeId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ before: false, after: false });

  const measure = useCallback(() => {
    const element = rail.current;
    if (!element) return;
    setRoom({
      before: element.scrollLeft > 4,
      after: element.scrollLeft + element.clientWidth < element.scrollWidth - 4,
    });
  }, []);

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure, spaces.length]);

  const scroll = (direction: 1 | -1) => {
    const element = rail.current;
    if (!element) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.8, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <nav aria-label="Spaces" className="mt-6 flex items-center gap-2">
      <div
        ref={rail}
        onScroll={measure}
        data-more={room.after ? "" : undefined}
        className="deck-rail -ml-5 flex min-w-0 flex-1 snap-x scroll-pl-5 gap-3 overflow-x-auto pb-10 pl-5 pr-2 pt-4 sm:-ml-6 sm:scroll-pl-6 sm:pl-6"
      >
        {spaces.map((space) => {
          const active = space.id === activeId;
          return (
            <button
              key={space.id}
              type="button"
              data-color={toColor(space.color)}
              aria-current={active ? "true" : undefined}
              onClick={() => onSelect(space.id)}
              className={[
                "group flex min-w-44 shrink-0 snap-start items-center gap-3 rounded-2xl border p-3 pr-5 text-left",
                "outline-offset-2 transition-[background-color,box-shadow,border-color] duration-200",
                "focus-visible:outline-2 focus-visible:outline-on-fill",
                active
                  ? "border-white bg-white shadow-lift"
                  : "border-hairline bg-surface backdrop-blur-xl hover:bg-white",
              ].join(" ")}
            >
              <span className="grid size-11 place-items-center rounded-xl bg-fill text-on-fill">
                <DeckIcon name={space.icon} className="size-5" />
              </span>
              <span className="text-[15px] font-medium tracking-tight">{space.name}</span>
            </button>
          );
        })}
      </div>
      <div className="-mt-6 flex shrink-0 items-center gap-1 sm:pl-2">
        {(room.before || room.after) && (
          <div className="hidden gap-1 sm:flex">
            <RailButton label="Earlier Spaces" disabled={!room.before} onClick={() => scroll(-1)}>
              <ChevronLeft aria-hidden className="size-4" />
            </RailButton>
            <RailButton label="More Spaces" disabled={!room.after} onClick={() => scroll(1)}>
              <ChevronRight aria-hidden className="size-4" />
            </RailButton>
          </div>
        )}
        <button
          type="button"
          aria-label="New Space"
          onClick={onCreate}
          className="flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-full border border-hairline bg-surface text-[13px] font-medium backdrop-blur-xl outline-offset-2 hover:bg-white focus-visible:outline-2 focus-visible:outline-ink sm:px-3.5"
        >
          <Plus aria-hidden className="size-4" />
          <span aria-hidden className="hidden sm:inline">
            New Space
          </span>
        </button>
      </div>
    </nav>
  );
}

function RailButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full border border-hairline bg-surface text-ink backdrop-blur-xl outline-offset-2 hover:bg-white focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-35 disabled:hover:bg-surface"
    >
      {children}
    </button>
  );
}

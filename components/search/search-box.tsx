"use client";

import { Search, StickyNote } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { monogram, placeOf, type Deck } from "@/lib/deck/model";
import { colorFor } from "@/lib/deck/palette";
import { hostOf, isWebAddress, linksQuery, webSearchUrl, type LinkResult } from "@/lib/search/model";

type Mode = "web" | "links";

const MODES: { mode: Mode; label: string; placeholder: string }[] = [
  { mode: "web", label: "Web", placeholder: "Search the web" },
  { mode: "links", label: "My Links (AI)", placeholder: "Search your links" },
];

/** What the search answered, with the words it answered for: a later answer can arrive first. */
type Answer = { query: string; results: LinkResult[] } | { query: string; failed: true };

// Long enough that a word typed at a normal pace is one request, short enough to feel immediate.
const TYPING_PAUSE_MS = 180;

function visit(url: string, newTab: boolean) {
  if (newTab) window.open(url, "_blank", "noopener");
  else window.location.assign(url);
}

export function SearchBox({ deck }: { deck: Deck }) {
  const [mode, setMode] = useState<Mode>("web");
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<{ query: string; index: number } | null>(null);
  // Counts the tries after a failure: searching the same words again needs something that changed.
  const [attempt, setAttempt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const asked = mode === "links" ? linksQuery(text) : null;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (asked === null) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(asked)}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`The search answered ${response.status}.`);
        const body = (await response.json()) as { results: LinkResult[] };
        if (!controller.signal.aborted) setAnswer({ query: asked, results: body.results });
      } catch (cause) {
        // Aborted means newer words are already being searched: that answer is the one to show.
        if (controller.signal.aborted) return;
        console.error("Link search failed.", cause);
        setAnswer({ query: asked, failed: true });
      }
    }, TYPING_PAUSE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [asked, attempt]);

  const current = answer !== null && answer.query === asked ? answer : null;
  // While the answer for the latest words is on its way, the previous list stays instead of blinking.
  const shown = current ?? answer;
  const results = shown !== null && "results" in shown ? shown.results : [];
  const index =
    picked !== null && picked.query === shown?.query ? Math.max(0, Math.min(picked.index, results.length - 1)) : 0;
  const listed = open && asked !== null;
  const optionId = (position: number) => `${listId}-${position}`;

  useEffect(() => {
    if (listed) document.getElementById(`${listId}-${index}`)?.scrollIntoView({ block: "nearest" });
  }, [listed, listId, index]);

  const go = (newTab: boolean) => {
    if (mode === "web") {
      const url = webSearchUrl(text);
      if (url) visit(url, newTab);
      return;
    }
    if (asked === null) return;
    if (!open) return setOpen(true);
    // Only the answer for the words now in the box is acted on. The list of earlier words may
    // still be on screen, and its first link is not what these words found.
    if (current === null) return;
    if ("failed" in current) {
      setAnswer(null);
      setAttempt((tries) => tries + 1);
      return;
    }
    const url = current.results[index]?.url;
    if (url && isWebAddress(url)) visit(url, newTab);
  };

  const move = (step: 1 | -1) => {
    if (shown === null || results.length === 0) return;
    setOpen(true);
    setPicked({ query: shown.query, index: (index + step + results.length) % results.length });
  };

  const placeholder = MODES.find((option) => option.mode === mode)!.placeholder;

  return (
    <div
      className="relative z-10 mx-auto mt-8 max-w-2xl"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          go(false);
        }}
        className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[1.35rem] border border-hairline bg-surface p-1.5 pl-4 outline-offset-2 outline-on-fill backdrop-blur-xl transition-[background-color,box-shadow] duration-200 focus-within:bg-white focus-within:shadow-lift has-[input[type=text]:focus-visible]:outline-2"
      >
        <Search aria-hidden className="size-[1.1rem] shrink-0 text-ink-soft" />
        <input
          ref={input}
          type="text"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
            // Nothing left to search: the old list must not come back with the next words.
            if (linksQuery(event.target.value) === null) setAnswer(null);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              go(event.metaKey || event.ctrlKey);
            } else if (event.key === "ArrowDown" && mode === "links") {
              event.preventDefault();
              move(1);
            } else if (event.key === "ArrowUp" && mode === "links") {
              event.preventDefault();
              move(-1);
            } else if (event.key === "Escape" && listed) {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint={mode === "web" ? "search" : "go"}
          {...(mode === "links"
            ? {
                role: "combobox",
                "aria-autocomplete": "list" as const,
                "aria-expanded": listed,
                "aria-controls": listId,
                "aria-activedescendant": listed && results.length > 0 ? optionId(index) : undefined,
              }
            : {})}
          className="h-10 min-w-0 flex-1 basis-40 bg-transparent text-[16px] tracking-tight outline-none placeholder:text-ink-soft"
        />
        <fieldset className="ml-auto flex shrink-0 rounded-full bg-ink/5 p-0.5">
          <legend className="sr-only">Search in</legend>
          {MODES.map((option) => (
            <label key={option.mode} className="cursor-pointer">
              <input
                type="radio"
                name="search-mode"
                value={option.mode}
                checked={mode === option.mode}
                onChange={() => {
                  setMode(option.mode);
                  setOpen(true);
                  input.current?.focus();
                }}
                className="peer sr-only"
              />
              <span className="block rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-soft outline-offset-2 outline-ink peer-checked:bg-white peer-checked:text-ink peer-checked:shadow-[0_1px_2px_rgb(28_28_30/0.12)] peer-focus-visible:outline-2">
                {option.label}
              </span>
            </label>
          ))}
        </fieldset>
      </form>

      <p role="status" className="sr-only">
        {!listed || current === null
          ? ""
          : "failed" in current
            ? "Search is not available right now."
            : current.results.length === 1
              ? "1 link found"
              : `${current.results.length} links found`}
      </p>

      {listed && (
        <div className="absolute inset-x-0 top-full mt-2 max-h-[min(32rem,70vh)] overflow-y-auto overscroll-contain rounded-[1.35rem] [scrollbar-width:thin] border border-white/70 bg-white/90 p-1.5 shadow-lift backdrop-blur-2xl">
          <ul id={listId} role="listbox" aria-label="Links found" className={current === null ? "opacity-60" : undefined}>
            {results.map((result, position) => (
              <li key={result.id} role="presentation">
                <ResultRow
                  id={optionId(position)}
                  result={result}
                  place={placeOf(deck, result.space_id, result.folder_id)}
                  selected={position === index}
                  onPoint={() => shown && setPicked({ query: shown.query, index: position })}
                />
              </li>
            ))}
          </ul>
          {results.length === 0 && (
            <p className="px-3 py-3 text-[14px] text-ink-soft">
              {current === null
                ? "Searching…"
                : "failed" in current
                  ? "Search is not available right now. Press Enter to try again."
                  : `No links match “${current.query}”.`}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ResultRow({
  id,
  result,
  place,
  selected,
  onPoint,
}: {
  id: string;
  result: LinkResult;
  place: string[];
  selected: boolean;
  onPoint: () => void;
}) {
  return (
    <a
      id={id}
      role="option"
      aria-selected={selected}
      href={result.url}
      // The pointer and the arrow keys move the same highlight, so Enter opens what looks chosen.
      onMouseMove={selected ? undefined : onPoint}
      className="flex gap-3 rounded-2xl px-3 py-2.5 outline-offset-[-2px] outline-ink focus-visible:outline-2 aria-selected:bg-ink/5"
    >
      <span
        data-color={colorFor(result.url)}
        aria-hidden
        className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-[0.7rem] bg-fill text-[15px] font-semibold text-on-fill"
      >
        {monogram(result.url)}
      </span>
      <span className="min-w-0 flex-1">
        {/* Side by side where there is room; on a phone the place goes under the title, so neither is cut short. */}
        <span className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
          <span className="truncate text-[15px] font-medium tracking-tight">{result.title}</span>
          {place.length > 0 && (
            <span className="truncate text-[12px] text-ink-soft sm:max-w-[55%] sm:shrink-0">{place.join(" › ")}</span>
          )}
        </span>
        <span className="block truncate text-[13px] text-ink-soft">{hostOf(result.url)}</span>
        {result.user_note && (
          <span className="mt-1 flex items-start gap-1.5 text-[13px]">
            <StickyNote aria-hidden className="mt-[0.15rem] size-3.5 shrink-0 text-ink-soft" />
            <span>{result.user_note}</span>
          </span>
        )}
        {result.ai_summary && <span className="mt-0.5 line-clamp-2 text-[13px] text-ink-soft">{result.ai_summary}</span>}
      </span>
    </a>
  );
}

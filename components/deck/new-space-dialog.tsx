"use client";

import { useEffect, useId, useRef, useState } from "react";
import { SPACE_NAME_LIMIT, newSpace } from "@/lib/deck/local";
import type { Space } from "@/lib/deck/model";
import { COLORS, type Color } from "@/lib/deck/palette";
import { DeckIcon } from "./icon";
import { ICON_NAMES } from "./icons";

const PROBLEMS = {
  "name-missing": "Give the Space a name.",
  "name-too-long": `Use ${SPACE_NAME_LIMIT} characters or fewer.`,
  "not-saved": "This browser did not let SpaceDeck save the Space. Allow site data for this page, then try again.",
};

/** "book-open" reads as "Book open" to a screen reader. */
function spoken(name: string): string {
  const words = name.replaceAll("-", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Rendered only while it is open, so each opening starts from an empty form.
 * `onCreate` throws when the browser refuses to keep the Space; the form stays open and says so.
 */
export function NewSpaceDialog({
  spaces,
  onCreate,
  onClose,
}: {
  spaces: Space[];
  onCreate: (space: Space) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const problemId = useId();
  const [name, setName] = useState("");
  // Starts on a color no Space has yet, so a new one is easy to tell apart in the carousel.
  const [color, setColor] = useState<Color>(
    () => COLORS.find((option) => spaces.every((space) => space.color !== option)) ?? COLORS[0],
  );
  const [icon, setIcon] = useState("star");
  const [problem, setProblem] = useState<keyof typeof PROBLEMS | null>(null);

  useEffect(() => {
    // As a modal, the browser keeps focus inside, closes it on Esc and returns focus on close.
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  const submit = (event: React.SyntheticEvent) => {
    event.preventDefault();
    const result = newSpace({ name, icon, color }, spaces, crypto.randomUUID(), new Date());
    if (!result.ok) {
      setProblem(result.problem);
      nameInput.current?.focus();
      return;
    }
    try {
      onCreate(result.space);
    } catch (cause) {
      console.error("Could not save the new Space.", cause);
      setProblem("not-saved");
      return;
    }
    dialog.current?.close();
  };

  return (
    <dialog
      ref={dialog}
      data-color={color}
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-3xl border border-white/70 bg-white/90 p-6 text-ink shadow-lift backdrop-blur-2xl backdrop:bg-ink/25"
    >
      <form onSubmit={submit} noValidate>
        <h2 id={titleId} className="text-[17px] font-semibold tracking-tight">
          New Space
        </h2>

        {/* The field is the card itself: what is typed and picked shows as it will in the carousel. */}
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-tint p-3 outline-offset-2 outline-on-fill transition-colors duration-200 focus-within:outline-2">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-fill text-on-fill transition-colors duration-200">
            <DeckIcon name={icon} className="size-5" />
          </span>
          <input
            ref={nameInput}
            autoFocus
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setProblem(null);
            }}
            maxLength={SPACE_NAME_LIMIT}
            placeholder="Name"
            aria-label="Name"
            aria-invalid={problem !== null && problem !== "not-saved"}
            aria-describedby={problem ? problemId : undefined}
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent text-[15px] font-medium tracking-tight outline-none placeholder:font-normal placeholder:text-ink-soft"
          />
        </div>
        {problem && (
          <p id={problemId} role="alert" className="mt-2 px-1 text-[13px] text-[#b3261e]">
            {PROBLEMS[problem]}
          </p>
        )}

        <fieldset className="mt-5">
          <legend className="px-1 text-[13px] font-medium text-ink-soft">Color</legend>
          <div className="mt-2 flex flex-wrap gap-2 px-1 sm:gap-2.5">
            {COLORS.map((option) => (
              <label key={option} data-color={option} className="cursor-pointer">
                <input
                  type="radio"
                  name="color"
                  value={option}
                  checked={color === option}
                  onChange={() => setColor(option)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="block size-7 rounded-full bg-fill sm:size-8 ring-on-fill ring-offset-2 ring-offset-white peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink"
                />
                <span className="sr-only">{spoken(option)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="px-1 text-[13px] font-medium text-ink-soft">Icon</legend>
          <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1">
            {ICON_NAMES.map((option) => (
              <label key={option} className="cursor-pointer">
                <input
                  type="radio"
                  name="icon"
                  value={option}
                  checked={icon === option}
                  onChange={() => setIcon(option)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden
                  className="grid aspect-square place-items-center rounded-xl text-ink-soft hover:bg-ink/5 peer-checked:bg-fill peer-checked:text-on-fill peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"
                >
                  <DeckIcon name={option} className="size-[1.15rem]" />
                </span>
                <span className="sr-only">{spoken(option)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="rounded-full px-4 py-2 text-[14px] font-medium outline-offset-2 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-ink"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-full bg-ink px-4 py-2 text-[14px] font-medium text-white outline-offset-2 hover:bg-ink/85 focus-visible:outline-2 focus-visible:outline-ink"
          >
            Create Space
          </button>
        </div>
      </form>
    </dialog>
  );
}

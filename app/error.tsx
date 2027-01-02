"use client";

import { useEffect } from "react";

export default function PageError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-[22px] font-semibold tracking-tight">SpaceDeck could not load your Spaces</h1>
      <p className="text-[15px] leading-relaxed text-ink-soft">
        The page did not get an answer from its database. Nothing was lost. Try again in a moment.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-full bg-ink px-5 py-2 text-[15px] font-medium text-white outline-offset-4 focus-visible:outline-2 focus-visible:outline-ink"
      >
        Try again
      </button>
    </main>
  );
}

"use client";

import { useState } from "react";

const action =
  "rounded-md font-medium text-ink underline-offset-2 outline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-ink";

export function DemoNotice({ changed, onReset }: { changed: boolean; onReset: () => void }) {
  const [step, setStep] = useState<"idle" | "asking" | "failed">("idle");

  const reset = () => {
    try {
      onReset();
      setStep("idle");
    } catch (cause) {
      console.error("Could not reset the demo.", cause);
      setStep("failed");
    }
  };

  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-hairline bg-surface px-3.5 py-1.5 text-[13px] text-ink-soft backdrop-blur-xl">
      {step === "asking" && changed ? (
        <>
          <span>Remove the changes you made?</span>
          <button type="button" onClick={reset} className={action}>
            Reset demo
          </button>
          <button type="button" autoFocus onClick={() => setStep("idle")} className={action}>
            Keep them
          </button>
        </>
      ) : (
        <>
          <span>Demo mode — changes stay in your browser</span>
          {changed && (
            <button type="button" onClick={() => setStep("asking")} className={action}>
              Reset demo
            </button>
          )}
        </>
      )}
      {step === "failed" && <span role="alert">This browser did not let SpaceDeck reset the demo.</span>}
    </p>
  );
}

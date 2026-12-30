"use client";

import { useState } from "react";

type Props = { text: string; label: string; copiedLabel?: string; className?: string };

export function CopyButton({ text, label, copiedLabel = "Copied", className }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    const next = await navigator.clipboard.writeText(text).then(
      () => "copied" as const,
      () => "failed" as const,
    );
    setState(next);
    setTimeout(() => setState("idle"), 2000);
  };

  return (
    <button type="button" className={className} onClick={copy} aria-live="polite">
      {state === "idle" ? label : state === "copied" ? copiedLabel : "Copy failed"}
    </button>
  );
}

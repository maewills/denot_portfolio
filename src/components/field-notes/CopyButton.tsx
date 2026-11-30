"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A button that puts some text on the clipboard exactly as it is (a code
 * block). It says "Copied" for a moment, or says the clipboard refused, in
 * which case the text is still on the page to select.
 * Ported from REPO THEM (github.com/guttermoon/repo-them-cms, components/ui/copy.tsx).
 */
export function CopyButton({ text, label, copied, failed }: { text: string; label: string; copied: string; failed: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  };

  return (
    <button type="button" onClick={copy} aria-live="polite" className="fn-copy">
      {state === "copied" ? copied : state === "failed" ? failed : label}
    </button>
  );
}

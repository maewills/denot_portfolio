/**
 * The copy button on a code block (src/components/field-notes/blocks/CopyButton.tsx):
 * the text goes on the clipboard exactly, the button says so for a moment,
 * or says the clipboard refused, then goes back to its label.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CopyButton } from "./CopyButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TEXT = "const a = 1;\n  indented();\n";
let root: Root | null = null;
const writeText = vi.fn<(text: string) => Promise<void>>();

function render() {
  const host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  act(() => root!.render(<CopyButton text={TEXT} label="Copy" copied="Copied" failed="Select and copy" />));
  return host.querySelector("button")!;
}
const press = (button: HTMLButtonElement) => act(async () => button.click());

beforeEach(() => {
  vi.useFakeTimers();
  writeText.mockReset();
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
  vi.useRealTimers();
});

describe("CopyButton", () => {
  it("is a plain button with its label, announced politely when it changes", () => {
    const button = render();
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("aria-live")).toBe("polite");
    expect(button.textContent).toBe("Copy");
  });

  it("copies the text exactly, says Copied, and goes back to its label after 2.5 seconds", async () => {
    writeText.mockResolvedValue(undefined);
    const button = render();
    await press(button);
    expect(writeText).toHaveBeenCalledWith(TEXT);
    expect(button.textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(2499));
    expect(button.textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(1));
    expect(button.textContent).toBe("Copy");
  });

  it("says the clipboard refused when it does", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    const button = render();
    await press(button);
    expect(button.textContent).toBe("Select and copy");
    act(() => vi.advanceTimersByTime(2500));
    expect(button.textContent).toBe("Copy");
  });

  it("says the clipboard refused when the browser has none", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    const button = render();
    await press(button);
    expect(button.textContent).toBe("Select and copy");
  });

  it("starts its moment afresh on a second press", async () => {
    writeText.mockResolvedValue(undefined);
    const button = render();
    await press(button);
    act(() => vi.advanceTimersByTime(2000));
    await press(button);
    act(() => vi.advanceTimersByTime(2000));
    expect(button.textContent).toBe("Copied");
    act(() => vi.advanceTimersByTime(500));
    expect(button.textContent).toBe("Copy");
  });

  it("leaves no timer behind when it goes", async () => {
    writeText.mockResolvedValue(undefined);
    const button = render();
    await press(button);
    expect(vi.getTimerCount()).toBe(1);
    act(() => root!.unmount());
    root = null;
    expect(vi.getTimerCount()).toBe(0);
  });
});

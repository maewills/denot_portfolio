/**
 * The page a failing page lands on (error.tsx): the words the layout handed
 * down, a button that tries again, and the failure said in the log.
 */
import type { ReactNode } from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a> }));

import { ErrorWords } from "@/components/providers/ErrorWords";
import { DEFAULT_COPY } from "@/lib/copy/site-copy";
import { resolveCopy } from "@/lib/copy/slots";
import { ERROR_SLOTS } from "@/lib/copy/surfaces";
import PageError from "./error";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let logged: ReturnType<typeof vi.spyOn>;

function render(error: Error & { digest?: string }, reset = vi.fn(), copy: Record<string, string> = {}) {
  const container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  act(() =>
    root!.render(
      <ErrorWords words={resolveCopy(copy, ERROR_SLOTS)}>
        <PageError error={error} reset={reset} />
      </ErrorWords>,
    ),
  );
  return { container, reset };
}

beforeEach(() => {
  logged = vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  if (root) act(() => root!.unmount());
  root = undefined;
  document.body.innerHTML = "";
});

describe("the error page", () => {
  it("says what happened in the site's words, with a way back", () => {
    const { container } = render(new Error("boom"));
    expect(container.querySelector("h1")?.textContent).toBe(DEFAULT_COPY["error.title"]);
    expect(container.textContent).toContain(DEFAULT_COPY["error.body"]);
    expect(container.textContent).toContain(DEFAULT_COPY["error.footnote"]);
    expect(container.querySelector("a")?.textContent).toContain(DEFAULT_COPY["legal.back"]);
  });

  it("speaks in Notion's words when the layout hands them down", () => {
    const { container } = render(new Error("boom"), vi.fn(), { "error.title": "Her own title", "error.retry": "Once more" });
    expect(container.querySelector("h1")?.textContent).toBe("Her own title");
    expect(container.querySelector("button")?.textContent).toBe("Once more");
  });

  it("tries the page again when its button is pressed", () => {
    const { container, reset } = render(new Error("boom"));
    expect(reset).not.toHaveBeenCalled();
    act(() => container.querySelector("button")!.click());
    expect(reset).toHaveBeenCalledTimes(1);
  });

  it("logs the failure's digest when Next gives one, else its message", () => {
    render(Object.assign(new Error("secret detail"), { digest: "abc123" }));
    expect(logged).toHaveBeenCalledWith("[page] could not be drawn:", "abc123");
    act(() => root!.unmount());
    root = undefined;
    logged.mockClear();
    render(new Error("plain message"));
    expect(logged).toHaveBeenCalledWith("[page] could not be drawn:", "plain message");
  });
});

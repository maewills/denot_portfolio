/**
 * The button that reopens the cookie banner: a click asks for the banner,
 * and it looks like a link unless its caller says otherwise.
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OPEN_CONSENT_EVENT } from "@/lib/analytics";
import { CookieSettingsButton } from "./CookieSettingsButton";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("CookieSettingsButton", () => {
  it("asks for the cookie banner again when clicked", () => {
    const opened = vi.fn();
    window.addEventListener(OPEN_CONSENT_EVENT, opened);
    act(() => root.render(<CookieSettingsButton>Cookie settings</CookieSettingsButton>));
    const button = host.querySelector("button")!;
    expect(opened).not.toHaveBeenCalled();
    act(() => button.click());
    expect(opened).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_CONSENT_EVENT, opened);
  });

  it("is a plain button, not a submit, carrying its words and class", () => {
    const html = renderToStaticMarkup(<CookieSettingsButton className="footer-x">Change cookies</CookieSettingsButton>);
    const button = new DOMParser().parseFromString(html, "text/html").querySelector("button")!;
    expect(button.getAttribute("type")).toBe("button");
    expect(button.className).toBe("footer-x");
    expect(button.textContent).toBe("Change cookies");
  });

  it("is drawn as an underlined link in the ink round it, and the caller's style wins", () => {
    act(() => root.render(<CookieSettingsButton>a</CookieSettingsButton>));
    const plain = host.querySelector("button")!.style;
    expect(plain.textDecoration).toBe("underline");
    expect(plain.color).toBe("inherit");
    expect(plain.cursor).toBe("pointer");
    act(() => root.render(<CookieSettingsButton style={{ textDecoration: "none", color: "red" }}>a</CookieSettingsButton>));
    const styled = host.querySelector("button")!.style;
    expect(styled.textDecoration).toBe("none");
    expect(styled.color).toBe("red");
    expect(styled.cursor).toBe("pointer");
  });
});

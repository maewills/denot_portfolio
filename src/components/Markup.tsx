/**
 * The one place the site writes markup into the page unescaped
 * (src/lib/html/markup.ts): `html` must be `Markup`, which a plain string
 * from Notion or a visitor cannot be. Lint keeps `dangerouslySetInnerHTML`
 * out of every other file.
 */
import { createElement, type ComponentProps } from "react";

import type { Markup as Made } from "@/lib/html/markup";

type Tag = "div" | "span" | "script" | "style";

export function Markup<T extends Tag>({ as, html, ...props }: { as: T; html: Made } & Omit<ComponentProps<T>, "children" | "dangerouslySetInnerHTML">) {
  return createElement(as, { ...props, dangerouslySetInnerHTML: { __html: html } });
}

"use client";

import type { CSSProperties, ReactNode } from "react";
import { openConsentSettings } from "@/lib/analytics";

/** Reopens the cookie banner so visitors can change or withdraw consent. */
export function CookieSettingsButton({
  children = "Cookie settings",
  style,
  className,
}: {
  children?: ReactNode;
  style?: CSSProperties;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={openConsentSettings}
      className={className}
      style={{
        background: "none",
        border: 0,
        padding: 0,
        font: "inherit",
        color: "inherit",
        textDecoration: "underline",
        cursor: "pointer",
        ...style,
      }}
    >
      {children}
    </button>
  );
}

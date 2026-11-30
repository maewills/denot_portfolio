"use client";

/** Opens the browser's print dialog, where "Save as PDF" gives the CV as a file. */
export function PrintButton({ children }: { children: React.ReactNode }) {
  return (
    <button type="button" className="btn btn-secondary pg-print-hide" onClick={() => window.print()}>
      {children}
    </button>
  );
}

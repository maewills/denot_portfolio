export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      className="py-10 px-6 lg:px-12"
      style={{ borderTop: "1px solid var(--color-rule)" }}
    >
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <p
          className="text-xs"
          style={{
            color: "var(--color-mist)",
            fontFamily: "var(--font-sans)",
          }}
        >
          © {year} Elias Vann. Made with intention.
        </p>

        {/* Tarot-style tiny sigil */}
        <div
          className="flex items-center gap-3 text-xs"
          style={{ color: "var(--color-mist)", fontFamily: "var(--font-sans)" }}
        >
          <div
            className="w-10 h-px"
            style={{ backgroundColor: "var(--color-rule)" }}
          />
          <span
            className="font-display italic text-base"
            style={{ fontFamily: "var(--font-display)", letterSpacing: "0.06em" }}
          >
            EV
          </span>
          <div
            className="w-10 h-px"
            style={{ backgroundColor: "var(--color-rule)" }}
          />
        </div>

        <p
          className="text-xs"
          style={{
            color: "var(--color-mist)",
            fontFamily: "var(--font-sans)",
          }}
        >
          Built with Next.js · Portland, OR
        </p>
      </div>
    </footer>
  );
}

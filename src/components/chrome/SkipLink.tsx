/** The id of every page's main landmark: where the skip link goes. */
export const MAIN_ID = "main";

/**
 * The first thing Tab reaches on every page: a way past the nav to the page
 * itself (WCAG 2.4.1). Unseen until it has the keyboard's focus
 * (globals.css, `.skip-link`). It is a plain link to the main landmark, so
 * the browser moves the place Tab goes on from there as well as the page.
 */
export function SkipLink({ label }: { label: string }) {
  return (
    <a href={`#${MAIN_ID}`} className="skip-link">
      {label}
    </a>
  );
}

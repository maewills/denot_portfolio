/**
 * Words that may run to more than one paragraph, a blank line between each:
 * a Work row's body in Notion can give a part of a work's story several
 * (src/lib/pages/work-words.ts, bodyCopy). One paragraph is one <p>.
 */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph, i) => (
          <p key={i} className={className}>
            {paragraph}
          </p>
        ))}
    </>
  );
}

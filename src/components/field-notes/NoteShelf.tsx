import type { T } from "@/lib/copy/words";
import type { FieldNote } from "@/lib/notion/posts";
import { FieldNoteCard } from "./FieldNoteCard";

/**
 * Notes as the index and the tag pages show them: the first (a featured note
 * when there is one) large, the rest in a grid. `empty` is said when there
 * are none.
 */
export function NoteShelf({ notes, empty, featureFirst = true, t }: { notes: FieldNote[]; empty: string; featureFirst?: boolean; t: T }) {
  if (!notes.length) {
    return (
      <div className="fn-empty" data-fn-reveal="">
        <span className="fn-empty-mark" aria-hidden="true">
          ✦
        </span>
        <p>{empty}</p>
      </div>
    );
  }
  // without a featured first note, the first of the grid is the one the page opens on
  const [first, ...rest] = featureFirst ? notes : [undefined, ...notes];
  return (
    <div className="fn-shelf">
      {first ? <FieldNoteCard note={first} feature lead t={t} /> : null}
      {rest.length ? (
        <div className="fn-grid">
          {rest.map((note, i) => (note ? <FieldNoteCard key={note.id} note={note} lead={!first && i === 0} t={t} /> : null))}
        </div>
      ) : null}
    </div>
  );
}

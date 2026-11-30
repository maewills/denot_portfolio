import Link from "next/link";

import { tagClass } from "@/lib/field-notes/notion-colors";
import { tagUrl, type FiledTag } from "@/lib/field-notes/select";

/** The tags notes are filed under, each a link to its notes. */
export function TagRow({ tags, current, label = "Tags" }: { tags: FiledTag[]; current?: string; label?: string }) {
  if (!tags.length) return null;
  return (
    <nav aria-label={label} className="fn-tag-row">
      <ul>
        {tags.map((t) => (
          <li key={t.slug}>
            <Link href={tagUrl(t.slug)} className={`fn-tag fn-tag-link ${tagClass(t.color)}`} aria-current={t.slug === current ? "page" : undefined}>
              {t.name}
              <span className="fn-tag-count" aria-label={`${t.count} ${t.count === 1 ? "note" : "notes"}`}>
                {t.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

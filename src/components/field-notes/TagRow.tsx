import Link from "next/link";

import { tagClass } from "@/lib/field-notes/notion-colors";
import { tagUrl, type FiledTag } from "@/lib/field-notes/select";
import { fillIn } from "@/lib/copy/reader";
import { type T } from "@/lib/copy/words";

/** The tags notes are filed under, each a link to its notes. */
export function TagRow({ tags, current, t }: { tags: FiledTag[]; current?: string; t: T }) {
  if (!tags.length) return null;
  return (
    <nav aria-label={t("field-notes.tags.label")} className="fn-tag-row">
      <ul>
        {tags.map((tag) => (
          <li key={tag.slug}>
            <Link href={tagUrl(tag.slug)} className={`fn-tag fn-tag-link ${tagClass(tag.color)}`} aria-current={tag.slug === current ? "page" : undefined}>
              {tag.name}
              <span className="fn-tag-count" aria-label={fillIn(t(tag.count === 1 ? "field-notes.tags.count.one" : "field-notes.tags.count.other"), { count: tag.count })}>
                {tag.count}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

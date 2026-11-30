import { PERSON, PRIMARY_PROFILES } from "@/lib/site/person";

/**
 * "Follow @maewills": the three places Megan posts, as buttons. The links are
 * marked rel="me" (they are hers, and say so to search engines), and
 * data-social names the network for the social_clicked event
 * (src/lib/analytics).
 */
export function FollowBlock({ heading = `Follow ${PERSON.handle}` }: { heading?: string }) {
  return (
    <aside className="pg-follow" aria-label={heading} data-fn-reveal="">
      <p className="pg-follow-heading">{heading}</p>
      <ul>
        {PRIMARY_PROFILES.map((profile) => (
          <li key={profile.id}>
            <a href={profile.href} rel="me noopener" target="_blank" data-social={profile.id}>
              <span className="pg-follow-name">{profile.label}</span>
              <span className="pg-follow-handle">{profile.handle}</span>
              <span className="pg-follow-note">{profile.note}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}

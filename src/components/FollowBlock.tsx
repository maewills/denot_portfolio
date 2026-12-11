import { SocialIcon } from "@/components/SocialIcon";
import { getSiteContent } from "@/lib/content/store";
import { profilesWithWords } from "@/lib/copy/profile";
import { wordsFor } from "@/lib/copy/slots";
import { fillIn } from "@/lib/copy/reader";
import { FOLLOW_SLOTS } from "@/lib/copy/surfaces";
import { PERSON } from "@/lib/site/person";

/**
 * "Follow @maewills", under a field note: the three profiles marked `primary`
 * (GitHub, LinkedIn and Threads), as buttons, each with its mark. (The About
 * page gives the same three in its own box, beside her address.) The links are
 * marked rel="me" (they are hers, and say so to search engines), and
 * data-social names the network for the social_clicked event
 * (src/lib/analytics). Its words are Site Copy slots like any other.
 */
export async function FollowBlock() {
  const t = wordsFor((await getSiteContent()).copy, FOLLOW_SLOTS);
  const heading = fillIn(t("follow.heading"), { handle: PERSON.handle });
  return (
    <aside className="pg-follow" aria-label={heading} data-enter="">
      <p className="pg-follow-heading">{heading}</p>
      <ul>
        {profilesWithWords(t)
          .filter((profile) => profile.primary)
          .map((profile) => (
            <li key={profile.id}>
              <a href={profile.href} rel="me noopener" target="_blank" data-social={profile.id}>
                <span className="pg-follow-name">{profile.label}</span>
                <span className="pg-follow-handle">
                  <SocialIcon name={profile.id} className="pg-follow-icon" />
                  {profile.handle}
                </span>
                <span className="pg-follow-note">{profile.note}</span>
              </a>
            </li>
          ))}
      </ul>
    </aside>
  );
}

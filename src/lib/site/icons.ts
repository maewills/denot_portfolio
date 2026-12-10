/**
 * The names of the marks the site can draw (src/components/SocialIcon.tsx
 * holds their outlines), so the site's facts can name a mark without
 * importing a component.
 */
export const ICON_NAMES = ["linkedin", "threads", "bluesky", "github", "githubsponsors", "kofi", "youtube", "bandcamp", "etsy", "mail"] as const;

export type IconName = (typeof ICON_NAMES)[number];

/** Whether there is a mark for this id. */
export const hasIcon = (name: string): name is IconName => (ICON_NAMES as readonly string[]).includes(name);

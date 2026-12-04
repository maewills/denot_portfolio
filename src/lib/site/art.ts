/**
 * The Art page (src/app/art): what stands behind "artist".
 *
 * The drawings are the site's own, made by Megan with AI image tools and
 * credited that way. The dance, World Zombie Day and fiction sections have
 * no real pictures yet, so each shows a drawn plate (ArtPlates.tsx): a
 * decoration, never a stand-in "photo" of something that happened.
 *
 * Every word is the fallback for a Site Copy slot (`art.*`,
 * src/lib/copy/pages.ts): a ticked row in Notion replaces it.
 *
 * To add a real picture, upload it in Notion, to the Desktop Image (and, cut
 * for a phone, the Mobile Image) of the chapter's row (Kind = Art, its Slug
 * the chapter's id: `drawings`, `dance`, `world-zombie-day`, `fiction`), with
 * its words in the row's Text (src/lib/site/art-pictures.ts). In Image-making
 * Notion's pictures take the drawings' place; in another chapter the plate
 * gives way. Or,
 * in the code: put the file in public/art/ and add it to the section's
 * `pictures` with alt text and a caption.
 *
 * Under the title, her art elsewhere: her YouTube and her Etsy shop
 * (ELSEWHERE), a button each.
 */
import type { IconName } from "@/components/SocialIcon";

export interface Picture {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

/** What a picture set in Notion shows, when its row gives it no words:
 *  `{chapter}`, the chapter's title, and `{n}`, its place in the chapter. */
export const ART_PICTURE_ALT = "{chapter}: picture {n}";

export const DRAWINGS_CREDIT =
  "Art direction and image-making by Megan Aileen Williams, made with AI image tools.";

/** The site's drawings, as a gallery. */
export const DRAWINGS: Picture[] = [
  { src: "/cat 1.png", alt: "A black cat with yellow eyes, drawn in ink and coloured pencil", caption: "The black cat", width: 864, height: 1184 },
  { src: "/witch 3.png", alt: "A witch in a pointed hat, drawn in a vintage storybook style", caption: "The witch, Starboard’s keeper", width: 864, height: 1184 },
  { src: "/skellington1.png", alt: "A friendly skeleton, drawn in a vintage storybook style", caption: "The skeleton, for The Dead Good Club", width: 864, height: 1184 },
  { src: "/doggo 3.png", alt: "A dog, drawn in a vintage storybook style", caption: "The dog", width: 864, height: 1184 },
  { src: "/alien1.png", alt: "A small alien, drawn in a vintage storybook style", caption: "The visitor", width: 864, height: 1184 },
  { src: "/mummy.png", alt: "A mummy, drawn in a vintage storybook style", caption: "The mummy", width: 864, height: 1184 },
  { src: "/pumpkin 1.png", alt: "A carved pumpkin, drawn in a vintage storybook style", caption: "The pumpkin", width: 864, height: 1184 },
  { src: "/ghost 1.png", alt: "A ghost, drawn in a vintage storybook style", caption: "The ghost", width: 1184, height: 864 },
  { src: "/denot background var.png", alt: "An autumn river with a stone bridge and orange trees, in coloured pencil", caption: "The autumn river, the site’s backdrop", width: 1536, height: 1024 },
];

export interface ArtSection {
  id: string;
  title: string;
  /** Which drawn plate to show while there are no pictures: see ArtPlates.tsx. */
  plate: "stage" | "route" | "chart";
  body: string[];
  pictures: Picture[];
}

export const SECTIONS: ArtSection[] = [
  {
    id: "dance",
    title: "Dance",
    plate: "stage",
    body: [
      "Megan trained as a dancer and holds a BFA in Dance from Cornish College of the Arts in Seattle.",
      "She worked as a ballet dancer, a dance teacher, and Assistant Director of a modern dance company: holding the shape of a performance through rehearsal, feedback and precision.",
      "It is where her design work comes from. She still thinks of an experience as something people move through.",
    ],
    pictures: [],
  },
  {
    id: "world-zombie-day",
    title: "World Zombie Day: London",
    plate: "route",
    body: [
      "World Zombie Day: London is the city’s annual charity zombie walk: a ritual at the scale of a city, which people can step into together.",
      "Megan designed its public website, which carries registration, access information and a confidential meeting point, and raises funds for The Dead Good Club.",
    ],
    pictures: [],
  },
  {
    id: "fiction",
    title: "Fiction",
    plate: "chart",
    body: [
      "Megan is writing a work of historical nautical fiction, bridging research, storytelling and maritime culture into long-form narrative.",
      "The same maritime lore is a compass for Starboard’s identity.",
    ],
    pictures: [],
  },
];

/**
 * Her art elsewhere, in the order the Art page shows it under its title: her
 * YouTube and her Etsy shop. Each is a button with its mark (SocialIcon.tsx,
 * under its id), its words the Site Copy slot `art.link.<id>`, and a click
 * on it is counted as social_clicked with its id as `network`.
 *
 * The address is the one here until the slot's Site Copy row has one in its
 * Link: then that, if it is https on the place's own site (`hosts`, or a
 * subdomain of one, as an Etsy shop's own address is), so a slip in Notion
 * never sends anyone somewhere else.
 */
export const ELSEWHERE = [
  { id: "youtube", url: "https://youtu.be/UqOwXgdIz-o", hosts: ["youtube.com", "youtu.be"] },
  { id: "etsy", url: "https://ilfuoco.etsy.com/", hosts: ["etsy.com"] },
] as const satisfies readonly { id: IconName; url: string; hosts: readonly string[] }[];
export type Elsewhere = (typeof ELSEWHERE)[number]["id"];

/** Where a place's button goes: its Site Copy row's Link when that is https
 *  on the place's own site, otherwise the address in ELSEWHERE. YouTube's
 *  share tag (`si`, which ties a click to whoever shared it) is left off. */
export function elsewhereUrl(id: Elsewhere, links: Record<string, string> | undefined): string {
  const place = ELSEWHERE.find((item) => item.id === id)!;
  const own = (host: string) => place.hosts.some((home) => host === home || host.endsWith(`.${home}`));
  try {
    const url = new URL((links?.[`art.link.${id}`] ?? "").trim());
    if (url.protocol === "https:" && own(url.hostname)) {
      if (id === "youtube") url.searchParams.delete("si");
      return url.toString();
    }
  } catch {
    // no Link, or not an address
  }
  return place.url;
}

/**
 * The Art page (src/app/art): what stands behind "artist".
 *
 * The drawings are the site's own, made by Megan with AI image tools and
 * credited that way. The dance, World Zombie Day and fiction sections have
 * no real pictures yet, so each shows a drawn plate (ArtPlate.tsx): a
 * decoration, never a stand-in "photo" of something that happened.
 *
 * Three chapters are her art elsewhere, each with a button to it under its
 * words (`place`, ELSEWHERE): her YouTube channel, whose frame holds one of
 * its films (`video`, played from YouTube only when pressed:
 * src/components/art/ArtVideo.tsx); Birdie Jung, her music on Bandcamp,
 * each of whose tracks hangs in a frame of its own (`tracks`, played from
 * Bandcamp only when pressed: src/components/art/ArtTrack.tsx); and her Etsy
 * shop.
 *
 * Every word is the fallback for a Site Copy slot (`art.*`,
 * src/lib/copy/art.ts): a ticked row in Notion replaces it.
 *
 * To add a real picture, upload it in Notion, to the Desktop Image (and, cut
 * for a phone, the Mobile Image) of the chapter's row (Kind = Art, its Slug
 * the chapter's id: `drawings`, `dance`, `world-zombie-day`, `fiction`,
 * `youtube`, `music`, `etsy`), with its words in the row's Text
 * (src/lib/content/art-pictures.ts). In Image-making Notion's pictures take the
 * drawings' place; in another chapter the film, the tracks or the plate give
 * way. Or,
 * in the code: put the file in public/art/ and add it to the section's
 * `pictures` with alt text and a caption.
 *
 * The row also holds the rest of the chapter: its Title, its Description
 * and its page are the chapter's title and paragraphs, its Link where the
 * button goes and its Text's `Link:` line what the button says, and a film
 * on its page the film in the frame, its caption under it, each over the
 * code's here (src/lib/pages/art-words.ts). In a chapter with tracks, a line
 * of its page that is a link to a track on Bandcamp hangs that track, its
 * words the caption (src/lib/pages/art-body.ts).
 *
 * To add a chapter, add an Art row with a new Slug (or none: its Title
 * makes one) and tick Published: it follows the chapters here, in its
 * Order, with its words, its pictures and a button to its Link
 * (src/lib/pages/new-rows.ts). Until it has a picture it shows an easel.
 *
 * To take a chapter off the page, untick Published on its Art row; tick it
 * to put the chapter back (`chaptersOn`). The chapters after it close up and
 * renumber; each keeps its own frame.
 */
import { parseUrl } from "@/lib/site-url";
import type { IconName } from "./icons";
import { videoFor } from "@/lib/media/embeds";
import { bandcampArtistHome, bandcampTrackFor } from "@/lib/media/bandcamp";

export type Picture = {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
};

/** What a picture set in Notion shows, when its row gives it no words:
 *  `{chapter}`, the chapter's title, and `{n}`, its place in the chapter. */
export const ART_PICTURE_ALT = "{chapter}: picture {n}";

export const DRAWINGS_CREDIT =
  "Art direction and image-making by Megan Aileen Williams, made with AI image tools.";

/** The site's drawings, as a gallery. */
export const DRAWINGS: Picture[] = [
  { src: "/drawings/cat.png", alt: "A black cat with yellow eyes, drawn in ink and coloured pencil", caption: "The black cat", width: 864, height: 1184 },
  { src: "/drawings/witch.png", alt: "A witch in a pointed hat, drawn in a vintage storybook style", caption: "The witch, Starboard’s keeper", width: 864, height: 1184 },
  { src: "/drawings/skeleton.png", alt: "A friendly skeleton, drawn in a vintage storybook style", caption: "The skeleton, for The Dead Good Club", width: 864, height: 1184 },
  { src: "/drawings/dog.png", alt: "A dog, drawn in a vintage storybook style", caption: "The dog", width: 864, height: 1184 },
  { src: "/drawings/alien.png", alt: "A small alien, drawn in a vintage storybook style", caption: "The visitor", width: 864, height: 1184 },
  { src: "/drawings/mummy.png", alt: "A mummy, drawn in a vintage storybook style", caption: "The mummy", width: 864, height: 1184 },
  { src: "/drawings/pumpkin-1.png", alt: "A carved pumpkin, drawn in a vintage storybook style", caption: "The pumpkin", width: 864, height: 1184 },
  { src: "/drawings/ghost.png", alt: "A ghost, drawn in a vintage storybook style", caption: "The ghost", width: 1184, height: 864 },
  { src: "/drawings/autumn-river.png", alt: "An autumn river with a stone bridge and orange trees, in coloured pencil", caption: "The autumn river, the site’s backdrop", width: 1536, height: 1024 },
];

/** A film that plays in a chapter's frame. */
export type ArtVideo = {
  /** Its address on YouTube. */
  url: string;
  /** Its caption, the film's name: the Site Copy slot `art.section.<id>.video`. */
  caption: string;
  /** The film's own still, kept on this site, so the visitor's browser
   *  contacts YouTube only once play is pressed. */
  poster: { src: string; width: number; height: number };
};

/** A track that plays in a frame of its own in a chapter, from Bandcamp. */
export type ArtTrack = {
  /** Its address on Bandcamp: `https://<artist>.bandcamp.com/track/<name>`. */
  url: string;
  /** Its caption, its name: the Site Copy slot `art.section.<id>.track.<n>`. */
  caption: string;
};

export type ArtSection = {
  id: string;
  title: string;
  /** Which drawn plate to show while there are no pictures: see ArtPlate.tsx. */
  plate: "stage" | "route" | "chart" | "screen" | "record" | "shop" | "easel";
  body: string[];
  pictures: Picture[];
  /** Where the chapter's art is, off this site: a button under its words (ELSEWHERE). */
  place?: Elsewhere;
  /** A film in the chapter's frame, in place of its plate (chapterVideo). */
  video?: ArtVideo;
  /** Tracks, each in a frame of its own, in place of its plate (chapterTracks). */
  tracks?: ArtTrack[];
  /** Made from an Art row in Notion whose Slug the code does not have
   *  (src/lib/pages/new-rows.ts): its words are the row's own, not slots. */
  fromNotion?: true;
  /** A row-made chapter's button: its row's Link, the place whose site
   *  that is, when it is one of ELSEWHERE's, and its words, when the row's
   *  Text has a `Link:` line. */
  visit?: { url: string; place?: Elsewhere; label?: string };
};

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
  {
    // her YouTube channel; its words are the channel's own, from its About
    id: "youtube",
    title: "Midori Note",
    plate: "screen",
    body: [
      "There is a meadow at the edge of sleep: a green-tinged jazz club lost in the forest, serving magic mushroom tea.",
      "Midori Note // Dreamwave LoFi is Megan’s YouTube channel: a sanctuary of trippy 80s fantasy animation, inspired by The Secret of NIMH and The Last Unicorn.",
      "Each film is a quiet space for a mind that needs to rest: lo-fi, vaporwave and ambient sound, binaural beats and healing frequencies, and gentle rain, under drifting fantasy visuals.",
    ],
    pictures: [],
    place: "youtube",
    video: {
      url: "https://www.youtube.com/watch?v=UqOwXgdIz-o",
      caption: "Serendipity Stream",
      poster: { src: "/art/serendipity-stream.jpg", width: 1280, height: 720 },
    },
  },
  {
    // her music, as Birdie Jung, on Bandcamp: its words are her Art row's
    // (Slug `music`), and so are its tracks, a link to each on its page
    id: "music",
    title: "Birdie Jung",
    plate: "record",
    body: ["Sound baths for no one and vaporwave meditations."],
    pictures: [],
    place: "bandcamp",
    tracks: [
      { url: "https://jungrdryas.bandcamp.com/track/1015-con-science", caption: "1015 Con Science" },
      { url: "https://jungrdryas.bandcamp.com/track/tonights-a-drum", caption: "Tonight’s a drum" },
    ],
  },
  {
    id: "etsy",
    title: "The Etsy shop",
    plate: "shop",
    body: ["Some of Megan’s art can be taken home, from her shop on Etsy."],
    pictures: [],
    place: "etsy",
  },
];

/**
 * Her art elsewhere: her YouTube channel, Birdie Jung, her music on
 * Bandcamp, and her Etsy shop, each a chapter's `place`. Its button carries
 * its mark (SocialIcon.tsx, under its id), its words the Site Copy slot
 * `art.link.<id>`, and a click on it is counted as social_clicked with its
 * id as `network`.
 *
 * The address is the one here until Notion gives one: the Link of the
 * chapter's own Art row, else the Link of the slot's Site Copy row
 * (src/lib/pages/art-words.ts, artLinks, lays the first over the second).
 * Either counts only if it is https on the place's own site (`hosts`, or a
 * subdomain of one, as an Etsy shop's own address is, and every Bandcamp
 * artist's), so a slip in Notion never sends anyone somewhere else.
 */
export const ELSEWHERE = [
  { id: "youtube", url: "https://www.youtube.com/@hiraesu.cafe.dreamwave", hosts: ["youtube.com", "youtu.be"] },
  { id: "bandcamp", url: "https://jungrdryas.bandcamp.com", hosts: ["bandcamp.com"] },
  { id: "etsy", url: "https://www.etsy.com/shop/ilfuoco", hosts: ["etsy.com"] },
] as const satisfies readonly { id: IconName; url: string; hosts: readonly string[] }[];
export type Elsewhere = (typeof ELSEWHERE)[number]["id"];

/** Whether a host is a place's own site, or a subdomain of it. */
const onSite = (place: (typeof ELSEWHERE)[number], host: string): boolean => place.hosts.some((home) => host === home || host.endsWith(`.${home}`));

/** An address typed in Notion for a place, ready for its button: when it is
 *  https on the place's own site, with YouTube's share tag (`si`, which ties
 *  a click to whoever shared it) left off, and a Bandcamp artist's track or
 *  album taken to their home page (her tracks hang in frames of their own,
 *  `chapterTracks`); undefined for anything else. */
export function placeUrl(id: Elsewhere, raw: string | undefined): string | undefined {
  const place = ELSEWHERE.find((item) => item.id === id)!;
  const url = parseUrl((raw ?? "").trim());
  if (url?.protocol !== "https:" || !onSite(place, url.hostname)) return undefined;
  if (id === "youtube") url.searchParams.delete("si");
  if (id === "bandcamp") return bandcampArtistHome(url.toString()) ?? url.toString();
  return url.toString();
}

/** Where a place's button goes: its Link from Notion (`links`, the Art
 *  row's laid over the Site Copy row's) when `placeUrl` takes it, otherwise
 *  the address in ELSEWHERE. */
export function elsewhereUrl(id: Elsewhere, links: Record<string, string> | undefined): string {
  return placeUrl(id, links?.[`art.link.${id}`]) ?? ELSEWHERE.find((item) => item.id === id)!.url;
}

/** A film ready for its frame: where it plays from, and its still if this
 *  site keeps one. */
export type FramedVideo = {
  provider: "YouTube" | "Vimeo";
  embedUrl: string;
  watchUrl: string;
  caption: string;
  poster?: ArtVideo["poster"];
};

/**
 * The film in a chapter's frame: the one Notion gives (`links`, at
 * `art.section.<id>.video`: a film on the chapter's Art row's page, laid
 * over the Link of that slot's Site Copy row, src/lib/pages/art-words.ts)
 * when it is a YouTube or Vimeo film's address, otherwise the code's. The
 * code's still goes with the code's film only: a film set in Notion plays
 * from a plain card, as a Field Note's does, since fetching its still would
 * contact YouTube before anyone pressed play.
 */
export function chapterVideo(section: Pick<ArtSection, "id" | "video">, links: Record<string, string> | undefined): FramedVideo | undefined {
  if (!section.video) return undefined;
  const own = videoFor(section.video.url);
  const chosen = videoFor(links?.[`art.section.${section.id}.video`]?.trim()) ?? own;
  if (!chosen) return undefined;
  const same = own !== undefined && chosen.provider === own.provider && chosen.id === own.id;
  return {
    provider: chosen.provider,
    embedUrl: chosen.embedUrl,
    watchUrl: chosen.watchUrl,
    caption: section.video.caption,
    ...(same ? { poster: section.video.poster } : {}),
  };
}

/** A track ready to be looked up on Bandcamp (src/lib/content/bandcamp-tracks.ts): its address, and its caption ("" to take its name from Bandcamp). */
export type ChapterTrack = { url: string; caption: string };

/**
 * The tracks in a chapter's frames, in order. For each place in its list
 * (the code's, and on as long as Notion gives the next one's words:
 * src/lib/copy/art.ts), the track in the Link of its Site Copy slot
 * `art.section.<id>.track.<n>` when that is a Bandcamp track's address,
 * otherwise the code's at that place. Past them, the list goes on as long as
 * the next slot's Link names a track, its words left to Bandcamp. An Art
 * row's page fills those Links with its own tracks, and blanks the rest
 * (src/lib/pages/art-words.ts).
 *
 * A place drops out when it has no track (a Link blanked, or no code's
 * track past the code's last), or when its words are blank and its Link
 * names no track, as a list's item left blank does. A Link that is anything
 * else (an album, another site) is ignored, as the film's is.
 */
export function chapterTracks(section: Pick<ArtSection, "id" | "tracks">, links: Record<string, string> | undefined): ChapterTrack[] {
  // only a chapter with tracks hangs any (Birdie Jung's)
  if (!section.tracks) return [];
  const list = section.tracks;
  const linkOf = (n: number) => links?.[`art.section.${section.id}.track.${n}`]?.trim();
  const out: ChapterTrack[] = [];
  for (let n = 1; n <= list.length || bandcampTrackFor(linkOf(n)); n++) {
    const track = list[n - 1] ?? { url: "", caption: "" };
    const linked = linkOf(n);
    // blanked by an Art row's list, which ends before this place
    if (linked === "") continue;
    const own = bandcampTrackFor(linked)?.url;
    const url = own ?? bandcampTrackFor(track.url)?.url;
    if (url && (own || track.caption)) out.push({ url, caption: track.caption });
  }
  return out;
}

/** Each chapter's place off this site, in the page's order, at its address
 *  (elsewhereUrl): what search engines and llms.txt are told of. */
export function placesOf(sections: readonly Pick<ArtSection, "place" | "visit">[], links: Record<string, string> | undefined): string[] {
  return sections.flatMap((section) => (section.visit ? [section.visit.url] : section.place ? [elsewhereUrl(section.place, links)] : []));
}

/** Which of ELSEWHERE's places an https address is on, if any. */
export function placeOf(address: string): Elsewhere | undefined {
  const url = parseUrl(address.trim());
  if (url?.protocol !== "https:") return undefined;
  return ELSEWHERE.find((place) => onSite(place, url.hostname))?.id;
}

/** Image-making's id: the drawings' chapter, the page's first. */
export const DRAWINGS_CHAPTER = "drawings";

/** Whether a chapter is on the Art page: it is, unless an unticked Art row
 *  in Notion takes it off (`off`: src/lib/notion/rows.ts, artOff). */
export function isChapterOn(id: string, off: readonly string[] | undefined): boolean {
  return !(off ?? []).includes(id);
}

/** The chapters after Image-making that are on the page, in its order, each
 *  with `at`, its place among them all, which keeps its frame wherever the
 *  others are (src/lib/frames/wall.ts). */
export function chaptersOn<T extends Pick<ArtSection, "id">>(sections: readonly T[], off: readonly string[] | undefined): (T & { at: number })[] {
  return sections.flatMap((section, at) => (isChapterOn(section.id, off) ? [{ ...section, at }] : []));
}

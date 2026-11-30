/**
 * The Art page (src/app/art): what stands behind "artist".
 *
 * The drawings are the site's own, made by Megan with AI image tools and
 * credited that way. The dance, World Zombie Day and fiction sections have
 * no real pictures yet, so each shows a drawn plate (ArtPlates.tsx): a
 * decoration, never a stand-in "photo" of something that happened.
 *
 * To add a real picture: put the file in public/art/ and add it to the
 * section's `pictures` with alt text and a caption. The plate then gives way.
 */
import { ART_PATH, breadcrumbJsonLd, PERSON, PERSON_ID, SITE_URL, WEBSITE_ID } from "./person";

export interface Picture {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export const DRAWINGS_CREDIT =
  "Art direction and image-making by Megan Aileen Williams, made with AI image tools.";

/** The site's drawings, as a gallery. */
export const DRAWINGS: readonly Picture[] = [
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
  body: readonly string[];
  pictures: readonly Picture[];
}

export const SECTIONS: readonly ArtSection[] = [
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

export function artJsonLd() {
  const url = `${SITE_URL}${ART_PATH}`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${url}#collection`,
      url,
      name: `Art by ${PERSON.name}`,
      inLanguage: "en",
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": PERSON_ID },
      hasPart: DRAWINGS.map((drawing) => ({
        "@type": "VisualArtwork",
        name: drawing.caption,
        description: drawing.alt,
        image: `${SITE_URL}${encodeURI(drawing.src)}`,
        artform: "Digital illustration",
        artMedium: "AI-assisted image-making",
        creator: { "@id": PERSON_ID },
      })),
    },
    breadcrumbJsonLd([{ name: "Art", path: ART_PATH }]),
  ];
}

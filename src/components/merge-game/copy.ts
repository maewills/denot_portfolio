/**
 * The merge game's words as Site Copy slots. data.ts keeps the game's shape
 * (chains, tiers, regions, thresholds, glyphs, colours), which the engine
 * plays by; every word a player reads comes from a slot, with data.ts's
 * words as the fallback:
 *
 * - `merge.chain.<chain>.title|family`
 * - `merge.chain.<chain>.tier.<n>.name|flavor|object|region|heading|unlock|bullet.<m>`,
 *   with tiers counted from 1, as the game counts them
 * - `merge.region.<n>.name|intro`, counted from 1, bottom row first
 * - `merge.profile.name|location|summary|quote`
 * - `merge.cardType.<type>`, `merge.title`, and the game's own words
 *   (`merge.notice.*`, `merge.nest.*`…), resolved by the server like any slot.
 *
 * A plain module: the registry (src/lib/copy/site-copy.ts) reads the defaults
 * on the server, and the game builds its words in the browser.
 */
import { makeT, type SlotKey, type T, type Words } from "@/lib/copy/words";
import { CHAINS, GAME_TITLE, PROFILE, REGIONS, type CardType, type ChainDef, type ChainId, type RegionDef } from "./data";

type MergeKey = `merge.${string}`;

/** A tier's slot; `index` is its place in data.ts (0 first), the key counts from 1. */
const tierKey = (chain: ChainId, index: number, field: string) => `merge.chain.${chain}.tier.${index + 1}.${field}` as MergeKey;
const regionKey = (index: number, field: string) => `merge.region.${index + 1}.${field}` as MergeKey;

/** Every slot drawn from data.ts, with data.ts's words. */
export function mergeCopyDefaults(): Record<MergeKey, string> {
  const out: Record<MergeKey, string> = { "merge.title": GAME_TITLE };
  for (const chain of CHAINS) {
    out[`merge.chain.${chain.id}.title`] = chain.title;
    out[`merge.chain.${chain.id}.family`] = chain.family;
    chain.tiers.forEach((tier, n) => {
      out[tierKey(chain.id, n, "name")] = tier.name;
      out[tierKey(chain.id, n, "flavor")] = tier.flavor;
      for (const field of ["object", "region", "heading", "unlock"] as const) {
        const value = tier[field];
        if (value) out[tierKey(chain.id, n, field)] = value;
      }
      tier.bullets?.forEach((b, m) => (out[tierKey(chain.id, n, `bullet.${m + 1}`)] = b));
    });
  }
  REGIONS.forEach((r, n) => {
    out[regionKey(n, "name")] = r.name;
    out[regionKey(n, "intro")] = r.intro;
  });
  for (const field of ["name", "location", "summary", "quote"] as const) out[`merge.profile.${field}`] = PROFILE[field];
  for (const type of ["Capability", "Milestone", "Proof", "Identity"] satisfies CardType[]) out[`merge.cardType.${type}`] = type;
  return out;
}

export type MergeText = {
  t: T;
  title: string;
  chains: ChainDef[];
  regions: RegionDef[];
  profile: typeof PROFILE;
  chainById: (id: ChainId) => ChainDef;
  cardType: (type: CardType | undefined) => string;
};

/** The game's data with every word from `words`. */
export function mergeText(words: Words): MergeText {
  const t = makeT(words);
  const w = (key: MergeKey) => t(key as SlotKey);
  const chains = CHAINS.map((chain) => ({
    ...chain,
    title: w(`merge.chain.${chain.id}.title`),
    family: w(`merge.chain.${chain.id}.family`),
    tiers: chain.tiers.map((tier, n) => ({
      ...tier,
      name: w(tierKey(chain.id, n, "name")),
      flavor: w(tierKey(chain.id, n, "flavor")),
      ...(tier.object ? { object: w(tierKey(chain.id, n, "object")) } : {}),
      ...(tier.region ? { region: w(tierKey(chain.id, n, "region")) } : {}),
      ...(tier.heading ? { heading: w(tierKey(chain.id, n, "heading")) } : {}),
      ...(tier.unlock ? { unlock: w(tierKey(chain.id, n, "unlock")) } : {}),
      ...(tier.bullets ? { bullets: tier.bullets.map((_, m) => w(tierKey(chain.id, n, `bullet.${m + 1}`))).filter(Boolean) } : {}),
    })),
  }));
  const regions = REGIONS.map((r, n) => ({ ...r, name: w(regionKey(n, "name")), intro: w(regionKey(n, "intro")) }));
  return {
    t,
    title: w("merge.title"),
    chains,
    regions,
    profile: {
      ...PROFILE,
      name: w("merge.profile.name"),
      location: w("merge.profile.location"),
      summary: w("merge.profile.summary"),
      quote: w("merge.profile.quote"),
    },
    chainById: (id) => chains.find((c) => c.id === id)!,
    cardType: (type) => (type ? w(`merge.cardType.${type}`) : ""),
  };
}


// Merge Me:gan: presentational pieces: board tokens, modal overlays,
// discovery cards, and region banners. Pure rendering, no game state.

import type { ChainId } from "./data";
import { useMergeText } from "./text";
import type { Item } from "./engine";

const ROMAN = ["", "I", "II", "III", "IV"];

export function ItemToken({
  item,
  keyed = false,
}: {
  item: Item;
  keyed?: boolean;
}) {
  const { chainById } = useMergeText();
  const chain = chainById(item.chain);
  const tier = chain.tiers[item.tier];
  return (
    <div
      key={keyed ? item.id : undefined}
      className="mm-item relative flex items-center justify-center rounded-full"
      style={{
        width: "82%",
        height: "82%",
        background: `radial-gradient(circle at 35% 28%, var(--k-fff8e6) 0%, ${chain.color}26 75%)`,
        border: `2px solid ${chain.color}`,
        boxShadow: "0 2px 8px rgb(var(--k-26-15-2) / 0.28)",
        fontSize: "clamp(1.05rem, 4vw, 1.55rem)",
      }}
      title={tier.name}
    >
      <span style={{ filter: "drop-shadow(0 1px 1px rgb(var(--k-26-15-2) / 0.3))" }}>
        {tier.glyph}
      </span>
      {/* Identity pieces get an occasional soft twinkle */}
      {item.tier === chain.tiers.length - 1 && (
        <>
          <span
            className="mm-twinkle"
            style={{ top: "-6%", right: "0%", color: "var(--k-fff8e6)", fontSize: 10 }}
          >
            ✦
          </span>
          <span
            className="mm-twinkle"
            style={{
              bottom: "6%",
              left: "-4%",
              color: "var(--k-fff8e6)",
              fontSize: 8,
              animationDelay: "2.4s",
            }}
          >
            ✦
          </span>
        </>
      )}
      {item.tier > 0 && (
        <span
          className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full"
          style={{
            minWidth: "16px",
            height: "16px",
            padding: "0 3px",
            fontSize: "9px",
            fontWeight: 700,
            background: chain.color,
            color: "var(--k-fff8e6)",
            border: "1px solid var(--k-fff8e6)",
          }}
        >
          {ROMAN[item.tier]}
        </span>
      )}
    </div>
  );
}

export function CardOverlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ background: "rgb(var(--k-21-12-42) / 0.72)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

export function RegionCard({
  index,
  onClose,
}: {
  index: number;
  onClose: () => void;
}) {
  const { regions, t } = useMergeText();
  const region = regions[index];
  return (
    <div
      className="mm-card w-full max-w-md overflow-hidden rounded-xl text-center"
      style={{
        background: "linear-gradient(180deg, var(--k-f7ecd2) 0%, var(--k-efdcb2) 100%)",
        border: "3px double var(--color-ink)",
        boxShadow: "0 20px 60px rgb(var(--k-21-12-42) / 0.5)",
      }}
    >
      <div
        className="px-6 py-3"
        style={{ background: "var(--color-ink)", color: "var(--color-paper)" }}
      >
        <p className="text-xs uppercase" style={{ letterSpacing: "0.22em" }}>
          {`✦ ${t("merge.card.regionHealed")} ✦`}
        </p>
      </div>
      <div className="px-6 py-6">
        <div className="text-5xl">{region.glyph}</div>
        <h3
          className="mt-2"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.9rem",
            lineHeight: 1.1,
          }}
        >
          {region.name}
        </h3>
        <p
          className="mx-auto mt-3 max-w-sm text-sm"
          style={{ color: "var(--color-charcoal)", lineHeight: 1.7 }}
        >
          {region.intro}
        </p>
        <button
          onClick={onClose}
          className="mt-5 rounded-full px-6 py-2 text-sm font-semibold"
          style={{ background: "var(--color-ink)", color: "var(--color-paper)" }}
        >
          {t("merge.card.continue")}
        </button>
      </div>
    </div>
  );
}

export function TierCard({
  entryKey,
  isNew = false,
  onClose,
}: {
  entryKey: string;
  isNew?: boolean;
  onClose: () => void;
}) {
  const { chainById, t, cardType } = useMergeText();
  const [chainId, tierStr] = entryKey.split(":");
  const chain = chainById(chainId as ChainId);
  const tier = chain.tiers[Number(tierStr)];
  if (!tier) return null;

  return (
    <div
      className="mm-card w-full max-w-md overflow-hidden rounded-xl"
      style={{
        background: "linear-gradient(180deg, var(--k-f7ecd2) 0%, var(--k-efdcb2) 100%)",
        border: "3px double var(--color-ink)",
        boxShadow: "0 20px 60px rgb(var(--k-21-12-42) / 0.5)",
      }}
    >
      <div
        className="px-6 py-3 text-center"
        style={{ background: chain.color, color: "var(--k-fff8e6)" }}
      >
        <p className="text-xs uppercase" style={{ letterSpacing: "0.22em" }}>
          {isNew ? `✦ ${t("merge.card.newDiscovery")} ✦` : `${chain.title} · ${chain.family}`}
        </p>
      </div>
      <div className="px-6 py-6 text-center">
        <div className="text-5xl">{tier.glyph}</div>
        <h3
          className="mt-2"
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "1.9rem",
            lineHeight: 1.1,
          }}
        >
          {tier.name}
        </h3>
        <p className="mt-1 text-xs italic" style={{ color: "var(--color-ash)" }}>
          {tier.flavor}
        </p>

        {tier.unlock && (
          <>
            <div
              className="mx-auto my-4 h-px w-24"
              style={{ background: "var(--color-rule)" }}
            />
            <p
              className="text-[10px] font-bold uppercase"
              style={{ color: chain.color, letterSpacing: "0.16em" }}
            >
              {tier.object} · {cardType(tier.cardType)} · {tier.region}
            </p>
            <p className="mt-2 text-sm font-bold">{tier.heading}</p>
            <p
              className="mx-auto mt-2 max-w-sm text-sm italic"
              style={{ color: "var(--color-charcoal)", lineHeight: 1.7 }}
            >
              “{tier.unlock}”
            </p>
            {tier.bullets && (
              <ul className="mx-auto mt-3 flex max-w-sm flex-col gap-1.5 text-left">
                {tier.bullets.map((b, i) => (
                  <li
                    key={i}
                    className="text-xs"
                    style={{ color: "var(--color-charcoal)", lineHeight: 1.6 }}
                  >
                    <span style={{ color: chain.color }}>❧ </span>
                    {b}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        <button
          onClick={onClose}
          className="mt-5 rounded-full px-6 py-2 text-sm font-semibold"
          style={{ background: "var(--color-ink)", color: "var(--color-paper)" }}
        >
          {isNew ? t("merge.card.add") : t("merge.card.close")}
        </button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CHAINS,
  ChainId,
  chainById,
  PLAYABLE_CHAINS,
  PROFILE,
  TOTAL_DISCOVERIES,
} from "./data";

/* ─── Game constants ─────────────────────────────────────────────────────── */

const COLS = 7;
const ROWS = 6;
const CELLS = COLS * ROWS;
const ROMAN = ["", "I", "II", "III", "IV"];

interface Item {
  id: number;
  chain: ChainId;
  tier: number;
}

type Board = (Item | null)[];

interface GameState {
  board: Board;
  unlocked: string[]; // "chain:tier" keys of revealed CV entries
  stars: number;
  merges: number;
  queue: string[]; // pending discovery cards
}

let nextId = 1;
const makeItem = (chain: ChainId, tier: number): Item => ({
  id: nextId++,
  chain,
  tier,
});

const key = (chain: ChainId, tier: number) => `${chain}:${tier}`;

// Deterministic PRNG so the starting board is identical on server and client.
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ─── Pure game logic ────────────────────────────────────────────────────── */

function neighbors(i: number): number[] {
  const out: number[] = [];
  const c = i % COLS;
  if (c > 0) out.push(i - 1);
  if (c < COLS - 1) out.push(i + 1);
  if (i - COLS >= 0) out.push(i - COLS);
  if (i + COLS < CELLS) out.push(i + COLS);
  return out;
}

// Orthogonally-connected items matching chain+tier, starting at `start`,
// ignoring the cell the dragged item came from. BFS order, so `start` is first.
function findCluster(
  board: Board,
  start: number,
  chain: ChainId,
  tier: number,
  exclude: number
): number[] {
  const seen = new Set<number>([exclude, start]);
  const out: number[] = [start];
  const queue = [start];
  while (queue.length) {
    const i = queue.shift()!;
    for (const n of neighbors(i)) {
      if (seen.has(n)) continue;
      seen.add(n);
      const it = board[n];
      if (it && it.chain === chain && it.tier === tier) {
        out.push(n);
        queue.push(n);
      }
    }
  }
  return out;
}

// A chain Master is the top tier of a playable chain — three of them
// (one per chain) combine into the legendary merge.
const isMaster = (it: Item) =>
  it.chain !== "legend" && it.tier === chainById(it.chain).tiers.length - 1;

function withUnlock(g: GameState, chain: ChainId, tier: number): GameState {
  if (tier < 1) return g;
  const k = key(chain, tier);
  if (g.unlocked.includes(k)) return g;
  return { ...g, unlocked: [...g.unlocked, k], queue: [...g.queue, k] };
}

function resolveDrop(g: GameState, from: number, to: number | null): GameState {
  const moving = g.board[from];
  if (!moving || to === null || to === from) return g;
  const board = g.board.slice();
  const target = board[to];

  if (!target) {
    board[to] = moving;
    board[from] = null;
    return { ...g, board };
  }

  // Legendary merge: a Master dropped on a different chain's Master, with
  // the third Master anywhere on the board.
  if (isMaster(moving) && isMaster(target) && moving.chain !== target.chain) {
    const thirdChain = PLAYABLE_CHAINS.map((c) => c.id).find(
      (id) => id !== moving.chain && id !== target.chain
    )!;
    const thirdIdx = board.findIndex(
      (it) => it !== null && it.chain === thirdChain && isMaster(it)
    );
    if (thirdIdx >= 0) {
      board[from] = null;
      board[thirdIdx] = null;
      board[to] = makeItem("legend", 1);
      const next: GameState = {
        ...g,
        board,
        stars: g.stars + 100,
        merges: g.merges + 1,
      };
      return withUnlock(next, "legend", 1);
    }
  }

  const maxTier = chainById(moving.chain).tiers.length - 1;
  if (
    target.chain === moving.chain &&
    target.tier === moving.tier &&
    moving.tier < maxTier
  ) {
    const cluster = findCluster(board, to, moving.chain, moving.tier, from);
    const total = cluster.length + 1; // + the dragged item itself
    if (total >= 3) {
      const grand = total >= 5; // Merge Dragons rule: five makes two
      board[from] = null;
      for (const idx of cluster.slice(0, grand ? 4 : 2)) board[idx] = null;
      board[to] = makeItem(moving.chain, moving.tier + 1);
      let stars = g.stars + (moving.tier + 1) * 10;
      if (grand) {
        board[from] = makeItem(moving.chain, moving.tier + 1);
        stars += (moving.tier + 1) * 10;
      }
      const next: GameState = { ...g, board, stars, merges: g.merges + 1 };
      return withUnlock(next, moving.chain, moving.tier + 1);
    }
  }

  // No merge: swap the two items.
  board[from] = target;
  board[to] = moving;
  return { ...g, board };
}

// The portal favours whichever strands are still incomplete, and can gift
// mid-tier pieces so the longer chains don't become a grind.
function spawnItem(g: GameState): GameState {
  const open = PLAYABLE_CHAINS.filter(
    (c) => !g.unlocked.includes(key(c.id, c.tiers.length - 1))
  );
  if (open.length === 0) return g;
  const empties = g.board
    .map((it, i) => (it ? -1 : i))
    .filter((i) => i >= 0);
  if (empties.length === 0) return g;

  const chain = open[Math.floor(Math.random() * open.length)];
  const r = Math.random();
  const tier = Math.min(r < 0.55 ? 0 : r < 0.85 ? 1 : 2, chain.tiers.length - 2);
  const cell = empties[Math.floor(Math.random() * empties.length)];
  const board = g.board.slice();
  board[cell] = makeItem(chain.id, tier);
  // Spawned relics stay sealed — only a merge reveals a STAR story.
  return { ...g, board };
}

function seededGame(): GameState {
  const rng = mulberry32(20260702);
  const board: Board = Array(CELLS).fill(null);
  const spots = Array.from({ length: CELLS }, (_, i) => i);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  const starters: [ChainId, number][] = [
    ["events", 0], ["events", 0], ["events", 0], ["events", 0],
    ["email", 0], ["email", 0], ["email", 0], ["email", 0],
    ["precision", 0], ["precision", 0], ["precision", 0], ["precision", 0],
  ];
  starters.forEach(([chain, tier], i) => {
    board[spots[i]] = makeItem(chain, tier);
  });
  return { board, unlocked: [], stars: 0, merges: 0, queue: [] };
}

/* ─── Component ──────────────────────────────────────────────────────────── */

export function MergeGame() {
  const [game, setGame] = useState<GameState>(seededGame);
  const [ghost, setGhost] = useState<{
    from: number;
    item: Item;
    x: number;
    y: number;
  } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [info, setInfo] = useState<{
    chain: ChainId;
    tier: number;
    locked?: boolean;
  } | null>(null);
  const [celebrated, setCelebrated] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const boardElRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ from: number; sx: number; sy: number } | null>(null);
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const cellAt = (x: number, y: number): number | null => {
    const el = boardElRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (x < r.left || x >= r.right || y < r.top || y >= r.bottom) return null;
    const col = Math.floor(((x - r.left) / r.width) * COLS);
    const row = Math.floor(((y - r.top) / r.height) * ROWS);
    return Math.min(row, ROWS - 1) * COLS + Math.min(col, COLS - 1);
  };

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!dragRef.current) return;
      setGhost((gh) => (gh ? { ...gh, x: e.clientX, y: e.clientY } : gh));
      setHover(cellAt(e.clientX, e.clientY));
    };
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      dragRef.current = null;
      setGhost(null);
      setHover(null);
      const tapped = Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 8;
      if (tapped) {
        const it = gameRef.current.board[d.from];
        if (it)
          setInfo({
            chain: it.chain,
            tier: it.tier,
            locked:
              it.tier > 0 &&
              !gameRef.current.unlocked.includes(key(it.chain, it.tier)),
          });
      } else {
        const to = cellAt(e.clientX, e.clientY);
        const g = gameRef.current;
        const moving = d ? g.board[d.from] : null;
        const target = to !== null ? g.board[to] : null;
        if (
          moving &&
          target &&
          isMaster(moving) &&
          isMaster(target) &&
          moving.chain !== target.chain &&
          !g.board.some(
            (it) =>
              it !== null &&
              isMaster(it) &&
              it.chain !== moving.chain &&
              it.chain !== target.chain
          )
        ) {
          setNotice(
            "The legendary merge needs all three Masters on the board."
          );
        }
        setGame((cur) => resolveDrop(cur, d.from, to));
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  const startDrag = (idx: number) => (e: React.PointerEvent) => {
    const item = game.board[idx];
    if (!item || ghost) return;
    e.preventDefault();
    dragRef.current = { from: idx, sx: e.clientX, sy: e.clientY };
    setGhost({ from: idx, item, x: e.clientX, y: e.clientY });
  };

  const summon = () => {
    const g = gameRef.current;
    if (g.board.every(Boolean)) {
      setNotice("The board is full — merge something to make room.");
      return;
    }
    setNotice(null);
    // The portal deals in threes.
    setGame((cur) => {
      let next = cur;
      for (let i = 0; i < 3; i++) next = spawnItem(next);
      return next;
    });
  };

  const allDone = game.unlocked.length >= TOTAL_DISCOVERIES;
  const portalDone = PLAYABLE_CHAINS.every((c) =>
    game.unlocked.includes(key(c.id, c.tiers.length - 1))
  );

  const dismissDiscovery = () => {
    // Fire the finale once the last discovery card has been read.
    if (!celebrated && allDone && game.queue.length <= 1) {
      setCelebrated(true);
      setShowFinale(true);
    }
    setGame((g) => ({ ...g, queue: g.queue.slice(1) }));
  };

  // Would dropping the ghost on the hovered cell complete a merge?
  const mergeHint = (() => {
    if (!ghost || hover === null || hover === ghost.from) return null;
    const target = game.board[hover];
    if (!target) return "move";
    if (
      isMaster(ghost.item) &&
      isMaster(target) &&
      ghost.item.chain !== target.chain &&
      game.board.some(
        (it) =>
          it !== null &&
          isMaster(it) &&
          it.chain !== ghost.item.chain &&
          it.chain !== target.chain
      )
    )
      return "merge";
    const max = chainById(ghost.item.chain).tiers.length - 1;
    if (
      target.chain === ghost.item.chain &&
      target.tier === ghost.item.tier &&
      ghost.item.tier < max &&
      findCluster(game.board, hover, target.chain, target.tier, ghost.from)
        .length + 1 >= 3
    )
      return "merge";
    return "swap";
  })();

  const discovery = game.queue[0] ?? null;

  return (
    <div
      className="min-h-screen w-full"
      style={{
        background:
          "linear-gradient(180deg, #f2e4c4 0%, #e8d0a0 55%, #e0c48e 100%)",
        color: "var(--color-ink)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <style>{`
        @keyframes mm-pop { 0% { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes mm-rise { from { transform: translateY(14px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        .mm-item { animation: mm-pop 0.32s var(--ease-out-expo, ease-out); }
        .mm-card { animation: mm-rise 0.3s ease-out; }
      `}</style>

      <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
        {/* Header */}
        <header className="mb-6 text-center">
          <Link
            href="/"
            className="text-xs tracking-widest uppercase opacity-60 hover:opacity-100"
            style={{ letterSpacing: "0.22em" }}
          >
            ← denot.app
          </Link>
          <h1
            className="mt-2"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(2.6rem, 7vw, 4.2rem)",
              lineHeight: 1,
              letterSpacing: "-0.02em",
            }}
          >
            Merge Mae
          </h1>
          <p className="mt-2 text-sm italic" style={{ color: "var(--color-ash)" }}>
            A playable CV of {PROFILE.name} — drag matching relics together.
            Three make a merge; five make two. Every merge reveals a real
            STAR story — and the three Masters combine into something
            legendary.
          </p>

          {/* Progress */}
          <div className="mx-auto mt-4 flex max-w-md items-center gap-3 text-xs">
            <span style={{ color: "var(--color-pumpkin)" }}>
              ★ {game.stars}
            </span>
            <div
              className="h-2 flex-1 overflow-hidden rounded-full"
              style={{ background: "rgba(26,15,2,0.12)" }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(game.unlocked.length / TOTAL_DISCOVERIES) * 100}%`,
                  background:
                    "linear-gradient(90deg, var(--color-pumpkin), var(--color-pumpkin-glow))",
                }}
              />
            </div>
            <span style={{ color: "var(--color-ash)" }}>
              {game.unlocked.length} / {TOTAL_DISCOVERIES} memories
            </span>
          </div>
        </header>

        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          {/* Board + portal */}
          <div className="w-full max-w-[560px]">
            <div
              ref={boardElRef}
              className="grid w-full select-none rounded-xl p-2"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                touchAction: "none",
                background: "rgba(26,15,2,0.06)",
                border: "3px double var(--color-ink)",
                boxShadow:
                  "inset 0 0 24px rgba(26,15,2,0.12), 0 8px 30px rgba(26,15,2,0.15)",
              }}
            >
              {game.board.map((item, idx) => {
                const isSource = ghost?.from === idx;
                const isHover = hover === idx && ghost && idx !== ghost.from;
                const ring =
                  isHover && mergeHint === "merge"
                    ? "0 0 0 3px var(--color-pumpkin-glow) inset"
                    : isHover
                      ? "0 0 0 2px rgba(26,15,2,0.35) inset"
                      : "inset 0 1px 3px rgba(26,15,2,0.15)";
                return (
                  <div
                    key={idx}
                    onPointerDown={item ? startDrag(idx) : undefined}
                    className="relative flex aspect-square items-center justify-center"
                    style={{
                      borderRadius: "8px",
                      margin: "2px",
                      background: isHover
                        ? "rgba(240,120,32,0.12)"
                        : "rgba(242,228,196,0.55)",
                      boxShadow: ring,
                      cursor: item ? "grab" : "default",
                      opacity: isSource ? 0.35 : 1,
                    }}
                  >
                    {item && <ItemToken item={item} keyed />}
                  </div>
                );
              })}
            </div>

            {/* Portal */}
            <div className="mt-4 flex flex-col items-center gap-2">
              <button
                onClick={summon}
                disabled={portalDone}
                className="rounded-full px-8 py-3 text-sm font-semibold tracking-wide transition-transform active:scale-95 disabled:opacity-50"
                style={{
                  background: portalDone
                    ? "var(--color-ash)"
                    : "linear-gradient(135deg, var(--color-pumpkin), var(--color-pumpkin-glow))",
                  color: "#fff8e6",
                  boxShadow: "0 4px 16px rgba(196,82,10,0.4)",
                  letterSpacing: "0.08em",
                }}
              >
                {portalDone ? "The portal rests" : "✦ Summon from the Portal ✦"}
              </button>
              <p className="text-xs italic" style={{ color: "var(--color-ash)" }}>
                {notice ??
                  (portalDone && !allDone
                    ? "Drag one Master onto another — with all three on the board — for the legendary merge."
                    : "The portal conjures new relics — merge them to reveal the stories.")}
              </p>
            </div>
          </div>

          {/* Chronicle */}
          <aside className="w-full max-w-[560px] lg:max-w-[340px]">
            <h2
              className="mb-3 text-center lg:text-left"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.6rem",
              }}
            >
              The Chronicle
            </h2>
            <div className="flex flex-col gap-3">
              {CHAINS.map((chain) => (
                <div
                  key={chain.id}
                  className="rounded-lg p-3"
                  style={{
                    background: "rgba(242,228,196,0.6)",
                    border: `1px solid ${chain.color}44`,
                    borderLeft: `4px solid ${chain.color}`,
                  }}
                >
                  <p
                    className="mb-2 text-sm font-semibold"
                    style={{ color: chain.color }}
                  >
                    {chain.tiers[0].glyph} {chain.title}
                  </p>
                  <ul className="flex flex-col gap-1">
                    {chain.tiers.slice(1).map((tier, i) => {
                      const t = i + 1;
                      const open = game.unlocked.includes(key(chain.id, t));
                      return (
                        <li key={t}>
                          <button
                            disabled={!open}
                            onClick={() => setInfo({ chain: chain.id, tier: t })}
                            className="flex w-full items-center gap-2 rounded px-1 py-0.5 text-left text-xs disabled:cursor-default"
                            style={{
                              color: open
                                ? "var(--color-ink)"
                                : "var(--color-mist)",
                            }}
                          >
                            <span>{open ? tier.glyph : "🔒"}</span>
                            <span className={open ? "" : "italic"}>
                              {open
                                ? `${tier.name} — ${tier.heading}`
                                : chain.id === "legend"
                                  ? "Unite the three Masters…"
                                  : "An unmerged memory…"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>

            {celebrated && (
              <button
                onClick={() => setShowFinale(true)}
                className="mt-4 w-full rounded-lg py-2 text-sm font-semibold"
                style={{
                  background: "var(--color-ink)",
                  color: "var(--color-paper)",
                }}
              >
                👑 View the completed chronicle
              </button>
            )}
          </aside>
        </div>

        <p
          className="mt-10 text-center text-xs italic"
          style={{ color: "var(--color-ash)" }}
        >
          Every entry is real — sourced from the actual CV. No dragons were
          harmed in the making of this career.
        </p>
      </div>

      {/* Drag ghost */}
      {ghost && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: ghost.x,
            top: ghost.y,
            transform: "translate(-50%, -60%) scale(1.15)",
            width: "56px",
            height: "56px",
          }}
        >
          <ItemToken item={ghost.item} />
        </div>
      )}

      {/* Discovery card */}
      {discovery && (
        <CardOverlay onClose={dismissDiscovery}>
          <TierCard entryKey={discovery} isNew onClose={dismissDiscovery} />
        </CardOverlay>
      )}

      {/* Info card */}
      {!discovery && info && (
        <CardOverlay onClose={() => setInfo(null)}>
          <TierCard
            entryKey={key(info.chain, info.tier)}
            locked={info.locked}
            onClose={() => setInfo(null)}
          />
        </CardOverlay>
      )}

      {/* Finale */}
      {showFinale && (
        <CardOverlay onClose={() => setShowFinale(false)}>
          <div
            className="mm-card w-full max-w-lg rounded-xl p-8 text-center"
            style={{
              background:
                "linear-gradient(180deg, #f7ecd2 0%, #efdcb2 100%)",
              border: "3px double var(--color-ink)",
              boxShadow: "0 20px 60px rgba(21,12,42,0.5)",
            }}
          >
            <div className="text-5xl">👑🐉</div>
            <h2
              className="mt-3"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2.2rem",
                lineHeight: 1.1,
              }}
            >
              The Chronicle is Complete
            </h2>
            <p className="mt-2 text-sm font-semibold">
              {PROFILE.name} · {PROFILE.location}
            </p>
            <p
              className="mt-1 text-sm font-bold"
              style={{ color: "var(--color-pumpkin)" }}
            >
              Seeking: {PROFILE.seeking}
            </p>
            <p
              className="mt-3 text-sm"
              style={{ color: "var(--color-charcoal)", lineHeight: 1.7 }}
            >
              {PROFILE.summary}
            </p>
            <p
              className="mt-3 text-xs italic"
              style={{ color: "var(--color-ash)" }}
            >
              {PROFILE.quote}
            </p>
            <p className="mt-2 text-xs" style={{ color: "var(--color-ash)" }}>
              Completed in {game.merges} merges · ★ {game.stars}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={PROFILE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{
                  background: "var(--color-pumpkin)",
                  color: "#fff8e6",
                }}
              >
                Hire this dragon → LinkedIn
              </a>
              <a
                href={PROFILE.links.cv}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{
                  border: "1.5px solid var(--color-ink)",
                  color: "var(--color-ink)",
                }}
              >
                Read the full CV
              </a>
            </div>
            <button
              onClick={() => setShowFinale(false)}
              className="mt-4 text-xs underline opacity-70 hover:opacity-100"
            >
              Keep merging
            </button>
          </div>
        </CardOverlay>
      )}
    </div>
  );
}

/* ─── Pieces ─────────────────────────────────────────────────────────────── */

function ItemToken({ item, keyed = false }: { item: Item; keyed?: boolean }) {
  const chain = chainById(item.chain);
  const tier = chain.tiers[item.tier];
  return (
    <div
      key={keyed ? item.id : undefined}
      className="mm-item relative flex items-center justify-center rounded-full"
      style={{
        width: "82%",
        height: "82%",
        background: `radial-gradient(circle at 35% 28%, #fff8e6 0%, ${chain.color}26 75%)`,
        border: `2px solid ${chain.color}`,
        boxShadow: "0 2px 8px rgba(26,15,2,0.28)",
        fontSize: "clamp(1.05rem, 4vw, 1.55rem)",
      }}
      title={tier.name}
    >
      <span style={{ filter: "drop-shadow(0 1px 1px rgba(26,15,2,0.3))" }}>
        {tier.glyph}
      </span>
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
            color: "#fff8e6",
            border: "1px solid #fff8e6",
          }}
        >
          {ROMAN[item.tier]}
        </span>
      )}
    </div>
  );
}

function CardOverlay({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ background: "rgba(21,12,42,0.72)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {children}
    </div>
  );
}

function TierCard({
  entryKey,
  isNew = false,
  locked = false,
  onClose,
}: {
  entryKey: string;
  isNew?: boolean;
  locked?: boolean;
  onClose: () => void;
}) {
  const [chainId, tierStr] = entryKey.split(":");
  const chain = chainById(chainId as ChainId);
  const tier = chain.tiers[Number(tierStr)];
  if (!tier) return null;
  const STAR_ROWS: [string, keyof import("./data").StarStory][] = [
    ["Situation", "situation"],
    ["Task", "task"],
    ["Action", "action"],
    ["Result", "result"],
  ];

  return (
    <div
      className="mm-card w-full max-w-md overflow-hidden rounded-xl"
      style={{
        background: "linear-gradient(180deg, #f7ecd2 0%, #efdcb2 100%)",
        border: "3px double var(--color-ink)",
        boxShadow: "0 20px 60px rgba(21,12,42,0.5)",
      }}
    >
      <div
        className="px-6 py-3 text-center"
        style={{ background: chain.color, color: "#fff8e6" }}
      >
        <p className="text-xs uppercase" style={{ letterSpacing: "0.22em" }}>
          {isNew ? "✦ New discovery ✦" : chain.title}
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

        {locked ? (
          <>
            <div
              className="mx-auto my-4 h-px w-24"
              style={{ background: "var(--color-rule)" }}
            />
            <p className="text-sm italic" style={{ color: "var(--color-ash)" }}>
              This memory is still sealed. Merge three matching relics to
              reveal its story.
            </p>
          </>
        ) : (
          tier.heading && (
            <>
              <div
                className="mx-auto my-4 h-px w-24"
                style={{ background: "var(--color-rule)" }}
              />
              <p className="text-sm font-bold">{tier.heading}</p>
              {tier.sub && (
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: "var(--color-ash)" }}
                >
                  {tier.sub}
                </p>
              )}
              {tier.star && (
                <div className="mx-auto mt-3 flex max-w-sm flex-col gap-2 text-left">
                  {STAR_ROWS.map(([label, field]) => (
                    <div key={label} className="text-xs" style={{ lineHeight: 1.6 }}>
                      <span
                        className="font-bold uppercase"
                        style={{ color: chain.color, letterSpacing: "0.08em" }}
                      >
                        {label} ·{" "}
                      </span>
                      <span style={{ color: "var(--color-charcoal)" }}>
                        {tier.star![field]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {tier.bullets && (
                <ul className="mx-auto mt-3 flex max-w-sm flex-col gap-1.5 text-left">
                  {tier.bullets.map((b) => (
                    <li
                      key={b}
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
          )
        )}

        <button
          onClick={onClose}
          className="mt-5 rounded-full px-6 py-2 text-sm font-semibold"
          style={{ background: "var(--color-ink)", color: "var(--color-paper)" }}
        >
          {isNew ? "Add to the Chronicle" : "Close"}
        </button>
      </div>
    </div>
  );
}

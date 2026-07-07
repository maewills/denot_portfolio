"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bat } from "@/components/illustrations/Bat";
import {
  CHAINS,
  ChainId,
  chainById,
  GAME_TITLE,
  PROFILE,
  REGIONS,
  TOTAL_DISCOVERIES,
} from "./data";

/* ─── Game constants ─────────────────────────────────────────────────────── */

const COLS = 7;
const ROWS = 6;
const CELLS = COLS * ROWS;
const ROMAN = ["", "I", "II", "III", "IV"];

// Deterministic meadow flora, scattered behind items.
const DECOR: (string | null)[] = Array.from({ length: CELLS }, (_, i) =>
  i % 9 === 2 ? "🌼" : i % 7 === 4 ? "🌿" : i % 11 === 6 ? "🍂" : null
);

interface Item {
  id: number;
  chain: ChainId;
  tier: number;
}

type Board = (Item | null)[];

interface GameState {
  board: Board;
  unlocked: string[]; // "chain:tier" keys of revealed cards
  clarity: number;
  merges: number;
  queue: string[]; // pending modals: "chain:tier" or "region:N"
}

let nextId = 1;
const makeItem = (chain: ChainId, tier: number): Item => ({
  id: nextId++,
  chain,
  tier,
});

const key = (chain: ChainId, tier: number) => `${chain}:${tier}`;

/* ─── Regions & fog ──────────────────────────────────────────────────────── */

// The map heals bottom-up: the bottom row is region 0 (Foundations).
const regionOfCell = (idx: number) => ROWS - 1 - Math.floor(idx / COLS);

const regionsOpen = (discoveries: number) =>
  REGIONS.filter((r) => discoveries >= r.threshold).length;

const isFogged = (idx: number, open: number) => regionOfCell(idx) >= open;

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

// Record a discovery; if it heals new regions, queue their banners and
// seed a few eggs into the newly revealed row.
function withUnlock(g: GameState, chain: ChainId, tier: number): GameState {
  if (tier < 1) return g;
  const k = key(chain, tier);
  if (g.unlocked.includes(k)) return g;

  const unlocked = [...g.unlocked, k];
  let queue = [...g.queue, k];
  const before = regionsOpen(g.unlocked.length);
  const after = regionsOpen(unlocked.length);
  let board = g.board;

  if (after > before) {
    board = board.slice();
    for (let r = before; r < after; r++) {
      queue = [...queue, `region:${r}`];
      // Seed three eggs into the healed row.
      const row = ROWS - 1 - r;
      const cells = Array.from({ length: COLS }, (_, c) => row * COLS + c);
      let seeded = 0;
      for (const idx of cells) {
        if (seeded >= 3) break;
        if (!board[idx]) {
          const c = CHAINS[Math.floor(Math.random() * CHAINS.length)];
          board[idx] = makeItem(c.id, 0);
          seeded++;
        }
      }
    }
  }

  return { ...g, board, unlocked, queue };
}

function resolveDrop(g: GameState, from: number, to: number | null): GameState {
  const moving = g.board[from];
  if (!moving || to === null || to === from) return g;
  if (isFogged(to, regionsOpen(g.unlocked.length))) return g;
  const board = g.board.slice();
  const target = board[to];

  if (!target) {
    board[to] = moving;
    board[from] = null;
    return { ...g, board };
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
      let clarity = g.clarity + (moving.tier + 1) * 10;
      if (grand) {
        board[from] = makeItem(moving.chain, moving.tier + 1);
        clarity += (moving.tier + 1) * 10;
      }
      const next: GameState = { ...g, board, clarity, merges: g.merges + 1 };
      return withUnlock(next, moving.chain, moving.tier + 1);
    }
  }

  // No merge: swap the two items.
  board[from] = target;
  board[to] = moving;
  return { ...g, board };
}

// The nest favours whichever dragon lines are still incomplete.
function spawnItem(g: GameState): GameState {
  const open = CHAINS.filter(
    (c) => !g.unlocked.includes(key(c.id, c.tiers.length - 1))
  );
  if (open.length === 0) return g;
  const openRegions = regionsOpen(g.unlocked.length);
  const empties = g.board
    .map((it, i) => (it || isFogged(i, openRegions) ? -1 : i))
    .filter((i) => i >= 0);
  if (empties.length === 0) return g;

  // A helpful nest: first complete an on-board pair into a trio, then top
  // up singletons, then fall back to a random low-tier egg. This keeps a
  // small board from wedging into unmergeable pairs.
  const counts = new Map<string, number>();
  for (const it of g.board) {
    if (it) counts.set(key(it.chain, it.tier), (counts.get(key(it.chain, it.tier)) ?? 0) + 1);
  }
  let pick: { chain: ChainId; tier: number } | null = null;
  for (const want of [2, 1]) {
    for (const c of open) {
      const maxSpawn = Math.min(2, c.tiers.length - 2);
      for (let t = 0; t <= maxSpawn; t++) {
        if ((counts.get(key(c.id, t)) ?? 0) % 3 === want) {
          pick = { chain: c.id, tier: t };
          break;
        }
      }
      if (pick) break;
    }
    if (pick) break;
  }
  if (!pick) {
    const c = open[Math.floor(Math.random() * open.length)];
    const r = Math.random();
    pick = {
      chain: c.id,
      tier: Math.min(r < 0.6 ? 0 : 1, c.tiers.length - 2),
    };
  }
  const cell = empties[Math.floor(Math.random() * empties.length)];
  const board = g.board.slice();
  board[cell] = makeItem(pick.chain, pick.tier);
  return withUnlock({ ...g, board }, pick.chain, pick.tier);
}

// Deterministic starting board: five eggs on the Foundations row.
function seededGame(): GameState {
  const board: Board = Array(CELLS).fill(null);
  const bottom = (ROWS - 1) * COLS;
  board[bottom + 1] = makeItem("systems", 0);
  board[bottom + 2] = makeItem("systems", 0);
  board[bottom + 3] = makeItem("systems", 0);
  board[bottom + 4] = makeItem("leadership", 0);
  board[bottom + 5] = makeItem("leadership", 0);
  return { board, unlocked: [], clarity: 0, merges: 0, queue: [] };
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
  const [info, setInfo] = useState<{ chain: ChainId; tier: number } | null>(
    null
  );
  const [celebrated, setCelebrated] = useState(false);
  const [showFinale, setShowFinale] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // Transient motion effects: merge bloom + fog-clearing light sweep.
  const [fx, setFx] = useState<{ cell: number; color: string; id: number } | null>(null);
  const [sweep, setSweep] = useState<{ row: number; id: number } | null>(null);
  const [resting, setResting] = useState(false);
  const fxSeq = useRef(0);

  const boardElRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ from: number; sx: number; sy: number } | null>(null);
  const gameRef = useRef(game);
  useEffect(() => {
    gameRef.current = game;
  }, [game]);

  const openRegions = regionsOpen(game.unlocked.length);

  // Merge bloom on the resolved cell; warm light sweep when land heals.
  const fireMotionFx = useCallback(
    (cur: GameState, next: GameState, to: number | null) => {
      if (to !== null && next.merges > cur.merges) {
        const made = next.board[to];
        if (made) {
          fxSeq.current += 1;
          const id = fxSeq.current;
          setFx({ cell: to, color: chainById(made.chain).color, id });
          window.setTimeout(
            () => setFx((f) => (f && f.id === id ? null : f)),
            700
          );
        }
      }
      const before = regionsOpen(cur.unlocked.length);
      const after = regionsOpen(next.unlocked.length);
      if (after > before) {
        fxSeq.current += 1;
        const id = fxSeq.current;
        setSweep({ row: ROWS - after, id });
        window.setTimeout(
          () => setSweep((s) => (s && s.id === id ? null : s)),
          1400
        );
      }
    },
    []
  );

  // Hit-test through the 3D-transformed board plane.
  const cellAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const cell = el?.closest?.("[data-idx]") as HTMLElement | null;
    return cell ? Number(cell.dataset.idx) : null;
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
        if (it) setInfo({ chain: it.chain, tier: it.tier });
      } else {
        const to = cellAt(e.clientX, e.clientY);
        const cur = gameRef.current;
        const next = resolveDrop(cur, d.from, to);
        if (next !== cur) {
          setGame(next);
          fireMotionFx(cur, next, to);
        }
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
  }, [fireMotionFx]);

  const startDrag = (idx: number) => (e: React.PointerEvent) => {
    const item = game.board[idx];
    if (!item || ghost) return;
    e.preventDefault();
    dragRef.current = { from: idx, sx: e.clientX, sy: e.clientY };
    setGhost({ from: idx, item, x: e.clientX, y: e.clientY });
  };

  const summon = () => {
    const g = gameRef.current;
    const open = regionsOpen(g.unlocked.length);
    if (!g.board.some((it, i) => !it && !isFogged(i, open))) {
      setNotice("The healed land is full — merge something to make room.");
      return;
    }
    setNotice(null);
    // The nest deals in threes.
    const cur = gameRef.current;
    let next = cur;
    for (let i = 0; i < 3; i++) next = spawnItem(next);
    if (next !== cur) {
      setGame(next);
      fireMotionFx(cur, next, null);
    }
  };

  // The helper familiar: hatches after the first discovery, then fetches
  // a single egg on request (with a short rest between flights).
  const hatched = game.unlocked.length > 0;
  const familiarFetch = () => {
    const cur = gameRef.current;
    if (cur.unlocked.length === 0) {
      setNotice("The familiar egg stirs — make your first merge to hatch it.");
      return;
    }
    if (resting) {
      setNotice("Your familiar is resting after its last flight.");
      return;
    }
    const next = spawnItem(cur);
    if (next === cur) {
      setNotice("The healed land is full — merge something to make room.");
      return;
    }
    setGame(next);
    fireMotionFx(cur, next, null);
    setNotice("Your familiar fetched an egg. ✦");
    setResting(true);
    window.setTimeout(() => setResting(false), 8000);
  };

  const allDone = game.unlocked.length >= TOTAL_DISCOVERIES;
  const nestDone = CHAINS.every((c) =>
    game.unlocked.includes(key(c.id, c.tiers.length - 1))
  );

  const dismissModal = () => {
    // The finale fires once the last card has been read.
    if (!celebrated && allDone && game.queue.length <= 1) {
      setCelebrated(true);
      setShowFinale(true);
    }
    setGame((g) => ({ ...g, queue: g.queue.slice(1) }));
  };

  // Would dropping the ghost on the hovered cell complete a merge?
  const mergeHint = (() => {
    if (!ghost || hover === null || hover === ghost.from) return null;
    if (isFogged(hover, openRegions)) return null;
    const target = game.board[hover];
    if (!target) return "move";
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

  const pending = game.queue[0] ?? null;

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
        @keyframes mm-drift { 0% { transform: translateX(-7px); } 50% { transform: translateX(9px); } 100% { transform: translateX(-7px); } }
        @keyframes mm-burst { 0% { transform: scale(0.25); opacity: 0.95; } 75% { opacity: 0.45; } 100% { transform: scale(1.9); opacity: 0; } }
        @keyframes mm-sweep { from { transform: translateX(-120%); } to { transform: translateX(340%); } }
        @keyframes mm-twinkle { 0%, 90%, 100% { opacity: 0; } 93% { opacity: 0.95; } 96% { opacity: 0.25; } 98% { opacity: 0.7; } }
        @keyframes mm-bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-7px) rotate(2deg); } }
        @keyframes mm-hatch { 0% { transform: scale(0) rotate(-24deg); opacity: 0; } 60% { transform: scale(1.18) rotate(6deg); opacity: 1; } 100% { transform: scale(1) rotate(0deg); opacity: 1; } }
        @keyframes mm-hintpulse { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.18); } }
        .mm-item { animation: mm-pop 0.32s var(--ease-out-expo, ease-out); }
        .mm-card { animation: mm-rise 0.3s ease-out; }
        .mm-puff { position: absolute; background: #f1e7cf; border-radius: 9999px; animation: mm-drift 9s ease-in-out infinite; box-shadow: inset 0 4px 8px rgba(255,252,240,0.9), 0 4px 10px rgba(26,15,2,0.12); }
        .mm-twinkle { position: absolute; opacity: 0; animation: mm-twinkle 5.5s linear infinite; pointer-events: none; }
        .mm-hint { animation: mm-hintpulse 0.9s ease-in-out infinite; }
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
            {GAME_TITLE}
          </h1>
          <p className="mt-2 text-sm italic" style={{ color: "var(--color-ash)" }}>
            Merge your way through Megan Williams&apos; career story. Three
            matching pieces make a merge; five make two — and every discovery
            heals more of the map.
          </p>

          {/* Progress */}
          <div className="mx-auto mt-4 flex max-w-md items-center gap-3 text-xs">
            <span style={{ color: "var(--color-pumpkin)" }}>
              ✦ {game.clarity}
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
              {game.unlocked.length} / {TOTAL_DISCOVERIES} discoveries
            </span>
          </div>
        </header>

        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          {/* Board + nest */}
          <div className="w-full max-w-[560px]">
            {/* Sky backdrop the island floats on */}
            <div
              className="relative w-full overflow-hidden rounded-2xl"
              style={{
                background:
                  "linear-gradient(180deg, #a8cdea 0%, #8db9dd 55%, #7fa8cf 100%)",
                border: "3px double var(--color-ink)",
                boxShadow:
                  "inset 0 0 30px rgba(21,12,42,0.15), 0 8px 30px rgba(26,15,2,0.2)",
                paddingTop: "6%",
                paddingBottom: "13%",
              }}
            >
              {/* soft background clouds */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: "-4%",
                  top: "12%",
                  width: "34%",
                  height: "16%",
                  background: "rgba(255,255,255,0.5)",
                  borderRadius: "9999px",
                  filter: "blur(10px)",
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  right: "-6%",
                  bottom: "10%",
                  width: "40%",
                  height: "18%",
                  background: "rgba(255,255,255,0.42)",
                  borderRadius: "9999px",
                  filter: "blur(12px)",
                }}
              />

              {/* Tilted island plane */}
              <div
                className="mx-auto w-[86%]"
                style={{
                  transform:
                    "perspective(1100px) rotateX(34deg) rotateZ(-9deg)",
                  transformStyle: "preserve-3d",
                }}
              >
            <div
              ref={boardElRef}
              className="relative grid w-full select-none rounded-xl p-2"
              style={{
                gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                touchAction: "none",
                transformStyle: "preserve-3d",
                background: "linear-gradient(180deg, #6fae44 0%, #63a03c 100%)",
                borderRadius: "14px",
                boxShadow: "0 0 0 6px #5c9438, 0 24px 40px rgba(21,12,42,0.35)",
              }}
            >
              {game.board.map((item, idx) => {
                const fog = isFogged(idx, openRegions);
                // The next row to heal shows as Merge Dragons-style dead land.
                const dead = fog && regionOfCell(idx) === openRegions;
                const isSource = ghost?.from === idx;
                const isHover =
                  hover === idx && ghost && idx !== ghost.from && !fog;
                const row = Math.floor(idx / COLS);
                const col = idx % COLS;
                const ring =
                  isHover && mergeHint === "merge"
                    ? "0 0 0 3px #fff8e6 inset, 0 0 12px rgba(240,120,32,0.8)"
                    : isHover
                      ? "0 0 0 2px rgba(255,248,230,0.8) inset"
                      : "inset 0 0 0 1px rgba(26,15,2,0.06)";
                const meadow = (row + col) % 2 ? "#74c247" : "#7ecb51";
                const deadland = (row + col) % 2 ? "#7c4b9e" : "#8654aa";
                return (
                  <div
                    key={idx}
                    data-idx={idx}
                    data-fog={fog || undefined}
                    onPointerDown={item && !fog ? startDrag(idx) : undefined}
                    className={`relative flex aspect-square items-center justify-center${
                      isHover && mergeHint === "merge" ? " mm-hint" : ""
                    }`}
                    style={{
                      borderRadius: "6px",
                      margin: "1px",
                      transformStyle: "preserve-3d",
                      background: isHover ? "#a4dd7e" : dead ? deadland : meadow,
                      boxShadow: ring,
                      cursor: item && !fog ? "grab" : "default",
                      opacity: isSource ? 0.35 : 1,
                    }}
                  >
                    {!fog && DECOR[idx] && (
                      <span
                        aria-hidden="true"
                        className="absolute"
                        style={{
                          fontSize: "0.7rem",
                          opacity: 0.7,
                          bottom: "4%",
                          right: "6%",
                        }}
                      >
                        {DECOR[idx]}
                      </span>
                    )}
                    {!fog && item && (
                      <>
                        {/* ground shadow, lying on the plane */}
                        <span
                          aria-hidden="true"
                          className="absolute"
                          style={{
                            bottom: "6%",
                            width: "56%",
                            height: "16%",
                            background: "rgba(21,12,42,0.28)",
                            borderRadius: "50%",
                            filter: "blur(1.5px)",
                            pointerEvents: "none",
                          }}
                        />
                        {/* billboard the piece so it stands on the tile;
                            it keeps pointer events so grabbing the piece
                            resolves to its own tile */}
                        <div
                          className="flex h-full w-full items-center justify-center"
                          style={{
                            transform:
                              "translateY(-6%) rotateZ(9deg) rotateX(-34deg)",
                            transformOrigin: "50% 88%",
                          }}
                        >
                          <ItemToken item={item} keyed />
                        </div>
                      </>
                    )}
                    {/* Merge bloom */}
                    {fx && fx.cell === idx && (
                      <div
                        key={fx.id}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        style={{ zIndex: 4 }}
                      >
                        <div
                          style={{
                            position: "absolute",
                            inset: "10%",
                            borderRadius: "50%",
                            border: `2px solid ${fx.color}`,
                            boxShadow: "0 0 14px rgba(255,248,230,0.8)",
                            animation: "mm-burst 0.6s ease-out forwards",
                          }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            color: "#fff8e6",
                            fontSize: "1.05rem",
                            textShadow: `0 0 6px ${fx.color}`,
                            animation: "mm-burst 0.7s ease-out forwards",
                          }}
                        >
                          ✦
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Fog-clearing light sweep across freshly healed land */}
              {sweep && (
                <div
                  key={sweep.id}
                  aria-hidden="true"
                  className="pointer-events-none absolute overflow-hidden"
                  style={{
                    left: 8,
                    right: 8,
                    top: `calc(8px + (100% - 16px) * ${(
                      sweep.row / ROWS
                    ).toFixed(4)})`,
                    height: `calc((100% - 16px) / ${ROWS})`,
                    borderRadius: 6,
                    zIndex: 6,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      width: "40%",
                      background:
                        "linear-gradient(90deg, rgba(255,236,170,0) 0%, rgba(255,240,190,0.8) 50%, rgba(255,236,170,0) 100%)",
                      animation: "mm-sweep 1.2s ease-out forwards",
                    }}
                  />
                </div>
              )}

              {/* The fog: one solid cloud sheet that recedes as land heals.
                  It covers everything above the dead-land row. */}
              {openRegions < REGIONS.length - 1 && (
                <div
                  className="pointer-events-none absolute left-0 right-0 top-0"
                  style={{
                    height: `calc((100% - 16px) * ${(
                      (ROWS - openRegions - 1) / ROWS
                    ).toFixed(4)} + 10px)`,
                    transition: "height 0.9s ease-in-out",
                    zIndex: 5,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(180deg, #f7f0dc 0%, #f1e7cf 100%)",
                      borderRadius: "9px 9px 6px 6px",
                      boxShadow: "0 8px 20px rgba(26,15,2,0.18)",
                    }}
                  />
                  {/* Scalloped cloud edge */}
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      bottom: -12,
                      height: 26,
                      background:
                        "radial-gradient(circle at 17px 1px, #f1e7cf 13px, rgba(241,231,207,0) 14px)",
                      backgroundSize: "34px 26px",
                      backgroundRepeat: "repeat-x",
                    }}
                  />
                  {/* Drifting puffs */}
                  <div
                    className="mm-puff"
                    style={{ left: "6%", bottom: -20, width: 92, height: 46 }}
                  />
                  <div
                    className="mm-puff"
                    style={{
                      left: "40%",
                      bottom: -26,
                      width: 128,
                      height: 56,
                      animationDelay: "-3s",
                    }}
                  />
                  <div
                    className="mm-puff"
                    style={{
                      left: "72%",
                      bottom: -18,
                      width: 84,
                      height: 42,
                      animationDelay: "-6s",
                    }}
                  />
                </div>
              )}
            </div>

              {/* Rocky cliff under the island's front edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: "1%",
                  right: "1%",
                  top: "100%",
                  height: "46px",
                  transform: "rotateX(-72deg)",
                  transformOrigin: "50% 0%",
                  background:
                    "linear-gradient(180deg, #8a6238 0%, #6e4c2a 55%, #59391d 100%)",
                  borderRadius: "0 0 22px 22px",
                }}
              >
                {/* rock bumps */}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: -10,
                    height: 22,
                    background:
                      "radial-gradient(circle at 15px 1px, #59391d 11px, rgba(89,57,29,0) 12px)",
                    backgroundSize: "30px 22px",
                    backgroundRepeat: "repeat-x",
                  }}
                />
              </div>
              </div>

              {/* The helper familiar, perched over the sky */}
              <button
                type="button"
                onClick={familiarFetch}
                className="absolute"
                title={
                  hatched
                    ? "Your familiar can fetch an egg"
                    : "A familiar egg — make your first merge to hatch it"
                }
                style={{
                  left: "3.5%",
                  bottom: "4%",
                  width: "76px",
                  zIndex: 12,
                  background: "transparent",
                  border: "none",
                  padding: 0,
                  cursor: "pointer",
                  opacity: resting ? 0.5 : 1,
                  transition: "opacity 0.4s",
                  color: "#2c1d0a",
                }}
              >
                {hatched ? (
                  <Bat
                    style={{
                      width: "100%",
                      animation:
                        "mm-hatch 0.6s ease-out, mm-bob 3.6s 0.6s ease-in-out infinite",
                    }}
                  />
                ) : (
                  <span
                    className="inline-block"
                    style={{
                      fontSize: "2rem",
                      animation: "mm-bob 4.5s ease-in-out infinite",
                      filter: "drop-shadow(0 4px 4px rgba(21,12,42,0.3))",
                    }}
                  >
                    🥚
                  </span>
                )}
              </button>
            </div>

            {/* Region strip */}
            <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px]">
              {REGIONS.map((r, i) => {
                const healed = i < openRegions;
                return (
                  <span
                    key={r.name}
                    style={{
                      color: healed ? "var(--color-ink)" : "var(--color-mist)",
                      fontStyle: healed ? "normal" : "italic",
                    }}
                  >
                    {healed ? r.glyph : "🌫"} {r.name}
                  </span>
                );
              })}
            </div>
            {openRegions < REGIONS.length && (
              <p
                className="mt-1 text-center text-[11px] italic"
                style={{ color: "var(--color-ash)" }}
              >
                🌫 {REGIONS[openRegions].name} lies beneath the fog — heals at{" "}
                {REGIONS[openRegions].threshold} discoveries
              </p>
            )}

            {/* Nest */}
            <div className="mt-4 flex flex-col items-center gap-2">
              <button
                onClick={summon}
                disabled={nestDone}
                className="rounded-full px-8 py-3 text-sm font-semibold tracking-wide transition-transform active:scale-95 disabled:opacity-50"
                style={{
                  background: nestDone
                    ? "var(--color-ash)"
                    : "linear-gradient(135deg, var(--color-pumpkin), var(--color-pumpkin-glow))",
                  color: "#fff8e6",
                  boxShadow: "0 4px 16px rgba(196,82,10,0.4)",
                  letterSpacing: "0.08em",
                }}
              >
                {nestDone ? "The nest rests" : "✦ Summon Eggs ✦"}
              </button>
              <p className="text-xs italic" style={{ color: "var(--color-ash)" }}>
                {notice ??
                  "The nest offers new eggs — merge the dragon lines to heal the map."}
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
                    className="mb-0.5 text-sm font-semibold"
                    style={{ color: chain.color }}
                  >
                    {chain.tiers[0].glyph} {chain.title}
                  </p>
                  <p
                    className="mb-2 text-[10px] uppercase"
                    style={{
                      color: "var(--color-mist)",
                      letterSpacing: "0.14em",
                    }}
                  >
                    {chain.family}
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
                                ? `${tier.object} — ${tier.heading}`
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
                🌟 Career Map Complete — view
              </button>
            )}
          </aside>
        </div>

        <p
          className="mt-10 text-center text-xs italic"
          style={{ color: "var(--color-ash)" }}
        >
          Every card is real — drawn from the actual career. No dragons were
          harmed in the hatching of this CV.
        </p>
      </div>

      {/* Drag ghost */}
      {ghost && (
        <div
          className="pointer-events-none fixed z-50"
          style={{
            left: ghost.x,
            top: ghost.y,
            transform: "translate(-50%, -60%) scale(1.15) rotate(3deg)",
            width: "56px",
            height: "56px",
            filter: "drop-shadow(0 12px 8px rgba(21,12,42,0.35))",
          }}
        >
          <ItemToken item={ghost.item} />
        </div>
      )}

      {/* Pending discovery / region banner */}
      {pending && (
        <CardOverlay onClose={dismissModal}>
          {pending.startsWith("region:") ? (
            <RegionCard
              index={Number(pending.split(":")[1])}
              onClose={dismissModal}
            />
          ) : (
            <TierCard entryKey={pending} isNew onClose={dismissModal} />
          )}
        </CardOverlay>
      )}

      {/* Info card */}
      {!pending && info && (
        <CardOverlay onClose={() => setInfo(null)}>
          <TierCard
            entryKey={key(info.chain, info.tier)}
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
              background: "linear-gradient(180deg, #f7ecd2 0%, #efdcb2 100%)",
              border: "3px double var(--color-ink)",
              boxShadow: "0 20px 60px rgba(21,12,42,0.5)",
            }}
          >
            <div className="text-5xl">🌟🐉</div>
            <h2
              className="mt-3"
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "2.2rem",
                lineHeight: 1.1,
              }}
            >
              Career Map Complete
            </h2>
            <p className="mt-2 text-sm font-semibold">
              {PROFILE.name} · {PROFILE.location}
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
              Healed in {game.merges} merges · ✦ {game.clarity} clarity
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={PROFILE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{ background: "var(--color-pumpkin)", color: "#fff8e6" }}
              >
                LinkedIn
              </a>
              <a
                href={PROFILE.links.starboard}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{ background: "var(--color-purple)", color: "#fff8e6" }}
              >
                Starboard Manifest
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
                Full CV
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
      {/* Identity pieces get an occasional soft twinkle */}
      {item.tier === chain.tiers.length - 1 && (
        <>
          <span
            className="mm-twinkle"
            style={{ top: "-6%", right: "0%", color: "#fff8e6", fontSize: 10 }}
          >
            ✦
          </span>
          <span
            className="mm-twinkle"
            style={{
              bottom: "6%",
              left: "-4%",
              color: "#fff8e6",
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

function RegionCard({
  index,
  onClose,
}: {
  index: number;
  onClose: () => void;
}) {
  const region = REGIONS[index];
  return (
    <div
      className="mm-card w-full max-w-md overflow-hidden rounded-xl text-center"
      style={{
        background: "linear-gradient(180deg, #f7ecd2 0%, #efdcb2 100%)",
        border: "3px double var(--color-ink)",
        boxShadow: "0 20px 60px rgba(21,12,42,0.5)",
      }}
    >
      <div
        className="px-6 py-3"
        style={{ background: "var(--color-ink)", color: "var(--color-paper)" }}
      >
        <p className="text-xs uppercase" style={{ letterSpacing: "0.22em" }}>
          ✦ Region healed ✦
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
          Continue
        </button>
      </div>
    </div>
  );
}

function TierCard({
  entryKey,
  isNew = false,
  onClose,
}: {
  entryKey: string;
  isNew?: boolean;
  onClose: () => void;
}) {
  const [chainId, tierStr] = entryKey.split(":");
  const chain = chainById(chainId as ChainId);
  const tier = chain.tiers[Number(tierStr)];
  if (!tier) return null;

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
          {isNew ? "✦ New discovery ✦" : `${chain.title} · ${chain.family}`}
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
              {tier.object} · {tier.cardType} · {tier.region}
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

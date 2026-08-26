// Merge Me:gan — pure game engine.
// Board state, merge resolution, fog/region healing, and nest spawning.
// No React, no rendering: everything here is deterministic given its
// inputs (aside from Math.random in spawn/seeding paths).

import { CHAINS, ChainId, chainById, REGIONS } from "./data";

export const COLS = 7;
export const ROWS = 6;
export const CELLS = COLS * ROWS;

// The island is an organic blob, not a rectangle: these cells are open
// water. They never hold items and cannot be dropped onto.
export const WATER = new Set<number>([0, 1, 6, 13, 21, 35, 41]);
export const isLand = (idx: number) => !WATER.has(idx);

export interface Item {
  id: number;
  chain: ChainId;
  tier: number;
}

export type Board = (Item | null)[];

export interface GameState {
  board: Board;
  unlocked: string[]; // "chain:tier" keys of revealed cards
  clarity: number;
  merges: number;
  queue: string[]; // pending modals: "chain:tier" or "region:N"
}

let nextId = 1;
export const makeItem = (chain: ChainId, tier: number): Item => ({
  id: nextId++,
  chain,
  tier,
});

export const key = (chain: ChainId, tier: number) => `${chain}:${tier}`;

/* ─── Regions & fog ──────────────────────────────────────────────────────── */

// The map heals bottom-up: the bottom row is region 0 (Foundations).
export const regionOfCell = (idx: number) => ROWS - 1 - Math.floor(idx / COLS);

export const regionsOpen = (discoveries: number) =>
  REGIONS.filter((r) => discoveries >= r.threshold).length;

export const isFogged = (idx: number, open: number) =>
  regionOfCell(idx) >= open;

/* ─── Merge logic ────────────────────────────────────────────────────────── */

export function neighbors(i: number): number[] {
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
export function findCluster(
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
export function withUnlock(
  g: GameState,
  chain: ChainId,
  tier: number
): GameState {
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
        if (isLand(idx) && !board[idx]) {
          const c = CHAINS[Math.floor(Math.random() * CHAINS.length)];
          board[idx] = makeItem(c.id, 0);
          seeded++;
        }
      }
    }
  }

  return { ...g, board, unlocked, queue };
}

export function resolveDrop(
  g: GameState,
  from: number,
  to: number | null
): GameState {
  const moving = g.board[from];
  if (!moving || to === null || to === from) return g;
  if (!isLand(to) || isFogged(to, regionsOpen(g.unlocked.length))) return g;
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

/* ─── Spawning ───────────────────────────────────────────────────────────── */

// A helpful nest: first complete an on-board pair into a trio, then top
// up singletons, then fall back to a random low-tier egg. This keeps a
// small board from wedging into unmergeable pairs.
export function spawnItem(g: GameState): GameState {
  const open = CHAINS.filter(
    (c) => !g.unlocked.includes(key(c.id, c.tiers.length - 1))
  );
  if (open.length === 0) return g;
  const openRegions = regionsOpen(g.unlocked.length);
  const empties = g.board
    .map((it, i) => (it || !isLand(i) || isFogged(i, openRegions) ? -1 : i))
    .filter((i) => i >= 0);
  if (empties.length === 0) return g;

  const counts = new Map<string, number>();
  for (const it of g.board) {
    if (it)
      counts.set(key(it.chain, it.tier), (counts.get(key(it.chain, it.tier)) ?? 0) + 1);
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
export function seededGame(): GameState {
  const board: Board = Array(CELLS).fill(null);
  const bottom = (ROWS - 1) * COLS;
  board[bottom + 1] = makeItem("systems", 0);
  board[bottom + 2] = makeItem("systems", 0);
  board[bottom + 3] = makeItem("systems", 0);
  board[bottom + 4] = makeItem("leadership", 0);
  board[bottom + 5] = makeItem("leadership", 0);
  return { board, unlocked: [], clarity: 0, merges: 0, queue: [] };
}

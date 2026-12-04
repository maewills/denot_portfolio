"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bat } from "@/components/illustrations/Bat";
import { fillNodes } from "@/lib/copy/nodes";
import { type SlotKey, type Words } from "@/lib/copy/words";
import { mergeText } from "./copy";
import {
  CHAINS,
  ChainId,
  chainById,
  PROFILE,
  REGIONS,
  TOTAL_DISCOVERIES,
} from "./data";
import { MergeTextProvider } from "./text";
import {
  CELLS,
  COLS,
  GameState,
  Item,
  ROWS,
  findCluster,
  isFogged,
  isLand,
  key,
  regionsOpen,
  resolveDrop,
  seededGame,
  spawnItem,
} from "./engine";
import { CardOverlay, ItemToken, RegionCard, TierCard } from "./cards";

// True Merge Dragons camera: a diamond-isometric ground plane, with
// pieces and flora counter-rotated to stand upright on it.
const ISO = "perspective(1400px) rotateX(55deg) rotateZ(45deg)";
const BILLBOARD = "rotateZ(-45deg) rotateX(-55deg)";
const CLIFF_DEPTH = 30;

// Deterministic flora: standing trees, sprouts, and blooms.
const DECOR: ({ glyph: string; size: number } | null)[] = Array.from(
  { length: CELLS },
  (_, i) =>
    i % 9 === 2
      ? { glyph: "🌳", size: 1.35 }
      : i % 7 === 4
        ? { glyph: "🌱", size: 0.75 }
        : i % 11 === 6
          ? { glyph: "🌼", size: 0.7 }
          : i % 13 === 8
            ? { glyph: "🌷", size: 0.75 }
            : null
);

// Drifting mist blobs hugging the island's watery edges (in-plane %).
const EDGE_MIST = [
  { left: "-4%", top: "-5%", width: "30%", height: "16%" },
  { left: "76%", top: "-6%", width: "26%", height: "14%" },
  { left: "-6%", top: "44%", width: "20%", height: "13%" },
  { left: "82%", top: "78%", width: "24%", height: "14%" },
];

export function MergeGame({ words }: { words: Words }) {
  const text = useMemo(() => mergeText(words), [words]);
  const t = text.t;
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
  // the notice shown under the nest, by its slot
  const [notice, setNotice] = useState<SlotKey | null>(null);
  // Transient motion effects: merge bloom + fog-clearing light sweep.
  const [fx, setFx] = useState<{
    cell: number;
    color: string;
    id: number;
  } | null>(null);
  const [sweep, setSweep] = useState<{ row: number; id: number } | null>(null);
  const [resting, setResting] = useState(false);
  const fxSeq = useRef(0);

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
      } else if (
        (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)
          ?.closest?.("[data-nest]")
      ) {
        // Dropping a piece on the nest releases it: the escape hatch for
        // a board wedged full of unmatchable pieces.
        const cur = gameRef.current;
        if (cur.board[d.from]) {
          const board = cur.board.slice();
          board[d.from] = null;
          setGame({ ...cur, board });
          setNotice("merge.notice.released");
        }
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
    // Local test hook: lets automated playtests drive the same drop
    // routine when pixel-perfect drags miss on the 3D plane.
    if (window.location.hostname === "localhost") {
      (
        window as unknown as { __mmDrop?: (f: number, t: number) => void }
      ).__mmDrop = (from: number, to: number) => {
        const cur = gameRef.current;
        const next = resolveDrop(cur, from, to);
        if (next !== cur) {
          setGame(next);
          fireMotionFx(cur, next, to);
        }
      };
      (
        window as unknown as { __mmDiscard?: (i: number) => void }
      ).__mmDiscard = (idx: number) => {
        const cur = gameRef.current;
        if (cur.board[idx]) {
          const board = cur.board.slice();
          board[idx] = null;
          setGame({ ...cur, board });
        }
      };
    }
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
      setNotice("merge.notice.full");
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
      setNotice("merge.notice.stirs");
      return;
    }
    if (resting) {
      setNotice("merge.notice.resting");
      return;
    }
    const next = spawnItem(cur);
    if (next === cur) {
      setNotice("merge.notice.full");
      return;
    }
    setGame(next);
    fireMotionFx(cur, next, null);
    setNotice("merge.notice.fetched");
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
    <MergeTextProvider text={text}>
    <div
      className="min-h-screen w-full"
      style={{
        background:
          "linear-gradient(180deg, var(--k-f2e4c4) 0%, var(--k-e8d0a0) 55%, var(--k-e0c48e) 100%)",
        color: "var(--color-ink)",
        fontFamily: "var(--font-sans)",
      }}
    >
      <style>{`
        @keyframes mm-pop { 0% { transform: scale(0.3); opacity: 0; } 70% { transform: scale(1.12); } 100% { transform: scale(1); opacity: 1; } }
        @keyframes mm-rise { from { transform: translateY(14px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
        @keyframes mm-drift { 0% { transform: translateX(-7px); } 50% { transform: translateX(9px); } 100% { transform: translateX(-7px); } }
        @keyframes mm-burst { 0% { transform: scale(0.25); opacity: 0.95; } 75% { opacity: 0.45; } 100% { transform: scale(1.9); opacity: 0; } }
        @keyframes mm-healspark { 0% { transform: translateY(8px) scale(0.4); opacity: 0; } 30% { opacity: 1; } 100% { transform: translateY(-16px) scale(1.05); opacity: 0; } }
        @keyframes mm-twinkle { 0%, 90%, 100% { opacity: 0; } 93% { opacity: 0.95; } 96% { opacity: 0.25; } 98% { opacity: 0.7; } }
        @keyframes mm-bob { 0%, 100% { transform: translateY(0) rotate(-2deg); } 50% { transform: translateY(-7px) rotate(2deg); } }
        @keyframes mm-hatch { 0% { transform: scale(0) rotate(-24deg); opacity: 0; } 60% { transform: scale(1.18) rotate(6deg); opacity: 1; } 100% { transform: scale(1) rotate(0deg); opacity: 1; } }
        @keyframes mm-hintpulse { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.18); } }
        .mm-item { animation: mm-pop 0.32s var(--ease-out-expo, ease-out); }
        .mm-card { animation: mm-rise 0.3s ease-out; }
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
            {`← ${t("merge.back")}`}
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
            {text.title}
          </h1>
          <p className="mt-2 text-sm italic" style={{ color: "var(--color-ash)" }}>
            {t("merge.intro")}
          </p>

          {/* Progress */}
          <div className="mx-auto mt-4 flex max-w-md items-center gap-3 text-xs">
            <span style={{ color: "var(--color-pumpkin)" }}>
              ✦ {game.clarity}
            </span>
            <div
              className="h-2 flex-1 overflow-hidden rounded-full"
              style={{ background: "rgb(var(--k-26-15-2) / 0.12)" }}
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
              {game.unlocked.length} / {TOTAL_DISCOVERIES}{` ${t("merge.progress.discoveries")}`}
            </span>
          </div>
        </header>

        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-center">
          {/* Board + nest */}
          <div className="w-full max-w-[560px]">
            {/* Ocean the island floats on */}
            <div
              className="relative w-full overflow-hidden rounded-2xl"
              style={{
                background: `
                  repeating-radial-gradient(ellipse 150px 60px at 22% 24%, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0) 16px, rgba(255,255,255,0) 72px),
                  repeating-radial-gradient(ellipse 180px 72px at 74% 68%, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0) 18px, rgba(255,255,255,0) 84px),
                  linear-gradient(180deg, #4f93c9 0%, #3b7db4 55%, #2f6ba0 100%)`,
                border: "3px double var(--color-ink)",
                boxShadow:
                  "inset 0 0 30px rgb(var(--k-21-12-42) / 0.2), 0 8px 30px rgb(var(--k-26-15-2) / 0.2)",
                paddingTop: "9%",
                paddingBottom: "30%",
              }}
            >
              {/* island shadow on the water */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute"
                style={{
                  left: "13%",
                  right: "11%",
                  top: "38%",
                  height: "44%",
                  background: "rgba(16,42,74,0.32)",
                  borderRadius: "50%",
                  filter: "blur(16px)",
                }}
              />

              {/* Isometric island plane */}
              <div
                className="mx-auto w-[64%]"
                style={{
                  transform: `translate(7%, 9%) ${ISO}`,
                  transformStyle: "preserve-3d",
                }}
              >
                <div
                  className="relative grid w-full select-none"
                  style={{
                    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                    touchAction: "none",
                    transformStyle: "preserve-3d",
                  }}
                >
                  {game.board.map((item, idx) => {
                    const land = isLand(idx);
                    const fog = isFogged(idx, openRegions);
                    const dead = land && fog;
                    const isSource = ghost?.from === idx;
                    const isHover =
                      hover === idx && ghost && idx !== ghost.from && !fog;
                    const row = Math.floor(idx / COLS);
                    const col = idx % COLS;
                    if (!land) {
                      // Open water: part of the grid, never part of the island.
                      return (
                        <div
                          key={idx}
                          data-idx={idx}
                          data-fog
                          className="relative aspect-square"
                          style={{ pointerEvents: "none" }}
                        />
                      );
                    }
                    // Cliff faces wherever the island meets water or its
                    // front edges: the silhouette builds itself.
                    const faceBelow =
                      row === ROWS - 1 || !isLand(idx + COLS);
                    const faceRight = col === COLS - 1 || !isLand(idx + 1);
                    const ring =
                      isHover && mergeHint === "merge"
                        ? "0 0 0 3px rgba(255,255,255,0.95) inset, 0 0 12px rgb(var(--k-240-120-32) / 0.8)"
                        : isHover
                          ? "0 0 0 3px rgba(255,255,255,0.85) inset"
                          : "inset 0 0 0 1px rgb(var(--k-26-15-2) / 0.05)";
                    const meadow = (row + col) % 2 ? "#66c23a" : "#74ce46";
                    const deadland = (row + col) % 2 ? "#3d3d45" : "#46464f";
                    return (
                      <div
                        key={idx}
                        data-idx={idx}
                        data-fog={fog || undefined}
                        onPointerDown={
                          item && !fog ? startDrag(idx) : undefined
                        }
                        className={`relative flex aspect-square items-center justify-center${
                          isHover && mergeHint === "merge" ? " mm-hint" : ""
                        }`}
                        style={{
                          borderRadius: "3px",
                          transformStyle: "preserve-3d",
                          background: isHover
                            ? "#9ade6f"
                            : dead
                              ? deadland
                              : meadow,
                          backgroundImage: dead
                            ? undefined
                            : "repeating-linear-gradient(105deg, rgba(255,255,255,0.05) 0px, rgba(255,255,255,0.05) 2px, rgba(255,255,255,0) 2px, rgba(255,255,255,0) 7px)",
                          boxShadow: ring,
                          cursor: item && !fog ? "grab" : "default",
                          opacity: isSource ? 0.35 : 1,
                        }}
                      >
                        {/* cliff face toward the viewer (grid-down edge) */}
                        {faceBelow && (
                          <span
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              left: -1,
                              right: -1,
                              top: "100%",
                              height: CLIFF_DEPTH,
                              transform: "rotateX(-90deg)",
                              transformOrigin: "50% 0%",
                              pointerEvents: "none",
                              background: `
                                radial-gradient(circle at 30% 62%, #a09a8c 0 3px, rgba(0,0,0,0) 4px),
                                radial-gradient(circle at 72% 80%, #8d877a 0 4px, rgba(0,0,0,0) 5px),
                                linear-gradient(180deg, ${dead ? "#3a3a41" : "#59a832"} 0%, ${dead ? "#33333a" : "#59a832"} 12%, #8a5f36 16%, #6e4826 55%, #563619 100%)`,
                            }}
                          />
                        )}
                        {/* cliff face on the grid-right edge */}
                        {faceRight && (
                          <span
                            aria-hidden="true"
                            style={{
                              position: "absolute",
                              top: -1,
                              bottom: -1,
                              left: "100%",
                              width: CLIFF_DEPTH,
                              transform: "rotateY(90deg)",
                              transformOrigin: "0% 50%",
                              pointerEvents: "none",
                              background: `
                                radial-gradient(circle at 60% 30%, #948e81 0 3px, rgba(0,0,0,0) 4px),
                                radial-gradient(circle at 35% 75%, #7f796d 0 4px, rgba(0,0,0,0) 5px),
                                linear-gradient(90deg, ${dead ? "#313138" : "#4d9629"} 0%, ${dead ? "#2c2c33" : "#4d9629"} 12%, #7a512c 16%, #5c3a1e 60%, #47280f 100%)`,
                            }}
                          />
                        )}
                        {/* flora stands upright; silhouetted on dead land */}
                        {DECOR[idx] && !item && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 flex items-end justify-center"
                            style={{
                              transform: BILLBOARD,
                              transformOrigin: "50% 82%",
                            }}
                          >
                            <span
                              style={{
                                fontSize: `${DECOR[idx]!.size}rem`,
                                lineHeight: 1,
                                filter: dead
                                  ? "grayscale(1) brightness(0.3)"
                                  : "drop-shadow(0 2px 2px rgb(var(--k-21-12-42) / 0.35))",
                                transform: "translateY(-12%)",
                              }}
                            >
                              {DECOR[idx]!.glyph}
                            </span>
                          </div>
                        )}
                        {!fog && item && (
                          <>
                            {/* ground shadow, lying on the plane */}
                            <span
                              aria-hidden="true"
                              className="absolute"
                              style={{
                                bottom: "8%",
                                width: "58%",
                                height: "20%",
                                background: "rgb(var(--k-21-12-42) / 0.3)",
                                borderRadius: "50%",
                                filter: "blur(2px)",
                                pointerEvents: "none",
                              }}
                            />
                            {/* billboard the piece so it stands on the tile;
                                it keeps pointer events so grabbing the piece
                                resolves to its own tile */}
                            <div
                              className="flex h-full w-full items-center justify-center"
                              style={{
                                transform: `translateY(-10%) ${BILLBOARD}`,
                                transformOrigin: "50% 90%",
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
                                boxShadow: "0 0 14px rgb(var(--k-255-248-230) / 0.8)",
                                animation: "mm-burst 0.6s ease-out forwards",
                              }}
                            />
                            <span
                              style={{
                                position: "absolute",
                                color: "var(--k-fff8e6)",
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

                  {/* Green heal sparkles over freshly restored land */}
                  {sweep && (
                    <div
                      key={sweep.id}
                      aria-hidden="true"
                      className="pointer-events-none absolute"
                      style={{
                        left: 0,
                        right: 0,
                        top: `${((sweep.row / ROWS) * 100).toFixed(3)}%`,
                        height: `${(100 / ROWS).toFixed(3)}%`,
                        zIndex: 6,
                      }}
                    >
                      {[8, 22, 38, 55, 71, 86].map((pct, i) => (
                        <span
                          key={pct}
                          style={{
                            position: "absolute",
                            left: `${pct}%`,
                            bottom: "10%",
                            color: "#8df05f",
                            fontSize: i % 2 ? "0.8rem" : "1.05rem",
                            textShadow: "0 0 8px #5ad431",
                            animation: `mm-healspark 1.1s ease-out ${
                              i * 0.09
                            }s forwards`,
                            opacity: 0,
                          }}
                        >
                          ✦
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Mist bank resting on the dead-land boundary */}
                  {openRegions < REGIONS.length && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0"
                      style={{
                        top: `${(
                          ((ROWS - openRegions - 1.15) / ROWS) *
                          100
                        ).toFixed(3)}%`,
                        height: `${(100 / ROWS) * 1.1}%`,
                        transition: "top 0.9s ease-in-out",
                        zIndex: 5,
                      }}
                    >
                      {[
                        { left: "0%", width: "30%", delay: "0s" },
                        { left: "32%", width: "34%", delay: "-3s" },
                        { left: "68%", width: "30%", delay: "-6s" },
                      ].map((m) => (
                        <span
                          key={m.left}
                          style={{
                            position: "absolute",
                            left: m.left,
                            top: "12%",
                            width: m.width,
                            height: "70%",
                            background: "rgb(var(--k-250-248-240) / 0.55)",
                            borderRadius: "9999px",
                            filter: "blur(6px)",
                            animation: `mm-drift 11s ease-in-out ${m.delay} infinite`,
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* Mist hugging the island's edges */}
                  {EDGE_MIST.map((m) => (
                    <span
                      key={`${m.left}-${m.top}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute"
                      style={{
                        ...m,
                        background: "rgb(var(--k-250-248-240) / 0.35)",
                        borderRadius: "9999px",
                        filter: "blur(8px)",
                        animation: "mm-drift 13s ease-in-out infinite",
                        zIndex: 5,
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* The helper familiar, perched over the sky */}
              <button
                type="button"
                onClick={familiarFetch}
                className="absolute"
                title={
                  hatched
                    ? t("merge.familiar.ready")
                    : t("merge.familiar.egg")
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
                  color: "var(--k-2c1d0a)",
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
                      filter: "drop-shadow(0 4px 4px rgb(var(--k-21-12-42) / 0.3))",
                    }}
                  >
                    🥚
                  </span>
                )}
              </button>
            </div>

            {/* Region strip */}
            <div className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px]">
              {text.regions.map((r, i) => {
                const healed = i < openRegions;
                return (
                  <span
                    key={i}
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
                🌫 {fillNodes(t("merge.region.waiting"), { region: text.regions[openRegions].name, threshold: text.regions[openRegions].threshold })}
              </p>
            )}

            {/* Nest */}
            <div className="mt-4 flex flex-col items-center gap-2">
              <button
                onClick={summon}
                disabled={nestDone}
                data-nest
                className="rounded-full px-8 py-3 text-sm font-semibold tracking-wide transition-transform active:scale-95 disabled:opacity-50"
                style={{
                  background: nestDone
                    ? "var(--color-ash)"
                    : "linear-gradient(135deg, var(--color-pumpkin), var(--color-pumpkin-glow))",
                  color: "var(--k-fff8e6)",
                  boxShadow: "0 4px 16px rgb(var(--k-196-82-10) / 0.4)",
                  letterSpacing: "0.08em",
                }}
              >
                {nestDone ? t("merge.nest.done") : `✦ ${t("merge.nest.summon")} ✦`}
              </button>
              <p className="text-xs italic" style={{ color: "var(--color-ash)" }}>
                {notice ? t(notice) : t("merge.nest.hint")}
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
              {t("merge.chronicle.title")}
            </h2>
            <div className="flex flex-col gap-3">
              {text.chains.map((chain) => (
                <div
                  key={chain.id}
                  className="rounded-lg p-3"
                  style={{
                    background: "rgb(var(--k-242-228-196) / 0.6)",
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
                      const tierNo = i + 1;
                      const open = game.unlocked.includes(key(chain.id, tierNo));
                      return (
                        <li key={tierNo}>
                          <button
                            disabled={!open}
                            onClick={() =>
                              setInfo({ chain: chain.id, tier: tierNo })
                            }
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
                                ? `${tier.object}: ${tier.heading}`
                                : t("merge.chronicle.locked")}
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
                {`🌟 ${t("merge.complete.view")}`}
              </button>
            )}
          </aside>
        </div>

        <p
          className="mt-10 text-center text-xs italic"
          style={{ color: "var(--color-ash)" }}
        >
          {t("merge.footnote")}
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
            filter: "drop-shadow(0 12px 8px rgb(var(--k-21-12-42) / 0.35))",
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
              background: "linear-gradient(180deg, var(--k-f7ecd2) 0%, var(--k-efdcb2) 100%)",
              border: "3px double var(--color-ink)",
              boxShadow: "0 20px 60px rgb(var(--k-21-12-42) / 0.5)",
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
              {t("merge.finale.title")}
            </h2>
            <p className="mt-2 text-sm font-semibold">
              {text.profile.name} · {text.profile.location}
            </p>
            <p
              className="mt-3 text-sm"
              style={{ color: "var(--color-charcoal)", lineHeight: 1.7 }}
            >
              {text.profile.summary}
            </p>
            <p
              className="mt-3 text-xs italic"
              style={{ color: "var(--color-ash)" }}
            >
              {text.profile.quote}
            </p>
            <p className="mt-2 text-xs" style={{ color: "var(--color-ash)" }}>
              {fillNodes(t("merge.finale.healed"), { merges: game.merges, clarity: game.clarity })}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <a
                href={PROFILE.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{ background: "var(--color-pumpkin)", color: "var(--k-fff8e6)" }}
              >
                {t("merge.finale.linkedin")}
              </a>
              <a
                href={PROFILE.links.starboard}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full px-5 py-2 text-sm font-semibold"
                style={{ background: "var(--color-purple)", color: "var(--k-fff8e6)" }}
              >
                {t("merge.finale.starboard")}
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
                {t("merge.finale.portfolio")}
              </a>
            </div>
            <button
              onClick={() => setShowFinale(false)}
              className="mt-4 text-xs underline opacity-70 hover:opacity-100"
            >
              {t("merge.finale.keepMerging")}
            </button>
          </div>
        </CardOverlay>
      )}
    </div>
    </MergeTextProvider>
  );
}

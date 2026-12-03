"use client";

import { useEffect, useRef } from "react";
import { FallingLeaves } from "@/components/FallingLeaves";
import { DRIFT_LASTS_MS, WAVES, advance, driftOpacity } from "@/lib/season/drift";
import { FALLING_ART, makeBlossom, makeSnowball } from "@/lib/season/sprites";
import { useSeason } from "@/lib/season/store";
import type { Season } from "@/lib/season/season";

/**
 * What drifts across the home page.
 *
 *   autumn  the leaves (FallingLeaves)
 *   winter  snowballs and a few snowflakes in three depths (the owner's artwork)
 *   spring  watercolour cherry blossoms and loose petals (the owner's artwork)
 *   summer  dandelion seeds, rising (the owner's artwork)
 *
 * Leaves, snow and blossom fall in two waves, then stop; the seeds rise for
 * about nine seconds (src/lib/season/drift.ts). The other three are drawn on
 * one canvas. Reduced motion draws nothing.
 */

type Kind = "ball" | "petal" | "seed";

/** How many pieces a desktop gets; a phone gets half. */
export const PARTICLE_PROFILE: Record<Exclude<Season, "autumn">, { kind: Kind; count: number }> = {
  winter: { kind: "ball", count: 46 },
  spring: { kind: "petal", count: 26 },
  summer: { kind: "seed", count: 22 },
};

interface Piece {
  x: number; y: number; phase: number; rot: number; size: number;
  vy: number; sway: number; spin: number; alpha: number;
  img?: HTMLCanvasElement | HTMLImageElement; whole?: boolean;
  /** Which fall this is: those on screen at the start are the first wave. */
  wave: number;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function Drift({ season, zIndex }: { season: Exclude<Season, "autumn">; zIndex: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { kind, count } = PARTICLE_PROFILE[season];
    // Over at the latest by DRIFT_LASTS_MS (fading away first), or sooner once
    // every piece has made its last fall; then the canvas stops drawing.
    const lastsMs = DRIFT_LASTS_MS[season];

    // The owner's artwork where there is some (FALLING_ART), else the drawn stand-in.
    const art = FALLING_ART[season];
    const balls = kind === "ball" && !art ? Array.from({ length: 5 }, (_, i) => [makeSnowball(31 + i * 17, 0), makeSnowball(31 + i * 17, 2.2)]) : [];
    const load = (src: string) => {
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      return img;
    };
    const blooms: (HTMLCanvasElement | HTMLImageElement)[] = art
      ? art.large.map(load)
      : kind === "petal" ? Array.from({ length: 5 }, (_, i) => makeBlossom(201 + i * 13, false)) : [];
    const loose: (HTMLCanvasElement | HTMLImageElement)[] = art
      ? art.small.map(load)
      : kind === "petal" ? Array.from({ length: 5 }, (_, i) => makeBlossom(301 + i * 13, true)) : [];

    let width = 0;
    let height = 0;
    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const spawn = (anywhere: boolean, wave = 1): Piece => {
      const piece: Piece = {
        x: rnd(-40, width + 40), y: 0, phase: rnd(0, 6.28), rot: rnd(0, 6.28),
        size: 10, vy: 1, sway: 1, spin: 0, alpha: 1, wave,
      };
      piece.y = anywhere ? rnd(0, height) : kind === "seed" ? height + 30 : -70;
      if (kind === "ball") {
        const depth = Math.random();
        const far = depth < 0.45;
        const near = depth > 0.94;
        piece.size = 0.5 * (near ? rnd(26, 38) : far ? rnd(3.5, 7) : rnd(9, 19));
        if (art) {
          // about one in three is a snowflake; the rest are snowballs
          piece.whole = Math.random() > 0.33;
          const set = piece.whole ? blooms : loose;
          piece.img = set[Math.floor(rnd(0, set.length))];
          if (!piece.whole) piece.size *= 1.5;
        } else {
          piece.img = balls[Math.floor(rnd(0, 5))][far || near ? 1 : 0];
        }
        piece.vy = near ? rnd(1.5, 2.1) : far ? rnd(0.35, 0.6) : rnd(0.75, 1.25);
        piece.sway = rnd(0.15, 0.45);
        piece.spin = rnd(-0.012, 0.012);
        piece.alpha = far ? 0.75 : near ? 0.8 : 1;
      } else if (kind === "petal") {
        piece.whole = Math.random() < 0.55;
        piece.whole = art ? Math.random() < 0.3 : piece.whole;
        const set = piece.whole ? blooms : loose;
        piece.img = set[Math.floor(rnd(0, set.length))];
        piece.size = art ? (piece.whole ? rnd(30, 50) : rnd(14, 26)) : piece.whole ? rnd(26, 44) : rnd(12, 20);
        piece.vy = rnd(0.4, 0.85);
        piece.sway = rnd(0.9, 2);
        piece.spin = rnd(-0.02, 0.02);
        piece.alpha = rnd(0.7, 0.95);
      } else {
        piece.size = art ? rnd(30, 54) : rnd(6, 12);
        if (art) piece.img = blooms[Math.floor(rnd(0, blooms.length))];
        piece.alpha = rnd(0.75, 1);
        piece.vy = -rnd(0.25, 0.6);
        piece.sway = rnd(0.5, 1.2);
      }
      return piece;
    };

    size();
    let pieces = Array.from({ length: Math.round(count * (width < 700 ? 0.5 : 1)) }, () => spawn(true));
    pieces.sort((a, b) => a.size - b.size);

    let frame = 0;
    // The drift's own clock: only time with frames drawn counts.
    let elapsed = 0;
    let last = performance.now();
    const draw = (now: number) => {
      elapsed = advance(elapsed, last, now);
      last = now;
      const opacity = driftOpacity(elapsed, lastsMs);
      ctx.clearRect(0, 0, width, height);
      if (opacity === 0 || pieces.length === 0) {
        // Over: nothing more is drawn, and no more frames are asked for.
        canvas.dataset.drift = "over";
        return;
      }
      const t = now / 1000;
      pieces = pieces.flatMap((p) => {
        p.y += p.vy;
        p.x += Math.sin(t * p.sway + p.phase) * p.sway * 0.6;
        p.rot += p.spin;
        // Off the page: it comes round again for the next wave, unless that
        // was its last fall or the drift is fading out.
        if (p.y > height + 90 || p.y < -100 || p.x < -120 || p.x > width + 120) {
          return p.wave < WAVES && opacity === 1 ? [spawn(false, p.wave + 1)] : [];
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        if (kind === "ball" && p.img) {
          ctx.rotate(p.rot);
          ctx.globalAlpha = p.alpha * opacity;
          if (art) {
            const iw = p.img.width;
            const ih = p.img.height;
            if (iw && ih) {
              const k = (p.size * 2) / Math.max(iw, ih);
              ctx.drawImage(p.img, (-iw * k) / 2, (-ih * k) / 2, iw * k, ih * k);
            }
          } else {
            const d = (p.size * 2 * 88) / 60;
            ctx.drawImage(p.img, -d / 2, -d / 2, d, d);
          }
        } else if (kind === "petal" && p.img) {
          ctx.rotate(p.rot);
          ctx.scale(1, p.whole ? 0.8 + 0.2 * Math.sin(t * 0.9 + p.phase) : 0.5 + 0.5 * Math.sin(t * 1.4 + p.phase));
          ctx.globalAlpha = p.alpha * opacity;
          // artwork keeps its own shape: the long side is p.size; one still loading is skipped
          const iw = p.img.width;
          const ih = p.img.height;
          if (iw && ih) {
            const k = p.size / Math.max(iw, ih);
            ctx.drawImage(p.img, (-iw * k) / 2, (-ih * k) / 2, iw * k, ih * k);
          }
        } else if (kind === "seed" && p.img) {
          // the illustrated seed hangs from its hairs and rocks as it rises
          ctx.rotate(Math.sin(t * p.sway + p.phase) * 0.35);
          ctx.globalAlpha = p.alpha * opacity;
          const iw = p.img.width;
          const ih = p.img.height;
          if (iw && ih) {
            const k = p.size / Math.max(iw, ih);
            ctx.drawImage(p.img, (-iw * k) / 2, (-ih * k) / 2, iw * k, ih * k);
          }
        } else {
          // a dandelion seed: a stalk, a fan of hairs, the seed itself
          ctx.rotate(Math.sin(t * p.sway + p.phase) * 0.35);
          ctx.strokeStyle = "#4A3B30";
          ctx.fillStyle = "#4A3B30";
          ctx.globalAlpha = 0.6 * opacity;
          ctx.lineWidth = 0.7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(0, p.size * 1.3);
          ctx.lineTo(0, 0);
          ctx.stroke();
          for (let k = -4; k <= 4; k++) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.sin(k * 0.34) * p.size, -Math.cos(k * 0.34) * p.size);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.ellipse(0, p.size * 1.4, 1.1, 2.4, 0, 0, 6.3);
          ctx.fill();
        }
        ctx.restore();
        return [p];
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", size);
    };
  }, [season]);

  return (
    <canvas
      ref={ref}
      data-season-particles={season}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex }}
    />
  );
}

export function SeasonalParticles({ isMobile }: { isMobile: boolean }) {
  const season = useSeason();
  // Autumn: the same component, props and stacking as before seasons existed.
  if (season === "autumn") return <FallingLeaves isFixed count={isMobile ? 20 : 40} minSize={24} maxSize={82} zIndex={12} />;
  return <Drift key={season} season={season} zIndex={12} />;
}

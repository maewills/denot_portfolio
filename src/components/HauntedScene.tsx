"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import * as THREE from "three";
import { isMobileWidth } from "@/lib/hooks/use-is-mobile";

/* ─────────────────────────────────────────────────────────────────────────── */
/*  HauntedScene: Three.js WebGL depth canvas                                */
/*  Layers: starfield · fog particles · floating bats · mouse parallax        */
/* ─────────────────────────────────────────────────────────────────────────── */

const COARSE_POINTER = "(pointer: coarse)";

function subscribeToPointer(onChange: () => void) {
  const query = window.matchMedia(COARSE_POINTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function HauntedScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Samsung Galaxy displays can show a black overlay with mix-blend-mode: screen on WebGL,
  // so touch devices use normal blend mode. The server can't tell, so it draws "screen".
  const isTouch = useSyncExternalStore(
    subscribeToPointer,
    () => window.matchMedia(COARSE_POINTER).matches,
    () => false,
  );
  const blendMode = isTouch ? "normal" : "screen";

  useEffect(() => {
    if (typeof window === "undefined") return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // ── WebGL availability check (Samsung / low-end Android may lack it) ──
    const isWebGLAvailable = (() => {
      try {
        const testCanvas = document.createElement("canvas");
        return !!(
          window.WebGLRenderingContext &&
          (testCanvas.getContext("webgl") || testCanvas.getContext("experimental-webgl"))
        );
      } catch {
        return false;
      }
    })();

    if (!isWebGLAvailable) return; // Silently skip: CSS backgrounds handle the look

    const isMobile = isMobileWidth();

    // ── Renderer ─────────────────────────────────────────────────────────
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: "default", // "high-performance" can fail on Samsung Adreno GPUs
      });
    } catch {
      return; // WebGL context creation failed: skip gracefully
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);

    // ── Camera ────────────────────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 0, 6);

    // ── Scene ─────────────────────────────────────────────────────────────
    const scene = new THREE.Scene();

    // ── Stars ─────────────────────────────────────────────────────────────
    const starCount = isMobile ? 200 : 600; // Fewer particles on mobile
    const starPositions = new Float32Array(starCount * 3);
    const starSizes = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3 + 0] = (Math.random() - 0.5) * 24;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 4 - 3;
      starSizes[i] = Math.random() * 1.5 + 0.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute("size", new THREE.BufferAttribute(starSizes, 1));

    const starMat = new THREE.PointsMaterial({
      color: 0xd4b860,
      size: 0.04,
      transparent: true,
      opacity: 0.7,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // ── Fog particles (ash/mist) ──────────────────────────────────────────
    const fogCount = isMobile ? 50 : 200; // Reduced on mobile for performance
    const fogPositions = new Float32Array(fogCount * 3);
    for (let i = 0; i < fogCount; i++) {
      fogPositions[i * 3 + 0] = (Math.random() - 0.5) * 20;
      fogPositions[i * 3 + 1] = (Math.random() - 0.5) * 12;
      fogPositions[i * 3 + 2] = (Math.random() - 0.5) * 2 - 1;
    }
    const fogGeo = new THREE.BufferGeometry();
    fogGeo.setAttribute("position", new THREE.BufferAttribute(fogPositions, 3));
    const fogMat = new THREE.PointsMaterial({
      color: 0xc8a868,
      size: 0.12,
      transparent: true,
      opacity: 0.08,
      sizeAttenuation: true,
    });
    const fogParticles = new THREE.Points(fogGeo, fogMat);
    scene.add(fogParticles);

    // ── Floating orb lights ───────────────────────────────────────────────
    const orbData: { mesh: THREE.Mesh; speed: number; offset: number }[] = [];
    const orbGeometry = new THREE.SphereGeometry(0.06, 8, 8);

    const orbCount = isMobile ? 5 : 12; // Fewer orbs on mobile
    for (let i = 0; i < orbCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? 0xc4520a : i % 3 === 1 ? 0xd4b860 : 0x8b4aaf,
        transparent: true,
        opacity: Math.random() * 0.4 + 0.15,
      });
      const orb = new THREE.Mesh(orbGeometry, mat);
      orb.position.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 2
      );
      scene.add(orb);
      orbData.push({ mesh: orb, speed: Math.random() * 0.4 + 0.2, offset: Math.random() * Math.PI * 2 });
    }

    // ── Mouse parallax state ──────────────────────────────────────────────
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", handleMouseMove, { passive: true });

    // ── Resize ────────────────────────────────────────────────────────────
    const handleResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize, { passive: true });

    // ── Animation loop ────────────────────────────────────────────────────
    let frameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Smooth mouse follow
      targetX += (mouseX - targetX) * 0.04;
      targetY += (mouseY - targetY) * 0.04;

      // Stars: slow drift
      stars.rotation.z = t * 0.008;
      stars.position.x = targetX * 0.15;
      stars.position.y = targetY * 0.1;

      // Fog: gentle sway
      fogParticles.position.x = Math.sin(t * 0.18) * 0.2 + targetX * 0.05;
      fogParticles.position.y = Math.cos(t * 0.12) * 0.12 + targetY * 0.05;

      // Orbs: float in ellipses
      orbData.forEach(({ mesh, speed, offset }) => {
        mesh.position.y += Math.sin(t * speed + offset) * 0.001;
        mesh.position.x += Math.cos(t * speed * 0.7 + offset) * 0.0005;
        (mesh.material as THREE.MeshBasicMaterial).opacity =
          0.15 + Math.abs(Math.sin(t * speed + offset)) * 0.35;
      });

      // Subtle camera parallax
      camera.position.x += (targetX * 0.25 - camera.position.x) * 0.03;
      camera.position.y += (targetY * 0.18 - camera.position.y) * 0.03;
      camera.lookAt(scene.position);

      renderer.render(scene, camera);
    };
    animate();

    // ── Cleanup ───────────────────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      starGeo.dispose();
      starMat.dispose();
      fogGeo.dispose();
      fogMat.dispose();
      orbGeometry.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        opacity: blendMode === "normal" ? 0.35 : 0.55, // Slightly less opacity on touch (no screen blend boost)
        mixBlendMode: blendMode,
        zIndex: 3,
      }}
    />
  );
}

import {
  BufferAttribute,
  BufferGeometry,
  Clock,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  WebGLRenderer,
} from "three";

/**
 * The night over the hero, in WebGL: stars, mist and drifting lights.
 * HauntedScene.tsx loads this, and three.js with it, only once it knows the
 * browser has WebGL, so a visitor without it never downloads the renderer.
 */

/**
 * A cloud of points scattered at random in a box `spread` wide, tall and
 * deep, its middle pushed `zOffset` back. Stars and mist are each one.
 */
function pointCloud(count: number, [x, y, z, zOffset]: [number, number, number, number], material: PointsMaterial, sizes?: Float32Array): Points<BufferGeometry, PointsMaterial> {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * x;
    positions[i * 3 + 1] = (Math.random() - 0.5) * y;
    positions[i * 3 + 2] = (Math.random() - 0.5) * z + zOffset;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  if (sizes) geometry.setAttribute("size", new BufferAttribute(sizes, 1));
  return new Points(geometry, material);
}

/**
 * Starts the night on `canvas`, lighter on a phone (`isMobile`). Returns
 * what the window's pointer and size are handed to (HauntedScene listens
 * from the moment it is drawn, so the canvas hears a resize in the order it
 * always has), and what stops it and gives back everything it made; or
 * undefined where the
 * browser will not make a WebGL context after all.
 */
export type Night = { pointer: (e: MouseEvent) => void; resize: () => void; stop: () => void };

export function startNight(canvas: HTMLCanvasElement, isMobile: boolean): Night | undefined {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "default", // "high-performance" can fail on Samsung Adreno GPUs
    });
  } catch {
    return undefined; // WebGL context creation failed: skip gracefully
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const camera = new PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 6);

  const scene = new Scene();

  const starCount = isMobile ? 200 : 600; // Fewer particles on mobile
  const starSizes = Float32Array.from({ length: starCount }, () => Math.random() * 1.5 + 0.5);
  const stars = pointCloud(
    starCount,
    [24, 16, 4, -3],
    new PointsMaterial({ color: 0xd4b860, size: 0.04, transparent: true, opacity: 0.7, sizeAttenuation: true }),
    starSizes,
  );
  scene.add(stars);

  const fogCount = isMobile ? 50 : 200; // Reduced on mobile for performance
  const fogParticles = pointCloud(
    fogCount,
    [20, 12, 2, -1],
    new PointsMaterial({ color: 0xc8a868, size: 0.12, transparent: true, opacity: 0.08, sizeAttenuation: true }),
  );
  scene.add(fogParticles);

  const orbData: { mesh: Mesh<SphereGeometry, MeshBasicMaterial>; speed: number; offset: number }[] = [];
  const orbGeometry = new SphereGeometry(0.06, 8, 8);

  const orbCount = isMobile ? 5 : 12; // Fewer orbs on mobile
  for (let i = 0; i < orbCount; i++) {
    const mat = new MeshBasicMaterial({
      color: i % 3 === 0 ? 0xc4520a : i % 3 === 1 ? 0xd4b860 : 0x8b4aaf,
      transparent: true,
      opacity: Math.random() * 0.4 + 0.15,
    });
    const orb = new Mesh(orbGeometry, mat);
    orb.position.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 2);
    scene.add(orb);
    orbData.push({ mesh: orb, speed: Math.random() * 0.4 + 0.2, offset: Math.random() * Math.PI * 2 });
  }

  let mouseX = 0;
  let mouseY = 0;
  let targetX = 0;
  let targetY = 0;

  const handleMouseMove = (e: MouseEvent) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
  };

  const handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  let frameId: number;
  const clock = new Clock();

  const animate = () => {
    frameId = requestAnimationFrame(animate);
    const t = clock.getElapsedTime();

    targetX += (mouseX - targetX) * 0.04;
    targetY += (mouseY - targetY) * 0.04;

    stars.rotation.z = t * 0.008;
    stars.position.x = targetX * 0.15;
    stars.position.y = targetY * 0.1;

    fogParticles.position.x = Math.sin(t * 0.18) * 0.2 + targetX * 0.05;
    fogParticles.position.y = Math.cos(t * 0.12) * 0.12 + targetY * 0.05;

    orbData.forEach(({ mesh, speed, offset }) => {
      mesh.position.y += Math.sin(t * speed + offset) * 0.001;
      mesh.position.x += Math.cos(t * speed * 0.7 + offset) * 0.0005;
      mesh.material.opacity = 0.15 + Math.abs(Math.sin(t * speed + offset)) * 0.35;
    });

    camera.position.x += (targetX * 0.25 - camera.position.x) * 0.03;
    camera.position.y += (targetY * 0.18 - camera.position.y) * 0.03;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  };
  animate();

  const stop = () => {
    cancelAnimationFrame(frameId);
    for (const cloud of [stars, fogParticles]) {
      cloud.geometry.dispose();
      cloud.material.dispose();
    }
    // each orb has a material of its own; they share one sphere
    orbData.forEach(({ mesh }) => mesh.material.dispose());
    orbGeometry.dispose();
    renderer.dispose();
  };
  return { pointer: handleMouseMove, resize: handleResize, stop };
}

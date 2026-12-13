"use client";

import { useEffect, useRef } from "react";

/**
 * Real WebGL hero scene (Three.js, lazily imported client-side only):
 * a large glossy coin rotating in 3D, token spheres orbiting it on a
 * tilted ring, and a particle starfield for depth. Mouse parallax +
 * scroll rotation. Falls back silently to the CSS hero background if
 * WebGL is unavailable; static single frame under reduced motion.
 */
export default function Hero3D() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch {
        return; // CSS background stays as fallback
      }
      if (disposed || !hostRef.current) return;

      let renderer: import("three").WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // no WebGL: CSS fallback
      }

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const isSmall = () => host.clientWidth < 700;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall() ? 1.5 : 2));
      renderer.domElement.className = "hero-3d-canvas";
      renderer.domElement.setAttribute("aria-hidden", "true");
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 0, 8.2);

      // Lights: purple key, green fill, white rim.
      scene.add(new THREE.AmbientLight(0x8f9bff, 0.55));
      const key = new THREE.PointLight(0x9945ff, 90, 40);
      key.position.set(-5, 4, 6);
      scene.add(key);
      const fill = new THREE.PointLight(0x14f195, 70, 40);
      fill.position.set(6, -3, 5);
      scene.add(fill);
      const rim = new THREE.DirectionalLight(0xffffff, 1.6);
      rim.position.set(2, 6, 8);
      scene.add(rim);

      const world = new THREE.Group();
      scene.add(world);

      // ---- Coin face texture: purple->green radial gradient, ring, bars ----
      const makeFace = () => {
        const c = document.createElement("canvas");
        c.width = c.height = 1024;
        const g = c.getContext("2d")!;
        const grad = g.createRadialGradient(380, 340, 60, 512, 512, 540);
        grad.addColorStop(0, "#c9a5ff");
        grad.addColorStop(0.35, "#9945ff");
        grad.addColorStop(0.72, "#2b1a5e");
        grad.addColorStop(1, "#0c2e22");
        g.fillStyle = grad;
        g.fillRect(0, 0, 1024, 1024);
        // inner ring
        g.strokeStyle = "rgba(20,241,149,0.85)";
        g.lineWidth = 14;
        g.beginPath();
        g.arc(512, 512, 430, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = "rgba(255,255,255,0.35)";
        g.lineWidth = 4;
        g.beginPath();
        g.arc(512, 512, 396, 0, Math.PI * 2);
        g.stroke();
        // three slanted bars (Solana-flavoured mark)
        const bar = (y: number, flip: boolean) => {
          const bg = g.createLinearGradient(300, y, 730, y);
          bg.addColorStop(0, flip ? "#14f195" : "#9945ff");
          bg.addColorStop(1, flip ? "#9945ff" : "#14f195");
          g.fillStyle = bg;
          g.beginPath();
          const x0 = flip ? 360 : 300;
          const x1 = flip ? 730 : 670;
          g.moveTo(x0, y);
          g.lineTo(x1, y);
          g.lineTo(x1 - 60, y + 78);
          g.lineTo(x0 - 60, y + 78);
          g.closePath();
          g.fill();
        };
        bar(330, false);
        bar(470, true);
        bar(610, false);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
      };

      const faceTex = makeFace();
      const faceMat = new THREE.MeshStandardMaterial({
        map: faceTex,
        metalness: 0.55,
        roughness: 0.28,
        emissive: 0x1a0b38,
        emissiveIntensity: 0.55,
      });
      const edgeMat = new THREE.MeshStandardMaterial({
        color: 0xffc857,
        metalness: 1,
        roughness: 0.22,
        emissive: 0x3a2400,
        emissiveIntensity: 0.4,
      });
      // Cylinder axis is Y; rotate so the round faces look at the camera.
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.22, 96),
        [edgeMat, faceMat, faceMat]
      );
      coin.rotation.x = Math.PI / 2;
      const coinGroup = new THREE.Group();
      coinGroup.add(coin);
      // glowing rim torus around the coin
      const rimRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.56, 0.035, 16, 128),
        new THREE.MeshStandardMaterial({
          color: 0x14f195,
          emissive: 0x14f195,
          emissiveIntensity: 1.4,
          metalness: 0.4,
          roughness: 0.3,
        })
      );
      coinGroup.add(rimRing);
      world.add(coinGroup);

      // ---- Orbit ring + token spheres ----
      const orbit = new THREE.Group();
      orbit.rotation.x = 1.15;
      orbit.rotation.y = -0.35;
      const orbitRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.45, 0.012, 8, 180),
        new THREE.MeshBasicMaterial({ color: 0x9945ff, transparent: true, opacity: 0.55 })
      );
      orbit.add(orbitRing);
      const sphereColors = [0x9945ff, 0x14f195, 0xffc857, 0x5eead4, 0xc9a5ff];
      const spheres: { mesh: import("three").Mesh; angle: number; speed: number; r: number }[] = [];
      for (let i = 0; i < 12; i++) {
        const size = 0.09 + (i % 4) * 0.035;
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(size, 32, 32),
          new THREE.MeshStandardMaterial({
            color: sphereColors[i % sphereColors.length],
            metalness: 0.85,
            roughness: 0.18,
            emissive: sphereColors[i % sphereColors.length],
            emissiveIntensity: 0.35,
          })
        );
        orbit.add(m);
        spheres.push({ mesh: m, angle: (i / 12) * Math.PI * 2, speed: 0.25 + (i % 3) * 0.06, r: 2.45 });
      }
      world.add(orbit);

      // second, wider counter-orbit with a few bigger spheres
      const orbit2 = new THREE.Group();
      orbit2.rotation.x = 1.35;
      orbit2.rotation.y = 0.5;
      const spheres2: typeof spheres = [];
      for (let i = 0; i < 6; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.13 + (i % 2) * 0.05, 32, 32),
          new THREE.MeshStandardMaterial({
            color: sphereColors[(i + 2) % sphereColors.length],
            metalness: 0.9,
            roughness: 0.15,
            emissive: sphereColors[(i + 2) % sphereColors.length],
            emissiveIntensity: 0.3,
          })
        );
        orbit2.add(m);
        spheres2.push({ mesh: m, angle: (i / 6) * Math.PI * 2, speed: -0.16, r: 3.15 });
      }
      world.add(orbit2);

      // ---- Particle starfield for depth ----
      const count = isSmall() ? 350 : 800;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const palette = [new THREE.Color(0x9945ff), new THREE.Color(0x14f195), new THREE.Color(0xffffff), new THREE.Color(0xffc857)];
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (Math.random() - 0.5) * 18;
        pos[i * 3 + 1] = (Math.random() - 0.5) * 9;
        pos[i * 3 + 2] = -2 - Math.random() * 7;
        const c = palette[i % palette.length];
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      pGeo.setAttribute("color", new THREE.BufferAttribute(col, 3));
      const particles = new THREE.Points(
        pGeo,
        new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false })
      );
      scene.add(particles);

      // Layout: coin sits right-of-centre on desktop, top-right on mobile.
      const layout = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (w < 700) {
          world.position.set(1.75, 1.75, 0);
          world.scale.setScalar(0.55);
        } else if (w < 1024) {
          world.position.set(1.95, 0.5, 0);
          world.scale.setScalar(0.88);
        } else {
          world.position.set(2.05, 0.4, 0);
          world.scale.setScalar(1.0);
        }
      };
      layout();
      const ro = new ResizeObserver(layout);
      ro.observe(host);

      // Mouse parallax + scroll rotation targets.
      let mx = 0, my = 0, tx = 0, ty = 0, scrollRot = 0;
      const onPointer = (e: PointerEvent) => {
        tx = (e.clientX / window.innerWidth - 0.5) * 2;
        ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      const onScroll = () => {
        scrollRot = Math.min(window.scrollY, 900) / 900;
      };
      if (!reduced) {
        window.addEventListener("pointermove", onPointer, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
      }

      let raf = 0;
      let visible = true;
      const io = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
        },
        { threshold: 0.02 }
      );
      io.observe(host);

      const clock = new THREE.Clock();
      const renderFrame = () => {
        const t = clock.getElapsedTime();
        mx += (tx - mx) * 0.045;
        my += (ty - my) * 0.045;
        // coin: continuous 3D turn + gentle bob
        coinGroup.rotation.y = 0.3 + Math.sin(t * 0.55) * 0.55 + scrollRot * 1.6;
        coinGroup.rotation.x = Math.sin(t * 0.4) * 0.14;
        coinGroup.position.y = Math.sin(t * 0.9) * 0.13;
        orbit.rotation.z = t * 0.05;
        orbit2.rotation.z = -t * 0.035;
        for (const s of spheres) {
          const a = s.angle + t * s.speed;
          s.mesh.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        }
        for (const s of spheres2) {
          const a = s.angle + t * s.speed;
          s.mesh.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        }
        particles.rotation.y = t * 0.016;
        camera.position.x = mx * 0.55;
        camera.position.y = -my * 0.38;
        camera.lookAt(0.6, 0, 0);
        renderer.render(scene, camera);
      };

      if (reduced) {
        // one static, good-looking frame
        coinGroup.rotation.y = 0.55;
        for (const s of [...spheres, ...spheres2]) {
          s.mesh.position.set(Math.cos(s.angle) * s.r, Math.sin(s.angle) * s.r, 0);
        }
        renderer.render(scene, camera);
        host.classList.add("on");
      } else {
        const loop = () => {
          raf = requestAnimationFrame(loop);
          if (visible && !document.hidden) renderFrame();
        };
        loop();
        host.classList.add("on");
      }

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        scene.traverse((obj) => {
          const mesh = obj as import("three").Mesh;
          mesh.geometry?.dispose?.();
          const mat = mesh.material as import("three").Material | import("three").Material[] | undefined;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose?.();
        });
        faceTex.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, []);

  return <div ref={hostRef} className="hero-3d" aria-hidden="true" />;
}

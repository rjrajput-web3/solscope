"use client";

import { useEffect, useRef } from "react";
import { LOGO_DATA } from "./logoData";

/**
 * Real WebGL hero scene (Three.js, lazily imported client-side only):
 * a large glossy coin rotating in 3D, token spheres orbiting it on a
 * tilted ring, and a particle starfield for depth. Mouse parallax +
 * scroll rotation. A CSS coin fallback spins until the first WebGL frame
 * renders (and returns if the GL context is lost). Under reduced motion
 * the scene still turns, just slowly — many Android phones report
 * prefers-reduced-motion (animations off / battery saver), and a frozen
 * coin there reads as broken, not calm.
 */
export type HeroLogo = { symbol: string; image: string };

export default function Hero3D({ logos = [] }: { logos?: HeroLogo[] }) {
  const logosKey = logos.map((l) => l.symbol + "|" + l.image).join(",");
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

      // Preload + decode every logo BEFORE the first frame so badges show
      // the real logo image immediately, never a placeholder. Bundled
      // data URIs need no network (slow mobile connections included);
      // unknown coins fall back to the CoinGecko CDN with a timeout.
      const logoImgs = new Map<string, HTMLImageElement>();
      await Promise.race([
        Promise.all(
          logos.map(
            (l) =>
              new Promise<void>((resolve) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => { logoImgs.set(l.symbol.toLowerCase(), img); resolve(); };
                img.onerror = () => resolve();
                img.src = LOGO_DATA[l.symbol.toLowerCase()] ?? l.image.replace("/large/", "/small/");
              })
          )
        ),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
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
        // radar rings + sweep behind the mark
        for (const r of [150, 240, 330]) {
          g.strokeStyle = "rgba(20,241,149,0.28)";
          g.lineWidth = 3;
          g.beginPath();
          g.arc(512, 512, r, 0, Math.PI * 2);
          g.stroke();
        }
        g.strokeStyle = "rgba(255,255,255,0.16)";
        g.beginPath();
        g.moveTo(512, 92); g.lineTo(512, 932);
        g.moveTo(92, 512); g.lineTo(932, 512);
        g.stroke();
        const sweep = g.createConicGradient(-0.6, 512, 512);
        sweep.addColorStop(0, "rgba(20,241,149,0.35)");
        sweep.addColorStop(0.12, "rgba(20,241,149,0)");
        sweep.addColorStop(1, "rgba(20,241,149,0)");
        g.fillStyle = sweep;
        g.beginPath();
        g.arc(512, 512, 396, 0, Math.PI * 2);
        g.fill();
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
        g.fillStyle = "rgba(255,255,255,0.92)";
        g.font = "700 54px system-ui, sans-serif";
        g.textAlign = "center";
        g.fillText("S O L S C O P E", 512, 838);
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
      const ringCss = ["#9945ff", "#14f195", "#ffc857", "#5eead4", "#c9a5ff"];

      // Circular badge texture: dark disc, coloured ring, coin logo clipped
      // inside (symbol letters until / unless the logo loads).
      const badgeTextures: import("three").Texture[] = [];
      const makeBadge = (logo: HeroLogo | undefined, ring: string) => {
        const c = document.createElement("canvas");
        c.width = c.height = 256;
        const g = c.getContext("2d")!;
        const img = logo ? logoImgs.get(logo.symbol.toLowerCase()) : undefined;
        const bg = g.createRadialGradient(96, 84, 16, 128, 128, 128);
        bg.addColorStop(0, "#2b2350");
        bg.addColorStop(1, "#0b0a1f");
        g.fillStyle = bg;
        g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
        g.save();
        g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.clip();
        if (img) {
          // real coin logo, filling the badge (no name text, ever)
          g.fillStyle = "#ffffff";
          g.fillRect(8, 8, 240, 240);
          g.drawImage(img, 8, 8, 240, 240);
        } else {
          // logo unavailable: plain gradient disc + ring only, no letters
          const ph = g.createRadialGradient(96, 84, 10, 128, 128, 112);
          ph.addColorStop(0, ring);
          ph.addColorStop(1, "#14102e");
          g.fillStyle = ph;
          g.fillRect(8, 8, 240, 240);
        }
        g.restore();
        g.strokeStyle = ring;
        g.lineWidth = 13;
        g.beginPath(); g.arc(128, 128, 117, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = "rgba(255,255,255,0.55)";
        g.lineWidth = 3;
        g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        badgeTextures.push(tex);
        return tex;
      };

      type OrbitItem = {
        mesh: import("three").Group;
        badge: import("three").Sprite;
        size: number;
        angle: number;
        speed: number;
        r: number;
      };
      const makeOrbitItem = (i: number, size: number) => {
        const group = new THREE.Group();
        const color = sphereColors[i % sphereColors.length];
        const ball = new THREE.Mesh(
          new THREE.SphereGeometry(size * 0.5, 32, 32),
          new THREE.MeshStandardMaterial({
            color, metalness: 0.85, roughness: 0.18,
            emissive: color, emissiveIntensity: 0.35,
          })
        );
        group.add(ball);
        const badge = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: makeBadge(logos[i], ringCss[i % ringCss.length]), transparent: true })
        );
        badge.scale.setScalar(size * 3.8);
        group.add(badge);
        return { group, badge };
      };

      const spheres: OrbitItem[] = [];
      for (let i = 0; i < 12; i++) {
        const size = 0.15 + (i % 4) * 0.03;
        const m = makeOrbitItem(i, size);
        orbit.add(m.group);
        spheres.push({ mesh: m.group, badge: m.badge, size, angle: (i / 12) * Math.PI * 2, speed: 0.45 + (i % 3) * 0.08, r: 2.45 });
      }
      world.add(orbit);

      // second, wider counter-orbit with the next top coins, bigger badges
      const orbit2 = new THREE.Group();
      orbit2.rotation.x = 1.35;
      orbit2.rotation.y = 0.5;
      const spheres2: OrbitItem[] = [];
      for (let i = 0; i < 6; i++) {
        const size = 0.2 + (i % 2) * 0.05;
        const m = makeOrbitItem(12 + i, size);
        orbit2.add(m.group);
        spheres2.push({ mesh: m.group, badge: m.badge, size, angle: (i / 6) * Math.PI * 2, speed: -0.3, r: 3.15 });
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
          // narrow phone viewport: coin centred in the top area, fully
          // inside the frame (x=1.75 pushed it half off-screen before)
          world.position.set(1.05, 2.55, 0);
          world.scale.setScalar(0.23);
        } else if (w < 1024) {
          world.position.set(1.55, 0.5, 0);
          world.scale.setScalar(0.82);
        } else {
          world.position.set(1.7, 0.3, 0);
          world.scale.setScalar(0.76);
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
        { threshold: 0 }
      );
      io.observe(host);

      // Keep each logo badge just in front of its sphere, facing the camera,
      // so the sphere never occludes the logo.
      const tmpV = new THREE.Vector3();
      const tmpD = new THREE.Vector3();
      const placeBadge = (s: OrbitItem) => {
        s.mesh.getWorldPosition(tmpV);
        tmpD.copy(camera.position).sub(tmpV).normalize();
        tmpV.addScaledVector(tmpD, s.size * 1.08);
        const parent = s.mesh.parent;
        if (parent) parent.worldToLocal(tmpV);
        s.badge.position.copy(tmpV.sub(s.mesh.position));
      };

      const clock = new THREE.Clock();
      let elapsed = 0;
      let frames = 0;
      const timeScale = reduced ? 0.3 : 1;
      const renderFrame = () => {
        elapsed += Math.min(clock.getDelta(), 0.1) * timeScale;
        const t = elapsed;
        mx += (tx - mx) * 0.045;
        my += (ty - my) * 0.045;
        // coin: continuous 3D turn + gentle bob
        coinGroup.rotation.y = t * 0.7 + scrollRot * 1.6;
        coinGroup.rotation.x = Math.sin(t * 0.4) * 0.14;
        coinGroup.position.y = Math.sin(t * 0.9) * 0.13;
        orbit.rotation.z = t * 0.09;
        orbit2.rotation.z = -t * 0.06;
        for (const s of spheres) {
          const a = s.angle + t * s.speed;
          s.mesh.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        }
        for (const s of spheres2) {
          const a = s.angle + t * s.speed;
          s.mesh.position.set(Math.cos(a) * s.r, Math.sin(a) * s.r, 0);
        }
        world.updateMatrixWorld(true);
        for (const s of [...spheres, ...spheres2]) placeBadge(s);
        particles.rotation.y = t * 0.016;
        camera.position.x = mx * 0.55;
        camera.position.y = -my * 0.38;
        camera.lookAt(0.6, 0, 0);
        renderer.render(scene, camera);
      };

      const onContextLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        host.classList.remove("on"); // CSS coin fallback takes over
      };
      renderer.domElement.addEventListener("webglcontextlost", onContextLost);
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (visible && !document.hidden) {
          renderFrame();
          frames += 1;
          if (frames === 2) host.classList.add("on");
        }
      };
      loop();

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("scroll", onScroll);
        scene.traverse((obj) => {
          const mesh = obj as import("three").Mesh;
          mesh.geometry?.dispose?.();
          const mat = mesh.material as import("three").Material | import("three").Material[] | undefined;
          const mats = Array.isArray(mat) ? mat : mat ? [mat] : [];
          mats.forEach((m) => {
            (m as import("three").MeshStandardMaterial).map?.dispose?.();
            m.dispose();
          });
        });
        faceTex.dispose();
        badgeTextures.forEach((t) => t.dispose());
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logosKey]);

  return (
    <div ref={hostRef} className="hero-3d" aria-hidden="true">
      <div className="hero-fallback">
        <div className="hero-fallback-orbit">
          {logos.slice(0, 6).map((l) => (
            <span key={l.symbol}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={LOGO_DATA[l.symbol.toLowerCase()] ?? l.image} alt="" />
            </span>
          ))}
        </div>
        <div className="hero-fallback-coin" />
      </div>
    </div>
  );
}

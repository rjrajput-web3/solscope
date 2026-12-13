"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LOGO_DATA } from "./logoData";
import { fmtPct, fmtUsd } from "@/lib/format";

export interface UniverseToken {
  id: string;
  symbol: string;
  name: string;
  image: string;
  ch24: number | null;
  mcap: number | null;
}

/**
 * Advanced 3D universe: every radar token is a real-logo node orbiting a
 * glowing Solana core. Drag to rotate (touch works), it auto-rotates,
 * nodes pulse green/red with 24h change, tap/click a node to open that
 * token. Built to be clearly visible and moving on phones too — capped
 * pixel ratio, big nodes, no hover-only interactions.
 */
export default function Universe3D({ tokens }: { tokens: UniverseToken[] }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [label, setLabel] = useState<string>("Drag to explore · tap a coin to open it");
  const tokensKey = tokens.map((t) => t.id).join(",");

  useEffect(() => {
    const host = hostRef.current;
    if (!host || tokens.length === 0) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      let THREE: typeof import("three");
      try {
        THREE = await import("three");
      } catch {
        return;
      }
      if (disposed || !hostRef.current) return;

      const width = host.clientWidth || 360;
      const height = host.clientHeight || 440;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(width, height);
      host.appendChild(renderer.domElement);
      renderer.domElement.style.touchAction = "pan-y";

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
      camera.position.set(0, 1.7, width / height < 1 ? 17.5 : 15);

      const group = new THREE.Group();
      group.position.y = 0.55;
      scene.add(group);

      // Glowing core
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 40, 40),
        new THREE.MeshStandardMaterial({ color: 0x9945ff, emissive: 0x5b21b6, emissiveIntensity: 0.9, roughness: 0.25, metalness: 0.4 })
      );
      group.add(core);
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(1.55, 32, 32),
        new THREE.MeshBasicMaterial({ color: 0x14f195, transparent: true, opacity: 0.12 })
      );
      group.add(halo);
      scene.add(new THREE.AmbientLight(0xffffff, 1.1));
      const key = new THREE.PointLight(0x66ccff, 220);
      key.position.set(6, 8, 8);
      scene.add(key);

      // Starfield
      const starGeo = new THREE.BufferGeometry();
      const starPos = new Float32Array(700 * 3);
      for (let i = 0; i < 700; i++) {
        starPos[i * 3] = (Math.random() - 0.5) * 46;
        starPos[i * 3 + 1] = (Math.random() - 0.5) * 30;
        starPos[i * 3 + 2] = -8 - Math.random() * 18;
      }
      starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
      scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.07, transparent: true, opacity: 0.85 })));

      // Orbit rings
      for (const r of [3.4, 5.2, 7.0]) {
        const pts: InstanceType<typeof THREE.Vector3>[] = [];
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
        }
        const ring = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: 0x2a4a7f, transparent: true, opacity: 0.55 })
        );
        ring.rotation.x = 0.32;
        group.add(ring);
      }

      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin("anonymous");
      const nodes: { sprite: InstanceType<typeof THREE.Sprite>; token: UniverseToken; base: number; phase: number }[] = [];
      const maxMcap = Math.max(...tokens.map((t) => t.mcap ?? 0), 1);

      tokens.slice(0, 36).forEach((t, i) => {
        const ringIdx = i < 8 ? 0 : i < 20 ? 1 : 2;
        const radius = [3.4, 5.2, 7.0][ringIdx];
        const inRing = ringIdx === 0 ? 8 : ringIdx === 1 ? 12 : 16;
        const idxInRing = ringIdx === 0 ? i : ringIdx === 1 ? i - 8 : i - 20;
        const angle = (idxInRing / inRing) * Math.PI * 2 + ringIdx * 0.5;
        const y = Math.sin(angle * 2 + ringIdx * 1.7) * radius * 0.38;
        const pos = new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

        // Link line core -> node
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), pos]),
          new THREE.LineBasicMaterial({ color: (t.ch24 ?? 0) >= 0 ? 0x14f195 : 0xff5c7a, transparent: true, opacity: 0.28 })
        );
        group.add(line);

        const size = 0.85 + Math.sqrt((t.mcap ?? 0) / maxMcap) * 1.15;
        const mat = new THREE.SpriteMaterial({ transparent: true, depthWrite: false });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(pos);
        sprite.scale.set(size, size, 1);
        sprite.userData.token = t;
        group.add(sprite);
        nodes.push({ sprite, token: t, base: size, phase: i * 0.7 });

        const url = LOGO_DATA[t.symbol.toLowerCase()] ?? t.image.replace("/large/", "/small/");
        loader.load(url, (tex) => {
          // Circular badge: draw logo on white disc with coloured rim.
          const c = document.createElement("canvas");
          c.width = c.height = 256;
          const ctx = c.getContext("2d");
          if (!ctx) return;
          ctx.beginPath();
          ctx.arc(128, 128, 124, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.lineWidth = 12;
          ctx.strokeStyle = (t.ch24 ?? 0) >= 0 ? "#14f195" : "#ff5c7a";
          ctx.stroke();
          ctx.save();
          ctx.beginPath();
          ctx.arc(128, 128, 112, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(tex.image as HTMLImageElement, 16, 16, 224, 224);
          ctx.restore();
          const badge = new THREE.CanvasTexture(c);
          mat.map = badge;
          mat.needsUpdate = true;
        });
      });

      // Interaction: drag rotate, tap node to open
      let dragging = false;
      let moved = 0;
      let lastX = 0;
      let lastY = 0;
      let velY = 0.0035;
      let targetTilt = 0.16;
      const ray = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const pick = (e: PointerEvent): UniverseToken | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        ray.setFromCamera(pointer, camera);
        const hits = ray.intersectObjects(nodes.map((n) => n.sprite));
        return (hits[0]?.object.userData.token as UniverseToken) ?? null;
      };

      const onDown = (e: PointerEvent) => { dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY; };
      const onMove = (e: PointerEvent) => {
        if (dragging) {
          const dx = e.clientX - lastX;
          const dy = e.clientY - lastY;
          moved += Math.abs(dx) + Math.abs(dy);
          group.rotation.y += dx * 0.008;
          velY = dx * 0.0006;
          targetTilt = Math.max(-0.5, Math.min(0.9, targetTilt + dy * 0.004));
          lastX = e.clientX;
          lastY = e.clientY;
        } else if (e.pointerType === "mouse") {
          const t = pick(e);
          if (t) setLabel(`${t.symbol.toUpperCase()} · ${t.name} · 24h ${fmtPct(t.ch24)} · mcap ${fmtUsd(t.mcap)} — click to open`);
        }
      };
      const onUp = (e: PointerEvent) => {
        dragging = false;
        if (moved < 8) {
          const t = pick(e);
          if (t) router.push(`/token/${t.id}`);
        }
      };
      const el = renderer.domElement;
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);

      const onResize = () => {
        const w = host.clientWidth || width;
        const h = host.clientHeight || height;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener("resize", onResize);

      let raf = 0;
      const clock = new THREE.Clock();
      const animate = () => {
        raf = requestAnimationFrame(animate);
        const t = clock.getElapsedTime();
        if (!dragging) {
          velY += (0.0035 - velY) * 0.02;
          group.rotation.y += velY;
        }
        group.rotation.x += (targetTilt - group.rotation.x) * 0.05;
        core.rotation.y = t * 0.5;
        const pulse = 1 + Math.sin(t * 2.2) * 0.06;
        halo.scale.set(pulse, pulse, pulse);
        for (const n of nodes) {
          const s = n.base * (1 + Math.sin(t * 2 + n.phase) * 0.09);
          n.sprite.scale.set(s, s, 1);
        }
        renderer.render(scene, camera);
      };
      animate();

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", onResize);
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        renderer.dispose();
        el.remove();
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokensKey]);

  return (
    <div className="universe-wrap">
      <div ref={hostRef} className="universe-host" role="img" aria-label="3D universe of Solana long-tail tokens. Drag to rotate, tap a coin to open it." />
      <div className="universe-label" aria-live="polite">{label}</div>
    </div>
  );
}

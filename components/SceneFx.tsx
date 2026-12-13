"use client";

import { useEffect } from "react";
import Link from "next/link";
import TokenIcon from "./TokenIcon";
import { LOGO_DATA } from "./logoData";
import { fmtPct } from "@/lib/format";

export interface SceneToken {
  id: string;
  symbol: string;
  name: string;
  image: string;
  ch24: number | null;
}

/**
 * Animations 1+2+3+7 in one stage, real data only:
 * coins fly in one by one in market-cap order (intro build-up), grey dots
 * for the actually-excluded tokens fade out (filter animation, real count),
 * a radar sweep beam rotates and coins ping with a ripple ring as it passes,
 * gainers glow and losers dim from live 24h data.
 */
export function FilterScene({
  tokens,
  excludedCount,
  keptCount,
}: {
  tokens: SceneToken[];
  excludedCount: number;
  keptCount: number;
}) {
  const dots = Math.min(36, Math.max(12, Math.round(excludedCount / 4)));
  // All kept tokens (50) on four orbit rings, market-cap order inside-out:
  // 6 + 10 + 14 + 20 = 50. Names only on the top 3; the rest show on hover.
  const rings = [
    { n: 6, rx: 15, ry: 16, size: 34 },
    { n: 10, rx: 25, ry: 25, size: 30 },
    { n: 14, rx: 35, ry: 34, size: 26 },
    { n: 20, rx: 45, ry: 41, size: 22 },
  ];
  const placed: { t: SceneToken; i: number; ring: number; x: number; y: number; size: number }[] = [];
  let idx = 0;
  rings.forEach((r, ring) => {
    for (let k = 0; k < r.n && idx < tokens.length; k++, idx++) {
      const angle = (k / r.n) * Math.PI * 2 + ring * 0.42 - Math.PI / 2;
      placed.push({
        t: tokens[idx],
        i: idx,
        ring,
        x: 50 + Math.cos(angle) * r.rx,
        y: 46 + Math.sin(angle) * r.ry,
        size: idx < 3 ? 44 : r.size,
      });
    }
  });
  // Any tokens beyond the ring capacity still render on the outer ring.
  while (idx < tokens.length) {
    const angle = (idx / Math.max(1, tokens.length)) * Math.PI * 2;
    placed.push({ t: tokens[idx], i: idx, ring: 3, x: 50 + Math.cos(angle) * 45, y: 46 + Math.sin(angle) * 41, size: 22 });
    idx++;
  }
  return (
    <div
      className="scene scene-50"
      data-coin-count={placed.length}
      aria-label={`Animation: ${placed.length} native projects fly in by market cap, excluded tokens fade out, radar sweep pings the survivors`}
    >
      <div className="scene-sweep" aria-hidden="true" />
      <div className="scene-rings" aria-hidden="true">
        <span /><span /><span /><span />
      </div>
      {Array.from({ length: dots }).map((_, i) => (
        <span
          key={`grey-${i}`}
          className="scene-grey"
          aria-hidden="true"
          style={{
            left: `${(i * 37) % 94 + 3}%`,
            top: `${(i * 53) % 78 + 6}%`,
            animationDelay: `${2.2 + (i % 12) * 0.16}s`,
          }}
        />
      ))}
      {placed.map(({ t, i, ring, x, y, size }) => {
        const up = (t.ch24 ?? 0) >= 0;
        return (
          <Link
            key={t.id}
            href={`/token/${t.id}`}
            className={`scene-coin ring-${ring} ${up ? "gain" : "lose"}`}
            style={{
              left: `${x.toFixed(2)}%`,
              top: `${y.toFixed(2)}%`,
              animationDelay: `${(i * 0.07).toFixed(2)}s, ${(i * 0.07 + 3.4).toFixed(2)}s`,
              zIndex: 10 - ring,
            }}
            title={`${t.name} (${t.symbol.toUpperCase()}) · #${i + 1} · 24h ${fmtPct(t.ch24)}`}
            data-label={`${t.symbol.toUpperCase()} · ${fmtPct(t.ch24)}`}
            aria-label={`${t.name}, rank ${i + 1} on the radar`}
          >
            <TokenIcon src={LOGO_DATA[t.symbol.toLowerCase()] ?? t.image} symbol={t.symbol} size={size} />
            {i < 3 && <small>{t.symbol.toUpperCase()}</small>}
            {i < 12 && (
              <span className="scene-ping" style={{ animationDelay: `${3.4 + i * 0.5}s` }} aria-hidden="true" />
            )}
          </Link>
        );
      })}
      <div className="scene-caption">
        <strong>{keptCount} native projects on the radar — all {placed.length} shown</strong>
        <span>{excludedCount} excluded tokens fade out — stablecoins, wrapped, illiquid</span>
      </div>
    </div>
  );
}

/**
 * Animation 5: anchor beam — light travels from the globe (snapshot) to the
 * chain, blocks light up one after another. Real latest anchor data.
 */
export function AnchorBeam({ date, hashShort, slot }: { date: string; hashShort: string; slot: number }) {
  return (
    <div className="anchor-beam" aria-label={`Animation: snapshot hash anchored on Solana devnet on ${date}`}>
      <div className="beam-globe" aria-hidden="true">
        <span className="beam-globe-ring" />
        SOL
      </div>
      <div className="beam-track" aria-hidden="true">
        <span className="beam-light" />
        <span className="beam-hash mono">{hashShort}</span>
      </div>
      <div className="beam-blocks" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="beam-block" style={{ animationDelay: `${i * 0.9}s` }}>
            {i === 3 ? "⛓" : "▦"}
          </span>
        ))}
      </div>
      <div className="beam-caption">
        <strong>{date}</strong>
        <span>hash anchored · devnet slot {slot.toLocaleString()}</span>
      </div>
    </div>
  );
}

/** Animation 6: hash characters stream as particles on proof-card hover. */
export function HashStream({ hash }: { hash: string }) {
  const chars = hash.slice(0, 18).split("");
  return (
    <span className="hash-stream" aria-hidden="true">
      {chars.map((c, i) => (
        <span key={i} style={{ animationDelay: `${i * 0.14}s`, left: `${(i * 53) % 92}%` }}>
          {c}
        </span>
      ))}
    </span>
  );
}

/**
 * Animation 4 + 8 + own ideas, global:
 * - click/tap on a token zooms the camera toward it before opening details
 * - scroll story: background starfield parallaxes and sections reveal as
 *   scenes while scrolling (hero coin already rotates with scroll)
 * - own idea: section progress rail on the right edge
 */
export function GlobalFx() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const max = document.documentElement.scrollHeight - innerHeight;
        const p = max > 0 ? scrollY / max : 0;
        document.documentElement.style.setProperty("--scroll-p", String(p));
        document.documentElement.style.setProperty("--scroll-y", `${scrollY}px`);
      });
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });

    const onClick = (e: MouseEvent) => {
      if (reduced) return;
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>(
        ".heat-tile, .scene-coin, .token-cell"
      );
      if (!a || e.metaKey || e.ctrlKey) return;
      const href = a.getAttribute("href");
      if (!href?.startsWith("/token/")) return;
      e.preventDefault();
      const r = a.getBoundingClientRect();
      const zoom = document.createElement("div");
      zoom.className = "camera-zoom";
      zoom.style.left = `${r.left + r.width / 2}px`;
      zoom.style.top = `${r.top + r.height / 2}px`;
      document.body.appendChild(zoom);
      a.classList.add("zooming");
      setTimeout(() => {
        location.href = href;
      }, 340);
    };
    document.addEventListener("click", onClick);
    return () => {
      removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <>
      <div className="starfield" aria-hidden="true" />
      <div className="progress-rail" aria-hidden="true">
        <span />
      </div>
    </>
  );
}

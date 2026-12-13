"use client";

import { useEffect } from "react";
import Link from "next/link";
import TokenIcon from "./TokenIcon";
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
  const dots = Math.min(48, Math.max(12, Math.round(excludedCount / 3)));
  return (
    <div className="scene" aria-label="Animation: tokens fly in, excluded tokens fade out, radar sweep pings the survivors">
      <div className="scene-sweep" aria-hidden="true" />
      <div className="scene-rings" aria-hidden="true">
        <span /><span /><span />
      </div>
      {Array.from({ length: dots }).map((_, i) => (
        <span
          key={`grey-${i}`}
          className="scene-grey"
          aria-hidden="true"
          style={{
            left: `${(i * 37) % 94 + 3}%`,
            top: `${(i * 53) % 82 + 8}%`,
            animationDelay: `${1.6 + (i % 12) * 0.16}s`,
          }}
        />
      ))}
      {tokens.slice(0, 12).map((t, i) => {
        const angle = (i / 12) * Math.PI * 2;
        const x = 50 + Math.cos(angle) * 38;
        const y = 50 + Math.sin(angle) * 36;
        const up = (t.ch24 ?? 0) >= 0;
        return (
          <Link
            key={t.id}
            href={`/token/${t.id}`}
            className={`scene-coin ${up ? "gain" : "lose"}`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              animationDelay: `${i * 0.22}s, ${i * 0.22 + 2.6}s`,
            }}
            title={`${t.name} · 24h ${fmtPct(t.ch24)}`}
          >
            <TokenIcon src={t.image} symbol={t.symbol} size={i < 3 ? 46 : 36} />
            <small>{t.symbol.toUpperCase()}</small>
            <span className="scene-ping" style={{ animationDelay: `${2.6 + i * 0.5}s` }} aria-hidden="true" />
          </Link>
        );
      })}
      <div className="scene-caption">
        <strong>{keptCount} native projects on the radar</strong>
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

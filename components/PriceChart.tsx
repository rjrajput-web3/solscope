"use client";

import { useMemo, useState } from "react";

interface Pt {
  t: number;
  price: number;
}

export default function PriceChart({ data }: { data: Pt[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 920;
  const H = 300;
  const PAD = 8;

  const { points, min, max } = useMemo(() => {
    if (data.length < 2) return { points: "", min: 0, max: 0 };
    const prices = data.map((d) => d.price);
    const mn = Math.min(...prices);
    const mx = Math.max(...prices);
    const range = mx - mn || 1;
    const pts = data
      .map((d, i) => {
        const x = PAD + (i / (data.length - 1)) * (W - PAD * 2);
        const y = H - PAD - ((d.price - mn) / range) * (H - PAD * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
    return { points: pts, min: mn, max: mx };
  }, [data]);

  if (data.length < 2) {
    return <p className="flat">Chart data unavailable right now.</p>;
  }

  const up = data[data.length - 1].price >= data[0].price;
  const stroke = up ? "#14f195" : "#ff5c7a";
  const h = hover !== null ? data[hover] : null;

  function onMove(e: React.MouseEvent<SVGSVGElement>) {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((x - PAD) / (W - PAD * 2)) * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  }

  return (
    <div>
      <div style={{ minHeight: 22, fontSize: 13.5, color: "var(--muted)" }}>
        {h ? (
          <>
            <strong style={{ color: "var(--text)" }}>
              ${h.price < 1 ? h.price.toPrecision(4) : h.price.toFixed(2)}
            </strong>{" "}
            · {new Date(h.t).toLocaleString()}
          </>
        ) : (
          <>Range ${min.toPrecision(4)} – ${max.toPrecision(4)} · hover to inspect</>
        )}
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: "100%", height: "auto", display: "block" }}
        onMouseMove={onMove}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Price chart"
      >
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={stroke} stopOpacity="0.28" />
            <stop offset="1" stopColor={stroke} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <polygon points={`${PAD},${H - PAD} ${points} ${W - PAD},${H - PAD}`} fill="url(#fill)" />
        <polyline points={points} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        {h && hover !== null && (
          <circle
            cx={PAD + (hover / (data.length - 1)) * (W - PAD * 2)}
            cy={H - PAD - ((h.price - min) / (max - min || 1)) * (H - PAD * 2)}
            r="4.5"
            fill={stroke}
            stroke="#070a14"
            strokeWidth="2"
          />
        )}
      </svg>
    </div>
  );
}

"use client";

import { useState } from "react";
import { LOGO_DATA } from "./logoData";

/**
 * Real coin logo everywhere. Bundled same-origin logo (public/logos)
 * wins over the remote CoinGecko URL, loads eagerly, and the letter
 * badge only appears if no real logo exists at all.
 */
export default function TokenIcon({
  src,
  symbol,
  size = 34,
}: {
  src?: string | null;
  symbol: string;
  size?: number;
}) {
  const bundled = LOGO_DATA[symbol.toLowerCase()];
  const [current, setCurrent] = useState<string | null>(bundled ?? src ?? null);
  const [failed, setFailed] = useState(!bundled && !src);

  let h = 0;
  for (const ch of symbol) h = (h * 31 + ch.charCodeAt(0)) % 360;

  return (
    <span
      className="ticon"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.45),
        background: failed
          ? `linear-gradient(135deg, hsl(${h} 65% 48%), hsl(${(h + 55) % 360} 65% 32%))`
          : "#fff",
      }}
      aria-hidden="true"
    >
      {failed && (symbol[0] ?? "?").toUpperCase()}
      {current && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current}
          alt=""
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (src && current !== src) setCurrent(src);
            else setFailed(true);
          }}
        />
      )}
    </span>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Token logo with a graceful fallback: a coloured letter badge is always
 * rendered underneath, and the remote image fades in on top only if it loads.
 * (No more blank white circles when a logo host is slow or blocked.)
 */
export default function TokenIcon({
  src,
  symbol,
  size = 28,
}: {
  src?: string | null;
  symbol: string;
  size?: number;
}) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(!src);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el?.complete) {
      if (el.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    }
  }, []);

  let h = 0;
  for (const ch of symbol) h = (h * 31 + ch.charCodeAt(0)) % 360;

  return (
    <span
      className="ticon"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.45),
        background: `linear-gradient(135deg, hsl(${h} 65% 48%), hsl(${(h + 55) % 360} 65% 32%))`,
      }}
      aria-hidden="true"
    >
      {!loaded && (symbol[0] ?? "?").toUpperCase()}
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={ref}
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={{ opacity: loaded ? 1 : 0 }}
        />
      )}
    </span>
  );
}

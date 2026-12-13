import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://solscope-rouge.vercel.app";
  return [
    { url: `${base}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/proof`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/how`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/verify`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/deck`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/filter`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/diff`, changeFrequency: "daily", priority: 0.6 },
    { url: `${base}/mainnet`, changeFrequency: "weekly", priority: 0.4 },
    { url: `${base}/threat-model`, changeFrequency: "weekly", priority: 0.4 },
  ];
}

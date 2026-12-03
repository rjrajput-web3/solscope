import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://solscope-rouge.vercel.app";
  return [
    { url: `${base}/`, changeFrequency: "hourly", priority: 1 },
    { url: `${base}/proof`, changeFrequency: "daily", priority: 0.8 },
    { url: `${base}/how`, changeFrequency: "weekly", priority: 0.6 },
  ];
}

import aiFallback from "@/lib/aiFallback.json";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Real AI token analysis over verified facts only.
 * Route order: GROQ_API_KEY env (if the owner adds one in Vercel) ->
 * Pollinations free text API (no key, rate-limited). The prompt carries
 * only the numbers the client already shows; the model is told to invent
 * nothing. If every free route fails we say so — the formula signals on
 * the page stay labelled as formulas, never dressed up as AI.
 */
const cache = new Map<string, { at: number; text: string; model: string }>();

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  const facts = String(body.facts ?? "").slice(0, 1200);
  const symbol = String(body.symbol ?? "").slice(0, 20);
  if (!facts || !symbol) return Response.json({ error: "facts required" }, { status: 400 });

  const hit = cache.get(symbol + facts);
  if (hit && Date.now() - hit.at < 30 * 60_000) {
    return Response.json({ text: hit.text, model: hit.model, cached: true });
  }

  const prompt =
    `You are a careful crypto market analyst. Write a short analysis (120-160 words, plain English, ` +
    `3 short paragraphs: what the data shows, main risks, what to watch) for the Solana token ${symbol}. ` +
    `Use ONLY these verified facts, invent no numbers, no price predictions, no financial advice, ` +
    `end with one line: "AI-generated from the verified facts above — not financial advice."\n\nFACTS:\n${facts}`;

  // 1) Groq, if the owner ever adds a key in Vercel env.
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${groqKey}`, "User-Agent": "SolScope/1.0" },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 700,
        }),
        signal: AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        const j = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = j.choices?.[0]?.message?.content?.trim();
        if (text && text.length > 80) {
          cache.set(symbol + facts, { at: Date.now(), text, model: "Groq AI" });
          return Response.json({ text, model: "Groq AI" });
        }
      }
    } catch { /* fall through to free route */ }
  }

  // 2) Pollinations free text API (no key; shared daily limit).
  try {
    const res = await fetch(
      `https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`,
      { headers: { "User-Agent": "SolScope/1.0" }, signal: AbortSignal.timeout(45_000) }
    );
    const text = (await res.text()).trim();
    if (res.ok && text.length > 80 && !/free limit|rate limit|api key/i.test(text)) {
      cache.set(symbol + facts, { at: Date.now(), text, model: "Pollinations free AI" });
      return Response.json({ text, model: "Pollinations free AI" });
    }
  } catch { /* honest error below */ }

  // Pre-generated real AI analysis (Groq) from anchored snapshot facts,
  // clearly dated — used only when the live free route is rate-limited.
  const pre = (aiFallback as Record<string, { text: string; model: string; generated: string; factsDate: string }>)[symbol.toUpperCase()];
  if (pre) {
    return Response.json({
      text: pre.text,
      model: `${pre.model}, generated ${pre.generated} from ${pre.factsDate} anchored snapshot facts (live AI route rate-limited)`,
    });
  }
  return Response.json({
    error:
      "Free AI route is rate-limited right now, so no AI text was generated. The rule-based signals on this page are formulas and stay labelled that way.",
  });
}

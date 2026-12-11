const corsHeaders = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};

function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function resolveResultUrl(raw: string): string | null {
  try {
    const url = new URL(raw, "https://html.duckduckgo.com");
    const redirected = url.searchParams.get("uddg");
    const target = redirected ? new URL(redirected) : url;
    if (target.protocol !== "https:" && target.protocol !== "http:") return null;
    if (target.hostname.endsWith("duckduckgo.com")) return null;
    return target.toString();
  } catch {
    return null;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), { status: 405, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    if (query.length < 2 || query.length > 200) {
      return new Response(JSON.stringify({ error: "invalid_query", message: "A keresés 2–200 karakter lehet." }), { status: 400, headers: corsHeaders });
    }

    const response = await fetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query), {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SeakR/1.0; +https://seakergg.github.io/SeakR/)",
        "Accept": "text/html",
      },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) {
      return new Response(JSON.stringify({ error: "search_provider_unavailable", message: "A keresőszolgáltató most nem válaszol." }), { status: 502, headers: corsHeaders });
    }

    const html = await response.text();
    const anchors = [...html.matchAll(/<a\b[^>]*class=["'][^"']*result__a[^"']*["'][^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    const results = [];
    for (const match of anchors) {
      const url = resolveResultUrl(match[1]);
      const title = decodeHtml(match[2]);
      if (!url || !title) continue;
      const start = (match.index ?? 0) + match[0].length;
      const nearby = html.slice(start, start + 2200);
      const snippetMatch = nearby.match(/<(?:a|td|div)[^>]*class=["'][^"']*result(?:__snippet|-snippet)[^"']*["'][^>]*>([\s\S]*?)<\/(?:a|td|div)>/i);
      results.push({ title, url, snippet: snippetMatch ? decodeHtml(snippetMatch[1]) : "" });
      if (results.length >= 6) break;
    }

    return new Response(JSON.stringify({ query, provider: "DuckDuckGo", results }), {
      status: 200,
      headers: { ...corsHeaders, "Cache-Control": "private, max-age=60" },
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "A webes keresés időtúllépés miatt leállt."
      : "A webes keresés most nem sikerült.";
    return new Response(JSON.stringify({ error: "search_failed", message }), { status: 502, headers: corsHeaders });
  }
});

import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin"
};

const DEFAULT_MIRROR = "https://ce.judge0.com";
const MAX_SOURCE = 50000;
const timeoutFetch = async (url: string, init: RequestInit = {}, ms = 12000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try { return await fetch(url, { ...init, signal: controller.signal }); }
  finally { clearTimeout(timer); }
};
function mirrors() {
  const configured = (Deno.env.get("JUDGE0_MIRRORS") || "").split(",").map(x => x.trim()).filter(Boolean);
  const urls = [DEFAULT_MIRROR, ...configured].map(x => x.replace(/\/+$/, ""));
  const unique = [...new Set(urls)];
  const rapid = Deno.env.get("RAPIDAPI_KEY");
  if (rapid) unique.push("https://judge0-ce.p.rapidapi.com");
  return unique;
}
function headersFor(base: string) {
  const h: Record<string,string> = { "Content-Type": "application/json" };
  const key = Deno.env.get("RAPIDAPI_KEY");
  if (base.includes("rapidapi.com") && key) {
    h["X-RapidAPI-Key"] = key;
    h["X-RapidAPI-Host"] = "judge0-ce.p.rapidapi.com";
  }
  return h;
}
async function getLanguages() {
  const failures: string[] = [];
  for (const base of mirrors()) {
    try {
      const res = await timeoutFetch(base + "/languages", { headers: headersFor(base) }, 8000);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error("Érvénytelen nyelvlista");
      return { languages: data.filter(x => Number.isInteger(x.id) && typeof x.name === "string").map(x => ({ id:x.id, name:x.name })), mirror: new URL(base).host, mirrorCount: mirrors().length };
    } catch (e) { failures.push(new URL(base).host + ": " + (e instanceof Error ? e.message : String(e))); }
  }
  throw new Error("Egyik futtatószerver sem érhető el. " + failures.join(" · "));
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const headers = { ...cors, ...(origin === "https://seakergg.github.io" ? { "Access-Control-Allow-Origin": origin } : {}) };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return new Response(JSON.stringify({ error:"Method not allowed" }), { status:405, headers });
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return new Response(JSON.stringify({ error:"Bejelentkezés szükséges." }), { status:401, headers });
  {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const keysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    let publishableKey: string | undefined;
    try { publishableKey = keysRaw ? (JSON.parse(keysRaw).default as string | undefined) : undefined; } catch { /* ignore */ }
    const anonKey = publishableKey ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    if (!url || !anonKey) return new Response(JSON.stringify({ error:"A szerver nincs beállítva." }), { status:503, headers });
    const { data: u, error: ue } = await createClient(url, anonKey, { auth: { persistSession:false, autoRefreshToken:false } }).auth.getUser(auth.slice(7));
    if (ue || !u.user) return new Response(JSON.stringify({ error:"Érvénytelen bejelentkezés." }), { status:401, headers });
  }
  try {
    const body = await req.json();
    if (body.action === "languages") {
      const result = await getLanguages();
      return new Response(JSON.stringify({ ...result, mirrors: mirrors().map(x => new URL(x).host) }), { headers:{...headers,"Content-Type":"application/json"} });
    }
    if (body.action !== "run") return new Response(JSON.stringify({ error:"Ismeretlen művelet." }), { status:400, headers });
    const source = typeof body.code === "string" ? body.code : "";
    const languageId = Number(body.language_id);
    const stdin = typeof body.stdin === "string" ? body.stdin.slice(0,8000) : "";
    if (!source.trim()) return new Response(JSON.stringify({ error:"A kódfájl üres." }), { status:400, headers });
    if (source.length > MAX_SOURCE) return new Response(JSON.stringify({ error:"A távoli futtatás legfeljebb 50 000 karaktert fogad." }), { status:413, headers });
    if (!Number.isInteger(languageId) || languageId < 1) return new Response(JSON.stringify({ error:"Érvénytelen programnyelv." }), { status:400, headers });
    const failures: string[] = [];
    for (const base of mirrors()) {
      try {
        const h = headersFor(base);
        const langRes = await timeoutFetch(base + "/languages", { headers:h }, 8000);
        if (!langRes.ok) throw new Error("Nyelvlista HTTP " + langRes.status);
        const langs = await langRes.json();
        if (!Array.isArray(langs) || !langs.some((x:any) => x.id === languageId)) throw new Error("Ez a nyelv nem érhető el ezen a mirroron.");
        const response = await timeoutFetch(base + "/submissions?base64_encoded=false&wait=true", {
          method:"POST", headers:h,
          body:JSON.stringify({ language_id:languageId, source_code:source, stdin, cpu_time_limit:2, cpu_extra_time:1, wall_time_limit:6, memory_limit:128000, max_file_size:1024, enable_per_process_and_thread_time_limit:true, enable_per_process_and_thread_memory_limit:true })
        }, 18000);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || "Futtatószerver HTTP " + response.status);
        return new Response(JSON.stringify({ ...result, mirror:new URL(base).host }), { headers:{...headers,"Content-Type":"application/json"} });
      } catch (e) { failures.push(new URL(base).host + ": " + (e instanceof Error ? e.message : String(e))); }
    }
    return new Response(JSON.stringify({ error:"A futtatás egyik mirror szerveren sem sikerült.", details:failures }), { status:503, headers:{...headers,"Content-Type":"application/json"} });
  } catch (e) {
    return new Response(JSON.stringify({ error:e instanceof Error ? e.message : String(e) }), { status:400, headers:{...headers,"Content-Type":"application/json"} });
  }
});
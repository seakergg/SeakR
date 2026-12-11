import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function reply(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  try {
    const origin = req.headers.get("origin");
    if (origin && origin !== "https://seakergg.github.io") return reply({ error: "origin_not_allowed" }, 403);
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const keysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
    const publishableKey = keysRaw ? (JSON.parse(keysRaw).default as string | undefined) : undefined;
    const anonKey = publishableKey ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    if (!url || !anonKey) return reply({ error: "supabase_not_configured" }, 503);
    const db = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const token = authorization.slice(7);
    const { data: auth, error: authError } = await db.auth.getUser(token);
    if (authError || !auth.user) return reply({ error: "unauthorized" }, 401);

    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!serviceKey) return reply({ error: "supabase_not_configured" }, 503);
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: apiKey, error: keyError } = await admin.schema("private").rpc("get_user_openai_key", {
      p_user_id: auth.user.id,
    });
    if (keyError) {
      console.error("User OpenAI key lookup failed", keyError.message);
      return reply({ error: "user_key_lookup_failed" }, 500);
    }
    if (typeof apiKey !== "string" || !apiKey) {
      return reply({ error: "user_key_not_configured" }, 409);
    }
    const body = await req.json().catch(() => null);
    const scan = body?.scan;
    if (!scan || !["room", "object"].includes(scan.mode) ||
        !Number.isInteger(scan.frameCount) || scan.frameCount < 20 || scan.frameCount > 400 ||
        !Number.isInteger(scan.imageWidth) || scan.imageWidth < 1 || scan.imageWidth > 4096 ||
        !Number.isInteger(scan.imageHeight) || scan.imageHeight < 1 || scan.imageHeight > 4096 ||
        !["draft", "balanced", "high", "ultra"].includes(scan.quality) ||
        !["glb", "gltf", "obj", "stl", "ply"].includes(scan.outputFormat)) {
      return reply({ error: "invalid_scan_metadata" }, 400);
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Authorization": "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        temperature: 0.1,
        max_completion_tokens: 300,
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "scan_correction_profile",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              properties: {
                smoothStrength: { type: "number", minimum: 0.05, maximum: 0.35 },
                smoothIterations: { type: "integer", minimum: 1, maximum: 3 },
                rationale: { type: "string" }
              },
              required: ["smoothStrength", "smoothIterations", "rationale"]
            }
          }
        },
        messages: [
          { role: "system", content: "You recommend conservative mesh cleanup settings for a photogrammetry reconstruction. Never suggest aggressive smoothing, invented geometry, hole filling, scaling, or dimensional changes. The worker will clamp every value. Explain that metadata alone cannot reveal actual mesh defects." },
          { role: "user", content: "Recommend conservative settings for this scan metadata only: " + JSON.stringify({
            mode: scan.mode, frameCount: scan.frameCount, imageWidth: scan.imageWidth,
            imageHeight: scan.imageHeight, quality: scan.quality, outputFormat: scan.outputFormat
          }) }
        ]
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("OpenAI scan correction request failed", response.status);
      return reply({ error: "provider_request_failed" }, 502);
    }
    const raw = payload?.choices?.[0]?.message?.content;
    let profile: Record<string, unknown>;
    try { profile = JSON.parse(raw); } catch { return reply({ error: "invalid_provider_response" }, 502); }
    const smoothStrength = Math.max(0.05, Math.min(0.35, Number(profile.smoothStrength) || 0.18));
    const smoothIterations = Math.max(1, Math.min(3, Math.round(Number(profile.smoothIterations) || 2)));
    return reply({
      profile: {
        smoothStrength,
        smoothIterations,
        rationale: String(profile.rationale || "Óvatos, konzervatív hálósimítási profil.").slice(0, 500),
        generatedBy: "openai-gpt-4.1-mini",
        sourceData: "scan-metadata-only"
      }
    });
  } catch (error) {
    console.error("SeakR scan AI correction failed", error instanceof Error ? error.message : "unknown");
    return reply({ error: "internal_error" }, 500);
  }
});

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
    const anonKey = (keysRaw ? (JSON.parse(keysRaw).default as string | undefined) : undefined)
      ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!url || !anonKey || !serviceKey) return reply({ error: "supabase_not_configured" }, 503);

    const token = authorization.slice(7);
    const authClient = createClient(url, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: auth, error: authError } = await authClient.auth.getUser(token);
    if (authError || !auth.user) return reply({ error: "unauthorized" }, 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "status") {
      const { data, error } = await admin.schema("private").rpc("get_user_openai_key", {
        p_user_id: auth.user.id,
      });
      if (error) {
        console.error("OpenAI key status lookup failed", error.message);
        return reply({ error: "key_status_failed" }, 500);
      }
      return reply({ configured: typeof data === "string" && data.length > 0 });
    }

    if (action === "delete") {
      const { error } = await admin.schema("private").rpc("delete_user_openai_key", {
        p_user_id: auth.user.id,
      });
      if (error) {
        console.error("OpenAI key deletion failed", error.message);
        return reply({ error: "key_delete_failed" }, 500);
      }
      return reply({ configured: false });
    }

    if (action !== "save") return reply({ error: "invalid_action" }, 400);
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    if (!/^sk-[A-Za-z0-9_-]{20,}$/.test(apiKey) || apiKey.length > 512) {
      return reply({ error: "invalid_api_key_format" }, 400);
    }

    const validation = await fetch("https://api.openai.com/v1/models", {
      headers: { Authorization: "Bearer " + apiKey },
    });
    if (validation.status === 401 || validation.status === 403) {
      return reply({ error: "invalid_api_key" }, 400);
    }
    if (!validation.ok) {
      console.error("OpenAI key validation failed", validation.status);
      return reply({ error: "key_validation_unavailable" }, 502);
    }

    const { error } = await admin.schema("private").rpc("set_user_openai_key", {
      p_user_id: auth.user.id,
      p_api_key: apiKey,
    });
    if (error) {
      console.error("OpenAI key vault save failed", error.message);
      return reply({ error: "key_save_failed" }, 500);
    }
    return reply({ configured: true });
  } catch (error) {
    console.error("SeakR user OpenAI key handler failed", error instanceof Error ? error.message : "unknown");
    return reply({ error: "internal_error" }, 500);
  }
});

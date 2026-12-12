import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

const url = Deno.env.get("SUPABASE_URL") || "";
const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretKeys.default || "";
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const TABLE = "session_transfers";
const SCHEMA = "seakr_private";

function base64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function sha256(value: string) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  return Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
}
function bearer(req: Request) {
  const value = req.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
async function authenticatedUser(req: Request) {
  const token = bearer(req);
  if (!token || !serviceKey) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}
function isBase64Url(value: unknown, min: number, max: number) {
  return typeof value === "string" && value.length >= min && value.length <= max && /^[A-Za-z0-9_-]+$/.test(value);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!serviceKey) return json({ error: "Server authentication is not configured" }, 503);

  try {
    const body = await req.json();
    if (body?.action === "create") {
      const user = await authenticatedUser(req);
      if (!user) return json({ error: "Unauthorized" }, 401);

      const keyId = body.keyId;
      const wrappedKey = body.wrappedKey;
      const iv = body.iv;
      const ciphertext = body.ciphertext;
      if (!isBase64Url(keyId, 43, 43) ||
          !isBase64Url(wrappedKey, 200, 2048) ||
          !isBase64Url(iv, 16, 16) ||
          !isBase64Url(ciphertext, 32, 20000)) {
        return json({ error: "Invalid encrypted session payload" }, 400);
      }

      const code = base64Url(crypto.getRandomValues(new Uint8Array(32)));
      const codeHash = await sha256(code);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 2 * 60 * 1000).toISOString();

      // Keep at most one pending handoff per account; all secrets remain encrypted client-side.
      const { error: clearError } = await admin.schema(SCHEMA).from(TABLE).delete().eq("user_id", user.id);
      if (clearError) throw clearError;

      const { error: insertError } = await admin.schema(SCHEMA).from(TABLE).insert({
        code_hash: codeHash,
        user_id: user.id,
        key_id: keyId,
        wrapped_key: wrappedKey,
        iv,
        ciphertext,
        created_at: now.toISOString(),
        expires_at: expiresAt,
      });
      if (insertError) throw insertError;

      return json({ code, expiresAt });
    }

    if (body?.action === "redeem") {
      const code = body.code;
      const keyId = body.keyId;
      if (!isBase64Url(code, 43, 43) || !isBase64Url(keyId, 43, 43)) {
        return json({ error: "Invalid transfer code" }, 400);
      }
      const codeHash = await sha256(code);
      const now = new Date().toISOString();
      const { data, error } = await admin.schema(SCHEMA).from(TABLE)
        .update({ redeemed_at: now })
        .eq("code_hash", codeHash)
        .eq("key_id", keyId)
        .is("redeemed_at", null)
        .gt("expires_at", now)
        .select("wrapped_key,iv,ciphertext")
        .maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "The transfer code is invalid, expired, or already used" }, 410);

      // The returned data is ciphertext encrypted to the app's ephemeral public key.
      return json({ ok: true, wrappedKey: data.wrapped_key, iv: data.iv, ciphertext: data.ciphertext });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Internal error";
    console.error("seakr-session-transfer error:", detail);
    return json({ error: "Session transfer failed" }, 500);
  }
});

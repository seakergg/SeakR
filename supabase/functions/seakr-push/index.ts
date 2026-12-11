import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-seakr-hook-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const url = Deno.env.get("SUPABASE_URL")!;
const secretKeys = (() => { try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"); } catch { return {}; } })();
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || secretKeys.default || "";
const envPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") || "";
const envPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") || "";
const envSubject = Deno.env.get("VAPID_SUBJECT") || "mailto:security@seakergg.github.io";
let vapidConfigCache: { publicKey: string; privateKey: string; subject: string } | null = null;
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

function bearer(req: Request) {
  const value = req.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
async function requireUser(req: Request) {
  const token = bearer(req);
  if (!token || !serviceKey) return null;
  const { data, error } = await admin.auth.getUser(token);
  return error ? null : data.user;
}
async function getVapidConfig() {
  if (envPublicKey && envPrivateKey) return { publicKey: envPublicKey, privateKey: envPrivateKey, subject: envSubject };
  if (vapidConfigCache) return vapidConfigCache;
  const { data, error } = await admin.rpc("seakr_get_vapid_config");
  if (error) throw new Error("A VAPID-kulcsok Vault-lekérése nem sikerült.");
  const value = data as { publicKey?: string; privateKey?: string; subject?: string } | null;
  if (!value?.publicKey || !value?.privateKey) throw new Error("A VAPID-kulcsok nincsenek beállítva.");
  vapidConfigCache = { publicKey: value.publicKey, privateKey: value.privateKey, subject: value.subject || envSubject };
  return vapidConfigCache;
}
async function configureWebPush() {
  const config = await getVapidConfig();
  webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
  return config;
}
function safeUrl(value: unknown) {
  const fallback = "https://seakergg.github.io/SeakR/social/";
  if (typeof value !== "string") return fallback;
  try {
    const target = new URL(value, "https://seakergg.github.io/SeakR/social/");
    if (target.origin !== "https://seakergg.github.io" || !target.pathname.startsWith("/SeakR/")) return fallback;
    return target.href;
  } catch { return fallback; }
}
function notificationText(record: Record<string, unknown>, actorLabel = "Valaki") {
  const kind = String(record.kind || "");
  const map: Record<string, string> = {
    follow: "követni kezdett.",
    reaction: "reagált egy bejegyzésedre.",
    comment: "hozzászólt egy bejegyzésedhez.",
    community_invite: "meghívott egy közösségbe.",
    community_invite_accepted: "elfogadta a közösségi meghívásodat.",
    community_invite_declined: "elutasította a közösségi meghívásodat.",
    community_role: "módosította a közösségi szerepkörödet.",
    pulse_invite: "Pulse-találkozóra hívott.",
    pulse_response: "válaszolt a Pulse-találkozód meghívására.",
    message: "üzenetet küldött neked.",
  };
  return map[kind] ? actorLabel + " " + map[kind] : "Új SeakR értesítés érkezett.";
}
async function sendToUser(userId: string, payload: Record<string, unknown>) {
  await configureWebPush();
  const { data, error } = await admin.from("seakr_push_subscriptions")
    .select("id,endpoint,p256dh,auth").eq("user_id", userId);
  if (error) throw error;
  let sent = 0, removed = 0;
  for (const row of data || []) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(payload),
        { TTL: 120, urgency: "high" },
      );
      sent++;
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await admin.from("seakr_push_subscriptions").delete().eq("id", row.id);
        removed++;
      } else {
        console.error("Push delivery failed:", status || "unknown");
      }
    }
  }
  return { sent, removed };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    const token = bearer(req);

    if (body?.type === "INSERT" && body?.schema === "public" && body?.table === "seakr_notifications") {
      const { data: expectedSecret, error: secretError } = await admin.rpc("seakr_get_push_webhook_secret");
      const suppliedSecret = req.headers.get("x-seakr-hook-secret") || "";
      if (secretError || !expectedSecret || suppliedSecret !== expectedSecret) return json({ error: "Unauthorized webhook" }, 401);
      const record = body.record || {};
      if (typeof record.recipient_id !== "string") return json({ ok: true, skipped: true });
      let actorLabel = "Valaki";
      if (typeof record.actor_id === "string") {
        const { data: actor } = await admin.from("seakr_profiles")
          .select("display_name,username").eq("id", record.actor_id).maybeSingle();
        actorLabel = String(actor?.display_name || actor?.username || actorLabel).slice(0, 80);
      }
      const result = await sendToUser(record.recipient_id, {
        title: "SeakR · " + (String(record.kind || "").startsWith("pulse_") ? "Pulse" : "Új értesítés"),
        body: notificationText(record, actorLabel),
        url: safeUrl(record.pulse_event_id ? "../pulse/" : record.message_id ? "../chat/" : "../social/"),
        tag: record.id || "seakr-notification",
      });
      return json({ ok: true, ...result });
    }

    const user = await requireUser(req);
    if (!user) return json({ error: "Unauthorized" }, 401);
    const action = body?.action;

    if (action === "config") {
      const config = await getVapidConfig();
      return json({ configured: Boolean(config?.publicKey && config?.privateKey && serviceKey), publicKey: config.publicKey });
    }
    if (action === "subscribe") {
      const sub = body?.subscription;
      if (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") ||
          typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string") {
        return json({ error: "Invalid push subscription" }, 400);
      }
      const now = new Date().toISOString();
      const row = {
        user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth,
        expiration_time: Number.isFinite(sub.expirationTime) ? sub.expirationTime : null,
        user_agent: String(body.userAgent || "").slice(0, 500), updated_at: now, last_seen_at: now,
      };
      const { data: existing, error: lookupError } = await admin.from("seakr_push_subscriptions")
        .select("id,user_id").eq("endpoint", sub.endpoint).maybeSingle();
      if (lookupError) throw lookupError;
      if (existing && existing.user_id !== user.id) return json({ error: "Subscription already belongs to another account" }, 409);
      const result = existing
        ? await admin.from("seakr_push_subscriptions").update(row).eq("id", existing.id)
        : await admin.from("seakr_push_subscriptions").insert(row);
      if (result.error) throw result.error;
      return json({ ok: true });
    }
    if (action === "unsubscribe") {
      const endpoint = body?.endpoint;
      if (typeof endpoint !== "string") return json({ error: "Invalid endpoint" }, 400);
      const { error } = await admin.from("seakr_push_subscriptions").delete()
        .eq("user_id", user.id).eq("endpoint", endpoint);
      if (error) throw error;
      return json({ ok: true });
    }
    if (action === "test") {
      const result = await sendToUser(user.id, {
        title: "SeakR – tesztértesítés",
        body: "A push értesítések működnek ezen az eszközön.",
        url: safeUrl("../connect/"),
        tag: "seakr-push-test",
      });
      return json({ ok: true, sent: result.sent > 0, ...result });
    }
    return json({ error: "Unknown action" }, 400);
  } catch (error) {
    const detail = error instanceof Error ? error.message :
      (error && typeof error === "object" && "message" in error ? String((error as { message: unknown }).message) : "Internal error");
    console.error("seakr-push error:", detail);
    return json({ error: detail || "Internal error" }, 500);
  }
});

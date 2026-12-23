import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-selfhelp-cron-secret, x-selfhelp-device-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const url = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
const encoder = new TextEncoder();

function bearer(req: Request) {
  const value = req.headers.get("Authorization") || "";
  return value.startsWith("Bearer ") ? value.slice(7) : "";
}
function base64url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
async function hashToken(token: string) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(token));
  return Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
}
async function createDevice() {
  const id = crypto.randomUUID();
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = base64url(bytes);
  const { error } = await admin.from("selfhelp_devices").insert({ id, token_hash: await hashToken(token) });
  if (error) throw error;
  return { deviceId: id, deviceToken: token };
}
async function requireDevice(req: Request) {
  const id = req.headers.get("x-selfhelp-device-id") || "";
  const token = bearer(req);
  if (!/^[0-9a-f-]{36}$/i.test(id) || token.length < 40) return null;
  const { data, error } = await admin.from("selfhelp_devices")
    .select("id").eq("id", id).eq("token_hash", await hashToken(token)).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  await admin.from("selfhelp_devices").update({ last_seen_at: new Date().toISOString() }).eq("id", id);
  return { id };
}
async function vapid() {
  const { data, error } = await admin.rpc("seakr_get_vapid_config");
  if (error) throw error;
  const config = data as { publicKey?: string; privateKey?: string; subject?: string } | null;
  if (!config?.publicKey || !config?.privateKey) throw new Error("A VAPID-kulcsok nincsenek konfigurálva.");
  webpush.setVapidDetails(config.subject || "mailto:security@seakergg.github.io", config.publicKey, config.privateKey);
  return config;
}
function parts(date: Date, tz: string) {
  const values = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(values.filter(x => x.type !== "literal").map(x => [x.type, x.value])) as Record<string, string>;
}
function localDate(date: Date, tz: string) {
  const p = parts(date, tz);
  return p.year + "-" + p.month + "-" + p.day;
}
function minuteOfDay(date: Date, tz: string) {
  const p = parts(date, tz);
  return Number(p.hour) * 60 + Number(p.minute);
}
function quiet(date: Date, start: string, end: string, tz: string) {
  const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  const now = minuteOfDay(date, tz), a = toMin(start), b = toMin(end);
  return a === b ? false : a < b ? now >= a && now < b : now >= a || now < b;
}
function findQuietEnd(from: Date, end: string, tz: string, requireNextDay = false) {
  const wanted = Number(end.slice(0, 2)) * 60 + Number(end.slice(3, 5));
  const day = localDate(from, tz);
  for (let i = 1; i <= 1800; i++) {
    const candidate = new Date(from.getTime() + i * 60000);
    if (minuteOfDay(candidate, tz) === wanted && (!requireNextDay || localDate(candidate, tz) !== day)) return candidate;
  }
  return new Date(from.getTime() + 8 * 3600000);
}
function validTime(value: unknown, fallback: string) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
}
async function sendToDevice(deviceId: string, payload: Record<string, unknown>) {
  await vapid();
  const { data, error } = await admin.from("selfhelp_push_subscriptions")
    .select("id,endpoint,p256dh,auth").eq("device_id", deviceId);
  if (error) throw error;
  let sent = 0, removed = 0, failed = 0;
  for (const row of data || []) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(payload),
        { TTL: 120, urgency: "high" },
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await admin.from("selfhelp_push_subscriptions").delete().eq("id", row.id);
        removed++;
      } else failed++;
    }
  }
  return { sent, removed, failed };
}
async function dispatch() {
  const { data: secret, error: secretError } = await admin.rpc("seakr_get_push_webhook_secret");
  if (secretError || !secret) throw new Error("A belső ütemezési kulcs nem érhető el.");
  const now = new Date();
  const { data: rows, error } = await admin.from("selfhelp_reminders")
    .select("*").eq("status", "active").not("device_id", "is", null)
    .lte("next_fire_at", now.toISOString()).limit(100);
  if (error) throw error;
  let sent = 0, deferred = 0, retried = 0;
  for (const reminder of rows || []) {
    const current = new Date();
    const timezone = reminder.timezone || "Europe/Budapest";
    const today = localDate(current, timezone);
    const count = reminder.sent_local_date === today ? Number(reminder.sent_today || 0) : 0;
    if (quiet(current, reminder.quiet_start || "22:00", reminder.quiet_end || "07:00", timezone)) {
      const next = findQuietEnd(current, reminder.quiet_end || "07:00", timezone);
      await admin.from("selfhelp_reminders").update({
        next_fire_at: next.toISOString(), sent_today: count, sent_local_date: today, updated_at: current.toISOString(),
      }).eq("id", reminder.id).eq("device_id", reminder.device_id);
      deferred++;
      continue;
    }
    if (count >= Number(reminder.daily_limit || 3)) {
      const next = findQuietEnd(current, reminder.quiet_end || "07:00", timezone, true);
      await admin.from("selfhelp_reminders").update({
        next_fire_at: next.toISOString(), sent_today: count, sent_local_date: today, updated_at: current.toISOString(),
      }).eq("id", reminder.id).eq("device_id", reminder.device_id);
      deferred++;
      continue;
    }
    try {
      const result = await sendToDevice(reminder.device_id, {
        title: "SelfHelp · Emlékeztető",
        body: String(reminder.body || reminder.title || "Itt az ideje egy apró lépésnek.").slice(0, 180),
        url: "https://seakergg.github.io/SelfHelp/?reminderId=" + encodeURIComponent(reminder.id),
        reminderId: reminder.id,
        tag: "selfhelp-" + reminder.id,
      });
      if (result.sent > 0) {
        const next = new Date(current.getTime() + Math.max(30, Number(reminder.repeat_minutes) || 180) * 60000);
        await admin.from("selfhelp_reminders").update({
          sent_today: count + 1, sent_local_date: today, last_sent_at: current.toISOString(),
          next_fire_at: next.toISOString(), last_error: null, updated_at: current.toISOString(),
        }).eq("id", reminder.id).eq("device_id", reminder.device_id);
        sent++;
      } else {
        const retry = new Date(current.getTime() + 15 * 60000);
        await admin.from("selfhelp_reminders").update({
          next_fire_at: retry.toISOString(),
          last_error: result.failed ? "Push delivery failed" : "No active push subscription",
          attempts: Number(reminder.attempts || 0) + 1, updated_at: current.toISOString(),
        }).eq("id", reminder.id).eq("device_id", reminder.device_id);
        retried++;
      }
    } catch (e) {
      const retry = new Date(current.getTime() + 15 * 60000);
      await admin.from("selfhelp_reminders").update({
        next_fire_at: retry.toISOString(), last_error: String(e).slice(0, 300),
        attempts: Number(reminder.attempts || 0) + 1, updated_at: current.toISOString(),
      }).eq("id", reminder.id).eq("device_id", reminder.device_id);
      retried++;
    }
  }
  return { processed: (rows || []).length, sent, deferred, retried };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  try {
    const body = await req.json();
    const action = String(body?.action || "");
    if (action === "dispatch") {
      const { data: expected, error } = await admin.rpc("seakr_get_push_webhook_secret");
      if (error || !expected || req.headers.get("x-selfhelp-cron-secret") !== expected) {
        return json({ error: "Unauthorized scheduler" }, 401);
      }
      return json({ ok: true, ...await dispatch() });
    }
    if (action === "register") {
      const device = await createDevice();
      return json({ ok: true, ...device });
    }
    const device = await requireDevice(req);
    if (!device) return json({ error: "Érvénytelen vagy hiányzó eszközazonosító." }, 401);

    if (action === "delete-device") {
      const { error } = await admin.from("selfhelp_devices").delete().eq("id", device.id);
      if (error) throw error;
      return json({ ok: true });
    }
    if (action === "config") {
      const config = await vapid();
      return json({ configured: true, publicKey: config.publicKey });
    }
    if (action === "subscribe") {
      const sub = body?.subscription;
      if (!sub || typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") ||
          typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string") {
        return json({ error: "Érvénytelen push-feliratkozás." }, 400);
      }
      const { data: existing, error: lookupError } = await admin.from("selfhelp_push_subscriptions")
        .select("id,device_id").eq("endpoint", sub.endpoint).maybeSingle();
      if (lookupError) throw lookupError;
      if (existing && existing.device_id !== device.id) return json({ error: "Ez a push-végpont már másik eszközhöz tartozik." }, 409);
      const row = {
        device_id: device.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth,
        expiration_time: Number.isFinite(sub.expirationTime) ? sub.expirationTime : null,
        user_agent: String(body.userAgent || "").slice(0, 500), updated_at: new Date().toISOString(),
      };
      const result = existing
        ? await admin.from("selfhelp_push_subscriptions").update(row).eq("id", existing.id)
        : await admin.from("selfhelp_push_subscriptions").insert(row);
      if (result.error) throw result.error;
      return json({ ok: true });
    }
    if (action === "unsubscribe") {
      const endpoint = body?.endpoint;
      if (typeof endpoint !== "string") return json({ error: "Érvénytelen végpont." }, 400);
      const { error } = await admin.from("selfhelp_push_subscriptions").delete()
        .eq("device_id", device.id).eq("endpoint", endpoint);
      if (error) throw error;
      return json({ ok: true });
    }
    if (action === "list") {
      const { data, error } = await admin.from("selfhelp_reminders")
        .select("*").eq("device_id", device.id).order("due_at", { ascending: true });
      if (error) throw error;
      return json({ reminders: data || [] });
    }
    if (action === "upsert") {
      const suppliedId = typeof body.id === "string" && /^[0-9a-f-]{36}$/i.test(body.id) ? body.id : null;
      const title = String(body.title || "").trim().slice(0, 120);
      const due = new Date(body.dueAt);
      if (!title || !Number.isFinite(due.getTime())) return json({ error: "Érvényes feladatnév és időpont szükséges." }, 400);
      const repeat = Math.max(30, Math.min(1440, Math.round(Number(body.repeatMinutes) || 180)));
      let timezone = "Europe/Budapest";
      try {
        const candidate = String(body.timezone || timezone);
        new Intl.DateTimeFormat("en", { timeZone: candidate });
        timezone = candidate;
      } catch {}
      const row = {
        user_id: null, device_id: device.id, title, body: String(body.body || title).slice(0, 180),
        category: String(body.category || "Saját idő").slice(0, 40),
        due_at: due.toISOString(), next_fire_at: due.toISOString(), repeat_minutes: repeat,
        daily_limit: Math.max(1, Math.min(5, Number(body.dailyLimit) || 3)),
        quiet_start: validTime(body.quietStart, "22:00"), quiet_end: validTime(body.quietEnd, "07:00"),
        timezone, status: "active", updated_at: new Date().toISOString(),
      };
      if (suppliedId) {
        const { data, error } = await admin.from("selfhelp_reminders").update(row)
          .eq("id", suppliedId).eq("device_id", device.id).select("*").maybeSingle();
        if (error) throw error;
        if (!data) return json({ error: "Az emlékeztető nem található ezen az eszközön." }, 404);
        return json({ ok: true, reminder: data });
      }
      const { data, error } = await admin.from("selfhelp_reminders").insert(row).select("*").single();
      if (error) throw error;
      return json({ ok: true, reminder: data });
    }
    if (["acknowledge", "complete", "pause", "resume", "snooze", "delete"].includes(action)) {
      const id = String(body.id || "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Érvénytelen emlékeztető-azonosító." }, 400);
      if (action === "delete") {
        const { error } = await admin.from("selfhelp_reminders").delete().eq("id", id).eq("device_id", device.id);
        if (error) throw error;
        return json({ ok: true });
      }
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (action === "acknowledge") Object.assign(patch, { status: "acknowledged", acknowledged_at: new Date().toISOString() });
      if (action === "complete") Object.assign(patch, { status: "completed", completed_at: new Date().toISOString() });
      if (action === "pause") patch.status = "paused";
      if (action === "resume") Object.assign(patch, { status: "active", next_fire_at: new Date(Date.now() + 60000).toISOString() });
      if (action === "snooze") Object.assign(patch, { status: "active", next_fire_at: new Date(Date.now() + Math.max(5, Math.min(1440, Number(body.minutes) || 30)) * 60000).toISOString() });
      const { data, error } = await admin.from("selfhelp_reminders").update(patch)
        .eq("id", id).eq("device_id", device.id).select("*").maybeSingle();
      if (error) throw error;
      if (!data) return json({ error: "Emlékeztető nem található." }, 404);
      return json({ ok: true, reminder: data });
    }
    if (action === "test") {
      const result = await sendToDevice(device.id, {
        title: "SelfHelp – tesztértesítés",
        body: "A háttérben érkező push értesítések beállítása működik ezen az eszközön.",
        url: "https://seakergg.github.io/SelfHelp/",
        tag: "selfhelp-push-test",
      });
      return json({ ok: true, ...result, sent: result.sent > 0 });
    }
    return json({ error: "Ismeretlen művelet." }, 400);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Internal error";
    console.error("selfhelp-reminders:", message);
    return json({ error: message }, 500);
  }
});

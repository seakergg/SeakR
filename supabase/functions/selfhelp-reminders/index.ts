import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-selfhelp-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const url = Deno.env.get("SUPABASE_URL") || "";
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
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
async function vapid() {
  const { data, error } = await admin.rpc("seakr_get_vapid_config");
  if (error) throw error;
  const c = data as { publicKey?: string; privateKey?: string; subject?: string } | null;
  if (!c?.publicKey || !c?.privateKey) throw new Error("A SeakR VAPID-kulcsok nincsenek konfigurálva.");
  webpush.setVapidDetails(c.subject || "mailto:security@seakergg.github.io", c.publicKey, c.privateKey);
  return c;
}
function parts(date: Date, tz: string) {
  const values = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(values.filter(x => x.type !== "literal").map(x => [x.type, x.value])) as Record<string,string>;
}
function localDate(date: Date, tz: string) {
  const p = parts(date, tz); return p.year + "-" + p.month + "-" + p.day;
}
function minuteOfDay(date: Date, tz: string) {
  const p = parts(date, tz); return Number(p.hour) * 60 + Number(p.minute);
}
function quiet(date: Date, start: string, end: string, tz: string) {
  const toMin = (s: string) => Number(s.slice(0,2))*60 + Number(s.slice(3,5));
  const now = minuteOfDay(date, tz), a = toMin(start), b = toMin(end);
  return a === b ? false : a < b ? now >= a && now < b : now >= a || now < b;
}
function findQuietEnd(from: Date, end: string, tz: string, requireNextDay = false) {
  const wanted = Number(end.slice(0,2))*60 + Number(end.slice(3,5));
  const day = localDate(from, tz);
  for (let i=1;i<=1800;i++) {
    const candidate = new Date(from.getTime()+i*60000);
    if (minuteOfDay(candidate,tz)===wanted && (!requireNextDay || localDate(candidate,tz)!==day)) return candidate;
  }
  return new Date(from.getTime()+8*3600000);
}
function validTime(value: unknown, fallback: string) {
  return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
}
async function sendToUser(userId: string, payload: Record<string, unknown>) {
  await vapid();
  const { data, error } = await admin.from("seakr_push_subscriptions")
    .select("id,endpoint,p256dh,auth").eq("user_id", userId);
  if (error) throw error;
  let sent=0, removed=0, failed=0;
  for (const row of data || []) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify(payload), { TTL: 120, urgency: "high" },
      );
      sent++;
    } catch (e) {
      const status = (e as {statusCode?:number}).statusCode;
      if (status===404 || status===410) {
        await admin.from("seakr_push_subscriptions").delete().eq("id",row.id);
        removed++;
      } else failed++;
    }
  }
  return {sent,removed,failed};
}
async function dispatch() {
  const {data:secret,error:secretError}=await admin.rpc("seakr_get_push_webhook_secret");
  if(secretError || !secret) throw new Error("A belső ütemezési kulcs nem érhető el.");
  const {data:rows,error}=await admin.from("selfhelp_reminders")
    .select("*").eq("status","active").lte("next_fire_at",new Date().toISOString()).limit(100);
  if(error) throw error;
  let sent=0, deferred=0, retried=0;
  for(const r of rows||[]) {
    const now=new Date(), tz=r.timezone||"Europe/Budapest";
    const today=localDate(now,tz);
    const count=r.sent_local_date===today?Number(r.sent_today||0):0;
    if(quiet(now,r.quiet_start||"22:00",r.quiet_end||"07:00",tz)) {
      const next=findQuietEnd(now,r.quiet_end||"07:00",tz);
      await admin.from("selfhelp_reminders").update({next_fire_at:next.toISOString(),sent_today:count,sent_local_date:today,updated_at:now.toISOString()}).eq("id",r.id);
      deferred++; continue;
    }
    if(count>=Number(r.daily_limit||3)) {
      const next=findQuietEnd(now,r.quiet_end||"07:00",tz,true);
      await admin.from("selfhelp_reminders").update({next_fire_at:next.toISOString(),sent_today:count,sent_local_date:today,updated_at:now.toISOString()}).eq("id",r.id);
      deferred++; continue;
    }
    try {
      const result=await sendToUser(r.user_id,{
        title:"SelfHelp · Emlékeztető",
        body:String(r.body||r.title||"Itt az ideje egy apró lépésnek.").slice(0,180),
        url:"https://seakergg.github.io/SelfHelp/?reminderId="+encodeURIComponent(r.id),
        reminderId:r.id, tag:"selfhelp-"+r.id,
        actions:[{action:"ack",title:"Nyugtázás"},{action:"snooze",title:"30 perc múlva"}],
      });
      if(result.sent>0) {
        const next=new Date(now.getTime()+Math.max(30,Number(r.repeat_minutes)||180)*60000);
        await admin.from("selfhelp_reminders").update({
          sent_today:count+1,sent_local_date:today,last_sent_at:now.toISOString(),
          next_fire_at:next.toISOString(),last_error:null,updated_at:now.toISOString(),
        }).eq("id",r.id);
        sent++;
      } else {
        const retry=new Date(now.getTime()+15*60000);
        await admin.from("selfhelp_reminders").update({
          next_fire_at:retry.toISOString(),last_error:result.failed?"Push delivery failed":"No active push subscription",
          attempts:Number(r.attempts||0)+1,updated_at:now.toISOString(),
        }).eq("id",r.id);
        retried++;
      }
    } catch(e) {
      const retry=new Date(now.getTime()+15*60000);
      await admin.from("selfhelp_reminders").update({
        next_fire_at:retry.toISOString(),last_error:String(e).slice(0,300),
        attempts:Number(r.attempts||0)+1,updated_at:now.toISOString(),
      }).eq("id",r.id);
      retried++;
    }
  }
  return {processed:(rows||[]).length,sent,deferred,retried};
}

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return json({error:"Method not allowed"},405);
  try {
    const body=await req.json(), action=String(body?.action||"");
    if(action==="dispatch") {
      const {data:expected,error}=await admin.rpc("seakr_get_push_webhook_secret");
      if(error||!expected||req.headers.get("x-selfhelp-cron-secret")!==expected) return json({error:"Unauthorized scheduler"},401);
      return json({ok:true,...await dispatch()});
    }
    const user=await requireUser(req);
    if(!user) return json({error:"SeakR-bejelentkezés szükséges."},401);
    if(action==="config") {
      const c=await vapid(); return json({configured:true,publicKey:c.publicKey});
    }
    if(action==="list") {
      const {data,error}=await admin.from("selfhelp_reminders").select("*").eq("user_id",user.id).order("due_at",{ascending:true});
      if(error) throw error; return json({reminders:data||[]});
    }
    if(action==="upsert") {
      const id=typeof body.id==="string"&&/^[0-9a-f-]{36}$/i.test(body.id)?body.id:crypto.randomUUID();
      const title=String(body.title||"").trim().slice(0,120);
      const due=new Date(body.dueAt);
      if(!title||!Number.isFinite(due.getTime())) return json({error:"Érvényes feladatnév és időpont szükséges."},400);
      const repeat=Math.max(30,Math.min(1440,Math.round(Number(body.repeatMinutes)||180)));
      let timezone="Europe/Budapest";
      try {const candidate=String(body.timezone||timezone);new Intl.DateTimeFormat("en",{timeZone:candidate});timezone=candidate;} catch {}
      const row={id,user_id:user.id,title,body:String(body.body||title).slice(0,180),category:String(body.category||"Saját idő").slice(0,40),
        due_at:due.toISOString(),next_fire_at:due.toISOString(),repeat_minutes:repeat,
        daily_limit:Math.max(1,Math.min(5,Number(body.dailyLimit)||3)),
        quiet_start:validTime(body.quietStart,"22:00"),quiet_end:validTime(body.quietEnd,"07:00"),
        timezone,status:"active",updated_at:new Date().toISOString()};
      const {data,error}=await admin.from("selfhelp_reminders").upsert(row,{onConflict:"id"}).select("*").single();
      if(error) throw error; return json({ok:true,reminder:data});
    }
    if(action==="acknowledge"||action==="complete"||action==="pause"||action==="resume"||action==="snooze"||action==="delete") {
      const id=String(body.id||"");
      if(!/^[0-9a-f-]{36}$/i.test(id)) return json({error:"Érvénytelen emlékeztető-azonosító."},400);
      if(action==="delete") {
        const {error}=await admin.from("selfhelp_reminders").delete().eq("id",id).eq("user_id",user.id);
        if(error) throw error; return json({ok:true});
      }
      const patch:Record<string,unknown>={updated_at:new Date().toISOString()};
      if(action==="acknowledge") Object.assign(patch,{status:"acknowledged",acknowledged_at:new Date().toISOString()});
      if(action==="complete") Object.assign(patch,{status:"completed",completed_at:new Date().toISOString()});
      if(action==="pause") patch.status="paused";
      if(action==="resume") Object.assign(patch,{status:"active",next_fire_at:new Date(Date.now()+60000).toISOString()});
      if(action==="snooze") Object.assign(patch,{status:"active",next_fire_at:new Date(Date.now()+Math.max(5,Math.min(1440,Number(body.minutes)||30))*60000).toISOString()});
      const {data,error}=await admin.from("selfhelp_reminders").update(patch).eq("id",id).eq("user_id",user.id).select("*").maybeSingle();
      if(error) throw error; if(!data) return json({error:"Emlékeztető nem található."},404);
      return json({ok:true,reminder:data});
    }
    if(action==="test") {
      const result=await sendToUser(user.id,{title:"SelfHelp – tesztértesítés",body:"A háttérben érkező push értesítések beállítása működik ezen az eszközön.",url:"https://seakergg.github.io/SelfHelp/",tag:"selfhelp-push-test"});
      return json({ok:true,...result,sent:result.sent>0});
    }
    return json({error:"Unknown action"},400);
  } catch(e) {
    const message=e instanceof Error?e.message:"Internal error";
    console.error("selfhelp-reminders:",message);
    return json({error:message},500);
  }
});
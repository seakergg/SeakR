import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
const APP_URL = "https://seakergg.github.io/SeakR/workspace/";
const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "https://seakergg.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Vary": "Origin"
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fail = (message: string, status = 400) => json({ error: message }, status);
const providerConfig = (provider: string) => {
  if (provider === "google_drive") return {
    clientId: Deno.env.get("GOOGLE_DRIVE_CLIENT_ID") || "",
    clientSecret: Deno.env.get("GOOGLE_DRIVE_CLIENT_SECRET") || "",
    authorize: "https://accounts.google.com/o/oauth2/v2/auth",
    token: "https://oauth2.googleapis.com/token",
    scopes: ["openid", "email", "https://www.googleapis.com/auth/drive.file"]
  };
  if (provider === "onedrive") return {
    clientId: Deno.env.get("MICROSOFT_ONEDRIVE_CLIENT_ID") || "",
    clientSecret: Deno.env.get("MICROSOFT_ONEDRIVE_CLIENT_SECRET") || "",
    authorize: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    token: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopes: ["openid", "profile", "email", "offline_access", "User.Read", "Files.ReadWrite"]
  };
  return null;
};
const callbackUrl = () => SUPABASE_URL + "/functions/v1/seakr-cloud-storage";
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const sha256 = async (value: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
function encryptionKey() {
  const raw = Deno.env.get("CLOUD_TOKEN_ENCRYPTION_KEY") || "";
  let bytes: Uint8Array;
  if (/^[0-9a-f]{64}$/i.test(raw)) bytes = new Uint8Array(raw.match(/../g)!.map(x => parseInt(x, 16)));
  else {
    const decoded = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
    bytes = decoded;
  }
  if (bytes.length !== 32) throw new Error("Cloud token encryption key is not configured.");
  return crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function encrypt(value: unknown) {
  const key = await encryptionKey();
  const iv = random(12);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await key, new TextEncoder().encode(JSON.stringify(value))));
  return b64url(new Uint8Array([...iv, ...cipher]));
}
async function decrypt(value: string) {
  const key = await encryptionKey();
  const raw = Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4)), c => c.charCodeAt(0));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, await key, raw.slice(12));
  return JSON.parse(new TextDecoder().decode(plain));
}
async function currentUser(req: Request) {
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token || !ANON_KEY) return null;
  const response = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { apikey: ANON_KEY, Authorization: "Bearer " + token } });
  if (!response.ok) return null;
  const user = await response.json();
  return user?.id ? user : null;
}
async function accessToken(userId: string, provider: string) {
  const { data, error } = await admin.from("seakr_cloud_connections").select("*").eq("user_id", userId).eq("provider", provider).maybeSingle();
  if (error || !data) throw new Error("This cloud account is not connected.");
  const tokens = await decrypt(data.token_ciphertext);
  if (Number(tokens.expires_at || 0) > Date.now() + 90_000) return { tokens, row: data };
  if (!tokens.refresh_token) throw new Error("The cloud session expired. Please reconnect the account.");
  const cfg = providerConfig(provider)!;
  const body = new URLSearchParams({
    client_id: cfg.clientId, client_secret: cfg.clientSecret, grant_type: "refresh_token",
    refresh_token: tokens.refresh_token, scope: cfg.scopes.join(" ")
  });
  const response = await fetch(cfg.token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const next = await response.json();
  if (!response.ok || !next.access_token) throw new Error("The cloud provider could not refresh the session. Reconnect the account.");
  const merged = { ...tokens, ...next, refresh_token: next.refresh_token || tokens.refresh_token, expires_at: Date.now() + Number(next.expires_in || 3600) * 1000 };
  const token_ciphertext = await encrypt(merged);
  await admin.from("seakr_cloud_connections").update({ token_ciphertext, token_expires_at: new Date(merged.expires_at).toISOString(), updated_at: new Date().toISOString() }).eq("id", data.id);
  return { tokens: merged, row: data };
}
async function apiJson(url: string, token: string, init: RequestInit = {}) {
  const response = await fetch(url, { ...init, headers: { Authorization: "Bearer " + token, ...(init.headers || {}) } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message || body.error_description || "The cloud provider request failed (" + response.status + ").");
  return body;
}
async function callback(req: Request) {
  const url = new URL(req.url);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code") || "";
  const providerError = url.searchParams.get("error");
  const redirect = (status: string) => Response.redirect(APP_URL + "?cloud=" + encodeURIComponent(status), 302);
  if (providerError || !state || !code) return redirect("denied");
  const { data: stateRow, error: stateError } = await admin.from("seakr_cloud_oauth_states").select("*").eq("state", state).maybeSingle();
  if (stateError || !stateRow || new Date(stateRow.expires_at).getTime() < Date.now()) return redirect("invalid_state");
  await admin.from("seakr_cloud_oauth_states").delete().eq("state", state);
  const cfg = providerConfig(stateRow.provider);
  if (!cfg?.clientId || !cfg.clientSecret) return redirect("not_configured");
  const body = new URLSearchParams({
    client_id: cfg.clientId, client_secret: cfg.clientSecret, code, grant_type: "authorization_code",
    redirect_uri: callbackUrl(), code_verifier: stateRow.code_verifier
  });
  const response = await fetch(cfg.token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const tokens = await response.json();
  if (!response.ok || !tokens.access_token) return redirect("token_error");
  tokens.expires_at = Date.now() + Number(tokens.expires_in || 3600) * 1000;
  let accountEmail = "";
  try {
    if (stateRow.provider === "google_drive") {
      const profile = await apiJson("https://www.googleapis.com/oauth2/v2/userinfo", tokens.access_token);
      accountEmail = profile.email || "";
    } else {
      const profile = await apiJson("https://graph.microsoft.com/v1.0/me?$select=mail,userPrincipalName", tokens.access_token);
      accountEmail = profile.mail || profile.userPrincipalName || "";
    }
  } catch (_) {}
  const token_ciphertext = await encrypt(tokens);
  const { error: saveError } = await admin.from("seakr_cloud_connections").upsert({
    user_id: stateRow.user_id, provider: stateRow.provider, account_email: accountEmail,
    token_ciphertext, token_expires_at: new Date(tokens.expires_at).toISOString(),
    scopes: (tokens.scope || cfg.scopes.join(" ")).toString(), updated_at: new Date().toISOString()
  }, { onConflict: "user_id,provider" });
  if (saveError) return redirect("save_error");
  return redirect(stateRow.provider === "google_drive" ? "google_connected" : "onedrive_connected");
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || "";
  if (req.method === "GET" && (action === "callback" || (url.searchParams.has("code") && url.searchParams.has("state")))) {
    try { return await callback(req); } catch (_) { return Response.redirect(APP_URL + "?cloud=callback_error", 302); }
  }
  const user = await currentUser(req);
  if (!user) return fail("Sign in to SeakR before using cloud storage.", 401);
  try {
    if (action === "start") {
      const body = await req.json();
      const provider = String(body.provider || "");
      const cfg = providerConfig(provider);
      if (!cfg) return fail("Unknown cloud provider.");
      if (!cfg.clientId || !cfg.clientSecret) return fail("This provider is not configured yet.", 503);
      await encryptionKey();
      const state = b64url(random(32));
      const verifier = b64url(random(48));
      const challenge = b64url(await sha256(verifier));
      const { error } = await admin.from("seakr_cloud_oauth_states").insert({
        state, user_id: user.id, provider, code_verifier: verifier,
        expires_at: new Date(Date.now() + 10 * 60_000).toISOString()
      });
      if (error) throw error;
      const params = new URLSearchParams({
        client_id: cfg.clientId, redirect_uri: callbackUrl(), response_type: "code",
        scope: cfg.scopes.join(" "), state, code_challenge: challenge, code_challenge_method: "S256",
        access_type: "offline",
        // Always show the provider's account picker so users can switch away
        // from a full or incorrect personal/work account.
        prompt: provider === "google_drive" ? "select_account consent" : "select_account"
      });
      return json({ url: cfg.authorize + "?" + params.toString() });
    }
    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const provider = String(body.provider || url.searchParams.get("provider") || "");
    if (!["google_drive", "onedrive"].includes(provider)) return fail("Choose Google Drive or OneDrive.");
    if (action === "status") {
      const { data, error } = await admin.from("seakr_cloud_connections").select("provider,account_email,token_expires_at,updated_at").eq("user_id", user.id);
      if (error) throw error;
      return json({ connections: data || [] });
    }
    if (action === "disconnect") {
      const { error } = await admin.from("seakr_cloud_connections").delete().eq("user_id", user.id).eq("provider", provider);
      if (error) throw error;
      return json({ ok: true });
    }
    const { tokens } = await accessToken(user.id, provider);
    if (action === "list") {
      if (provider === "google_drive") {
        const data = await apiJson("https://www.googleapis.com/drive/v3/files?pageSize=100&orderBy=modifiedTime%20desc&q=trashed%3Dfalse&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)", tokens.access_token);
        return json({ files: (data.files || []).map((f: any) => ({ id: f.id, name: f.name, type: f.mimeType, size: Number(f.size || 0), modified: f.modifiedTime, url: f.webViewLink })) });
      }
      const data = await apiJson("https://graph.microsoft.com/v1.0/me/drive/root/children?$top=100&$select=id,name,size,lastModifiedDateTime,webUrl,folder,file", tokens.access_token);
      return json({ files: (data.value || []).map((f: any) => ({ id: f.id, name: f.name, type: f.folder ? "folder" : f.file?.mimeType || "file", size: Number(f.size || 0), modified: f.lastModifiedDateTime, url: f.webUrl })) });
    }
    if (action === "upload") {
      const name = String(body.name || "").trim();
      const mime = String(body.mime || "application/octet-stream");
      const base64 = String(body.data || "");
      if (!name || name.length > 180 || !base64 || base64.length > 6_000_000) return fail("File name or size is invalid (maximum 4 MB).");
      const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      let uploaded;
      if (provider === "google_drive") {
        const form = new FormData();
        form.append("metadata", new Blob([JSON.stringify({ name })], { type: "application/json" }));
        form.append("file", new Blob([binary], { type: mime }), name);
        uploaded = await apiJson("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink", tokens.access_token, { method: "POST", body: form });
        return json({ file: { id: uploaded.id, name: uploaded.name, type: uploaded.mimeType, size: Number(uploaded.size || 0), url: uploaded.webViewLink } });
      }
      const safeName = name.replace(/[\\/]/g, "_");
      uploaded = await apiJson("https://graph.microsoft.com/v1.0/me/drive/root:/" + encodeURIComponent(safeName) + ":/content", tokens.access_token, { method: "PUT", headers: { "Content-Type": mime }, body: binary });
      return json({ file: { id: uploaded.id, name: uploaded.name, type: uploaded.file?.mimeType || mime, size: Number(uploaded.size || 0), url: uploaded.webUrl } });
    }
    if (action === "share") {
      const workspaceId = String(body.workspace_id || "");
      const fileId = String(body.id || "");
      if (!workspaceId || !fileId) return fail("Choose a shared Workspace and file.");
      const { data: membership, error: membershipError } = await admin.from("seakr_shared_workspace_members").select("role").eq("workspace_id", workspaceId).eq("user_id", user.id).maybeSingle();
      if (membershipError || !membership || membership.role === "viewer") return fail("You do not have permission to share files in this Workspace.", 403);
      const { data: members, error: membersError } = await admin.from("seakr_shared_workspace_members").select("user_id").eq("workspace_id", workspaceId);
      if (membersError) throw membersError;
      const recipients: string[] = [];
      for (const member of members || []) {
        if (member.user_id === user.id) continue;
        const { data: authUser } = await admin.auth.admin.getUserById(member.user_id);
        const email = authUser?.user?.email;
        if (email && !recipients.includes(email)) recipients.push(email);
      }
      if (!recipients.length) return fail("No other Workspace members have a verified email address.");
      let shared = 0;
      for (const email of recipients) {
        if (provider === "google_drive") {
          await apiJson("https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(fileId) + "/permissions?sendNotificationEmail=true", tokens.access_token, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "user", role: "writer", emailAddress: email })
          });
        } else {
          await apiJson("https://graph.microsoft.com/v1.0/me/drive/items/" + encodeURIComponent(fileId) + "/invite", tokens.access_token, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ recipients: [{ email }], message: "Shared from SeakR Workspace", requireSignIn: true, sendInvitation: true, roles: ["write"] })
          });
        }
        shared++;
      }
      return json({ shared, recipients: recipients.length });
    }
    if (action === "download") {
      const id = String(body.id || "");
      if (!id || id.length > 300) return fail("Invalid file id.");
      const downloadUrl = provider === "google_drive"
        ? "https://www.googleapis.com/drive/v3/files/" + encodeURIComponent(id) + "?alt=media"
        : "https://graph.microsoft.com/v1.0/me/drive/items/" + encodeURIComponent(id) + "/content";
      const response = await fetch(downloadUrl, { headers: { Authorization: "Bearer " + tokens.access_token } });
      if (!response.ok) throw new Error("The cloud file could not be downloaded.");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length > 4 * 1024 * 1024) return fail("Files larger than 4 MB cannot be downloaded from this panel yet.");
      return json({ data: b64url(bytes).replace(/-/g, "+").replace(/_/g, "/"), contentType: response.headers.get("content-type") || "application/octet-stream" });
    }
    return fail("Unknown action.");
  } catch (error) {
    return fail(error?.message || "Cloud storage request failed.", 400);
  }
});

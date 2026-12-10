import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
(() => {
  const cfg = window.SEAK_AUTH_CONFIG || {};
  if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
  const db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
  const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; return node; };
  const providers = [
    { id: "google_drive", name: "Google Drive", icon: "🔺", hint: "A saját Google Drive-fiókod fájljai." },
    { id: "onedrive", name: "Microsoft OneDrive", icon: "☁️", hint: "A saját OneDrive-fiókod fájljai." }
  ];
  const section = el("section", "card");
  section.id = "cloudStorage";
  const head = el("div", "row");
  const heading = el("div");
  heading.append(el("h2", "", "Felhőtárhelyek"), el("p", "muted", "Kapcsold össze a Google Drive-ot vagy a OneDrive-ot, és kezeld a fájljaidat a Workspace-ből."));
  head.append(heading, el("span", "tag", "OAuth · titkosított tokenek"));
  section.append(head);
  const notice = el("div", "notice", "Tárhelykapcsolatok ellenőrzése…");
  notice.setAttribute("role", "status");
  section.append(notice);
  const cards = el("div", "items");
  section.append(cards);
  const footer = el("p", "small", "A feltöltött fájlok a kiválasztott Google- vagy Microsoft-fiók tárhelyére kerülnek. Ha másik fiókot szeretnél használni, válaszd a „Másik fiók választása” gombot; a szolgáltató fiókválasztója megjelenik, és az új fiók lecseréli az adott szolgáltató korábbi kapcsolatát. A közös Workspace-tagoknak történő fájlmegosztás külön jogosultsági lépés.");
  section.append(footer);
  const anchor = document.getElementById("codeStudio");
  if (anchor?.parentNode) anchor.parentNode.insertBefore(section, anchor);
  else document.querySelector("main")?.append(section);

  let session = null;
  const connections = new Map();
  let sharedWorkspaces = [];
  async function request(action, payload = {}) {
    if (!session?.access_token) throw new Error("Jelentkezz be a SeakR-fiókoddal.");
    const response = await fetch(cfg.supabaseUrl + "/functions/v1/seakr-cloud-storage?action=" + encodeURIComponent(action), {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.supabaseAnonKey, Authorization: "Bearer " + session.access_token },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "A felhőtárhely-művelet nem sikerült.");
    return data;
  }
  function show(message, error = false) {
    notice.textContent = message;
    notice.style.borderColor = error ? "#9a5260" : "#25496d";
    notice.style.color = error ? "#ffc1ca" : "#c7d8ed";
  }
  function render() {
    cards.replaceChildren();
    for (const p of providers) {
      const connected = connections.get(p.id);
      const card = el("article", "item");
      const top = el("div", "row");
      const title = el("div");
      title.append(el("h3", "", p.icon + " " + p.name), el("p", "", connected ? (connected.account_email || "Csatlakoztatva") : p.hint));
      top.append(title, el("span", "tag" + (connected ? " done" : ""), connected ? "Kapcsolódva" : "Nincs csatlakoztatva"));
      card.append(top);
      const actions = el("div", "editor-actions");
      const connect = el("button", "", connected ? "Másik fiók választása" : "Összekapcsolás");
      connect.addEventListener("click", async () => {
        connect.disabled = true;
        try { const result = await request("start", { provider: p.id }); if (!result.url) throw new Error("A hitelesítési cím nem érkezett meg."); location.assign(result.url); }
        catch (e) { show(e.message, true); connect.disabled = false; }
      });
      actions.append(connect);
      if (connected) {
        const browse = el("button", "secondary", "Fájlok betöltése");
        browse.addEventListener("click", () => loadFiles(p, card, browse));
        const upload = el("button", "secondary", "＋ Feltöltés");
        const picker = el("input");
        picker.type = "file"; picker.hidden = true;
        picker.addEventListener("change", async () => {
          const file = picker.files?.[0]; if (!file) return;
          if (file.size > 4 * 1024 * 1024) { show("Ezen a felületen legfeljebb 4 MB-os fájl tölthető fel.", true); picker.value = ""; return; }
          upload.disabled = true;
          try {
            const bytes = new Uint8Array(await file.arrayBuffer());
            let binary = ""; for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
            await request("upload", { provider: p.id, name: file.name, mime: file.type || "application/octet-stream", data: btoa(binary) });
            show(file.name + " feltöltve " + p.name + " tárhelyre.", false);
            await loadFiles(p, card, browse);
          } catch (e) { show(e.message, true); }
          finally { upload.disabled = false; picker.value = ""; }
        });
        upload.addEventListener("click", () => picker.click());
        actions.append(browse, upload, picker);
        const disconnect = el("button", "danger", "Leválasztás");
        disconnect.addEventListener("click", async () => {
          if (!confirm("Leválasztod a(z) " + p.name + " fiókot a SeakR-ről?")) return;
          disconnect.disabled = true;
          try { await request("disconnect", { provider: p.id }); connections.delete(p.id); render(); show(p.name + " leválasztva."); }
          catch (e) { show(e.message, true); disconnect.disabled = false; }
        });
        actions.append(disconnect);
      }
      card.append(actions);
      cards.append(card);
    }
  }
  async function loadFiles(provider, card, button) {
    button.disabled = true;
    try {
      const data = await request("list", { provider: provider.id });
      let list = card.querySelector(".cloud-file-list");
      if (!list) { list = el("div", "items cloud-file-list"); list.style.marginTop = "10px"; card.append(list); }
      list.replaceChildren();
      if (!data.files?.length) list.append(el("div", "empty", "Nincs megjeleníthető fájl a gyökérmappában."));
      for (const file of data.files || []) {
        const row = el("div", "row");
        const info = el("div");
        info.append(el("b", "", file.name), el("div", "small", (file.type || "fájl") + (file.size ? " · " + (file.size / 1024).toFixed(1) + " KB" : "")));
        row.append(info);
        if (file.url) {
          const open = el("a", "tag", "Megnyitás");
          open.href = file.url; open.target = "_blank"; open.rel = "noopener noreferrer";
          row.append(open);
        }
        if (file.type !== "folder" && !String(file.type).includes("folder")) {
          const download = el("button", "secondary", "Letöltés");
          download.addEventListener("click", async () => {
            download.disabled = true;
            try {
              const result = await request("download", { provider: provider.id, id: file.id });
              const raw = atob(result.data + "=".repeat((4 - result.data.length % 4) % 4));
              const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
              const blob = new Blob([bytes], { type: result.contentType || "application/octet-stream" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); URL.revokeObjectURL(url);
            } catch (e) { show(e.message, true); }
            finally { download.disabled = false; }
          });
          row.append(download);
          const picker = el("select");
          picker.style.maxWidth = "170px";
          const placeholder = el("option", "", "Közös Workspace…");
          placeholder.value = "";
          picker.append(placeholder);
          for (const workspace of sharedWorkspaces) {
            const option = el("option", "", workspace.name);
            option.value = workspace.id;
            option.disabled = workspace.role === "viewer";
            picker.append(option);
          }
          const share = el("button", "secondary", "Megosztás");
          share.disabled = !sharedWorkspaces.some(w => w.role !== "viewer");
          share.addEventListener("click", async () => {
            if (!picker.value) { show("Válassz közös Workspace-t.", true); return; }
            share.disabled = true;
            try {
              const result = await request("share", { provider: provider.id, id: file.id, workspace_id: picker.value });
              show(file.name + " megosztva " + result.shared + " Workspace-taggal.");
            } catch (e) { show(e.message, true); }
            finally { share.disabled = false; }
          });
          row.append(picker, share);
        }
        list.append(row);
      }
      show(provider.name + ": " + (data.files?.length || 0) + " fájl betöltve.");
    } catch (e) { show(e.message, true); }
    finally { button.disabled = false; }
  }
  async function refresh() {
    const { data, error } = await db.auth.getSession();
    if (error) { show("A SeakR-munkamenet nem olvasható: " + error.message, true); return; }
    session = data.session;
    if (!session) { show("Jelentkezz be a SeakR-fiókközpontban a felhőtárhelyek használatához."); cards.replaceChildren(); return; }
    sharedWorkspaces = [];
    try {
      const { data: memberships } = await db.from("seakr_shared_workspace_members").select("workspace_id,role").eq("user_id", session.user.id);
      const ids = (memberships || []).map(x => x.workspace_id);
      if (ids.length) {
        const { data: spaces } = await db.from("seakr_shared_workspaces").select("id,name").in("id", ids);
        sharedWorkspaces = (spaces || []).map(w => ({ ...w, role: memberships.find(m => m.workspace_id === w.id)?.role || "viewer" }));
      }
    } catch (_) {}
    connections.clear();
    for (const p of providers) {
      try {
        const result = await request("status", { provider: p.id });
        for (const c of result.connections || []) connections.set(c.provider, c);
      } catch (e) { show(e.message, true); }
    }
    render();
    const params = new URLSearchParams(location.search);
    const cloud = params.get("cloud");
    if (cloud) {
      const messages = {
        google_connected: "Google Drive sikeresen összekapcsolva.",
        onedrive_connected: "OneDrive sikeresen összekapcsolva.",
        denied: "A szolgáltatói engedélyezést megszakítottad.",
        invalid_state: "A hitelesítési kérés lejárt vagy érvénytelen.",
        not_configured: "A szolgáltató OAuth-beállításai még hiányoznak.",
        token_error: "A szolgáltató nem fogadta el az OAuth-kódot.",
        save_error: "A kapcsolódás létrejött, de a token mentése nem sikerült.",
        callback_error: "A felhőtárhely-kapcsolat befejezése nem sikerült."
      };
      show(messages[cloud] || "A felhőtárhely visszairányítása befejeződött.", !cloud.endsWith("_connected"));
      history.replaceState({}, "", location.pathname);
    } else show("Válaszd ki, melyik felhőtárhelyet szeretnéd összekapcsolni.");
  }
  db.auth.onAuthStateChange((_event, next) => { session = next; refresh(); });
  refresh();
})();
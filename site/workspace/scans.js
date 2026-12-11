import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

(async () => {
  const cfg = window.SEAK_AUTH_CONFIG || {};
  const anchor = document.getElementById('codeStudio');
  if (!anchor || !cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
  const db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const section = document.createElement('section');
  section.className = 'card';
  section.id = 'jarvisWorkspaceScans';
  section.innerHTML = '<div class="row"><div><h2>📱 Jarvis 3D szkennelések</h2><p class="small">A közös Workspace-ekben megosztott kamerás szkennelési csomagok.</p></div><button type="button" class="secondary" id="refreshJarvisScans">Frissítés</button></div><div id="jarvisScanFiles" class="items"><div class="empty">Szkennelések betöltése…</div></div>';
  anchor.parentNode.insertBefore(section, anchor);
  const list = section.querySelector('#jarvisScanFiles');
  const message = text => { const el = document.createElement('div'); el.className = 'empty'; el.textContent = text; list.replaceChildren(el); };
  async function load() {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError) return message('A fiók nem olvasható: ' + sessionError.message);
    const user = sessionData.session?.user;
    if (!user) return message('Jelentkezz be a szkennelések megtekintéséhez.');
    const { data: memberships, error: memberError } = await db.from('seakr_shared_workspace_members').select('workspace_id').eq('user_id', user.id);
    if (memberError) return message('A közös Workspace-ek nem tölthetők be.');
    const ids = (memberships || []).map(x => x.workspace_id);
    if (!ids.length) return message('Még nincs közös Workspace-ed.');
    const [{ data: spaces }, { data: rows, error }] = await Promise.all([
      db.from('seakr_shared_workspaces').select('id,name').in('id', ids),
      db.from('seakr_shared_workspace_items').select('id,workspace_id,title,content,updated_at').in('workspace_id', ids).eq('kind', 'document').order('updated_at', { ascending: false }).limit(200)
    ]);
    if (error) return message('A szkennelések nem tölthetők be: ' + error.message);
    const names = new Map((spaces || []).map(x => [x.id, x.name]));
    const scans = (rows || []).flatMap(row => {
      try { const data = JSON.parse(row.content || '{}'); return data.type === 'jarvis_scan_dataset' ? [{ ...row, scan: data }] : []; } catch { return []; }
    });
    list.replaceChildren();
    if (!scans.length) return message('Még nincs megosztott Jarvis-szkennelés. A Jarvis modulban készíts egy felvételt, majd válaszd ki a közös Workspace-t.');
    for (const row of scans) {
      const card = document.createElement('article');
      card.className = 'item';
      const heading = document.createElement('h3');
      heading.textContent = row.title;
      const desc = document.createElement('p');
      desc.textContent = (names.get(row.workspace_id) || 'Közös Workspace') + ' · ' + (row.scan.scan_mode === 'object' ? 'Tárgyszkennelés' : 'Szobaszkennelés') + ' · ' + (row.scan.frame_count || 0) + ' kép · ' + new Date(row.updated_at).toLocaleString('hu-HU');
      const status = document.createElement('div');
      status.className = 'item-meta';
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'Fotogrammetriai képadat · 3D rekonstrukció nincs lefuttatva';
      status.append(tag);
      const download = document.createElement('button');
      download.type = 'button';
      download.textContent = 'ZIP letöltése';
      download.addEventListener('click', async () => {
        download.disabled = true;
        try {
          const { data, error: downloadError } = await db.storage.from('seakr-workspace-scans').download(row.scan.storage_path);
          if (downloadError) throw downloadError;
          const url = URL.createObjectURL(data);
          const a = document.createElement('a');
          a.href = url;
          a.download = row.scan.file || 'jarvis-room-scan.zip';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
        } catch (e) {
          status.textContent = 'Letöltési hiba: ' + (e?.message || e);
        } finally { download.disabled = false; }
      });
      card.append(heading, desc, status, download);
      list.append(card);
    }
  }
  section.querySelector('#refreshJarvisScans').addEventListener('click', load);
  await load();
  db.auth.onAuthStateChange(() => load());
})();
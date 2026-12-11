import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

(async () => {
  const cfg = window.SEAK_AUTH_CONFIG || {};
  const anchor = document.getElementById('codeStudio');
  if (!anchor || !cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
  const db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const MODEL_BUCKET = 'seakr-workspace-models';
  const SCAN_BUCKET = 'seakr-workspace-scans';
  const MAX_MODEL_BYTES = 45 * 1024 * 1024;
  const section = document.createElement('section');
  section.className = 'card';
  section.id = 'jarvisWorkspaceScans';
  section.innerHTML = '<div class="row"><div><h2>📱 Jarvis 3D szkennelések</h2><p class="small">Megosztott képadatkészletek és kész 3D modellek.</p></div><button type="button" class="secondary" id="refreshJarvisScans">Frissítés</button></div><div class="row" style="margin:10px 0"><select id="jarvisModelWorkspace" aria-label="Workspace a 3D modellhez"><option value="">Workspace kiválasztása…</option></select><button type="button" id="uploadJarvisModel">.GLB modell feltöltése</button><input id="jarvisModelFile" type="file" accept=".glb,model/gltf-binary,application/octet-stream" hidden></div><p class="small" id="jarvisModelUploadStatus">A modellek privát tárhelyre kerülnek; csak a Workspace tagjai férnek hozzá. Maximum 45 MiB/modell.</p><div id="jarvisScanFiles" class="items"><div class="empty">Szkennelések betöltése…</div></div>';
  anchor.parentNode.insertBefore(section, anchor);
  const list = section.querySelector('#jarvisScanFiles');
  const workspaceSelect = section.querySelector('#jarvisModelWorkspace');
  const fileInput = section.querySelector('#jarvisModelFile');
  const uploadButton = section.querySelector('#uploadJarvisModel');
  const uploadStatus = section.querySelector('#jarvisModelUploadStatus');

  const editorPanel = document.createElement('section');
  editorPanel.className = 'card';
  editorPanel.id = 'jarvis3dEditorPanel';
  editorPanel.style.margin = '12px 0';
  editorPanel.innerHTML = '<div class="row"><div><h2>🧊 3D modell szerkesztő</h2><p class="small">Helyi, böngészőben futó szerkesztés; a modell nem kerül külső feldolgozó szerverre.</p></div><button type="button" class="secondary" id="closeJarvis3dEditor">Bezárás</button></div><div id="jarvis3dEditorMount"><p class="small">A szerkesztő betöltése…</p></div>';
  editorPanel.hidden = true;
  section.insertBefore(editorPanel, list);
  let editorInstance = null;
  let editorPromise = null;
  async function openEditor(file) {
    editorPanel.hidden = false;
    editorPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (!editorPromise) editorPromise = import('./model-editor.js').then(async module => {
      editorInstance = await module.mountModelEditor(editorPanel.querySelector('#jarvis3dEditorMount'));
      return editorInstance;
    }).catch(error => {
      editorPanel.querySelector('#jarvis3dEditorMount').textContent = 'A 3D szerkesztő nem tölthető be: ' + (error?.message || error);
      editorPromise = null;
      throw error;
    });
    const instance = await editorPromise;
    if (file) await instance.loadFile(file);
  }
  editorPanel.querySelector('#closeJarvis3dEditor').addEventListener('click', () => { editorPanel.hidden = true; });
  const message = text => { const el = document.createElement('div'); el.className = 'empty'; el.textContent = text; list.replaceChildren(el); };
  let currentUser = null;
  let editorSpaces = [];
  let viewerScriptPromise = null;

  function ensureModelViewer() {
    if (customElements.get('model-viewer')) return Promise.resolve();
    if (!viewerScriptPromise) {
      viewerScriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.type = 'module';
        script.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('A 3D megjelenítő nem tölthető be.'));
        document.head.append(script);
      });
    }
    return viewerScriptPromise;
  }

  async function load() {
    const { data: sessionData, error: sessionError } = await db.auth.getSession();
    if (sessionError) return message('A fiók nem olvasható: ' + sessionError.message);
    currentUser = sessionData.session?.user || null;
    if (!currentUser) {
      workspaceSelect.replaceChildren(new Option('Bejelentkezés szükséges…', ''));
      uploadButton.disabled = true;
      return message('Jelentkezz be a szkennelések megtekintéséhez.');
    }
    const { data: memberships, error: memberError } = await db.from('seakr_shared_workspace_members').select('workspace_id,role').eq('user_id', currentUser.id);
    if (memberError) return message('A közös Workspace-ek nem tölthetők be.');
    const ids = (memberships || []).map(x => x.workspace_id);
    editorSpaces = (memberships || []).filter(x => ['owner','editor'].includes(x.role)).map(x => x.workspace_id);
    const { data: spaces, error: spacesError } = ids.length
      ? await db.from('seakr_shared_workspaces').select('id,name').in('id', ids)
      : { data: [], error: null };
    if (spacesError) return message('A Workspace-ek nem tölthetők be.');
    const names = new Map((spaces || []).map(x => [x.id, x.name]));
    workspaceSelect.replaceChildren(new Option('Workspace kiválasztása…', ''));
    (spaces || []).filter(x => editorSpaces.includes(x.id)).forEach(space => workspaceSelect.add(new Option(space.name, space.id)));
    uploadButton.disabled = !editorSpaces.length;
    if (!ids.length) return message('Még nincs közös Workspace-ed.');
    const { data: rows, error } = await db.from('seakr_shared_workspace_items').select('id,workspace_id,title,content,updated_at').in('workspace_id', ids).eq('kind', 'document').order('updated_at', { ascending: false }).limit(200);
    if (error) return message('A szkennelések nem tölthetők be: ' + error.message);
    const entries = (rows || []).flatMap(row => {
      try {
        const data = JSON.parse(row.content || '{}');
        return ['jarvis_scan_dataset','jarvis_scan_model'].includes(data.type) ? [{ ...row, asset: data }] : [];
      } catch { return []; }
    });
    list.replaceChildren();
    if (!entries.length) return message('Még nincs megosztott Jarvis-szkennelés vagy 3D modell.');
    for (const row of entries) {
      const card = document.createElement('article');
      card.className = 'item';
      const heading = document.createElement('h3');
      heading.textContent = row.title || (row.asset.type === 'jarvis_scan_model' ? 'Jarvis 3D modell' : 'Jarvis szkennelés');
      const desc = document.createElement('p');
      const isModel = row.asset.type === 'jarvis_scan_model';
      desc.textContent = (names.get(row.workspace_id) || 'Közös Workspace') + ' · ' +
        (isModel ? '3D modell · ' + (row.asset.size_bytes ? (row.asset.size_bytes / 1048576).toFixed(1) + ' MB' : 'GLB') :
          (row.asset.scan_mode === 'object' ? 'Tárgyszkennelés' : 'Szobaszkennelés') + ' · ' + (row.asset.frame_count || 0) + ' kép') +
        ' · ' + new Date(row.updated_at).toLocaleString('hu-HU');
      const status = document.createElement('div');
      status.className = 'item-meta';
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = isModel ? 'Kész 3D modell · GLB' : 'Fotogrammetriai képadat · feldolgozás szükséges';
      status.append(tag);
      const actions = document.createElement('div');
      actions.className = 'row';
      actions.style.marginTop = '9px';
      if (isModel) {
        const preview = document.createElement('button');
        preview.type = 'button';
        preview.textContent = '3D megtekintése';
        const download = document.createElement('button');
        download.type = 'button';
        download.className = 'secondary';
        download.textContent = 'GLB letöltése';
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'secondary';
        edit.textContent = 'Szerkesztés';
        edit.addEventListener('click', async () => {
          edit.disabled = true;
          try {
            const { data, error: fileError } = await db.storage.from(MODEL_BUCKET).download(row.asset.storage_path);
            if (fileError) throw fileError;
            await openEditor(new File([data], row.asset.file || 'seakr-model.glb', { type: 'model/gltf-binary' }));
          } catch (e) { status.textContent = 'A szerkesztő nem tudta megnyitni a modellt: ' + (e?.message || e); }
          finally { edit.disabled = false; }
        });
        const viewerHost = document.createElement('div');
        viewerHost.hidden = true;
        viewerHost.style.marginTop = '10px';
        preview.addEventListener('click', async () => {
          preview.disabled = true;
          try {
            await ensureModelViewer();
            if (!viewerHost.dataset.loaded) {
              const { data, error: fileError } = await db.storage.from(MODEL_BUCKET).download(row.asset.storage_path);
              if (fileError) throw fileError;
              const viewer = document.createElement('model-viewer');
              viewer.setAttribute('camera-controls', '');
              viewer.setAttribute('auto-rotate', '');
              viewer.setAttribute('touch-action', 'pan-y');
              viewer.setAttribute('shadow-intensity', '1');
              viewer.setAttribute('exposure', '1');
              viewer.setAttribute('alt', heading.textContent);
              viewer.style.cssText = 'display:block;width:100%;height:min(65vh,520px);min-height:280px;background:radial-gradient(ellipse at center,#15304b,#030b16);border:1px solid #244c70;border-radius:12px;';
              viewer.src = URL.createObjectURL(data);
              viewerHost.append(viewer);
              viewerHost.dataset.loaded = '1';
            }
            viewerHost.hidden = !viewerHost.hidden;
            preview.textContent = viewerHost.hidden ? '3D megtekintése' : '3D elrejtése';
          } catch (e) {
            status.textContent = 'A modell nem nyitható meg: ' + (e?.message || e);
          } finally { preview.disabled = false; }
        });
        download.addEventListener('click', async () => {
          download.disabled = true;
          try {
            const { data, error: fileError } = await db.storage.from(MODEL_BUCKET).download(row.asset.storage_path);
            if (fileError) throw fileError;
            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = row.asset.file || 'seakr-model.glb';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          } catch (e) { status.textContent = 'Letöltési hiba: ' + (e?.message || e); }
          finally { download.disabled = false; }
        });
        actions.append(preview, edit, download);
        card.append(heading, desc, status, actions, viewerHost);
      } else {
        const download = document.createElement('button');
        download.type = 'button';
        download.textContent = 'ZIP letöltése';
        download.addEventListener('click', async () => {
          download.disabled = true;
          try {
            const { data, error: fileError } = await db.storage.from(SCAN_BUCKET).download(row.asset.storage_path);
            if (fileError) throw fileError;
            const url = URL.createObjectURL(data);
            const a = document.createElement('a');
            a.href = url;
            a.download = row.asset.file || 'jarvis-scan.zip';
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
          } catch (e) { status.textContent = 'Letöltési hiba: ' + (e?.message || e); }
          finally { download.disabled = false; }
        });
        actions.append(download);
        card.append(heading, desc, status, actions);
      }
      list.append(card);
    }
  }

  async function uploadModel(file) {
    if (!currentUser) throw new Error('Jelentkezz be a feltöltéshez.');
    const workspaceId = workspaceSelect.value;
    if (!workspaceId || !editorSpaces.includes(workspaceId)) throw new Error('Válassz olyan Workspace-t, ahol szerkesztői jogosultságod van.');
    if (!file || !/\.glb$/i.test(file.name)) throw new Error('Csak .glb fájl tölthető fel.');
    if (file.size < 1024 || file.size > MAX_MODEL_BYTES) throw new Error('A GLB mérete 1 KB és 45 MiB között lehet.');
    const path = workspaceId + '/' + crypto.randomUUID() + '/' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    uploadButton.disabled = true;
    uploadStatus.textContent = '3D modell feltöltése a privát Workspace tárhelyre…';
    try {
      const { data: sessionData, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error('A bejelentkezési munkamenet lejárt. Jelentkezz be újra.');
      const tus = await import('https://esm.sh/tus-js-client@4.3.1');
      const projectId = new URL(cfg.supabaseUrl).hostname.split('.')[0];
      await new Promise(async (resolve, reject) => {
        const upload = new tus.Upload(file, {
          endpoint: 'https://' + projectId + '.storage.supabase.co/storage/v1/upload/resumable',
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: 'Bearer ' + accessToken, apikey: cfg.supabaseAnonKey },
          uploadDataDuringCreation: true,
          removeFingerprintOnSuccess: true,
          chunkSize: 6 * 1024 * 1024,
          metadata: {
            bucketName: MODEL_BUCKET,
            objectName: path,
            contentType: 'model/gltf-binary',
            cacheControl: '3600'
          },
          onError: reject,
          onProgress: (uploaded, total) => {
            uploadStatus.textContent = '3D modell feltöltése… ' + Math.floor(uploaded / total * 100) + '%';
          },
          onSuccess: resolve
        });
        try {
          const previous = await upload.findPreviousUploads();
          const matching = previous.find(entry => entry.metadata?.objectName === path);
          if (matching) upload.resumeFromPreviousUpload(matching);
          upload.start();
        } catch (error) { reject(error); }
      });
      const metadata = {
        type: 'jarvis_scan_model',
        file: file.name,
        storage_path: path,
        size_bytes: file.size,
        format: 'glb',
        created_at: new Date().toISOString(),
        reconstruction: 'local'
      };
      const { error: itemError } = await db.from('seakr_shared_workspace_items').insert({
        workspace_id: workspaceId,
        author_id: currentUser.id,
        kind: 'document',
        title: file.name.replace(/\.glb$/i, ''),
        content: JSON.stringify(metadata)
      });
      if (itemError) {
        await db.storage.from(MODEL_BUCKET).remove([path]);
        throw itemError;
      }
      uploadStatus.textContent = 'A 3D modell feltöltve és megosztva a Workspace tagjaival.';
      fileInput.value = '';
      await load();
    } finally { uploadButton.disabled = !editorSpaces.length; }
  }

  uploadButton.addEventListener('click', () => {
    if (!workspaceSelect.value) {
      uploadStatus.textContent = 'Előbb válassz egy közös Workspace-t.';
      return;
    }
    fileInput.click();
  });
  fileInput.addEventListener('change', async () => {
    try { if (fileInput.files?.[0]) await uploadModel(fileInput.files[0]); }
    catch (e) { uploadStatus.textContent = 'Feltöltési hiba: ' + (e?.message || e); uploadButton.disabled = !editorSpaces.length; }
  });
  section.querySelector('#refreshJarvisScans').addEventListener('click', load);
  await load();
  db.auth.onAuthStateChange(() => load());
})();

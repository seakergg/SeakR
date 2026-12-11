import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

(() => {
  const $ = id => document.getElementById(id);
  const cfg = window.SEAK_AUTH_CONFIG || {};
  const fileInput = $('modelFile'), preview = $('modelPreview'), workspace = $('modelWorkspace');
  const uploadButton = $('uploadModel'), status = $('modelStatus');
  let file = null, objectUrl = '', db = null, user = null, editableWorkspaces = [];
  const say = message => { status.textContent = message; };

  function loadViewer() {
    if (customElements.get('model-viewer')) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.type = 'module';
      script.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.1.0/dist/model-viewer.min.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('A 3D előnézet motorja nem tölthető be.'));
      document.head.append(script);
    });
  }

  fileInput.addEventListener('change', async () => {
    file = fileInput.files?.[0] || null;
    uploadButton.disabled = !file || !workspace.value || !editableWorkspaces.includes(workspace.value);
    if (!file) return;
    if (!/\.glb$/i.test(file.name) || file.size < 1024 || file.size > 45 * 1024 * 1024) {
      file = null; fileInput.value = '';
      return say('Csak 1 KB és 45 MiB közötti GLB fájl használható.');
    }
    try {
      await loadViewer();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      preview.src = objectUrl;
      say('Előnézet betöltve: ' + file.name + ' · ' + (file.size / 1048576).toFixed(1) + ' MiB.');
    } catch (error) { say(error.message || String(error)); }
  });

  $('clearModel').addEventListener('click', () => {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = ''; file = null; preview.removeAttribute('src'); fileInput.value = '';
    uploadButton.disabled = true; say('Az előnézet törölve.');
  });

  async function loadWorkspaces() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return say('A 3D előnézet használható, de a Workspace-feltöltéshez hiányzik a fiókkonfiguráció.');
    db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data: session, error } = await db.auth.getSession();
    if (error) throw error;
    user = session.session?.user || null;
    if (!user) return say('A GLB előnézet használható. A megosztáshoz jelentkezz be a SeakR-fiókodba.');
    const { data: memberships, error: memberError } = await db.from('seakr_shared_workspace_members').select('workspace_id,role').eq('user_id', user.id);
    if (memberError) throw memberError;
    editableWorkspaces = (memberships || []).filter(row => ['owner','editor'].includes(row.role)).map(row => row.workspace_id);
    if (!editableWorkspaces.length) return say('Nincs olyan közös Workspace-ed, ahol feltölthetsz modellt.');
    const { data: spaces, error: spaceError } = await db.from('seakr_shared_workspaces').select('id,name').in('id', editableWorkspaces);
    if (spaceError) throw spaceError;
    workspace.replaceChildren(new Option('Workspace kiválasztása…', ''));
    (spaces || []).forEach(space => workspace.add(new Option(space.name, space.id)));
    say('Bejelentkezve · ' + editableWorkspaces.length + ' szerkeszthető Workspace elérhető.');
  }

  workspace.addEventListener('change', () => {
    uploadButton.disabled = !file || !editableWorkspaces.includes(workspace.value);
  });

  uploadButton.addEventListener('click', async () => {
    if (!db || !user || !file || !editableWorkspaces.includes(workspace.value)) return say('Jelentkezz be, válassz Workspace-t és GLB fájlt.');
    uploadButton.disabled = true;
    try {
      const path = workspace.value + '/' + crypto.randomUUID() + '/' + file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      say('A modell feltöltése folyamatban…');
      const { data: session, error: sessionError } = await db.auth.getSession();
      if (sessionError) throw sessionError;
      const token = session.session?.access_token;
      if (!token) throw new Error('A munkamenet lejárt. Jelentkezz be újra.');
      const tus = await import('https://esm.sh/tus-js-client@4.3.1');
      const projectId = new URL(cfg.supabaseUrl).hostname.split('.')[0];
      await new Promise((resolve, reject) => {
        const upload = new tus.Upload(file, {
          endpoint: 'https://' + projectId + '.storage.supabase.co/storage/v1/upload/resumable',
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: { authorization: 'Bearer ' + token, apikey: cfg.supabaseAnonKey },
          uploadDataDuringCreation: true, removeFingerprintOnSuccess: true, chunkSize: 6 * 1024 * 1024,
          metadata: { bucketName: 'seakr-workspace-models', objectName: path, contentType: 'model/gltf-binary', cacheControl: '3600' },
          onError: reject,
          onProgress: (sent, total) => say('Feltöltés… ' + Math.floor(sent / total * 100) + '%'),
          onSuccess: resolve
        });
        upload.start();
      });
      const metadata = { type: 'jarvis_scan_model', file: file.name, storage_path: path, size_bytes: file.size, format: 'glb', created_at: new Date().toISOString(), reconstruction: 'local' };
      const { error: itemError } = await db.from('seakr_shared_workspace_items').insert({
        workspace_id: workspace.value, author_id: user.id, kind: 'document',
        title: file.name.replace(/\.glb$/i, ''), content: JSON.stringify(metadata)
      });
      if (itemError) {
        await db.storage.from('seakr-workspace-models').remove([path]);
        throw itemError;
      }
      say('A GLB modell feltöltve és megosztva a Workspace tagjaival.');
      window.SeakRCore?.activity?.('3D modell megosztva: ' + file.name, 'success', 'scanner');
      uploadButton.disabled = false;
    } catch (error) {
      say('A feltöltés nem sikerült: ' + (error?.message || error));
      uploadButton.disabled = false;
    }
  });

  window.addEventListener('pagehide', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
  loadWorkspaces().catch(error => say('Workspace-kapcsolati hiba: ' + (error?.message || error)));
})();
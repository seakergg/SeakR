import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

(() => {
  const cfg = window.SEAK_AUTH_CONFIG || {};
  const root = document.querySelector('.tools');
  if (!root || document.getElementById('jarvisScanner')) return;

  const style = document.createElement('style');
  style.textContent = `
    #jarvisScanner{border:1px solid #347da5;border-radius:12px;padding:12px;background:linear-gradient(145deg,#0b2239,#061323)}
    #jarvisScanner h3{margin:0 0 6px;color:#c9f3ff;font-size:15px}
    #jarvisScanner p{margin:5px 0;color:#a9c5df;font-size:11px;line-height:1.5}
    #jarvisScanner video{display:block;width:100%;max-height:42vh;min-height:180px;object-fit:contain;background:#020812;border:1px solid #244c70;border-radius:9px}
    #jarvisScanner .scan-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
    #jarvisScanner button,#jarvisScanner select{font:inherit;color:#eaf6ff;border:1px solid #3676a7;border-radius:8px;padding:8px;background:#0d3154}
    #jarvisScanner button:disabled{opacity:.45}
    #jarvisScanner select{min-width:0;flex:1;background:#020b16}
    #jarvisScanner .scan-status{padding:8px;border:1px solid #25496d;border-radius:8px;background:#091b2f;color:#c5dced;font-size:11px;white-space:pre-wrap}
    #jarvisScanner .scan-progress{height:7px;border-radius:9px;background:#10263d;overflow:hidden}
    #jarvisScanner .scan-progress span{display:block;height:100%;width:0;background:#76e6ff;transition:width .2s}
    #jarvisScanner .scan-key-overlay[hidden]{display:none!important}
    #jarvisScanner .scan-key-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;background:#020812dd;backdrop-filter:blur(8px)}
    #jarvisScanner .scan-key-card{width:min(460px,100%);padding:18px;border:1px solid #3676a7;border-radius:14px;background:#081b30;box-shadow:0 20px 70px #000b}
    #jarvisScanner .scan-key-card input{box-sizing:border-box;width:100%;margin:8px 0;padding:11px;border:1px solid #3676a7;border-radius:8px;background:#020b16;color:#eaf6ff}
    #jarvisScanner .scan-key-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
    #jarvisScanner .scan-key-actions button{flex:1}
    @media(max-width:520px){#jarvisScanner{padding:9px}#jarvisScanner .scan-row>*{flex:1}}
  `;
  document.head.append(style);

  const section = document.createElement('section');
  section.className = 'tool';
  section.id = 'jarvisScanner';
  section.innerHTML = `
    <h3>📱 3D Scanner · telefonos kamera</h3>
    <p>A telefon hátlapi kamerájával járd körbe a szobát. A Jarvis átfedő képkockákat ment, majd fotogrammetriai feldolgozásra alkalmas ZIP-csomagot készít. A rögzítés önmagában még nem rekonstruál 3D modellt.</p>
    <div class="scan-status" id="jarvisScanCapabilities">Eszközfelismerés folyamatban…</div>
    <div class="scan-row" id="jarvisScanNativeActions" hidden><button type="button" id="jarvisScanInstallArCore">ARCore Depth beállítása</button></div>
    <video id="jarvisScanVideo" playsinline muted></video>
    <div class="scan-row"><select id="jarvisScanMode" aria-label="Szkennelés típusa"><option value="room">Teljes szoba</option><option value="object">Forgatott tárgy</option></select><select id="jarvisScanQuality" aria-label="Részletesség és pontosság"><option value="draft">Gyors · 90 kép · 1280 px</option><option value="balanced" selected>Kiegyensúlyozott · 180 kép · 1920 px</option><option value="high">Részletes · 260 kép · 2560 px</option><option value="ultra">Maximális · 360 kép · 3072 px · erőforrás-igényes</option></select></div><div class="scan-row"><select id="jarvisScanFormat" aria-label="Kimeneti 3D formátum"><option value="glb" selected>GLB · egyetlen megosztható fájl</option><option value="gltf">glTF · különálló fájlok</option><option value="obj">OBJ · széles körű kompatibilitás</option><option value="stl">STL · 3D nyomtatás</option><option value="ply">PLY · pontfelhő / mesh adat</option></select></div>
    <div class="scan-row"><select id="jarvisScanCorrection" aria-label="AI és geometriai korrekció"><option value="off">Korrekció kikapcsolva · nyers rekonstrukció</option><option value="local" selected>Gyors offline geometriai javítás</option><option value="local_ai">Helyi AI · Ollama modell + offline javítás</option><option value="cloud">OpenAI felhős AI + helyi javítás</option></select></div>
    <p id="jarvisScanCorrectionHint">Az offline mód végez kíméletes hálótisztítást és enyhe simítást. Az eredeti nyers mesh külön megmarad.</p>
    <div class="scan-row"><button type="button" id="jarvisOpenAIKeySettings">Saját OpenAI-kulcs beállítása</button><span id="jarvisOpenAIKeyStatus" class="scan-status">OpenAI-kulcs állapotának ellenőrzése…</span></div>
    <div class="scan-key-overlay" id="jarvisOpenAIKeyDialog" hidden role="dialog" aria-modal="true" aria-labelledby="jarvisOpenAIKeyTitle">
      <div class="scan-key-card">
        <h3 id="jarvisOpenAIKeyTitle">Saját OpenAI API-kulcs</h3>
        <p>Minden SeakR-felhasználó a saját OpenAI-kulcsát használja. Így a felhős szkennelési AI nem a SeakR fejlesztőjének vagy más felhasználónak a keretét fogyasztja. A kulcsot titkosítva, a saját fiókodhoz kötve tároljuk a Supabase Vaultban; más felhasználó nem férhet hozzá.</p>
        <p>Az OpenAI-használat díját közvetlenül az OpenAI a te fiókodhoz számolja. A kulcsot ne oszd meg senkivel.</p>
        <input id="jarvisOpenAIKeyInput" type="password" autocomplete="off" spellcheck="false" placeholder="sk-… saját API-kulcs" aria-label="Saját OpenAI API-kulcs">
        <p id="jarvisOpenAIKeyMessage" class="scan-status">A kulcsot mentés előtt ellenőrizzük.</p>
        <div class="scan-key-actions">
          <button type="button" id="jarvisOpenAIKeySave">Kulcs ellenőrzése és mentése</button>
          <button type="button" id="jarvisOpenAIKeyRemove">Saját kulcs törlése</button>
          <button type="button" id="jarvisOpenAIKeyCancel">Mégse</button>
        </div>
      </div>
    </div>
    <div class="scan-row">
      <button type="button" id="jarvisScanStart">Kamera indítása</button>
      <button type="button" id="jarvisScanRecord" disabled>Szkennelés indítása</button>
      <button type="button" id="jarvisScanStop" disabled>Leállítás</button>
    </div>
    <div class="scan-progress"><span id="jarvisScanProgress"></span></div>
    <div class="scan-status" id="jarvisScanStatus">Készen áll. A legjobb eredményhez használd a telefon hátlapi kameráját, járd körbe lassan a szobát, és készíts több magasságban is felvételeket.</div>
    <div class="scan-row">
      <select id="jarvisScanWorkspace" aria-label="Közös Workspace kiválasztása"><option value="">Közös Workspace kiválasztása…</option></select>
      <button type="button" id="jarvisScanDownload" disabled>ZIP letöltése</button><button type="button" id="jarvisScanShare" disabled>ZIP megosztása</button>
    </div>
    <p>Adatvédelem: a kamera képe a készüléken marad, amíg külön nem kéred a ZIP feltöltését a kiválasztott közös Workspace-be. A helyadatokat nem rögzítjük.</p>
  `;

  if (window.seakrDesktop?.reconstructScan) {
    const local = document.createElement('section');
    local.className = 'tool';
    local.id = 'jarvisLocalReconstruction';
    local.innerHTML = '<h3>🖥️ Helyi 3D modellkészítés</h3><p>Ingyenes, a saját számítógépeden futó rekonstrukció. Válassz egy korábban letöltött Jarvis ZIP-et. A feldolgozáshoz helyben telepített COLMAP és Blender szükséges; semmi nem kerül külső feldolgozó szerverre.</p><div class="scan-row"><button type="button" id="jarvisLocalReconstruct">3D modell készítése ZIP-ből</button></div><div class="scan-status" id="jarvisLocalStatus">A helyi feldolgozó készen áll a programok ellenőrzésére.</div><div class="scan-progress"><span id="jarvisLocalProgress"></span></div>';
    root.insertBefore(local, root.firstChild);
    const localButton = local.querySelector('#jarvisLocalReconstruct');
    const localStatus = local.querySelector('#jarvisLocalStatus');
    const localProgress = local.querySelector('#jarvisLocalProgress');
    let removeProgress = null;
    localButton.addEventListener('click', async () => {
      localButton.disabled = true;
      localProgress.style.width = '0%';
      localStatus.textContent = 'Válaszd ki a szkennelési ZIP-et és a mentési mappát…';
      removeProgress?.();
      removeProgress = window.seakrDesktop.onScanProgress?.(event => {
        localProgress.style.width = Math.max(0, Math.min(100, event.percent || 0)) + '%';
        localStatus.textContent = (event.percent || 0) + '% · ' + (event.message || 'Feldolgozás…');
      });
      try {
        const result = await window.seakrDesktop.reconstructScan();
        if (result?.canceled) {
          localStatus.textContent = 'A művelet megszakítva.';
        } else {
          localProgress.style.width = '100%';
          localStatus.textContent = 'Kész: ' + result.modelPath + '\nFormátum: ' + String(result.format || 'glb').toUpperCase() + ' · Részletesség: ' + String(result.quality || 'medium') + ' · Korrekció: ' + String(result.correctionMode || 'off') + (result.rawBackupPath ? '\nEredeti, nyers mesh: ' + result.rawBackupPath : '') + '. A modell színei a COLMAP kimenetétől függenek; UV-textúra nem garantált.';
        }
      } catch (error) {
        localStatus.textContent = 'A helyi feldolgozás nem sikerült: ' + (error?.message || error);
      } finally {
        removeProgress?.();
        removeProgress = null;
        localButton.disabled = false;
      }
    });
  }

  const workshop = root.querySelector('.tool');
  root.insertBefore(section, workshop || root.firstChild);

  const $ = id => document.getElementById(id);
  const video = $('jarvisScanVideo');
  const status = $('jarvisScanStatus');
  let stream = null, recording = false, timer = null, frames = [], zipBlob = null, zipName = '', capturedScanSettings = null;
  let db = null, user = null, spaces = [], openAIKeyConfigured = false;
  const scanMode = () => $('jarvisScanMode').value;
  const qualityMode = () => $('jarvisScanQuality').value;
  const QUALITY_PRESETS = { draft:{label:'Gyors előnézet',maxFrames:90,maxWidth:1280,jpegQuality:0.78,intervalMs:650,colmap:'low'},balanced:{label:'Kiegyensúlyozott',maxFrames:180,maxWidth:1920,jpegQuality:0.86,intervalMs:750,colmap:'medium'},high:{label:'Részletes',maxFrames:260,maxWidth:2560,jpegQuality:0.92,intervalMs:900,colmap:'high'},ultra:{label:'Maximális részletesség',maxFrames:360,maxWidth:3072,jpegQuality:0.95,intervalMs:1100,colmap:'extreme'} };
  const qualitySettings = () => QUALITY_PRESETS[qualityMode()] || QUALITY_PRESETS.balanced;
  const outputFormat = () => $('jarvisScanFormat').value;
  const correctionMode = () => $('jarvisScanCorrection').value;
  let cloudCorrectionProfile = null;
  function updateCorrectionHint() {
    const mode = correctionMode();
    $('jarvisScanCorrectionHint').textContent = mode === 'off'
      ? 'A feldolgozó a nyers rekonstrukciót exportálja; az eredeti geometria változatlan marad.'
      : mode === 'local'
        ? 'Gyors, internet nélküli hálótisztítás és enyhe simítás, AI-modell nélkül.'
        : mode === 'local_ai'
          ? 'Helyi Ollama AI-modell (qwen2.5:3b) elemzi a metaadatokat; a korrekció a gépeden fut. Telepítés: ollama.com, majd `ollama pull qwen2.5:3b`.'
          : 'Az OpenAI a technikai metaadatokból korrekciós profilt készít; a tényleges hálófeldolgozás helyben fut. A kameraképek nem kerülnek a felhőbe.';
  }
  $('jarvisScanCorrection').addEventListener('change', updateCorrectionHint);
  updateCorrectionHint();
  let scanCapabilities = {
    platform: 'web', manufacturer: '', model: '',
    lidarSupported: false, depthApiSupported: false,
    arCoreSupported: false, arCoreInstalled: false,
    selectedPipeline: 'photogrammetry', reason: 'native_capability_bridge_unavailable'
  };

  function renderCapabilities() {
    const device = [scanCapabilities.manufacturer, scanCapabilities.model].filter(Boolean).join(' ');
    const platform = scanCapabilities.platform || 'ismeretlen';
    const lidar = scanCapabilities.lidarSupported ? 'elérhető' : 'nem észlelhető';
    const depth = scanCapabilities.depthApiSupported
      ? 'ARCore Depth elérhető (kameramozgásból számított mélység, nem fizikai LiDAR)'
      : scanCapabilities.arCoreSupported && !scanCapabilities.arCoreInstalled
        ? 'ARCore támogatott, telepítés szükséges'
        : 'ARCore Depth nem érhető el';
    const nativeReady = scanCapabilities.nativeDepthCaptureActive === true;
    const availablePipeline = scanCapabilities.lidarSupported ? 'roomplan' : scanCapabilities.depthApiSupported ? 'arcore-depth' : 'photogrammetry';
    scanCapabilities.availableDepthPipeline = availablePipeline;
    scanCapabilities.selectedPipeline = nativeReady ? availablePipeline : 'photogrammetry';
    $('jarvisScanCapabilities').textContent =
      'Eszköz: ' + (device || platform) +
      '\nHardveres LiDAR: ' + lidar +
      '\nMélység API: ' + depth +
      '\nAktív rögzítés: ' + (nativeReady ? 'natív mélységalapú' : 'kameraképes fotogrammetria') +
      (nativeReady ? '' : '\nA mélységérzékelő felismerése még nem jelenti a mélységadatok modellbe építését; a jelenlegi felvétel képkockákat ment.');
    const actions = $('jarvisScanNativeActions');
    const install = $('jarvisScanInstallArCore');
    const showInstall = platform === 'android' && scanCapabilities.arCoreSupported && !scanCapabilities.arCoreInstalled;
    if (actions) actions.hidden = !showInstall;
    if (install) install.disabled = !showInstall;
  }

  async function detectScanCapabilities() {
    const cap = window.Capacitor;
    const platform = cap?.getPlatform?.() || (/Android/i.test(navigator.userAgent) ? 'android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'ios' : 'web');
    scanCapabilities.platform = platform;
    try {
      if (platform === 'android' && cap?.Plugins?.JarvisScanCapabilities?.getCapabilities) {
        const native = await cap.Plugins.JarvisScanCapabilities.getCapabilities();
        scanCapabilities = { ...scanCapabilities, ...native };
      } else if (platform === 'ios' && cap?.Plugins?.JarvisRoomPlan?.getCapabilities) {
        const native = await cap.Plugins.JarvisRoomPlan.getCapabilities();
        scanCapabilities = { ...scanCapabilities, ...native };
      } else if (platform === 'ios') {
        scanCapabilities.reason = 'roomplan_native_bridge_unavailable';
      }
    } catch (error) {
      scanCapabilities.reason = 'native_detection_failed';
      scanCapabilities.detectionError = error?.message || String(error);
    }
    if (typeof scanCapabilities.nativeDepthCaptureActive !== 'boolean') scanCapabilities.nativeDepthCaptureActive = false;
    renderCapabilities();
    return scanCapabilities;
  }

  function say(message) { status.textContent = message; }
  function updateProgress() { const settings = capturedScanSettings || qualitySettings(); $('jarvisScanProgress').style.width = Math.min(100, frames.length / settings.maxFrames * 100) + '%'; }
  function lockScanSettings(locked) { $('jarvisScanMode').disabled = locked; $('jarvisScanQuality').disabled = locked; $('jarvisScanFormat').disabled = locked; $('jarvisScanCorrection').disabled = locked; }
  function stopCamera() {
    recording = false;
    if (timer) clearInterval(timer);
    timer = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    video.srcObject = null;
    $('jarvisScanRecord').disabled = true;
    $('jarvisScanStop').disabled = true;
    $('jarvisScanStart').disabled = false;
  }
  async function applySelectedCameraQuality() {
    const track = stream?.getVideoTracks?.()[0];
    if (!track) return;
    const width = qualitySettings().maxWidth;
    try {
      await track.applyConstraints({ width:{ideal:width}, height:{ideal:Math.round(width*9/16)} });
    } catch {
      say('A kamera nem támogatja a kiválasztott felbontást; a böngésző által elérhető legjobb felbontással folytatjuk.');
    }
  }
  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) return say('Ehhez HTTPS-kapcsolat és kamerát támogató böngésző szükséges.');
    try {
      $('jarvisScanStart').disabled = true;
      if (document.getElementById('stop') && !document.getElementById('stop').disabled) document.getElementById('stop').click();
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: qualitySettings().maxWidth }, height: { ideal: Math.round(qualitySettings().maxWidth * 9 / 16) } }
      });
      video.srcObject = stream;
      await video.play();
      const cameraTrack = stream.getVideoTracks()[0];
      try {
        const cameraCaps = cameraTrack?.getCapabilities?.();
        if (cameraCaps?.focusMode?.includes('continuous')) await cameraTrack.applyConstraints({ advanced: [{ focusMode: 'continuous' }] });
      } catch { /* Continuous autofocus is optional and device-dependent. */ }
      detectScanCapabilities().catch(() => renderCapabilities());
      $('jarvisScanRecord').disabled = false;
      say('A kamera aktív. A hátlapi kamera használata ajánlott. Indítsd el a szkennelést, majd lassan járd körbe a szobát.');
    } catch (error) {
      $('jarvisScanStart').disabled = false;
      say('A kamera nem indítható: ' + (error?.message || error) + '. Ellenőrizd a böngésző kameraengedélyét.');
    }
  }
  function captureFrame() {
    const settings = capturedScanSettings || qualitySettings();
    if (!recording || video.readyState < 2 || frames.length >= settings.maxFrames) return;
    const scale = Math.min(1, settings.maxWidth / video.videoWidth);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(blob => {
      if (!blob || !recording) return;
      frames.push({ blob, width: canvas.width, height: canvas.height, at: new Date().toISOString() });
      updateProgress();
      say('Szkennelés folyamatban · ' + frames.length + '/' + settings.maxFrames + ' kép. Lassan mozogj, a szomszédos képek fedjék át egymást.');
      if (frames.length >= settings.maxFrames) stopRecording();
    }, 'image/jpeg', settings.jpegQuality);
  }
  function startRecording() {
    if (!stream || recording) return;
    capturedScanSettings = { ...qualitySettings(), quality:qualityMode(), format:outputFormat(), scanMode:scanMode(), correction:correctionMode() };
    cloudCorrectionProfile = null;
    frames = [];
    zipBlob = null;
    zipName = '';
    recording = true;
    lockScanSettings(true);
    $('jarvisScanRecord').disabled = true;
    $('jarvisScanStop').disabled = false;
    $('jarvisScanShare').disabled = true;
    $('jarvisScanDownload').disabled = true;
    timer = setInterval(captureFrame, qualitySettings().intervalMs);
    captureFrame();
    say(scanMode() === 'room' ? 'Szobaszkennelés elindult. Járd körbe lassan a helyiséget, vedd fel a falakat, sarkokat, padlót és mennyezetet, majd ismételd meg másik kameramagasságból.' : 'Tárgyszkennelés elindult. Tartsd a kamerát stabilan, és lassan forgasd körbe a tárgyat; a szomszédos nézetek fedjék át egymást.');
  }
  function stopRecording() {
    recording = false;
    lockScanSettings(false);
    if (timer) clearInterval(timer);
    timer = null;
    $('jarvisScanRecord').disabled = !stream;
    $('jarvisScanStop').disabled = true;
    say('Rögzítés leállítva · ' + frames.length + '/' + (capturedScanSettings?.maxFrames || qualitySettings().maxFrames) + ' kép · ' + (capturedScanSettings?.label || qualitySettings().label) + ' · kimenet: ' + String(capturedScanSettings?.format || outputFormat()).toUpperCase() + '. ' + (frames.length < 35 ? 'Kevés a kép a részletes modellhez; készíts több, jól átfedő nézetet. ' : '') + 'A ZIP a képadatokat tartalmazza; a kiválasztott formátumú 3D modell a helyi feldolgozáskor készül el.');
    $('jarvisScanShare').disabled = !frames.length;
    $('jarvisScanDownload').disabled = !frames.length;
  }
  async function makeZip() {
    if (!frames.length) throw new Error('Nincs rögzített képkocka.');
    if ((capturedScanSettings?.correction || 'off') === 'cloud' && !cloudCorrectionProfile) {
      if (!db || !user) {
        openKeyDialog('A felhős AI-korrekcióhoz előbb jelentkezz be a saját SeakR-fiókodba.');
        throw new Error('A felhős AI-korrekcióhoz saját SeakR-fiók szükséges.');
      }
      if (!openAIKeyConfigured) {
        await refreshOpenAIKeyStatus();
        if (!openAIKeyConfigured) {
          openKeyDialog('Az első felhős használat előtt add meg a saját OpenAI API-kulcsodat.');
          throw new Error('Nincs saját OpenAI-kulcs beállítva. Add meg a kulcsodat a megnyíló ablakban, majd készítsd el újra a ZIP-et.');
        }
      }
      const { data: sessionData } = await db.auth.getSession();
      if (!sessionData?.session?.access_token) throw new Error('A felhős AI-korrekcióhoz érvényes bejelentkezés szükséges.');
      say('OpenAI elemzi a szkennelés metaadatait; a képek nem kerülnek feltöltésre…');
      const { data, error } = await db.functions.invoke('seakr-scan-ai-correction', { body: {
        scan: {
          mode: capturedScanSettings?.scanMode || 'room',
          frameCount: frames.length,
          imageWidth: frames[0]?.width || 0,
          imageHeight: frames[0]?.height || 0,
          quality: capturedScanSettings?.quality || 'balanced',
          outputFormat: capturedScanSettings?.format || 'glb'
        }
      }});
      if (error || !data?.profile) throw new Error(data?.error === 'provider_not_configured'
        ? 'Az OpenAI-kulcs nincs beállítva a Supabase szerverén. Válaszd az offline módot, vagy állítsd be az OPENAI_API_KEY titkot.'
        : 'A felhős AI-korrekció nem érhető el: ' + (data?.error || error?.message || 'ismeretlen hiba'));
      cloudCorrectionProfile = data.profile;
    }
    const JSZip = (await import('https://esm.sh/jszip@3.10.1')).default;
    const zip = new JSZip();
    const images = zip.folder('images');
    frames.forEach((frame, index) => images.file('frame-' + String(index + 1).padStart(4, '0') + '.jpg', frame.blob));
    zip.file('scan-manifest.json', JSON.stringify({
      format: 'SeakR-Jarvis-Photogrammetry-Dataset',
      version: 1,
      scanMode: capturedScanSettings?.scanMode || scanMode(),
      capturedAt: new Date().toISOString(),
      frameCount: frames.length,
      captureIntervalMs: (capturedScanSettings || qualitySettings()).intervalMs,
      reconstructionQuality: capturedScanSettings?.quality || qualityMode(),
      reconstructionPreset: capturedScanSettings?.colmap || qualitySettings().colmap,
      outputFormat: capturedScanSettings?.format || outputFormat(),
      correctionMode: capturedScanSettings?.correction || 'off',
      aiCorrectionProfile: cloudCorrectionProfile,
      qualityLabel: capturedScanSettings?.label || qualitySettings().label,
      jpegQuality: (capturedScanSettings || qualitySettings()).jpegQuality,
      maxImageWidth: (capturedScanSettings || qualitySettings()).maxWidth,
      imageDimensions: frames[0] ? { width: frames[0].width, height: frames[0].height } : null,
      reconstruction: 'not_performed',
      deviceCapabilities: scanCapabilities,
      selectedPipeline: scanCapabilities.selectedPipeline,
      notes: 'Image dataset only. Geometry reconstruction and mesh correction run locally with COLMAP and Blender. Cloud AI mode sends only scan metadata for a correction profile; image frames remain in this ZIP and are not uploaded to the AI endpoint. Keep overlap high, avoid motion blur, and capture all sides at multiple heights.'
    }, null, 2));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 4 } });
  }
  async function downloadZip() {
    if (!frames.length) return say('Előbb készíts egy szkennelést.');
    const button = $('jarvisScanDownload');
    button.disabled = true;
    try {
      say('ZIP-csomag készítése…');
      const blob = await makeZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'seakr-scan-' + (capturedScanSettings?.scanMode || scanMode()) + '-' + (capturedScanSettings?.quality || qualityMode()) + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.zip';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      say('A fotogrammetriai képcsomag letöltése elindult. Ez még nem kész 3D modell.');
    } catch (error) { say('A ZIP készítése nem sikerült: ' + (error?.message || error)); }
    finally { button.disabled = false; }
  }
  const keyDialog = $('jarvisOpenAIKeyDialog');
  const keyStatus = $('jarvisOpenAIKeyStatus');
  const keyMessage = $('jarvisOpenAIKeyMessage');
  function openKeyDialog(message) {
    keyMessage.textContent = message || 'A kulcsot mentés előtt ellenőrizzük.';
    keyDialog.hidden = false;
    $('jarvisOpenAIKeyInput').focus();
  }
  function closeKeyDialog() {
    keyDialog.hidden = true;
    $('jarvisOpenAIKeyInput').value = '';
  }
  async function refreshOpenAIKeyStatus() {
    if (!db || !user) {
      openAIKeyConfigured = false;
      keyStatus.textContent = 'Jelentkezz be a saját SeakR-fiókoddal az OpenAI-kulcs használatához.';
      return false;
    }
    const { data, error } = await db.functions.invoke('seakr-user-openai-key', { body: { action: 'status' } });
    if (error || !data) {
      keyStatus.textContent = 'A kulcs állapota most nem ellenőrizhető.';
      return false;
    }
    openAIKeyConfigured = data.configured === true;
    keyStatus.textContent = openAIKeyConfigured ? 'Saját OpenAI-kulcs beállítva · elkülönített keret' : 'Még nincs saját OpenAI-kulcs beállítva.';
    return openAIKeyConfigured;
  }
  $('jarvisOpenAIKeySettings').addEventListener('click', async () => {
    await refreshOpenAIKeyStatus();
    openKeyDialog(openAIKeyConfigured ? 'Már van saját kulcsod. Új kulcs megadásával lecserélheted.' : 'Add meg a saját OpenAI API-kulcsodat az első felhős használat előtt.');
  });
  $('jarvisOpenAIKeyCancel').addEventListener('click', closeKeyDialog);
  $('jarvisOpenAIKeySave').addEventListener('click', async () => {
    if (!db || !user) {
      keyMessage.textContent = 'Előbb jelentkezz be a saját SeakR-fiókodba.';
      return;
    }
    const apiKey = $('jarvisOpenAIKeyInput').value.trim();
    if (!apiKey) {
      keyMessage.textContent = 'Add meg az OpenAI API-kulcsodat.';
      return;
    }
    const button = $('jarvisOpenAIKeySave');
    button.disabled = true;
    keyMessage.textContent = 'A kulcs érvényességének ellenőrzése az OpenAI-nál…';
    try {
      const { data, error } = await db.functions.invoke('seakr-user-openai-key', { body: { action: 'save', apiKey } });
      if (error || !data?.configured) {
        const code = data?.error;
        throw new Error(code === 'invalid_api_key' || code === 'invalid_api_key_format'
          ? 'A kulcs formátuma hibás vagy az OpenAI elutasította.'
          : 'A kulcs mentése nem sikerült: ' + (code || error?.message || 'ismeretlen hiba'));
      }
      openAIKeyConfigured = true;
      keyStatus.textContent = 'Saját OpenAI-kulcs beállítva · elkülönített keret';
      keyMessage.textContent = 'A saját kulcsod érvényes és biztonságosan elmentettük.';
      $('jarvisOpenAIKeyInput').value = '';
      setTimeout(closeKeyDialog, 900);
    } catch (error) {
      keyMessage.textContent = error?.message || String(error);
    } finally {
      button.disabled = false;
    }
  });
  $('jarvisOpenAIKeyRemove').addEventListener('click', async () => {
    if (!db || !user || !openAIKeyConfigured) {
      keyMessage.textContent = 'Nincs törölhető saját kulcs.';
      return;
    }
    const button = $('jarvisOpenAIKeyRemove');
    button.disabled = true;
    try {
      const { data, error } = await db.functions.invoke('seakr-user-openai-key', { body: { action: 'delete' } });
      if (error || data?.configured !== false) throw new Error('A kulcs törlése nem sikerült.');
      openAIKeyConfigured = false;
      keyStatus.textContent = 'Még nincs saját OpenAI-kulcs beállítva.';
      keyMessage.textContent = 'A saját OpenAI-kulcsodat töröltük.';
      $('jarvisOpenAIKeyInput').value = '';
    } catch (error) {
      keyMessage.textContent = error?.message || String(error);
    } finally {
      button.disabled = false;
    }
  });

  async function loadWorkspaces() {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return;
    db = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    const { data, error } = await db.auth.getSession();
    if (error) throw error;
    user = data.session?.user || null;
    if (!user) {
      await refreshOpenAIKeyStatus();
      return;
    }
    await refreshOpenAIKeyStatus();
    const { data: memberships, error: memberError } = await db.from('seakr_shared_workspace_members').select('workspace_id,role').eq('user_id', user.id);
    if (memberError) throw memberError;
    const ids = (memberships || []).filter(x => x.role === 'owner' || x.role === 'editor').map(x => x.workspace_id);
    if (!ids.length) return;
    const { data: workspaces, error: workspaceError } = await db.from('seakr_shared_workspaces').select('id,name').in('id', ids);
    if (workspaceError) throw workspaceError;
    spaces = workspaces || [];
    spaces.forEach(space => {
      const option = document.createElement('option');
      option.value = space.id;
      option.textContent = space.name;
      $('jarvisScanWorkspace').append(option);
    });
  }
  async function shareScan() {
    const workspaceId = $('jarvisScanWorkspace').value;
    if (!db || !user) return say('A megosztáshoz jelentkezz be a SeakR-fiókoddal.');
    if (!workspaceId) return say('Válassz egy közös Workspace-t.');
    if (!frames.length) return say('Előbb készíts egy szkennelést.');
    const button = $('jarvisScanShare');
    button.disabled = true;
    try {
      say('ZIP-csomag készítése…');
      zipBlob = await makeZip();
      if (zipBlob.size > 45 * 1024 * 1024) throw new Error('A ZIP nagyobb 45 MB-nál. Készíts rövidebb szkennelést.');
      zipName = 'jarvis-room-scan-' + new Date().toISOString().replace(/[:.]/g, '-') + '.zip';
      const path = workspaceId + '/' + crypto.randomUUID() + '/' + zipName;
      say('Feltöltés a közös Workspace tárhelyére…');
      const { error: uploadError } = await db.storage.from('seakr-workspace-scans').upload(path, zipBlob, { contentType: 'application/zip', upsert: false });
      if (uploadError) throw uploadError;
      const metadata = {
        type: 'jarvis_scan_dataset',
        scan_mode: capturedScanSettings?.scanMode || scanMode(),
        capture_quality: capturedScanSettings?.quality || qualityMode(),
        output_format: capturedScanSettings?.format || outputFormat(),
        file: zipName,
        storage_path: path,
        frame_count: frames.length,
        captured_at: new Date().toISOString(),
        reconstruction: 'not_performed',
        format: 'photogrammetry-image-dataset'
      };
      const { error: itemError } = await db.from('seakr_shared_workspace_items').insert({
        workspace_id: workspaceId,
        author_id: user.id,
        kind: 'document',
        title: 'Jarvis szobaszkennelés · ' + new Date().toLocaleDateString('hu-HU'),
        content: JSON.stringify(metadata)
      });
      if (itemError) {
        await db.storage.from('seakr-workspace-scans').remove([path]);
        throw itemError;
      }
      say('A szkennelési csomag feltöltve és megosztva a közös Workspace-ben (' + frames.length + ' kép). A 3D rekonstrukció még külön feldolgozást igényel.');
    } catch (error) {
      say('A megosztás nem sikerült: ' + (error?.message || error));
      button.disabled = false;
    }
  }

  $('jarvisScanInstallArCore')?.addEventListener('click', async () => {
    const button = $('jarvisScanInstallArCore');
    const plugin = window.Capacitor?.Plugins?.JarvisScanCapabilities;
    if (!plugin?.installArCore) {
      say('Az ARCore telepítési funkció nem érhető el ebben az alkalmazásverzióban.');
      return;
    }
    button.disabled = true;
    try {
      say('ARCore Depth ellenőrzése és szükség esetén telepítési kérés…');
      const result = await plugin.installArCore();
      if (result?.installRequested) {
        say('Az ARCore telepítési vagy frissítési kérelme megnyílt. Fejezd be a rendszerablakban, majd indítsd újra a szkennert.');
      } else if (result?.installed) {
        say('Az ARCore telepítve van. Az eszköz mélység API-támogatását újra ellenőrizzük.');
      } else {
        say('Az ARCore állapota nem igazolható ezen az eszközön.');
      }
      await detectScanCapabilities();
    } catch (error) {
      say('Az ARCore beállítása nem sikerült: ' + (error?.message || error));
    } finally {
      button.disabled = false;
    }
  });
  $('jarvisScanQuality').addEventListener('change', () => applySelectedCameraQuality());
  $('jarvisScanStart').addEventListener('click', startCamera);
  $('jarvisScanRecord').addEventListener('click', startRecording);
  $('jarvisScanStop').addEventListener('click', stopRecording);
  $('jarvisScanShare').addEventListener('click', shareScan);
  $('jarvisScanDownload').addEventListener('click', downloadZip);
  window.addEventListener('pagehide', stopCamera);
  detectScanCapabilities().catch(() => renderCapabilities());
  loadWorkspaces().catch(error => say('Workspace-kapcsolat nem érhető el: ' + (error?.message || error)));
})();
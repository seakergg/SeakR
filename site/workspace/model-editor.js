const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
const ADDON='https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/';
export async function mountModelEditor(host){
 const THREE=await import(THREE_URL);
 const [{OrbitControls},{TransformControls},{GLTFLoader},{GLTFExporter}]=await Promise.all([
  import(ADDON+'controls/OrbitControls.js'),import(ADDON+'controls/TransformControls.js'),
  import(ADDON+'loaders/GLTFLoader.js'),import(ADDON+'exporters/GLTFExporter.js')]);
 host.innerHTML=`
 <div class="seakr-studio">
 <style>
 .seakr-studio{--line:#24496b;--panel:#091a2d;--muted:#9bb6d1;color:#eaf5ff;background:#050d18;border:1px solid var(--line);border-radius:12px;overflow:hidden;font:13px system-ui}
 .seakr-studio *{box-sizing:border-box}.seakr-studio button,.seakr-studio select,.seakr-studio input{font:inherit;color:inherit;background:#102a43;border:1px solid #315777;border-radius:6px;padding:6px 9px;min-width:0}
 .seakr-studio button{cursor:pointer}.seakr-studio button:disabled{opacity:.35;cursor:not-allowed}.seakr-studio button.active,.seakr-studio button[aria-pressed=true]{border-color:#75e3ff;background:#174466}
 .seakr-studio .studio-shell{display:grid;grid-template-columns:220px minmax(0,1fr) 300px;grid-template-rows:auto minmax(0,1fr) 205px;grid-template-areas:"top top top" "left view side" "timeline timeline timeline";min-height:0;height:100%;background:radial-gradient(ellipse at 55% 0%,#102b4666,transparent 58%),#030914}
 .seakr-studio .studio-top{grid-area:top;display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:9px 12px;background:linear-gradient(180deg,#0b2035,#071626);border-bottom:1px solid var(--line);box-shadow:0 5px 22px #0005;z-index:2}
 .seakr-studio .brand{font-weight:800;letter-spacing:.07em;color:#8ce9ff;margin-right:12px}.seakr-studio .spacer{flex:1}
 .seakr-studio .camera-presets{display:flex;align-items:center;gap:4px;padding:3px;border:1px solid #24496b;border-radius:8px;background:#061322}
 .seakr-studio .camera-presets button{padding:5px 8px;font-size:11px}
 .seakr-studio .camera-presets button[aria-pressed=true]{border-color:#75e3ff;background:#174466}
 .seakr-studio [data-ed-record][aria-pressed=true]{border-color:#ff718b;background:#592337;color:#fff}
 .seakr-studio [data-ed-record][aria-pressed=true]::before{content:'● ';color:#ff718b}
 .seakr-studio .studio-shortcuts{width:min(560px,calc(100vw - 28px));max-width:none;max-height:min(80vh,680px);margin:auto;padding:20px;border:1px solid #3b6d91;border-radius:14px;background:#081a2c;color:#eaf5ff;box-shadow:0 24px 80px #000b}
 .seakr-studio .studio-shortcuts::backdrop{background:#020812c9;backdrop-filter:blur(4px)}
 .seakr-studio .shortcuts-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}
 .seakr-studio .shortcuts-head h2{margin:0;color:#8fe5ff;font-size:17px}
 .seakr-studio .shortcuts-grid{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:11px 16px;align-items:center}
 .seakr-studio .shortcuts-grid kbd{padding:4px 8px;border:1px solid #315777;border-radius:6px;background:#102a43;color:#c9f3ff;font:12px ui-monospace,monospace;white-space:nowrap}
 .seakr-studio .studio-shortcuts p{margin:18px 0 0;color:#9bb6d1;font-size:12px;line-height:1.5}
 .seakr-studio .studio-left{grid-area:left;display:flex;flex-direction:column;gap:9px;min-width:0;min-height:0;overflow:auto;background:linear-gradient(180deg,#091a2d,#06111e);border-right:1px solid var(--line);padding:10px}
 .seakr-studio .studio-left .side-section{border:1px solid #1c3b57;border-radius:9px;padding:9px;background:#091a2d}
 .seakr-studio .studio-left .side-section h3{font-size:11px}
 .seakr-studio .studio-view{grid-area:view;position:relative;min-width:0;min-height:0;background:radial-gradient(ellipse at center,#0a1a2a 0%,#030914 70%);overflow:hidden}
 .seakr-studio .studio-view canvas{display:block;width:100%;height:100%;min-height:0;touch-action:none}
 .seakr-studio .view-hud{position:absolute;left:12px;top:12px;pointer-events:none;color:#c5def2;background:#071729d9;border:1px solid #315777;border-radius:8px;padding:7px 10px;font-size:11px;box-shadow:0 5px 18px #0005}
 .seakr-studio .studio-side{grid-area:side;overflow:auto;background:#081626;border-left:1px solid var(--line);padding:10px;min-width:0}
 .seakr-studio .studio-side .side-section{padding:10px 0}
 .seakr-studio .studio-timeline{grid-area:timeline;min-width:0}
 .seakr-studio .side-section{border-bottom:1px solid #1c3b57;padding:8px 0}.seakr-studio h3{font-size:12px;color:#8fe5ff;margin:0 0 8px;letter-spacing:.04em}
 .seakr-studio .field{display:grid;grid-template-columns:1fr 100px;gap:6px;align-items:center;margin:6px 0;color:#b4cbe0;font-size:11px}
 .seakr-studio .field input{width:100%}.seakr-studio .side-actions{display:flex;flex-wrap:wrap;gap:5px}
 .seakr-studio .studio-timeline{grid-column:1/-1;background:#081626;border-top:1px solid var(--line);padding:8px 10px;overflow:auto}
 .seakr-studio .timeline-head{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px}
 .seakr-studio .timeline-ruler{position:relative;min-width:420px;height:20px;padding:0 2px;color:#8daec8;font-size:9px;font-variant-numeric:tabular-nums;user-select:none}
 .seakr-studio .timeline-ruler span{position:absolute;bottom:0;transform:translateX(-50%);white-space:nowrap}
 .seakr-studio .timeline-ruler span:first-child{transform:none}
 .seakr-studio .timeline-ruler span:last-child{transform:translateX(-100%)}
 .seakr-studio .timeline-track{height:72px;min-width:420px;position:relative;background:repeating-linear-gradient(90deg,#10253a 0,#10253a 1px,transparent 1px,transparent 10%);border:1px solid #244765;border-radius:7px}
 .seakr-studio .animation-tracks{display:flex;gap:5px;align-items:center;overflow-x:auto;padding:0 0 7px;min-height:30px}
 .seakr-studio .animation-tracks button{font-size:10px;padding:4px 8px;white-space:nowrap;max-width:210px;overflow:hidden;text-overflow:ellipsis}
 .seakr-studio .animation-tracks button[aria-pressed=true]{background:#14506b;border-color:#75e3ff;color:#eafaff}
 .seakr-studio .animation-tracks .track-count{opacity:.7;margin-left:4px}
 .seakr-studio .playhead{position:absolute;top:0;bottom:0;width:2px;background:#7de8ff;pointer-events:none}
 .seakr-studio .key-dot{position:absolute;top:24px;width:12px;height:12px;min-width:12px;padding:0;transform:translateX(-50%) rotate(45deg);background:#ffd878;border:1px solid #fff2bd;border-radius:2px;cursor:grab;touch-action:none}.seakr-studio .key-dot:active{cursor:grabbing}.key-dot:hover{background:#fff}.seakr-studio .key-dot[aria-pressed=true]{background:#7de8ff;border-color:#fff;box-shadow:0 0 0 4px #7de8ff33}
 .seakr-studio .track-label{position:absolute;left:8px;top:5px;color:#a8c4dd;font-size:10px}
 .seakr-studio .status{color:#a8c4dd;font-size:11px;white-space:pre-wrap;padding-top:6px}
 @media(max-width:1100px){.seakr-studio .studio-shell{grid-template-columns:185px minmax(0,1fr) 260px}.seakr-studio .studio-timeline{padding:7px}.seakr-studio .studio-top{gap:5px}.seakr-studio .camera-presets{order:5}}
 @media(max-width:600px){.seakr-studio .camera-presets{flex-wrap:wrap}.seakr-studio .camera-presets button{padding:4px 6px}}
 @media(max-width:850px){.seakr-studio .studio-shell{grid-template-columns:160px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto 175px;grid-template-areas:"top top" "left view" "side side" "timeline timeline";height:100%;min-height:0}.seakr-studio .studio-left{border-right:1px solid var(--line);border-bottom:0;max-height:none}.seakr-studio .studio-side{border-left:0;border-top:1px solid var(--line);max-height:27dvh;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}.seakr-studio .studio-view canvas{height:100%;min-height:0}.seakr-studio .studio-timeline{grid-column:auto;max-height:175px}}
 @media(max-width:600px){.seakr-studio .studio-shell{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(28dvh,1fr) minmax(70px,13dvh) minmax(100px,18dvh) minmax(0,20dvh);grid-template-areas:"top" "view" "left" "timeline" "side";height:100%;min-height:0}.seakr-studio .studio-top{padding:6px;max-height:17dvh;overflow:auto}.seakr-studio .studio-left{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:20dvh;overflow:auto;border-right:0;border-bottom:1px solid var(--line)}.seakr-studio .studio-left .side-section{padding:6px}.seakr-studio .studio-view{min-height:38dvh}.seakr-studio .studio-side{display:block;max-height:25dvh;overflow:auto}.seakr-studio .studio-timeline{max-height:20dvh;overflow:auto}.seakr-studio .studio-top .brand{margin-right:4px;font-size:11px}}
 </style>
 <div class="studio-shell">
  <div class="studio-top">
   <span class="brand">SEAKR / 3D STUDIO</span>
   <input type="file" accept=".glb,.gltf" data-ed-file aria-label="Modell megnyitása">
   <button data-ed-undo disabled>Visszavonás</button><button data-ed-redo disabled>Újra</button><button data-ed-save-project>Projekt mentése</button><button data-ed-load-project>Projekt megnyitása</button><input type="file" accept=".seakr,.json,application/json" data-ed-project-file hidden>
   <button data-ed-reset title="Teljes jelenet képernyőre igazítása">Jelenet illesztése</button>
   <div class="camera-presets" role="group" aria-label="Kamera nézetek">
    <button type="button" data-ed-camera="front" title="Elölnézet (1)">Elöl</button><button type="button" data-ed-camera="right" title="Jobb nézet (3)">Jobb</button><button type="button" data-ed-camera="top" title="Felülnézet (7)">Felül</button><button type="button" data-ed-camera="iso" title="Izometrikus nézet (0)">Izometrikus</button><button type="button" data-ed-focus title="Kijelölt objektum fókuszálása (F)" disabled>Fókusz</button>
   </div>
   <button data-ed-export>GLB export</button>
   <button data-ed-render>Videó render</button><button data-ed-image>PNG kép</button>
   <span class="spacer"></span><button data-ed-shortcuts title="Billentyűparancsok (?)">⌨ Súgó</button><button data-ed-fullscreen>Teljes képernyő</button>
  </div>
  <dialog class="studio-shortcuts" data-ed-shortcuts-dialog aria-labelledby="studio-shortcuts-title">
   <div class="shortcuts-head"><h2 id="studio-shortcuts-title">Billentyűparancsok</h2><button type="button" data-ed-shortcuts-close aria-label="Súgó bezárása">Bezárás ✕</button></div>
   <div class="shortcuts-grid">
    <span>Visszavonás</span><kbd>Ctrl / ⌘ + Z</kbd><span>Újra</span><kbd>Ctrl / ⌘ + Shift + Z</kbd>
    <span>Másolás</span><kbd>Ctrl / ⌘ + D</kbd><span>Törlés</span><kbd>Delete</kbd>
    <span>Mozgatás / forgatás / méretezés</span><kbd>W / E / R</kbd><span>Kijelölt objektum fókusza</span><kbd>F</kbd>
    <span>Elölnézet / jobb / felül / izometrikus</span><kbd>1 / 3 / 7 / 0</kbd>
    <span>Billentyűparancsok súgója</span><kbd>? / F1</kbd>
   </div>
   <p>Az objektummódosító parancsok csak akkor működnek, ha van kijelölt objektum. Szövegmezőben gépelés közben a gyorsbillentyűk nem aktiválódnak.</p>
  </dialog>
  <aside class="studio-left" aria-label="Sahierő és objektumhierarchia">
   <section class="side-section"><h3>JELENET / ESZKÖZÖK</h3><div class="status">A kijelölt objektumokat és a nézet eszközeit itt kezelheted.</div></section>
   <div data-ed-left-tools></div>
   <section class="side-section" data-ed-scene-tree><h3>JELENET HIERARCHIA</h3><input data-ed-hierarchy-search type="search" placeholder="Objektum keresése…" aria-label="Objektum keresése" style="width:100%;margin:0 0 7px"><div style="display:flex;gap:5px;margin:0 0 7px"><button type="button" data-ed-mesh-filter aria-pressed="false">Csak hálók</button><button type="button" data-ed-expand-all>Mindent kinyit</button><button type="button" data-ed-collapse-all>Összecsuk</button></div><div class="status" data-ed-hierarchy>A modell betöltése után itt jelennek meg az objektumok.</div></section>
  </aside>
  <div class="studio-view" data-ed-viewport><div class="view-hud" data-ed-hud>Modell megnyitása · bal egér: forgatás · görgő: zoom</div></div>
  <aside class="studio-side">
   <section class="side-section"><h3>TRANSFORM</h3><div class="side-actions">
    <button data-ed-mode="translate">Mozgatás</button><button data-ed-mode="rotate">Forgatás</button><button data-ed-mode="scale">Méretezés</button>
    <button data-ed-grid aria-pressed="true">Rács</button><button data-ed-wire aria-pressed="false">Drótváz</button>
   </div></section>
   <section class="side-section"><h3>OBJEKTUM</h3><div class="side-actions">
    <button data-ed-duplicate disabled>Másolás</button><button data-ed-hide disabled>Elrejtés</button><button data-ed-bulk-visibility disabled>Kijelöltek elrejtése</button><button data-ed-isolate disabled>Izolálás</button><button data-ed-delete disabled>Törlés</button><button data-ed-bulk-delete disabled>Kijelöltek törlése</button><button data-ed-bulk-duplicate disabled>Kijelöltek másolása</button><button data-ed-group disabled>Csoportosítás</button>
    <button data-ed-clip aria-pressed="false">Vágósík</button><button data-ed-measure aria-pressed="false">Mérés</button>
   </div><label class="field">Alapszín<input type="color" data-ed-color value="#79dfff" disabled></label><button data-ed-apply-color disabled>Szín alkalmazása</button>
    <label class="field">Fémesség<input data-ed-metalness type="range" min="0" max="1" step=".01" value=".15" disabled></label>
    <label class="field">Érdesség<input data-ed-roughness type="range" min="0" max="1" step=".01" value=".45" disabled></label>
    <label class="field">Átlátszatlanság<input data-ed-opacity type="range" min="0" max="1" step=".01" value="1" disabled></label>
    <label class="field">Emisszió<input data-ed-emissive type="range" min="0" max="3" step=".05" value="0" disabled></label>
    <label class="field">Emisszió színe<input data-ed-emissive-color type="color" value="#ffffff" disabled></label>
    <label class="field">Textúra kép<input data-ed-texture type="file" accept="image/png,image/jpeg,image/webp" disabled></label>
    <button data-ed-clear-texture disabled>Textúra eltávolítása</button>
    <label class="field">Textúra ismétlés X<input data-ed-texture-repeat-x type="number" min=".01" max="100" step=".1" value="1" disabled></label>
    <label class="field">Textúra ismétlés Y<input data-ed-texture-repeat-y type="number" min=".01" max="100" step=".1" value="1" disabled></label>
    <label class="field">Textúra forgatás<input data-ed-texture-rotation type="number" min="-360" max="360" step="1" value="0" disabled></label>
    <div class="status" data-ed-material-info>Válassz ki egy hálót az anyagbeállításokhoz.</div>
    <label class="field">Objektumnév<input data-ed-object-name type="text" placeholder="Objektum neve" disabled></label><button data-ed-rename disabled>Átnevezés</button><h3 style="margin-top:12px">OBJEKTUMHIERARCHIA</h3><div class="status" data-ed-hierarchy>A modell betöltése után itt jelennek meg az objektumok.</div></section>
   <section class="side-section"><h3>MOZGÁSGENERÁTOR / FIZIKA</h3>
    <div class="status">Jelöld ki a kezdőpontot, az ív magasságát adó irányító pontot és a végpontot közvetlenül a 3D nézetben. A számmezők kézi finomhangolásra is használhatók.</div>
    <div class="side-actions"><button data-ed-pick-curve disabled>3 pont kijelölése a nézetben</button><button data-ed-clear-curve disabled>Pontok törlése</button></div>
    <div class="status" data-ed-curve-status>0 / 3 pont kijelölve</div>
    <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:7px 0">
     <label style="font-size:10px;color:#a8c4dd">Kezdés X<input data-ed-curve-sx type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Y<input data-ed-curve-sy type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Z<input data-ed-curve-sz type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Ív X<input data-ed-curve-cx type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Y<input data-ed-curve-cy type="number" step=".1" value="2"></label>
     <label style="font-size:10px;color:#a8c4dd">Z<input data-ed-curve-cz type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Vég X<input data-ed-curve-ex type="number" step=".1" value="2"></label>
     <label style="font-size:10px;color:#a8c4dd">Y<input data-ed-curve-ey type="number" step=".1" value="0"></label>
     <label style="font-size:10px;color:#a8c4dd">Z<input data-ed-curve-ez type="number" step=".1" value="0"></label>
    </div>
    <div class="side-actions"><button data-ed-make-curve disabled>3 pontosból ív</button><button data-ed-jump disabled>Ugrás</button><button data-ed-bounce disabled>Pattogás</button><button data-ed-fall disabled>Esés</button></div>
    <label class="field">Gravitáció<input data-ed-gravity type="number" min=".1" max="30" step=".1" value="9.81"></label>
    <label class="field">Rugalmasság<input data-ed-restitution type="number" min="0" max="1" step=".05" value=".65"></label>
    <div class="status">FOLYADÉK-KÍSÉRLET · egyszerű, valós idejű részecskeszimuláció</div>
    <div class="side-actions"><button data-ed-fluid-start>Folyadék létrehozása</button><button data-ed-fluid-stop disabled>Folyadék törlése</button></div>
   </section>
   <section class="side-section"><h3>KAMERA ÉS FÉNY</h3>
    <label class="field">Expozíció<input data-ed-exposure type="range" min=".3" max="2.5" step=".1" value="1"></label>
    <label class="field">Fényerő<input data-ed-light type="range" min=".2" max="4" step=".1" value="2.2"></label>
    <label class="field">Háttér<input data-ed-background type="color" value="#030914"></label>
   </section>
   <section class="side-section"><h3>MODELL ADATOK</h3><div class="status" data-ed-info>Várakozás modellre…</div></section>
   <section class="side-section"><h3>RENDER BEÁLLÍTÁSOK</h3>
    <label class="field">Felbontás<select data-ed-resolution><option value="1280x720">HD 1280×720</option><option value="1920x1080" selected>Full HD 1920×1080</option><option value="2560x1440">QHD 2560×1440</option></select></label>
    <label class="field">FPS<select data-ed-fps><option>24</option><option selected>30</option><option>60</option></select></label>
    <label class="field">Hossz (mp)<input data-ed-duration type="number" min="1" max="30" value="5"></label>
   </section>
  </aside>
  <section class="studio-timeline">
   <div class="timeline-head"><strong>ANIMÁCIÓ / IDŐVONAL</strong>
    <button data-ed-add-key disabled>Kulcsképkocka +</button><button type="button" data-ed-record disabled aria-pressed="false" title="Transzformáció után automatikusan kulcsképkockát ment">● Felvétel</button><button data-ed-save-animation disabled>Animáció mentése</button><button data-ed-load-animation>Animáció betöltése</button><input data-ed-animation-file type="file" accept=".json,application/json" hidden>
    <label>Illesztés <select data-ed-snap title="A húzott kulcsképkockák időponthoz illesztése"><option value="0">Ki</option><option value="0.01">0,01 mp</option><option value="0.1" selected>0,1 mp</option><option value="0.25">0,25 mp</option><option value="0.5">0,5 mp</option><option value="1">1 mp</option></select></label>
    <label>Görbe <select data-ed-easing><option value="linear">Lineáris</option><option value="ease-in">Lassú indulás</option><option value="ease-out">Lassú megállás</option><option value="ease-in-out">Lassú indulás és megállás</option><option value="smooth">Sima (sima lépcső)</option></select></label>
    <button data-ed-play disabled>Lejátszás</button><button data-ed-stop disabled>Stop</button>
    <label>Idő <input data-ed-time type="number" min="0" max="30" step=".1" value="0" style="width:72px"></label>
    <label>Hossz <input data-ed-timeline-duration type="number" min="1" max="30" value="5" style="width:65px"></label>
    <span class="spacer"></span><span class="status" data-ed-timeline-info>0 kulcsképkocka</span>
   </div>
   <div class="animation-tracks" data-ed-tracks aria-label="Animációs sávok"><span class="status">Még nincs animációs sáv.</span></div>
   <div class="timeline-ruler" data-ed-ruler aria-label="Idővonal időskálája"></div>
   <div class="timeline-track" data-ed-track><span class="track-label">Kijelölt objektum · transzformáció</span><div class="playhead" data-ed-playhead></div></div>
   <div class="timeline-head" style="padding-top:7px"><strong>KULCSKÉPKOCKA SZERKESZTÉSE</strong>
    <label>Idő (mp) <input data-ed-key-time type="number" min="0" max="30" step=".01" value="0" disabled style="width:82px"></label>
    <button data-ed-key-go disabled>Ugrás a kulcshoz</button>
    <button data-ed-key-update disabled>Aktuális póz mentése a kulcsba</button>
    <button data-ed-key-duplicate disabled>Kulcs másolása</button>
    <button data-ed-key-delete disabled>Kulcs törlése</button>
    <span class="status" data-ed-key-info>Nincs kiválasztott kulcsképkocka.</span>
   </div>
  </section>
 </div></div>`;
 const q=n=>host.querySelector('[data-ed-'+n+']'),viewport=q('viewport'),info=q('info');
 const leftTools=host.querySelector('[data-ed-left-tools]');
 const transformSection=host.querySelector('[data-ed-mode="translate"]')?.closest('.side-section');
 if(leftTools&&transformSection)leftTools.append(transformSection);
 const hierarchy=host.querySelector('[data-ed-hierarchy]');
 const hierarchyHeading=[...host.querySelectorAll('.studio-side h3')].find(el=>el.textContent.includes('OBJEKTUMHIERARCHIA'));
 const sceneTree=host.querySelector('[data-ed-scene-tree]');
 if(sceneTree&&hierarchy){if(hierarchyHeading)sceneTree.prepend(hierarchyHeading);sceneTree.append(hierarchy);}
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x030914);
 const camera=new THREE.PerspectiveCamera(45,1,.01,100000);camera.position.set(3,2.4,4);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
 viewport.append(renderer.domElement);
 const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.07;
 const transform=new TransformControls(camera,renderer.domElement);scene.add(transform.getHelper());
 const undoStack=[],redoStack=[];let transformBefore=null;
 function captureTransforms(){const states=[];if(model)model.traverse(o=>{if(o===model)return;states.push({path:objectPath(model,o),position:o.position.toArray(),rotation:o.quaternion.toArray(),scale:o.scale.toArray(),visible:o.visible,name:o.name})});return states.filter(x=>x.path)}
 function applyTransforms(states){for(const state of states){const obj=resolveObjectPath(model,state.path);if(!obj)continue;obj.position.fromArray(state.position);obj.quaternion.fromArray(state.rotation);obj.scale.fromArray(state.scale);obj.visible=state.visible;obj.name=state.name;obj.updateMatrixWorld(true)}rebuildHierarchy();if(selected)q('object-name').value=selected.name||'';updateInfo()}
 function updateHistoryButtons(){q('undo').disabled=!undoStack.length;q('redo').disabled=!redoStack.length}
 function commitTransform(before){if(!before||!model)return;const after=captureTransforms();if(JSON.stringify(before)!==JSON.stringify(after)){undoStack.push({before,after});if(undoStack.length>80)undoStack.shift();redoStack.length=0;updateHistoryButtons()}}
 transform.addEventListener('dragging-changed',e=>{orbit.enabled=!e.value;if(e.value)transformBefore=captureTransforms();else{commitTransform(transformBefore);transformBefore=null;recordCurrentPose()}});
 q('undo').addEventListener('click',()=>{const item=undoStack.pop();if(!item)return;if(item.type==='group'){item.parent.remove(item.group);item.entries.slice().sort((a,b)=>a.index-b.index).forEach(entry=>{item.parent.add(entry.object);const at=item.parent.children.indexOf(entry.object);if(at>=0){item.parent.children.splice(at,1);item.parent.children.splice(Math.min(entry.index,item.parent.children.length),0,entry.object)}});selected=item.entries[0]?.object||null;selectedObjects=new Set(item.entries.map(entry=>entry.object));if(selected){selectObject(selected);selectedObjects=new Set(item.entries.map(entry=>entry.object))}rebuildHierarchy();updateTimeline();updateInfo('Csoportosítás visszavonva.')}else if(item.type==='add-many'){item.entries.forEach(entry=>entry.parent.remove(entry.object));if(item.entries.some(entry=>entry.object===selected)){selected=null;selectedObjects.clear();keys=[];transform.detach();setSelection(false);setMotionEnabled(false)}rebuildHierarchy();updateTimeline();updateInfo('A kijelölt objektumok másolása visszavonva.')}else if(item.type==='add'){item.parent.remove(item.object);if(selected===item.object){selected=null;selectedObjects.clear();keys=[];recordMode=false;q('record').disabled=true;q('record').setAttribute('aria-pressed','false');q('record').textContent='● Felvétel';transform.detach();setSelection(false);setMotionEnabled(false)}rebuildHierarchy();updateTimeline();updateInfo('Objektum hozzáadása visszavonva.')}else if(item.type==='remove'){item.parent.add(item.object);const at=item.parent.children.indexOf(item.object);if(at>=0){item.parent.children.splice(at,1);item.parent.children.splice(Math.min(item.index,item.parent.children.length),0,item.object)}selectObject(item.object);updateInfo('Objektum törlése visszavonva.')}else if(item.type==='remove-many'){item.entries.slice().sort((a,b)=>a.index-b.index).forEach(entry=>{entry.parent.add(entry.object);const at=entry.parent.children.indexOf(entry.object);if(at>=0){entry.parent.children.splice(at,1);entry.parent.children.splice(Math.min(entry.index,entry.parent.children.length),0,entry.object)}});const restored=item.entries.map(entry=>entry.object);selected=restored[0]||null;selectedObjects=new Set(restored);if(selected){selectObject(selected);selectedObjects=new Set(restored)}rebuildHierarchy();updateTimeline();updateInfo('A kijelölt objektumok törlése visszavonva.')}else applyTransforms(item.before);redoStack.push(item);updateHistoryButtons()});
 q('redo').addEventListener('click',()=>{const item=redoStack.pop();if(!item)return;if(item.type==='group'){item.parent.add(item.group);item.entries.forEach(entry=>item.group.add(entry.object));selectObject(item.group);rebuildHierarchy();updateTimeline();updateInfo('Csoportosítás újra végrehajtva.')}else if(item.type==='add-many'){item.entries.forEach(entry=>entry.parent.add(entry.object));const clones=item.entries.map(entry=>entry.object);if(clones.length){selectObject(clones[0]);selectedObjects=new Set(clones)}rebuildHierarchy();updateTimeline();updateInfo('A kijelölt objektumok másolása újra végrehajtva.')}else if(item.type==='add'){item.parent.add(item.object);selectObject(item.object);updateInfo('Objektum hozzáadása újra végrehajtva.')}else if(item.type==='remove'){item.parent.remove(item.object);if(selected===item.object){selected=null;selectedObjects.clear();keys=[];transform.detach();setSelection(false);setMotionEnabled(false)}rebuildHierarchy();updateTimeline();updateInfo('Objektum törlése újra végrehajtva.')}else if(item.type==='remove-many'){item.entries.forEach(entry=>entry.parent.remove(entry.object));selected=null;selectedObjects.clear();keys=[];transform.detach();setSelection(false);setMotionEnabled(false);rebuildHierarchy();updateTimeline();updateInfo('A kijelölt objektumok törlése újra végrehajtva.')}else applyTransforms(item.after);undoStack.push(item);updateHistoryButtons()});
 host.addEventListener('keydown',e=>{const tag=e.target?.tagName?.toLowerCase();if(tag==='input'||tag==='textarea'||tag==='select'||e.target?.isContentEditable)return;const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;if(mod&&key==='z'){e.preventDefault();if(e.shiftKey)q('redo').click();else q('undo').click();return}if(mod&&key==='y'){e.preventDefault();q('redo').click();return}if(mod&&key==='d'){if(selected){e.preventDefault();q('duplicate').click()}return}if(mod||e.altKey)return;if(key==='delete'||key==='backspace'){if(selected){e.preventDefault();q('delete').click()}return}if(key==='w'||key==='e'||key==='r'){if(selected){e.preventDefault();transform.setMode(key==='w'?'translate':key==='e'?'rotate':'scale')}return}if(key==='f'&&selected){e.preventDefault();focusSelection();return}if(key==='f1'||key==='?'){e.preventDefault();q('shortcuts').click();return}if(!mod&&!e.altKey&&['1','3','7','0'].includes(key)){e.preventDefault();setCameraPreset(({1:'front',3:'right',7:'top',0:'iso'})[key])}});
 const grid=new THREE.GridHelper(10,20,0x3676a7,0x19334b);scene.add(grid);
 scene.add(new THREE.HemisphereLight(0xc8eaff,0x182338,1.3));
 const keyLight=new THREE.DirectionalLight(0xffffff,2.2);keyLight.position.set(4,8,5);scene.add(keyLight);
 const fill=new THREE.DirectionalLight(0x78bfff,.8);fill.position.set(-5,2,-4);scene.add(fill);
 const loader=new GLTFLoader(),exporter=new GLTFExporter(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let model=null,selected=null,selectedObjects=new Set(),sourceName='seakr-model',wire=false,clip=false,measure=false,measurePoints=[],curvePicking=false,curvePoints=[],curveVisuals=[],keys=[],selectedKeyIndex=-1,duration=5,currentTime=0,playing=false,playStart=0,playOrigin=0,raf=0,resizeObserver,easeMode='linear';
 const setSelection=on=>{['duplicate','hide','delete','add-key','save-animation','object-name','rename','focus'].forEach(n=>q(n).disabled=!on);q('bulk-visibility').disabled=!on;q('bulk-delete').disabled=!on;q('bulk-duplicate').disabled=!on;q('group').disabled=selectedObjects.size<2;syncMaterialControls()};
 const setMotionEnabled=on=>['make-curve','jump','bounce','fall','pick-curve','clear-curve'].forEach(n=>q(n).disabled=!on);
 let recordMode=false;
 function recordCurrentPose(message='Automatikus kulcsképkocka rögzítve.'){
  if(!recordMode||!selected)return;
  const time=snapTime(currentTime),key=snapshot(selected,time);
  keys=keys.filter(k=>Math.abs(k.time-time)>.001);keys.push(key);keys.sort((a,b)=>a.time-b.time);
  selected.userData.seakrAnimationKeys=keys;selectedKeyIndex=keys.indexOf(key);updateTimeline();updateInfo(message);
 }
 function snapshot(obj,time){return {time,position:obj.position.toArray(),rotation:obj.quaternion.toArray(),scale:obj.scale.toArray()}}
 function applyFrame(obj,frame){obj.position.fromArray(frame.position);obj.quaternion.fromArray(frame.rotation);obj.scale.fromArray(frame.scale);obj.updateMatrixWorld(true)}
 function interpolate(obj,time,sourceFrames=obj.userData.seakrAnimationKeys||[]){
  if(!sourceFrames.length)return;
  const frames=sourceFrames.slice().sort((a,b)=>a.time-b.time);
  if(time<=frames[0].time){applyFrame(obj,frames[0]);return}
  if(time>=frames.at(-1).time){applyFrame(obj,frames.at(-1));return}
  let right=frames.findIndex(k=>k.time>=time),a=frames[right-1],b=frames[right],t=(time-a.time)/(b.time-a.time);
  if(easeMode==='ease-in')t=t*t;else if(easeMode==='ease-out')t=1-(1-t)*(1-t);else if(easeMode==='ease-in-out')t=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;else if(easeMode==='smooth')t=t*t*(3-2*t);
  obj.position.fromArray(a.position).lerp(new THREE.Vector3(...b.position),t);
  obj.scale.fromArray(a.scale).lerp(new THREE.Vector3(...b.scale),t);
  const qa=new THREE.Quaternion(...a.rotation),qb=new THREE.Quaternion(...b.rotation);obj.quaternion.copy(qa.slerp(qb,t));obj.updateMatrixWorld(true);
 }
 let trackListSignature='';
 function updateTimeline(){
  if(selectedKeyIndex<0||selectedKeyIndex>=keys.length)selectedKeyIndex=-1;
  const ruler=q('ruler');ruler.replaceChildren();const step=duration<=6?.5:duration<=15?1:2;for(let t=0;t<=duration+.0001;t+=step){const tick=document.createElement('span');tick.textContent=(Math.round(t*100)/100)+'s';tick.style.left=(t/duration*100)+'%';ruler.append(tick)}
  const track=q('track');track.querySelectorAll('.key-dot').forEach(n=>n.remove());
  keys.forEach((k,index)=>{const dot=document.createElement('button');dot.type='button';dot.className='key-dot';dot.dataset.keyIndex=String(index);dot.style.left=(k.time/duration*100)+'%';dot.title='Kulcsképkocka · '+k.time.toFixed(2)+' mp';dot.setAttribute('aria-label',dot.title);dot.setAttribute('aria-pressed',String(index===selectedKeyIndex));track.append(dot)});
  const hasKey=!!keys[selectedKeyIndex];q('key-time').disabled=!hasKey;q('key-go').disabled=!hasKey;q('key-update').disabled=!hasKey;q('key-duplicate').disabled=!hasKey;q('key-delete').disabled=!hasKey;
  q('key-info').textContent=hasKey?'Kiválasztva: '+(selected?.name||'objektum')+' · '+(selectedKeyIndex+1)+'. / '+keys.length+' kulcs':'Nincs kiválasztott kulcsképkocka.';
  if(hasKey)q('key-time').value=keys[selectedKeyIndex].time.toFixed(2);
  q('playhead').style.left=(currentTime/duration*100)+'%';q('time').value=currentTime.toFixed(2);
  const tracks=[];if(model)model.traverse(o=>{const frames=o.userData?.seakrAnimationKeys;if(Array.isArray(frames)&&frames.length)tracks.push({object:o,count:frames.length})});
  const signature=tracks.map(t=>t.object.uuid+':'+t.count+':'+(t.object.userData.seakrAnimationLabel||t.object.name||t.object.type)+':'+!!t.object.userData.seakrAnimationMuted).join('|')+'#'+(selected?.uuid||'');
  if(signature!==trackListSignature){trackListSignature=signature;const list=q('tracks');list.replaceChildren();if(!tracks.length){const empty=document.createElement('span');empty.className='status';empty.textContent='Még nincs animációs sáv.';list.append(empty)}else tracks.forEach(({object,count})=>{const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:4px;min-width:0';const label=object.userData.seakrAnimationLabel||object.name||object.type;const b=document.createElement('button');b.type='button';b.dataset.trackObject=object.uuid;b.setAttribute('aria-pressed',String(object===selected));b.title=label+' · '+count+' kulcsképkocka';b.textContent=label+' · '+count+' kulcs';b.style.cssText='min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';const rename=document.createElement('button');rename.type='button';rename.dataset.trackRename=object.uuid;rename.title='Animációs sáv átnevezése';rename.setAttribute('aria-label',rename.title);rename.textContent='✎';const copy=document.createElement('button');copy.type='button';copy.dataset.trackCopy=object.uuid;copy.title=selected&&selected!==object?'Kulcsok másolása a kijelölt objektumra':'Válassz másik célobjektumot a másoláshoz';copy.setAttribute('aria-label',copy.title);copy.textContent='⧉';copy.disabled=!selected||selected===object;const mute=document.createElement('button');mute.type='button';mute.dataset.trackMute=object.uuid;mute.setAttribute('aria-pressed',String(!!object.userData.seakrAnimationMuted));mute.title=object.userData.seakrAnimationMuted?'Animációs sáv visszakapcsolása':'Animációs sáv némítása';mute.setAttribute('aria-label',mute.title);mute.textContent=object.userData.seakrAnimationMuted?'◌':'◉';row.append(b,rename,copy,mute);list.append(row)})}
  q('timeline-info').textContent=tracks.length+' sáv · '+keys.length+' kulcs a kijelölt objektumon · '+duration+' mp';
 }
 q('tracks').addEventListener('click',e=>{if(!model)return;const findObject=id=>{let found=null;model.traverse(o=>{if(o.uuid===id)found=o});return found};const rename=e.target.closest('[data-track-rename]');if(rename){const object=findObject(rename.dataset.trackRename);if(!object)return;const current=object.userData.seakrAnimationLabel||object.name||object.type;const next=window.prompt('Az animációs sáv neve:',current);if(next===null)return;const clean=next.trim().slice(0,80);if(!clean){updateInfo('A sáv neve nem lehet üres.');return}object.userData.seakrAnimationLabel=clean;trackListSignature='';updateTimeline();updateInfo('Animációs sáv átnevezve.');return}const copy=e.target.closest('[data-track-copy]');if(copy){const source=findObject(copy.dataset.trackCopy);if(!source||!selected||source===selected)return;const frames=source.userData?.seakrAnimationKeys||[];if(!frames.length)return;selected.userData.seakrAnimationKeys=frames.map(k=>({time:k.time,position:k.position.slice(),rotation:k.rotation.slice(),scale:k.scale.slice()}));selected.userData.seakrAnimationMuted=false;keys=selected.userData.seakrAnimationKeys;selectedKeyIndex=-1;trackListSignature='';updateTimeline();updateInfo('Animációs kulcsok átmásolva a kijelölt objektumra.');return}const mute=e.target.closest('[data-track-mute]');if(mute){const object=findObject(mute.dataset.trackMute);if(!object)return;object.userData.seakrAnimationMuted=!object.userData.seakrAnimationMuted;trackListSignature='';updateTimeline();updateInfo(object.userData.seakrAnimationMuted?'Animációs sáv némítva.':'Animációs sáv visszakapcsolva.');return}const button=e.target.closest('[data-track-object]');if(!button)return;const object=findObject(button.dataset.trackObject);if(object)selectObject(object)});
 function snapTime(value,free=false){const step=Number(q('snap').value)||0;return free||!step?value:Math.round(value/step)*step}
 function setTime(t){currentTime=Math.max(0,Math.min(duration,t));if(model)model.traverse(o=>{const frames=o.userData?.seakrAnimationKeys;if(frames?.length&&!o.userData.seakrAnimationMuted)interpolate(o,currentTime,frames)});if(selected)keys=selected.userData.seakrAnimationKeys||[];updateTimeline();updateInfo()}
 q('track').addEventListener('click',e=>{const dot=e.target.closest('[data-key-index]');if(dot){const index=Number(dot.dataset.keyIndex);if(!Number.isInteger(index)||!keys[index])return;selectedKeyIndex=index;setTime(keys[index].time);updateTimeline();return}const rect=q('track').getBoundingClientRect();if(rect.width)setTime(((e.clientX-rect.left)/rect.width)*duration)});
 let draggingKey=null,dragOriginalTime=0;
 q('track').addEventListener('pointerdown',e=>{const dot=e.target.closest('[data-key-index]');if(!dot||!e.isPrimary||e.button!==0)return;const index=Number(dot.dataset.keyIndex);if(!Number.isInteger(index)||!keys[index])return;draggingKey=keys[index];dragOriginalTime=draggingKey.time;selectedKeyIndex=index;dot.setPointerCapture?.(e.pointerId);e.preventDefault()});
 q('track').addEventListener('pointermove',e=>{if(!draggingKey)return;const rect=q('track').getBoundingClientRect();if(!rect.width)return;const raw=Math.max(0,Math.min(duration,((e.clientX-rect.left)/rect.width)*duration));const next=snapTime(raw,e.shiftKey);draggingKey.time=next;const dot=q('track').querySelector('[data-key-index="'+keys.indexOf(draggingKey)+'"]');if(dot)dot.style.left=(next/duration*100)+'%';q('playhead').style.left=(next/duration*100)+'%';q('time').value=next.toFixed(2)});
 const finishKeyDrag=()=>{if(!draggingKey)return;const key=draggingKey;draggingKey=null;const collision=keys.some(k=>k!==key&&Math.abs(k.time-key.time)<.015);if(collision){key.time=dragOriginalTime;updateTimeline();updateInfo('A kulcs nem kerülhet egy másik kulcs közvetlen közelébe.');return}keys.sort((a,b)=>a.time-b.time);selectedKeyIndex=keys.indexOf(key);if(selected)selected.userData.seakrAnimationKeys=keys;setTime(key.time)};
 q('track').addEventListener('pointerup',finishKeyDrag);q('track').addEventListener('pointercancel',()=>{if(draggingKey){draggingKey.time=dragOriginalTime;draggingKey=null;updateTimeline()}});

 q('snap').addEventListener('change',()=>updateInfo('Kulcsillesztés: '+(Number(q('snap').value)?q('snap').selectedOptions[0].textContent:'kikapcsolva')+'. Húzás közben a Shift ideiglenesen kikapcsolja.'));
 q('key-go').addEventListener('click',()=>{if(keys[selectedKeyIndex])setTime(keys[selectedKeyIndex].time)});
 q('key-time').addEventListener('change',e=>{const key=keys[selectedKeyIndex];if(!key)return;const raw=Math.max(0,Math.min(duration,Number(e.target.value)||0));const next=snapTime(raw);if(keys.some(k=>k!==key&&Math.abs(k.time-next)<.001)){updateTimeline();updateInfo('Ezen az időponton már van kulcsképkocka.');return}key.time=next;keys.sort((a,b)=>a.time-b.time);selectedKeyIndex=keys.indexOf(key);if(selected)selected.userData.seakrAnimationKeys=keys;updateTimeline()});
 q('key-duplicate').addEventListener('click',()=>{const source=keys[selectedKeyIndex];if(!source)return;let target=source.time+.1;while(target<=duration&&keys.some(k=>Math.abs(k.time-target)<.001))target=Math.round((target+.1)*1000)/1000;if(target>duration){target=source.time-.1;while(target>=0&&keys.some(k=>Math.abs(k.time-target)<.001))target=Math.round((target-.1)*1000)/1000}if(target<0){updateInfo('Nincs szabad időpont a kulcsképkocka másolásához.');return}const copy={...source,time:target,position:source.position.slice(),rotation:source.rotation.slice(),scale:source.scale.slice()};keys.push(copy);keys.sort((a,b)=>a.time-b.time);selectedKeyIndex=keys.indexOf(copy);if(selected)selected.userData.seakrAnimationKeys=keys;updateTimeline();updateInfo('Kulcsképkocka másolva: '+target.toFixed(2)+' mp.')});
 q('key-update').addEventListener('click',()=>{if(!selected||!keys[selectedKeyIndex])return;const key=keys[selectedKeyIndex];Object.assign(key,snapshot(selected,key.time));selected.userData.seakrAnimationKeys=keys;updateTimeline();updateInfo('A kiválasztott kulcs frissítve az aktuális pózzal.')});
 q('key-delete').addEventListener('click',()=>{if(!keys[selectedKeyIndex])return;keys.splice(selectedKeyIndex,1);selectedKeyIndex=-1;if(selected)selected.userData.seakrAnimationKeys=keys;updateTimeline();updateInfo('Kulcsképkocka törölve.')});
 let hierarchyMeshesOnly=false;const collapsedHierarchy=new Set();let isolatedVisibility=null;
 function rebuildHierarchy(){const root=q('hierarchy');root.innerHTML='';if(!model){root.textContent='Nincs betöltött modell.';return}const items=[];model.traverse(o=>{if(o!==model&&(o.isMesh||o.isGroup||o.isBone))items.push(o)});if(!items.length){root.textContent='Nincs külön választható objektum.';return}const query=(q('hierarchy-search').value||'').trim().toLocaleLowerCase();const matches=new Set(items.filter(o=>(o.name||o.type).toLocaleLowerCase().includes(query)&&(!hierarchyMeshesOnly||o.isMesh)));const visible=new Set(matches);for(const match of matches){let p=match.parent;while(p&&p!==model){if(items.includes(p))visible.add(p);p=p.parent}}const shown=items.filter(o=>visible.has(o)&&(!query&&!hierarchyMeshesOnly?(()=>{let p=o.parent;while(p&&p!==model){if(collapsedHierarchy.has(p.uuid))return false;p=p.parent}return true})():true));if(!shown.length){root.textContent=hierarchyMeshesOnly?'Nincs megjeleníthető háló.':'Nincs találat erre: '+query;return}shown.forEach(o=>{let depth=0,p=o.parent;while(p&&p!==model){depth++;p=p.parent}const row=document.createElement('div');row.style.cssText='display:flex;gap:3px;align-items:center;margin:3px 0;padding-left:'+Math.min(depth,8)*9+'px';const b=document.createElement('button');b.type='button';b.textContent=(o.isMesh?'◈ ':o.isBone?'♢ ':'▸ ')+(o.name||o.type);b.title=o.name||o.type;b.style.cssText='flex:1;min-width:0;text-align:left;padding:5px 6px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';b.dataset.objectUuid=o.uuid;b.setAttribute('aria-pressed',String(selectedObjects.has(o)||o===selected));const eye=document.createElement('button');eye.type='button';eye.textContent=o.visible?'◉':'○';eye.title=o.visible?'Objektum elrejtése':'Objektum megjelenítése';eye.setAttribute('aria-label',eye.title);eye.dataset.objectVisibility=o.uuid;eye.style.cssText='padding:4px 6px;font-size:11px';if(o.isGroup||o.isBone){const toggle=document.createElement('button');toggle.type='button';toggle.textContent=collapsedHierarchy.has(o.uuid)?'＋':'－';toggle.title=collapsedHierarchy.has(o.uuid)?'Csoport kibontása':'Csoport összecsukása';toggle.setAttribute('aria-label',toggle.title);toggle.dataset.hierarchyToggle=o.uuid;toggle.style.cssText='padding:4px 6px;font-size:11px';row.append(toggle)}row.append(b,eye);root.append(row)});if(query||hierarchyMeshesOnly){const note=document.createElement('div');note.className='status';note.textContent=shown.length+' megjelenített elem · '+Math.max(selectedObjects.size,selected?1:0)+' kijelölt';root.append(note)}}
 q('hierarchy-search').addEventListener('input',rebuildHierarchy);
 q('mesh-filter').addEventListener('click',()=>{hierarchyMeshesOnly=!hierarchyMeshesOnly;q('mesh-filter').setAttribute('aria-pressed',String(hierarchyMeshesOnly));q('mesh-filter').textContent=hierarchyMeshesOnly?'Minden objektum':'Csak hálók';rebuildHierarchy()});

 q('expand-all').addEventListener('click',()=>{collapsedHierarchy.clear();rebuildHierarchy()});
 q('collapse-all').addEventListener('click',()=>{if(model)model.traverse(o=>{if(o.isGroup||o.isBone)collapsedHierarchy.add(o.uuid)});rebuildHierarchy()});
 function selectObject(object){if(!object)return;selected=object;selectedObjects.clear();selectedObjects.add(object);q('bulk-visibility').textContent='Kijelöltek elrejtése';q('isolate').disabled=false;q('isolate').textContent=isolatedVisibility?'Izolálás visszaállítása':'Izolálás';selectedKeyIndex=-1;curvePicking=false;curvePoints=[];clearCurveVisuals();q('pick-curve').textContent='3 pont kijelölése a nézetben';q('curve-status').textContent='0 / 3 pont kijelölve';setMotionEnabled(true);keys=selected.userData.seakrAnimationKeys||[];selected.userData.seakrAnimationKeys=keys;transform.attach(selected);setSelection(true);q('add-key').disabled=false;q('record').disabled=false;q('save-animation').disabled=false;q('object-name').value=selected.name||'';syncMaterialControls();rebuildHierarchy();updateTimeline();updateInfo()}
 q('rename').addEventListener('click',()=>{if(!selected)return;const before=captureTransforms();selected.name=q('object-name').value.trim()||selected.name;commitTransform(before);rebuildHierarchy();updateInfo('Objektum átnevezve.')});
 q('hierarchy').addEventListener('click',e=>{if(!model)return;const toggle=e.target.closest('[data-hierarchy-toggle]');if(toggle){const id=toggle.dataset.hierarchyToggle;if(collapsedHierarchy.has(id))collapsedHierarchy.delete(id);else collapsedHierarchy.add(id);rebuildHierarchy();return}const eye=e.target.closest('[data-object-visibility]');const button=e.target.closest('[data-object-uuid]');const id=eye?.dataset.objectVisibility||button?.dataset.objectUuid;if(!id)return;let found=null;model.traverse(o=>{if(o.uuid===id)found=o});if(!found)return;if(eye){const before=captureTransforms();found.visible=!found.visible;commitTransform(before);eye.textContent=found.visible?'◉':'○';eye.title=found.visible?'Objektum elrejtése':'Objektum megjelenítése';eye.setAttribute('aria-label',eye.title);updateInfo(found.visible?'Objektum megjelenítve.':'Objektum elrejtve.');return}if(e.ctrlKey||e.metaKey){if(found!==selected){if(selectedObjects.has(found))selectedObjects.delete(found);else selectedObjects.add(found);q('group').disabled=selectedObjects.size<2;rebuildHierarchy();updateInfo('Többes kijelölés: '+selectedObjects.size+' objektum. A transzformációs eszköz a fő kijelölésen működik.');}return}selectObject(found)});
 function updateInfo(extra=''){
  if(!model){info.textContent='Nincs modell betöltve.';return}
  const b=new THREE.Box3().setFromObject(model),z=b.getSize(new THREE.Vector3()),meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o)});
  info.textContent='Objektumok: '+meshes.length+'\nKijelölt: '+(selected?.name||'—')+' ('+Math.max(selectedObjects.size,selected?1:0)+' db)\nMéret: '+z.x.toFixed(3)+' × '+z.y.toFixed(3)+' × '+z.z.toFixed(3)+'\nAnimációs kulcsok: '+keys.length+(extra?'\n'+extra:'');
 }
 function fit(){if(!model)return;const sphere=new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere()),r=Math.max(sphere.radius,.01);orbit.target.copy(sphere.center);camera.near=Math.max(r/1000,.001);camera.far=Math.max(r*100,100);camera.updateProjectionMatrix();camera.position.copy(sphere.center).add(new THREE.Vector3(r*2.2,r*1.5,r*2.2));orbit.update();updateInfo()}
 function setCameraPreset(preset){
  const target=orbit.target.clone(),distance=Math.max(camera.position.distanceTo(target),.1);
  const directions={front:new THREE.Vector3(0,0,1),back:new THREE.Vector3(0,0,-1),right:new THREE.Vector3(1,0,0),left:new THREE.Vector3(-1,0,0),top:new THREE.Vector3(0,1,0),bottom:new THREE.Vector3(0,-1,0),iso:new THREE.Vector3(1,0.8,1).normalize()};
  const direction=directions[preset];if(!direction)return;
  camera.up.set(0,1,0);if(preset==='top'||preset==='bottom')camera.up.set(0,0,preset==='top'?-1:1);
  camera.position.copy(target).addScaledVector(direction,distance);camera.lookAt(target);orbit.update();
  host.querySelectorAll('[data-ed-camera]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.edCamera===preset)));
  updateInfo(({front:'Elölnézet',back:'Hátulnézet',right:'Jobb oldali nézet',left:'Bal oldali nézet',top:'Felülnézet',bottom:'Alulnézet',iso:'Izometrikus nézet'})[preset]+' aktív.');
 }
 function focusSelection(){if(!selected){fit();return}const sphere=new THREE.Box3().setFromObject(selected).getBoundingSphere(new THREE.Sphere()),r=Math.max(sphere.radius,.05);orbit.target.copy(sphere.center);camera.near=Math.max(r/1000,.001);camera.far=Math.max(r*100,100);camera.updateProjectionMatrix();camera.position.copy(sphere.center).add(new THREE.Vector3(r*2.2,r*1.5,r*2.2));orbit.update();updateInfo('Kijelölt objektum fókuszban.')}
 function clearMeasures(){for(const p of measurePoints){scene.remove(p);p.geometry.dispose();p.material.dispose()}measurePoints=[]}
 function loadScene(object,name){if(model)scene.remove(model);transform.detach();clearMeasures();undoStack.length=0;redoStack.length=0;updateHistoryButtons();model=object;selected=null;keys=[];setMotionEnabled(false);sourceName=name||'seakr-model';model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});scene.add(model);setSelection(false);rebuildHierarchy();['reset','export','render','image','wire','clip','measure','play','stop'].forEach(n=>q(n).disabled=false);['translate','rotate','scale'].forEach(n=>host.querySelector('[data-ed-mode="'+n+'"]').disabled=false);q('add-key').disabled=true;fit();updateTimeline()}
 async function loadFile(file){if(!file)return;const url=URL.createObjectURL(file);try{const gltf=await loader.loadAsync(url);loadScene(gltf.scene,file.name.replace(/\.(glb|gltf)$/i,''))}finally{URL.revokeObjectURL(url)}}
 function clearCurveVisuals(){for(const v of curveVisuals){scene.remove(v);v.geometry?.dispose();if(Array.isArray(v.material))v.material.forEach(m=>m.dispose());else v.material?.dispose()}curveVisuals=[]}
 function updateCurveVisuals(){clearCurveVisuals();curvePoints.forEach((p,i)=>{const marker=new THREE.Mesh(new THREE.SphereGeometry(.055,14,10),new THREE.MeshBasicMaterial({color:[0x66e0ff,0xffd166,0x8cff9b][i]}));marker.position.copy(p);scene.add(marker);curveVisuals.push(marker)});if(curvePoints.length===3){const curve=new THREE.QuadraticBezierCurve3(...curvePoints);const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(80)),new THREE.LineBasicMaterial({color:0x79e8ff}));scene.add(line);curveVisuals.push(line)}q('curve-status').textContent=curvePoints.length+' / 3 pont kijelölve'+(curvePoints.length===3?' · ív készen áll':'')}
 function pointerDown(e){if(!model||transform.dragging)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObject(model,true);if(curvePicking){let point=hits[0]?.point?.clone();if(!point){const selectedWorld=new THREE.Vector3();selected.getWorldPosition(selectedWorld);const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-selectedWorld.y);point=new THREE.Vector3();if(!raycaster.ray.intersectPlane(plane,point))return}curvePoints.push(point);updateCurveVisuals();if(curvePoints.length===3){curvePicking=false;q('pick-curve').textContent='Pontok újrakijelölése';makeCurve()}return}if(measure&&hits[0]){const m=new THREE.Mesh(new THREE.SphereGeometry(.02,12,8),new THREE.MeshBasicMaterial({color:0x79e8ff}));m.position.copy(hits[0].point);scene.add(m);measurePoints.push(m);if(measurePoints.length===2){updateInfo('Távolság: '+measurePoints[0].position.distanceTo(measurePoints[1].position).toFixed(4));measure=false;q('measure').setAttribute('aria-pressed','false')}return}if(hits[0]){selectObject(hits[0].object)}else{selected=null;keys=[];selectedKeyIndex=-1;transform.detach();setSelection(false);setMotionEnabled(false);q('add-key').disabled=true;q('save-animation').disabled=true;q('object-name').value='';rebuildHierarchy();updateTimeline();updateInfo()}}
 renderer.domElement.addEventListener('pointerdown',pointerDown);
 host.querySelectorAll('[data-ed-mode]').forEach(b=>b.addEventListener('click',()=>{if(selected)transform.setMode(b.dataset.edMode)}));
 q('file').addEventListener('change',e=>loadFile(e.target.files?.[0]).catch(err=>updateInfo('Betöltési hiba: '+err.message)));
 function objectPath(root,obj){const path=[];let node=obj;while(node&&node!==root){const parent=node.parent;if(!parent)return null;path.unshift(parent.children.indexOf(node));node=parent}return node===root?path:null}
 function resolveObjectPath(root,path){let node=root;for(const index of path||[]){if(!node?.children?.[index])return null;node=node.children[index]}return node}
 function bytesToBase64(bytes){let binary='';const chunk=0x8000;for(let i=0;i<bytes.length;i+=chunk)binary+=String.fromCharCode(...bytes.subarray(i,i+chunk));return btoa(binary)}
 function base64ToBuffer(encoded){const binary=atob(encoded),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes.buffer}
 async function saveProject(){
  if(!model)throw new Error('Nincs menthető modell.');
  const glb=await exporter.parseAsync(model,{binary:true,onlyVisible:false}),bytes=new Uint8Array(glb),tracks=[];
  model.traverse(o=>{const frames=o.userData?.seakrAnimationKeys;if(Array.isArray(frames)&&frames.length){const path=objectPath(model,o);if(path)tracks.push({path,name:o.name||o.type,frames:frames.map(k=>({time:k.time,position:k.position,rotation:k.rotation,scale:k.scale}))})}});
  const project={format:'seakr-3d-project',version:1,name:sourceName,model:bytesToBase64(bytes),duration,easing:easeMode,tracks};
  download(new Blob([JSON.stringify(project)],{type:'application/json'}),(sourceName||'seakr-project')+'.seakr');
  updateInfo('Projekt mentve · '+tracks.length+' animációs sáv · anyagok és textúrák a modellben.');
 }
 async function loadProject(file){
  const project=JSON.parse(await file.text());
  if(project.format!=='seakr-3d-project'||project.version!==1||typeof project.model!=='string')throw new Error('Nem támogatott vagy hibás SeakR projektfájl.');
  if(project.model.length>180000000)throw new Error('A projektfájl túl nagy a böngészős betöltéshez.');
  const buffer=base64ToBuffer(project.model);
  const gltf=await new Promise((resolve,reject)=>loader.parse(buffer,'',resolve,reject));
  loadScene(gltf.scene,project.name||'seakr-project');
  let restored=0;
  for(const track of Array.isArray(project.tracks)?project.tracks:[]){
   const obj=resolveObjectPath(model,track.path);
   if(!obj||!Array.isArray(track.frames))continue;
   const frames=track.frames.filter(k=>Number.isFinite(k.time)&&Array.isArray(k.position)&&k.position.length===3&&Array.isArray(k.rotation)&&k.rotation.length===4&&Array.isArray(k.scale)&&k.scale.length===3).map(k=>({time:Math.max(0,Math.min(30,k.time)),position:k.position.map(Number),rotation:k.rotation.map(Number),scale:k.scale.map(Number)}));
   if(frames.length){obj.userData.seakrAnimationKeys=frames;restored++}
  }
  duration=Math.max(1,Math.min(30,Number(project.duration)||5));easeMode=['linear','ease-in','ease-out','ease-in-out','smooth'].includes(project.easing)?project.easing:'linear';
  q('timeline-duration').value=duration;q('duration').value=duration;q('easing').value=easeMode;
  if(selected){keys=selected.userData.seakrAnimationKeys||[];updateTimeline()}
  updateInfo('Projekt betöltve · '+restored+' animációs sáv visszaállítva.');fit();
 }
 q('save-project').addEventListener('click',()=>saveProject().catch(e=>updateInfo('Projektmentési hiba: '+e.message)));
 q('load-project').addEventListener('click',()=>q('project-file').click());
 q('project-file').addEventListener('change',e=>{const file=e.target.files?.[0];if(file)loadProject(file).catch(err=>updateInfo('Projektbetöltési hiba: '+err.message)).finally(()=>{e.target.value=''})});
 q('reset').addEventListener('click',fit);
 host.querySelectorAll('[data-ed-camera]').forEach(button=>button.addEventListener('click',()=>setCameraPreset(button.dataset.edCamera)));
 q('focus').addEventListener('click',focusSelection);
 q('shortcuts').addEventListener('click',()=>{const dialog=q('shortcuts-dialog');if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','')});
 q('shortcuts-close').addEventListener('click',()=>{const dialog=q('shortcuts-dialog');if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open')});
 q('shortcuts-dialog').addEventListener('click',e=>{if(e.target===q('shortcuts-dialog'))q('shortcuts-close').click()});
q('grid').addEventListener('click',()=>{grid.visible=!grid.visible;q('grid').setAttribute('aria-pressed',String(grid.visible))});
 q('wire').addEventListener('click',()=>{wire=!wire;model?.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.wireframe=wire});q('wire').setAttribute('aria-pressed',String(wire))});
 q('clip').addEventListener('click',()=>{clip=!clip;renderer.localClippingEnabled=clip;const plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0);model?.traverse(o=>{if(o.isMesh)for(const m of(Array.isArray(o.material)?o.material:[o.material]))m.clippingPlanes=clip?[plane]:[]});q('clip').setAttribute('aria-pressed',String(clip))});
 q('measure').addEventListener('click',()=>{measure=!measure;clearMeasures();q('measure').setAttribute('aria-pressed',String(measure))});
 q('duplicate').addEventListener('click',()=>{if(!selected?.parent)return;const parent=selected.parent,c=selected.clone(true);c.position.x+=.1;parent.add(c);undoStack.push({type:'add',parent,object:c});if(undoStack.length>80)undoStack.shift();redoStack.length=0;updateHistoryButtons();selectObject(c);updateInfo('Objektum duplikálva. Visszavonható.')} );
 q('group').addEventListener('click',()=>{if(!model)return;let targets=[...selectedObjects].filter(o=>o?.parent&&model.getObjectById(o.id));targets=targets.filter(o=>!targets.some(other=>other!==o&&other.getObjectById(o.id)===o));if(targets.length<2)return;const parent=targets[0].parent;if(targets.some(o=>o.parent!==parent)){updateInfo('Csoportosításhoz az objektumoknak ugyanazon a szülőn belül kell lenniük.');return}const entries=targets.map(object=>({object,parent,index:parent.children.indexOf(object)})).sort((a,b)=>a.index-b.index);const group=new THREE.Group();group.name='Csoport';parent.add(group);const at=entries[0].index;const groupAt=parent.children.indexOf(group);if(groupAt>=0){parent.children.splice(groupAt,1);parent.children.splice(Math.min(at,parent.children.length),0,group)}entries.forEach(entry=>group.add(entry.object));undoStack.push({type:'group',parent,group,entries});if(undoStack.length>80)undoStack.shift();redoStack.length=0;updateHistoryButtons();selectObject(group);updateInfo(entries.length+' objektum egy csoportba rendezve. Visszavonható.');});
 q('bulk-duplicate').addEventListener('click',()=>{if(!model)return;let targets=[...selectedObjects].filter(o=>o?.parent&&model.getObjectById(o.id));if(!targets.length&&selected?.parent)targets=[selected];targets=targets.filter(o=>!targets.some(other=>other!==o&&other.getObjectById(o.id)===o));if(!targets.length)return;const entries=targets.map(object=>{const clone=object.clone(true);clone.position.x+=.1;return {object:clone,parent:object.parent}});entries.forEach(entry=>entry.parent.add(entry.object));undoStack.push({type:'add-many',entries});if(undoStack.length>80)undoStack.shift();redoStack.length=0;updateHistoryButtons();selectObject(entries[0].object);selectedObjects=new Set(entries.map(entry=>entry.object));rebuildHierarchy();updateInfo(entries.length+' objektum másolva. Visszavonható.');});
 q('bulk-visibility').addEventListener('click',()=>{const targets=[...selectedObjects].filter(o=>o&&model&&model.getObjectById(o.id));if(!targets.length&&selected)targets.push(selected);if(!targets.length)return;const hide=targets.some(o=>o.visible);const before=captureTransforms();targets.forEach(o=>{o.visible=!hide});commitTransform(before);q('bulk-visibility').textContent=hide?'Kijelöltek megjelenítése':'Kijelöltek elrejtése';rebuildHierarchy();updateInfo(hide?'A kijelölt objektumok elrejtve.':'A kijelölt objektumok megjelenítve.');});
 q('hide').addEventListener('click',()=>{if(selected){const before=captureTransforms();selected.visible=!selected.visible;commitTransform(before);q('hide').textContent=selected.visible?'Elrejtés':'Megjelenítés';rebuildHierarchy();updateInfo(selected.visible?'Objektum megjelenítve.':'Objektum elrejtve.')}});
 q('isolate').addEventListener('click',()=>{if(!model||!selected)return;const before=captureTransforms();if(isolatedVisibility){const saved=new Map(isolatedVisibility);model.traverse(o=>{if(saved.has(o.uuid))o.visible=saved.get(o.uuid)});isolatedVisibility=null;q('isolate').textContent='Izolálás';commitTransform(before);rebuildHierarchy();updateInfo('Az eredeti láthatóság visszaállítva.');return}const keep=new Set();selected.traverse(o=>keep.add(o.uuid));let p=selected.parent;while(p&&p!==model){keep.add(p.uuid);p=p.parent}isolatedVisibility=new Map();model.traverse(o=>{if(o===model)return;isolatedVisibility.set(o.uuid,o.visible);if(o.isMesh&&!keep.has(o.uuid))o.visible=false});q('isolate').textContent='Izolálás visszaállítása';commitTransform(before);rebuildHierarchy();updateInfo('A kijelölt objektum elkülönítve.');});
 q('bulk-delete').addEventListener('click',()=>{if(!model)return;let targets=[...selectedObjects].filter(o=>o?.parent&&model.getObjectById(o.id));if(!targets.length&&selected?.parent)targets=[selected];targets=targets.filter(o=>!targets.some(other=>other!==o&&other.getObjectById(o.id)===o));if(!targets.length)return;const entries=targets.map(object=>({object,parent:object.parent,index:object.parent.children.indexOf(object)}));undoStack.push({type:'remove-many',entries});if(undoStack.length>80)undoStack.shift();redoStack.length=0;entries.forEach(entry=>entry.parent.remove(entry.object));selected=null;selectedObjects.clear();keys=[];selectedKeyIndex=-1;curvePicking=false;curvePoints=[];clearCurveVisuals();transform.detach();setSelection(false);setMotionEnabled(false);q('add-key').disabled=true;q('save-animation').disabled=true;updateHistoryButtons();rebuildHierarchy();updateTimeline();updateInfo(entries.length+' objektum törölve. Visszavonható.');});
 q('delete').addEventListener('click',()=>{if(selected?.parent){const object=selected,parent=object.parent,index=parent.children.indexOf(object);undoStack.push({type:'remove',parent,object,index});if(undoStack.length>80)undoStack.shift();redoStack.length=0;parent.remove(object);selected=null;keys=[];selectedKeyIndex=-1;curvePicking=false;curvePoints=[];clearCurveVisuals();transform.detach();setSelection(false);setMotionEnabled(false);q('add-key').disabled=true;q('save-animation').disabled=true;updateHistoryButtons();rebuildHierarchy();updateTimeline();updateInfo('Objektum törölve. Visszavonható.')}});
 function selectedMaterials(){return selected?.isMesh?(Array.isArray(selected.material)?selected.material:[selected.material]):[]}
 function syncMaterialControls(){
  const mats=selectedMaterials(),enabled=mats.length>0;
  ['color','apply-color','metalness','roughness','opacity','emissive','emissive-color','texture','clear-texture','texture-repeat-x','texture-repeat-y','texture-rotation'].forEach(n=>q(n).disabled=!enabled);
  if(!enabled){q('material-info').textContent='Válassz ki egy hálót az anyagbeállításokhoz.';return}
  const m=mats[0],tex=m.map;
  if(m.color)q('color').value='#'+m.color.getHexString();
  if('metalness'in m)q('metalness').value=m.metalness;
  if('roughness'in m)q('roughness').value=m.roughness;
  q('opacity').value=m.opacity??1;
  if(m.emissive){q('emissive').value=m.emissiveIntensity??0;q('emissive-color').value='#'+m.emissive.getHexString()}
  q('texture-repeat-x').value=tex?.repeat?.x??1;q('texture-repeat-y').value=tex?.repeat?.y??1;
  q('texture-rotation').value=tex?THREE.MathUtils.radToDeg(tex.rotation).toFixed(1):0;
  q('clear-texture').disabled=!mats.some(x=>x.map);
  q('material-info').textContent=mats.length+' anyagslot · '+m.type+(tex?' · textúrázott':' · textúra nélkül');
 }
 function updateSelectedMaterials(mutator){const mats=selectedMaterials();if(!mats.length)return;const next=mats.map(m=>{const c=m.clone();mutator(c);c.needsUpdate=true;return c});for(const m of mats)m.dispose();selected.material=Array.isArray(selected.material)?next:next[0];syncMaterialControls()}
 q('apply-color').addEventListener('click',()=>updateSelectedMaterials(m=>m.color?.set(q('color').value)));
 q('metalness').addEventListener('input',e=>updateSelectedMaterials(m=>{if('metalness'in m)m.metalness=Number(e.target.value)}));
 q('roughness').addEventListener('input',e=>updateSelectedMaterials(m=>{if('roughness'in m)m.roughness=Number(e.target.value)}));
 q('opacity').addEventListener('input',e=>updateSelectedMaterials(m=>{m.opacity=Number(e.target.value);m.transparent=m.opacity<1}));
 q('emissive').addEventListener('input',e=>updateSelectedMaterials(m=>{if(m.emissive)m.emissiveIntensity=Number(e.target.value)}));
 q('emissive-color').addEventListener('input',e=>updateSelectedMaterials(m=>{if(m.emissive)m.emissive.set(e.target.value)}));
 q('texture').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file||!selected?.isMesh)return;const url=URL.createObjectURL(file);try{const tex=await new THREE.TextureLoader().loadAsync(url);tex.colorSpace=THREE.SRGBColorSpace;tex.flipY=false;updateSelectedMaterials(m=>{if(m.map&&m.map!==tex)m.map.dispose();m.map=tex;m.needsUpdate=true});updateInfo('Textúra betöltve: '+file.name)}catch(err){updateInfo('Textúrahiba: '+err.message)}finally{URL.revokeObjectURL(url);e.target.value=''}});
 q('clear-texture').addEventListener('click',()=>updateSelectedMaterials(m=>{m.map=null}));
 function updateTextureTransform(){
  const rx=Math.max(.01,Math.min(100,Number(q('texture-repeat-x').value)||1));
  const ry=Math.max(.01,Math.min(100,Number(q('texture-repeat-y').value)||1));
  const rotation=THREE.MathUtils.degToRad(Math.max(-360,Math.min(360,Number(q('texture-rotation').value)||0)));
  updateSelectedMaterials(m=>{if(m.map){m.map.wrapS=THREE.RepeatWrapping;m.map.wrapT=THREE.RepeatWrapping;m.map.repeat.set(rx,ry);m.map.rotation=rotation;m.map.needsUpdate=true}});
 }
 ['texture-repeat-x','texture-repeat-y','texture-rotation'].forEach(n=>q(n).addEventListener('change',updateTextureTransform));
 q('exposure').addEventListener('input',e=>renderer.toneMappingExposure=Number(e.target.value));
 q('light').addEventListener('input',e=>keyLight.intensity=Number(e.target.value));
 q('background').addEventListener('input',e=>scene.background.set(e.target.value));
 // Procedurális mozgások: a meglévő kulcsképkocka-rendszerbe írnak, ezért lejátszhatók és renderelhetők.
 function writeGeneratedFrames(frames,label){
  if(!selected)return;
  keys=frames.sort((a,b)=>a.time-b.time);selectedKeyIndex=-1;selected.userData.seakrAnimationKeys=keys;
  duration=Math.max(1,Math.min(30,frames.at(-1)?.time||5));q('timeline-duration').value=duration;q('duration').value=duration;
  setTime(0);updateInfo(label+' · '+keys.length+' mintapont');
 }
 function makeCurve(){
  if(!selected)return;
  const val=n=>Number(q('curve-'+n).value)||0;
  const base=selected.position.clone(),rot=selected.quaternion.toArray(),scale=selected.scale.toArray(),frames=[];
  const points=curvePoints.length===3?curvePoints.map(p=>selected.parent?selected.parent.worldToLocal(p.clone()):p.clone()):[
   base.clone().add(new THREE.Vector3(val('sx'),val('sy'),val('sz'))),
   base.clone().add(new THREE.Vector3(val('cx'),val('cy'),val('cz'))),
   base.clone().add(new THREE.Vector3(val('ex'),val('ey'),val('ez')))
  ];
  const curve=new THREE.QuadraticBezierCurve3(...points),total=duration;
  for(let i=0;i<=90;i++){const t=i/90,p=curve.getPoint(t);frames.push({time:t*total,position:p.toArray(),rotation:rot,scale})}
  writeGeneratedFrames(frames,'Hárompontos Bézier-ív elkészült');
 }
 function makePhysics(kind){
  if(!selected)return;
  const gravity=Math.max(.1,Math.min(30,Number(q('gravity').value)||9.81));
  const bounce=Math.max(0,Math.min(1,Number(q('restitution').value)||0));
  const base=selected.position.clone(),rot=selected.quaternion.toArray(),scale=selected.scale.toArray(),frames=[];
  const total=duration,steps=120,dt=total/steps;
  let y=kind==='fall'?2.8:0,vy=kind==='jump'?Math.sqrt(2*gravity*2.2):kind==='bounce'?Math.sqrt(2*gravity*1.7):0;
  for(let i=0;i<=steps;i++){
   const t=i*dt;
   if(i){vy-=gravity*dt;y+=vy*dt;if(y<0){y=0;if(kind==='bounce'&&Math.abs(vy)>.35)vy=-vy*bounce;else vy=0}}
   const p=base.clone();p.y+=y;
   frames.push({time:t,position:p.toArray(),rotation:rot,scale});
  }
  writeGeneratedFrames(frames,kind==='jump'?'Gravitációs ugrás':kind==='bounce'?'Rugalmas pattogás':'Szabad esés');
 }
 q('pick-curve').addEventListener('click',()=>{if(!selected)return;curvePoints=[];curvePicking=true;q('pick-curve').textContent='Kattints 3 pontra…';updateCurveVisuals()});
 q('clear-curve').addEventListener('click',()=>{curvePicking=false;curvePoints=[];clearCurveVisuals();q('pick-curve').textContent='3 pont kijelölése a nézetben';q('curve-status').textContent='0 / 3 pont kijelölve'});
 q('make-curve').addEventListener('click',makeCurve);
 q('jump').addEventListener('click',()=>makePhysics('jump'));
 q('bounce').addEventListener('click',()=>makePhysics('bounce'));
 q('fall').addEventListener('click',()=>makePhysics('fall'));
 // Könnyű, lokális részecskealapú folyadékdemó; nem teljes CFD/folyadékmechanikai solver.
 let fluid=null,fluidParticles=[],fluidClock=0;
 function createFluid(){
  if(fluid){scene.remove(fluid);fluid.geometry.dispose();fluid.material.dispose();fluid=null}
  const count=180,geo=new THREE.SphereGeometry(.055,8,6),mat=new THREE.MeshStandardMaterial({color:0x28aaff,metalness:.08,roughness:.2,transparent:true,opacity:.82});
  fluid=new THREE.InstancedMesh(geo,mat,count);fluid.instanceMatrix.setUsage(THREE.DynamicDrawUsage);fluidParticles=[];
  const dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){const p={x:(Math.random()-.5)*1.5,y:1.5+Math.random()*2,z:(Math.random()-.5)*1.5,vx:0,vy:0,vz:0};fluidParticles.push(p);dummy.position.set(p.x,p.y,p.z);dummy.updateMatrix();fluid.setMatrixAt(i,dummy.matrix)}
  fluid.instanceMatrix.needsUpdate=true;scene.add(fluid);q('fluid-stop').disabled=false;updateInfo('Folyadékrészecskék: '+count);
 }
 function updateFluid(dt){
  if(!fluid)return;const dummy=new THREE.Object3D(),limit=2.2;
  for(let i=0;i<fluidParticles.length;i++){
   const p=fluidParticles[i];p.vy-=3.8*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;
   if(p.y<.08){p.y=.08;p.vy=Math.abs(p.vy)*.38;p.vx*=.985;p.vz*=.985}
   if(Math.abs(p.x)>limit){p.x=Math.sign(p.x)*limit;p.vx*=-.45}
   if(Math.abs(p.z)>limit){p.z=Math.sign(p.z)*limit;p.vz*=-.45}
   // Egyszerű SPH-szerű kölcsönhatás: térfogatot tartó nyomás és viszkozitás.
   for(let j=i+1;j<fluidParticles.length;j++){
    const o=fluidParticles[j],dx=o.x-p.x,dy=o.y-p.y,dz=o.z-p.z,d2=dx*dx+dy*dy+dz*dz;
    if(d2>.00001&&d2<.0225){
     const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,nz=dz/d,overlap=.15-d;
     if(overlap>0){const push=overlap*.22;p.x-=nx*push;p.y-=ny*push;p.z-=nz*push;o.x+=nx*push;o.y+=ny*push;o.z+=nz*push;
      const rel=(o.vx-p.vx)*nx+(o.vy-p.vy)*ny+(o.vz-p.vz)*nz,visc=rel*.035;
      p.vx+=nx*visc;p.vy+=ny*visc;p.vz+=nz*visc;o.vx-=nx*visc;o.vy-=ny*visc;o.vz-=nz*visc;
     }
    }
   }
   dummy.position.set(p.x,p.y,p.z);dummy.updateMatrix();fluid.setMatrixAt(i,dummy.matrix);
  }
  fluid.instanceMatrix.needsUpdate=true;
 }
 q('fluid-start').addEventListener('click',createFluid);
 q('fluid-stop').addEventListener('click',()=>{if(fluid){scene.remove(fluid);fluid.geometry.dispose();fluid.material.dispose();fluid=null;fluidParticles=[]}q('fluid-stop').disabled=true});
 q('add-key').addEventListener('click',()=>{if(!selected)return;const key=snapshot(selected,currentTime);keys=keys.filter(k=>Math.abs(k.time-currentTime)>.001);keys.push(key);keys.sort((a,b)=>a.time-b.time);selectedKeyIndex=keys.indexOf(key);selected.userData.seakrAnimationKeys=keys;updateTimeline();updateInfo('Kulcsképkocka mentve.')});
 q('record').addEventListener('click',()=>{recordMode=!recordMode;q('record').setAttribute('aria-pressed',String(recordMode));q('record').textContent=recordMode?'Felvétel aktív':'● Felvétel';updateInfo(recordMode?'Automatikus kulcsképkocka-rögzítés bekapcsolva.':'Automatikus rögzítés kikapcsolva.')});
 q('save-animation').addEventListener('click',()=>{if(!selected||!keys.length){updateInfo('Nincs menthető animáció.');return}const payload={format:'seakr-animation',version:1,objectName:selected.name||'Object',duration,frames:keys};download(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),(sourceName||'model')+'-animation.json')});
 q('load-animation').addEventListener('click',()=>{if(!selected){updateInfo('Előbb jelölj ki egy objektumot.');return}q('animation-file').click()});
 q('animation-file').addEventListener('change',async e=>{const file=e.target.files?.[0];if(!file||!selected)return;try{const payload=JSON.parse(await file.text());if(payload.format!=='seakr-animation'||!Array.isArray(payload.frames))throw new Error('Ez nem SeakR animációs fájl.');const valid=payload.frames.filter(k=>Number.isFinite(k.time)&&Array.isArray(k.position)&&k.position.length===3&&k.position.every(v=>Number.isFinite(Number(v)))&&Array.isArray(k.rotation)&&k.rotation.length===4&&k.rotation.every(v=>Number.isFinite(Number(v)))&&Array.isArray(k.scale)&&k.scale.length===3&&k.scale.every(v=>Number.isFinite(Number(v)))).map(k=>({time:Math.max(0,Math.min(30,k.time)),position:k.position.map(Number),rotation:k.rotation.map(Number),scale:k.scale.map(Number)}));if(!valid.length)throw new Error('Nem található érvényes kulcsképkocka.');keys=valid.sort((a,b)=>a.time-b.time);selectedKeyIndex=-1;selected.userData.seakrAnimationKeys=keys;duration=Math.max(1,Math.min(30,Number(payload.duration)||5));q('timeline-duration').value=duration;q('duration').value=duration;setTime(0);updateInfo('Animáció betöltve: '+keys.length+' kulcsképkocka.')}catch(err){updateInfo('Animáció betöltési hiba: '+err.message)}finally{e.target.value=''}});
 q('easing').addEventListener('change',e=>{easeMode=e.target.value;setTime(currentTime)});
 q('time').addEventListener('change',e=>setTime(Number(e.target.value)||0));
 q('timeline-duration').addEventListener('change',e=>{duration=Math.max(1,Math.min(30,Number(e.target.value)||5));q('duration').value=duration;keys=keys.filter(k=>k.time<=duration);setTime(currentTime);updateTimeline()});
 q('duration').addEventListener('change',e=>{duration=Math.max(1,Math.min(30,Number(e.target.value)||5));q('timeline-duration').value=duration;keys=keys.filter(k=>k.time<=duration);updateTimeline()});
 function stop(){playing=false;cancelAnimationFrame(raf);q('play').textContent='Lejátszás'}
 function play(){let hasTrack=false;model?.traverse(o=>{if((o.userData?.seakrAnimationKeys||[]).length>=2)hasTrack=true});if(!hasTrack){updateInfo('Legalább egy objektumon két kulcsképkocka szükséges.');return}stop();playing=true;playOrigin=currentTime;playStart=performance.now();q('play').textContent='Szünet';const tick=now=>{if(!playing)return;let t=playOrigin+(now-playStart)/1000;if(t>duration)t=0;setTime(t);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
 q('play').addEventListener('click',()=>playing?stop():play());q('stop').addEventListener('click',()=>{stop();setTime(0)});
 async function exportGlb(){if(!model)throw new Error('Nincs betöltött modell.');stop();const data=await exporter.parseAsync(model,{binary:true,onlyVisible:true});const blob=new Blob([data],{type:'model/gltf-binary'});download(blob,sourceName+'-edited.glb')}
 function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
 q('export').addEventListener('click',()=>exportGlb().catch(e=>updateInfo('GLB export hiba: '+e.message)));
 q('image').addEventListener('click',()=>{renderer.render(scene,camera);renderer.domElement.toBlob(b=>{if(b)download(b,sourceName+'-render.png')},'image/png')});
 q('fullscreen').addEventListener('click',()=>{const shell=host.querySelector('.studio-shell');if(!document.fullscreenElement)shell.requestFullscreen?.();else document.exitFullscreen?.()});
 async function renderVideo(){
  if(!model)throw new Error('Nincs betöltött modell.');
  let hasTrack=false;model.traverse(o=>{if((o.userData?.seakrAnimationKeys||[]).length>=1)hasTrack=true});if(!hasTrack)throw new Error('A rendereléshez előbb készíts kulcsképkockákat.');
  if(!window.MediaRecorder||!renderer.domElement.captureStream)throw new Error('A böngésző nem támogatja a helyi videórögzítést.');
  stop();const [w,h]=q('resolution').value.split('x').map(Number),fps=Number(q('fps').value),seconds=Math.max(1,Math.min(30,Number(q('duration').value)||5));
  const oldSize=renderer.getSize(new THREE.Vector2()),oldRatio=renderer.getPixelRatio(),oldAspect=camera.aspect,oldTime=currentTime;
  let stream=null,recorder=null,recordingStarted=false;
  const renderButton=q('render'),oldButtonText=renderButton.textContent;
  renderButton.disabled=true;renderButton.textContent='Renderelés…';
  try{
   renderer.setPixelRatio(1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
   stream=renderer.domElement.captureStream(fps);
   const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!mime)throw new Error('Nem található támogatott WebM kódoló.');
   recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:w>=1920?12000000:7000000});
   const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   const finished=new Promise((resolve,reject)=>{recorder.onstop=()=>resolve();recorder.onerror=e=>reject(e.error||new Error('Renderelési hiba'))});
   recorder.start(250);recordingStarted=true;const start=performance.now();
   await new Promise(resolve=>{const frame=now=>{const t=Math.min(seconds,(now-start)/1000);setTime(t);renderer.render(scene,camera);renderButton.textContent='Renderelés '+Math.round(t/seconds*100)+'%';if(t>=seconds)resolve();else requestAnimationFrame(frame)};requestAnimationFrame(frame)});
   recorder.stop();await finished;recordingStarted=false;
   download(new Blob(chunks,{type:mime}),sourceName+'-animation.webm');
   updateInfo('Helyi videó render kész · '+w+'×'+h+' · '+fps+' FPS');
  }finally{
   if(recordingStarted&&recorder?.state!=='inactive'){try{recorder.stop()}catch{}}
   stream?.getTracks().forEach(t=>t.stop());
   renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);camera.aspect=oldAspect;camera.updateProjectionMatrix();setTime(oldTime);
   renderButton.disabled=false;renderButton.textContent=oldButtonText;
  }
 }
 q('render').addEventListener('click',()=>renderVideo().catch(e=>updateInfo('Renderelési hiba: '+e.message)));
 const resize=()=>{const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
 resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewport);resize();
 let lastRender=performance.now();renderer.setAnimationLoop(now=>{const dt=Math.min(.033,Math.max(0,(now-lastRender)/1000));lastRender=now;updateFluid(dt);orbit.update();renderer.render(scene,camera)});
 updateTimeline();
 return {loadFile,dispose(){stop();renderer.setAnimationLoop(null);if(fluid){scene.remove(fluid);fluid.geometry.dispose();fluid.material.dispose();fluid=null}clearCurveVisuals();resizeObserver.disconnect();renderer.dispose();orbit.dispose();transform.dispose();clearMeasures()}};
}
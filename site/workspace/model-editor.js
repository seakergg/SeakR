const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js';
const ADDON = 'https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/';

export async function mountModelEditor(host) {
  const THREE = await import(THREE_URL);
  const [{ OrbitControls }, { TransformControls }, { GLTFLoader }, { GLTFExporter }] = await Promise.all([
    import(ADDON + 'controls/OrbitControls.js'),
    import(ADDON + 'controls/TransformControls.js'),
    import(ADDON + 'loaders/GLTFLoader.js'),
    import(ADDON + 'exporters/GLTFExporter.js')
  ]);
  host.innerHTML = `
    <div class="seakr-3d-editor">
      <style>
        .seakr-3d-editor{color:#e8f4ff;background:#061426;border:1px solid #28547b;border-radius:12px;padding:12px}
        .seakr-3d-editor .ed-toolbar{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
        .seakr-3d-editor button,.seakr-3d-editor select{background:#102e4c;color:#e8f4ff;border:1px solid #3676a7;border-radius:7px;padding:7px 10px;font:inherit}
        .seakr-3d-editor button[aria-pressed=true]{background:#17628a;border-color:#76dfff}
        .seakr-3d-editor button:disabled{opacity:.45}
        .seakr-3d-editor canvas{display:block;width:100%;height:clamp(300px,55vh,620px);border:1px solid #244c70;border-radius:9px;background:#030b16;touch-action:none}
        .seakr-3d-editor .ed-info{font-size:12px;color:#a9c5df;white-space:pre-wrap;margin-top:8px}
        .seakr-3d-editor .ed-group{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
        .seakr-3d-editor input[type=file]{max-width:210px;color:#b9d5ea}
      </style>
      <div class="ed-toolbar ed-group">
        <input type="file" accept=".glb,.gltf,model/gltf-binary,model/gltf+json" data-ed-file>
        <button type="button" data-ed-reset disabled>Nézet visszaállítása</button>
        <button type="button" data-ed-export disabled>GLB exportálása</button>
      </div>
      <div class="ed-toolbar ed-group">
        <button type="button" data-ed-mode="translate" disabled>Mozgatás</button>
        <button type="button" data-ed-mode="rotate" disabled>Forgatás</button>
        <button type="button" data-ed-mode="scale" disabled>Méretezés</button>
        <button type="button" data-ed-grid aria-pressed="true">Rács</button>
        <button type="button" data-ed-wire aria-pressed="false" disabled>Drótváz</button>
        <button type="button" data-ed-clip aria-pressed="false" disabled>Vágósík</button>
        <button type="button" data-ed-measure aria-pressed="false" disabled>Mérés</button>
        <button type="button" data-ed-duplicate disabled>Másolás</button>
        <button type="button" data-ed-hide disabled>Elrejtés</button>
        <button type="button" data-ed-delete disabled>Elem törlése</button>
        <label style="display:flex;align-items:center;gap:5px;font-size:12px">Szín <input type="color" data-ed-color value="#79dfff" disabled></label>
        <button type="button" data-ed-apply-color disabled>Szín alkalmazása</button>
      </div>
      <div data-ed-viewport></div>
      <div class="ed-info" data-ed-info>Nyiss meg egy GLB modellt, vagy válassz egyet a Workspace listájából. Kijelölés: kattints egy modellrészre. A bal egérgombbal forgathatsz, görgővel nagyíthatsz.</div>
    </div>`;
  const q = s => host.querySelector('[data-ed-' + s + ']');
  const viewport = q('viewport');
  const info = q('info');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030b16);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100000);
  camera.position.set(3, 2.4, 4);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:false, preserveDrawingBuffer:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  viewport.append(renderer.domElement);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = .07;
  const transform = new TransformControls(camera, renderer.domElement);
  scene.add(transform.getHelper());
  transform.addEventListener('dragging-changed', e => { orbit.enabled = !e.value; });
  const grid = new THREE.GridHelper(10, 20, 0x3676a7, 0x19334b);
  scene.add(grid);
  scene.add(new THREE.HemisphereLight(0xc8eaff, 0x182338, 2));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4,8,5); scene.add(key);
  const fill = new THREE.DirectionalLight(0x78bfff, .8); fill.position.set(-5,2,-4); scene.add(fill);
  const loader = new GLTFLoader();
  const exporter = new GLTFExporter();
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let model = null, selected = null, sourceName = 'seakr-model', wire = false, clip = false, measure = false, measurePoints = [];
  let resizeObserver;
  const setEnabled = enabled => ['reset','export','wire','clip','measure'].forEach(k => q(k).disabled = !enabled);
  const setSelectionEnabled = enabled => ['duplicate','hide','delete','color','apply-color'].forEach(k => q(k).disabled = !enabled);
  function setInfo(extra='') {
    if (!model) return;
    const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3());
    const meshes=[]; model.traverse(o=>{if(o.isMesh)meshes.push(o)});
    const name=selected?.name || selected?.material?.name || 'Nincs kijelölt rész';
    info.textContent = 'Modell: '+sourceName+'\nObjektumok: '+meshes.length+' · Kijelölt: '+name+
      '\nMéret: '+size.x.toFixed(3)+' × '+size.y.toFixed(3)+' × '+size.z.toFixed(3)+' egység'+
      (extra?'\n'+extra:'');
  }
  function fit() {
    if(!model)return;
    const box=new THREE.Box3().setFromObject(model), sphere=box.getBoundingSphere(new THREE.Sphere());
    const radius=Math.max(sphere.radius,.01);
    orbit.target.copy(sphere.center);
    camera.near=Math.max(radius/1000,.001); camera.far=Math.max(radius*100,100); camera.updateProjectionMatrix();
    camera.position.copy(sphere.center).add(new THREE.Vector3(radius*2.2,radius*1.5,radius*2.2));
    orbit.update(); setInfo();
  }
  function clearMeasurements() {
    for(const p of measurePoints){scene.remove(p);p.geometry?.dispose();p.material?.dispose()}
    measurePoints=[];
  }
  function loadScene(object, name) {
    if(model){scene.remove(model);model.traverse(o=>{if(o.isMesh){o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m?.dispose())}})}
    transform.detach(); clearMeasurements();
    model=object; selected=null; setSelectionEnabled(false); sourceName=name || 'seakr-model';
    model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=true}});
    scene.add(model); setEnabled(true);
    ['translate','rotate','scale'].forEach(k=>q('mode='+k)?.setAttribute('disabled',''));
    host.querySelectorAll('[data-ed-mode]').forEach(b=>b.disabled=false);
    fit();
  }
  async function loadFile(file) {
    if(!file) return;
    info.textContent='Modell betöltése…';
    const url=URL.createObjectURL(file);
    try {
      const gltf=await loader.loadAsync(url);
      loadScene(gltf.scene,file.name.replace(/\.(glb|gltf)$/i,''));
    } catch(e) { info.textContent='A modell betöltése nem sikerült: '+(e?.message||e); throw e; }
    finally { URL.revokeObjectURL(url); }
  }
  function onPointer(event) {
    if(!model || transform.dragging)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hits=raycaster.intersectObject(model,true);
    if(measure && hits[0]) {
      const marker=new THREE.Mesh(new THREE.SphereGeometry(.018,12,8),new THREE.MeshBasicMaterial({color:0x79e8ff}));
      marker.position.copy(hits[0].point); scene.add(marker); measurePoints.push(marker);
      if(measurePoints.length===2) {
        const distance=measurePoints[0].position.distanceTo(measurePoints[1].position);
        setInfo('Mért távolság: '+distance.toFixed(4)+' modell-egység');
        measure=false; q('measure').setAttribute('aria-pressed','false');
      } else setInfo('Első mérési pont rögzítve. Válassz egy második pontot.');
      return;
    }
    if(hits[0]) {
      selected=hits[0].object; transform.attach(selected);
      setInfo();
    } else {selected=null;transform.detach();setSelectionEnabled(false);setInfo()}
  }
  renderer.domElement.addEventListener('pointerdown',onPointer);
  host.querySelectorAll('[data-ed-mode]').forEach(b=>b.addEventListener('click',()=>{if(!selected)return;transform.setMode(b.dataset.edMode);host.querySelectorAll('[data-ed-mode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
  q('file').addEventListener('change',e=>loadFile(e.target.files?.[0]).catch(()=>{}));
  q('reset').addEventListener('click',fit);
  q('grid').addEventListener('click',()=>{grid.visible=!grid.visible;q('grid').setAttribute('aria-pressed',String(grid.visible))});
  q('wire').addEventListener('click',()=>{if(!model)return;wire=!wire;model.traverse(o=>{if(o.isMesh){for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.wireframe=wire}});q('wire').setAttribute('aria-pressed',String(wire))});
  q('clip').addEventListener('click',()=>{clip=!clip;renderer.localClippingEnabled=clip;const plane=new THREE.Plane(new THREE.Vector3(-1,0,0),0);if(model)model.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m)m.clippingPlanes=clip?[plane]:[]});q('clip').setAttribute('aria-pressed',String(clip));setInfo(clip?'Vágósík aktív (X=0).':'Vágósík kikapcsolva.')});
  q('measure').addEventListener('click',()=>{measure=!measure;clearMeasurements();q('measure').setAttribute('aria-pressed',String(measure));setInfo(measure?'Válassz két pontot a méréshez.':'Mérés kikapcsolva.')});
  q('duplicate').addEventListener('click',()=>{
    if(!selected || !selected.parent)return;
    const copy=selected.clone(true);
    copy.position.x += Math.max(new THREE.Box3().setFromObject(selected).getSize(new THREE.Vector3()).x*.12,.02);
    selected.parent.add(copy); selected=copy; transform.attach(selected); setSelectionEnabled(true); setInfo('A kijelölt elem másolata létrejött.');
  });
  q('hide').addEventListener('click',()=>{
    if(!selected)return;
    selected.visible=!selected.visible;
    q('hide').textContent=selected.visible?'Elrejtés':'Megjelenítés';
    setInfo(selected.visible?'Az elem látható.':'Az elem elrejtve.');
  });
  q('delete').addEventListener('click',()=>{
    if(!selected || !selected.parent)return;
    const target=selected; transform.detach(); selected=null; setSelectionEnabled(false);
    target.parent.remove(target); setInfo('A kijelölt elem törölve a szerkesztett modellből.');
  });
  q('apply-color').addEventListener('click',()=>{
    if(!selected?.isMesh)return;
    const color=q('color').value;
    const materials=Array.isArray(selected.material)?selected.material:[selected.material];
    const updated=materials.map(material=>{const clone=material.clone();if(clone.color)clone.color.set(color);clone.needsUpdate=true;return clone});
    selected.material=Array.isArray(selected.material)?updated:updated[0];
    setInfo('A kijelölt elem anyagszíne módosult.');
  });

  q('export').addEventListener('click',async()=>{if(!model)return;q('export').disabled=true;try{transform.detach();const glb=await exporter.parseAsync(model,{binary:true,onlyVisible:true});const blob=new Blob([glb],{type:'model/gltf-binary'});if(blob.size>45*1024*1024)throw new Error('Az export nagyobb 45 MiB-nál; csökkentsd a modell részletességét.');const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=(sourceName||'seakr-model')+'-edited.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);info.textContent='Szerkesztett GLB exportálva ('+(blob.size/1048576).toFixed(1)+' MiB).';}catch(e){info.textContent='Exporthiba: '+(e?.message||e)}finally{q('export').disabled=false}});
  const resize=()=>{const w=Math.max(1,viewport.clientWidth),h=Math.max(1,viewport.clientHeight||420);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};
  resizeObserver=new ResizeObserver(resize);resizeObserver.observe(viewport);resize();
  renderer.setAnimationLoop(()=>{orbit.update();renderer.render(scene,camera)});
  return {
    loadFile,
    dispose(){renderer.setAnimationLoop(null);resizeObserver?.disconnect();renderer.dispose();orbit.dispose();transform.dispose();clearMeasurements();if(model){scene.remove(model)}}
  };
}

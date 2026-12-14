(()=>{'use strict';
// Resolve the site root from this script's own URL, not from the current page.
const scriptUrl=document.currentScript?.src||new URL('assets/module-transition.js',location.href).href;
const baseUrl=new URL('../',scriptUrl);
const siteBaseHref=baseUrl.href;
function boot(){
const registry=window.SeakRModules;
if(!registry)throw new Error('A SeakR modulregiszter nem töltődött be.');
const modules=registry.list().map(module=>[module.id,module.name,module.route,module.iconId,module]);
const routeBase=new URL(siteBaseHref,location.href);
const byPath=new Map(modules.filter(module=>!module[2].includes('#')).map(module=>[new URL(module[2],routeBase).pathname,module]));
function moduleForUrl(url){
 const exact=modules.find(module=>{const target=new URL(module[2],routeBase);return target.pathname===url.pathname&&target.hash===url.hash});
 return exact||byPath.get(url.pathname)||null;
}
function moduleForLocation(){return moduleForUrl(new URL(location.href))||modules[0];}
// The browser and Electron shell share one visual stylesheet.
const sharedStyle=document.createElement('link');
sharedStyle.rel='stylesheet';
sharedStyle.href=new URL('assets/desktop-parity.css',baseUrl).href;
document.head.append(sharedStyle);

const polish=document.createElement('style');
polish.id='seakr-module-polish';
polish.textContent=`
:root{--seakr-panel:rgba(8,20,38,.88);--seakr-border:rgba(92,151,204,.22);--seakr-text:#e8f2ff;--seakr-muted:#9db5d0;--seakr-accent:#72dfff}
body{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main.wrap,.wrap,.container,.page-shell,.app-shell{max-width:min(1240px,100%);margin-inline:auto}
button,input,textarea,select{font:inherit}
button{min-height:34px;padding:7px 11px;border-radius:10px;transition:background .16s ease,border-color .16s ease,transform .16s ease,box-shadow .16s ease}
button:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 5px 16px #0003}
button:focus-visible,a:focus-visible,summary:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid var(--seakr-accent);outline-offset:2px}
input,textarea,select{border-radius:10px;min-height:36px}
textarea{line-height:1.55}
.card,.panel,.module-card,.post-card,.recipe-card,.community-card{border-radius:16px}
.card,.panel{box-shadow:0 10px 28px #0002}
.row,.toolbar,.actions,.editor-actions{gap:8px}
.filters{gap:6px;max-width:100%;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:thin;padding-bottom:3px}
.filters>*{flex:0 0 auto}
details{border:1px solid var(--seakr-border);border-radius:11px;padding:8px 11px;background:#07152888}
details>summary{cursor:pointer;list-style:none;display:flex;align-items:center;gap:8px;color:#cfe7ff;font-weight:600;user-select:none}
details>summary::-webkit-details-marker{display:none}

details[open]>:not(summary){animation:seakr-slide-in .18s ease both}
@keyframes seakr-slide-in{from{opacity:0;transform:translateY(-5px)}to{opacity:1;transform:translateY(0)}}
 .seakr-more-actions{display:inline-block;position:relative;min-width:145px}
.seakr-more-actions>summary{font-size:12px;min-height:34px;padding:7px 10px;border:1px solid var(--seakr-border);border-radius:10px;background:#0a1c32}
.seakr-more-actions[open]{z-index:20}
.seakr-more-actions>button{display:block;width:100%;margin-top:6px;text-align:left}
@media(max-width:760px){main.wrap,.wrap,.container,.page-shell,.app-shell{padding-inline:12px}.row{align-items:stretch}.row>*{min-width:0}.filters{margin-inline:-2px}.editor-actions{display:flex;flex-wrap:wrap}.card,.panel{padding:12px}}
`;
document.head.append(polish);
const actionGroupSelector='.editor-actions,.actions,.toolbar-actions,.action-row';
function polishActionGroups(root=document){
 const groups=[...(root.matches?.(actionGroupSelector)?[root]:[]),...root.querySelectorAll(actionGroupSelector)];
 for(const group of groups){
  if(group.dataset.seakrActions==='1')continue;
  const candidates=[...group.querySelectorAll(':scope > button.secondary,:scope > button.danger,:scope > button.ghost')].filter(button=>!button.closest('details'));
  if(candidates.length<2)continue;
  const menu=document.createElement('details');menu.className='seakr-more-actions';menu.innerHTML='<summary>További műveletek</summary>';
  for(const button of candidates)menu.append(button);
  group.append(menu);group.dataset.seakrActions='1';
 }
}
polishActionGroups();
let polishFrame=0;
const polishRoots=new Set();
const polishObserver=new MutationObserver(records=>{
 for(const record of records)for(const node of record.addedNodes){
  if(node.nodeType!==1)continue;
  if(node.matches?.(actionGroupSelector))polishRoots.add(node);
  else if(node.querySelector?.(actionGroupSelector))polishRoots.add(node);
 }
 if(!polishRoots.size||polishFrame)return;
 polishFrame=requestAnimationFrame(()=>{
  polishFrame=0;
  const roots=[...polishRoots];polishRoots.clear();
  for(const root of roots)if(root.isConnected)polishActionGroups(root);
 });
});
polishObserver.observe(document.body,{childList:true,subtree:true});
polish.textContent+=`
body:has(#codeStudio) .layout{grid-template-columns:minmax(235px,.78fr) minmax(0,1.55fr);gap:14px}
body:has(#codeStudio) .layout>aside{position:sticky;top:82px;max-height:calc(100vh - 98px);overflow:auto;overscroll-behavior:contain}
body:has(#codeStudio) .code-toolbar{grid-template-columns:minmax(0,1fr) auto;align-items:center}
body:has(#codeStudio) .project-menu{min-width:170px;position:relative}
body:has(#codeStudio) .project-menu-items{display:grid;gap:7px;margin-top:9px}
body:has(#codeStudio) .project-menu-items button{width:100%;text-align:left}
body:has(#codeStudio) .code-layout{grid-template-columns:minmax(150px,.42fr) minmax(0,1fr)}
body:has(#codeStudio) .code-files{max-height:46vh;overflow:auto}
body:has(#codeStudio) .code-hints{align-items:center}
body:has(#codeStudio) .code-hints label{display:flex;align-items:center;gap:6px}
@media(max-width:760px){body:has(#codeStudio) .layout{grid-template-columns:1fr}body:has(#codeStudio) .layout>aside{position:static;max-height:none;overflow:visible}body:has(#codeStudio) .code-layout{grid-template-columns:1fr}body:has(#codeStudio) .code-files{max-height:170px}}
body:has(.sidebar) .layout{grid-template-columns:minmax(230px,.72fr) minmax(0,1.6fr);gap:14px}
body:has(.sidebar) .sidebar{position:sticky;top:82px;max-height:calc(100vh - 100px);overflow:auto;overscroll-behavior:contain}
body:has(#createForm) .layout{grid-template-columns:minmax(270px,.82fr) minmax(0,1.35fr);gap:14px}
body:has(#createForm) .layout>aside{position:sticky;top:82px;max-height:calc(100vh - 100px);overflow:auto;overscroll-behavior:contain}
body:has(#stage) .layout{grid-template-columns:minmax(0,1.4fr) minmax(280px,.82fr);gap:14px}
body:has(#stage) aside.tools{position:sticky;top:82px;max-height:calc(100vh - 100px);overflow:auto;overscroll-behavior:contain}
body:has(#stage) details.tool{margin:9px 0}
body:has(#stage) .controls.actions{align-items:center}
body:has(#stage) .stage{min-height:360px}
@media(max-width:760px){body:has(.sidebar) .layout,body:has(#createForm) .layout,body:has(#stage) .layout{grid-template-columns:1fr}body:has(.sidebar) .sidebar,body:has(#createForm) .layout>aside,body:has(#stage) aside.tools{position:static;max-height:none;overflow:visible}body:has(#stage) .stage{min-height:280px}}

`;
const css=`
#seakr-transition{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:radial-gradient(ellipse at center,rgba(8,31,56,.94) 0%,rgba(2,8,18,.97) 72%);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);opacity:0;visibility:hidden;pointer-events:none;transition:opacity .24s ease,visibility .24s;overflow:hidden;isolation:isolate}
#seakr-transition:before,#seakr-transition:after{content:"";position:absolute;left:50%;top:50%;width:min(72vmin,620px);aspect-ratio:1;border:1px solid rgba(91,204,255,.17);border-radius:50%;transform:translate(-50%,-50%) scale(.55);opacity:0;box-shadow:0 0 55px rgba(27,164,255,.09),inset 0 0 55px rgba(27,164,255,.06)}
#seakr-transition:after{width:min(48vmin,420px);border-style:dashed;border-color:rgba(151,235,255,.3)}
#seakr-transition.active{opacity:1;visibility:visible;pointer-events:all}
#seakr-transition.active:before{animation:st-halo 1s ease-out both}
#seakr-transition.active:after{animation:st-orbit 1.15s cubic-bezier(.2,.7,.2,1) both}
#seakr-transition .st-core{position:relative;width:min(42vw,190px);aspect-ratio:1;display:grid;place-items:center;filter:drop-shadow(0 0 28px #36cfff66);z-index:1}
#seakr-transition .st-wave{display:block;position:absolute;width:18%;aspect-ratio:1;border:2px solid #8cecff;border-radius:50%;box-shadow:0 0 22px #25bfff,inset 0 0 14px #25bfff;animation:st-wave .95s cubic-bezier(.12,.72,.22,1) forwards}
#seakr-transition .st-wave:nth-child(2){animation-delay:.12s;border-color:#fff;opacity:.85}
#seakr-transition .st-module{position:relative;width:40%;height:40%;z-index:3;filter:drop-shadow(0 0 13px #63e4ff);opacity:1;transform:none!important;animation:none!important}
#seakr-transition .st-glow-ring{position:absolute;width:43%;aspect-ratio:1;border:1px solid rgba(114,223,255,.8);border-radius:50%;box-shadow:0 0 30px #24baff66,inset 0 0 22px #24baff22;animation:st-ring 1s ease-out both}
#seakr-transition .st-label{position:absolute;top:calc(50% + min(25vw,118px));font:600 11px system-ui,sans-serif;letter-spacing:.28em;text-transform:uppercase;color:#c9f3ff;text-shadow:0 0 14px #38bfff}
#seakr-transition.opening .st-wave{animation:st-open .95s cubic-bezier(.12,.72,.22,1) forwards}
#seakr-transition.opening .st-module,
#seakr-transition.opening[data-module="pulse"] .st-module,
#seakr-transition[data-module="pulse"]:not(.opening) .st-module{animation:none!important;transform:none!important;opacity:1!important}
@keyframes st-halo{0%{transform:translate(-50%,-50%) scale(.45);opacity:0}20%{opacity:1}100%{transform:translate(-50%,-50%) scale(1.35);opacity:0}}
@keyframes st-orbit{0%{transform:translate(-50%,-50%) scale(.35) rotate(-35deg);opacity:0}18%{opacity:.9}100%{transform:translate(-50%,-50%) scale(1.4) rotate(115deg);opacity:0}}
@keyframes st-ring{0%{transform:scale(.35);opacity:0}25%{opacity:1}100%{transform:scale(2.15);opacity:0}}
@keyframes st-wave{0%{transform:scale(.25);opacity:0}12%{opacity:1}100%{transform:scale(7.2);opacity:0}}
@keyframes st-open{0%{transform:scale(.18);opacity:1}100%{transform:scale(8.5);opacity:0}}
@keyframes st-arrive{0%{transform:scale(.18) rotate(-42deg);opacity:0}65%{transform:scale(1.17) rotate(6deg);opacity:1}82%{transform:scale(.96) rotate(-2deg)}100%{transform:scale(1) rotate(0);opacity:1}}
@keyframes st-heart{0%,100%{transform:scale(1)}15%{transform:scale(1.18)}30%{transform:scale(.97)}45%{transform:scale(1.1)}65%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){#seakr-transition *,#seakr-transition *:before,#seakr-transition:after{animation-duration:.01ms!important;transition-duration:.01ms!important}}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);
const overlay=document.createElement('div');overlay.id='seakr-transition';overlay.setAttribute('aria-hidden','true');
overlay.innerHTML='<div class="st-core"><span class="st-wave"></span><span class="st-wave"></span><span class="st-glow-ring"></span><svg class="st-module" viewBox="0 0 128 128" aria-hidden="true"><use id="seakr-transition-symbol"></use></svg></div><div class="st-label" id="seakr-transition-label">SEAKR</div>';
document.body.append(overlay);

/* Full-screen radial module switcher */
const moduleOrder=modules.filter(module=>module[4]?.showInSwitcher!==false);
const currentModule=moduleForLocation();
/* SeakR Core: device-local activity center */
const CORE_KEY='seakr-core-activity-v1';
let coreItems=[];
try{coreItems=JSON.parse(localStorage.getItem(CORE_KEY)||'[]');if(!Array.isArray(coreItems))coreItems=[];}catch{coreItems=[]}
const coreSave=()=>{try{localStorage.setItem(CORE_KEY,JSON.stringify(coreItems.slice(0,80)))}catch{}};
const coreNames=new Map(modules.map(m=>[m[0],m[1]]));
function coreActivity(message,kind='info',moduleId=currentModule[0]){
 const clean=String(message||'').trim().slice(0,180);if(!clean)return;
 const now=Date.now(),last=coreItems[0];
 if(last&&last.message===clean&&last.module===moduleId&&now-last.time<3500)return;
 coreItems.unshift({id:now.toString(36)+Math.random().toString(36).slice(2,7),message:clean,kind:String(kind||'info'),module:moduleId,time:now,read:false});
 coreItems=coreItems.slice(0,80);coreSave();renderCoreActivity();
 window.dispatchEvent(new CustomEvent('seakr:activity',{detail:coreItems[0]}));
}
window.SeakRCore=window.SeakRCore||{};
window.SeakRCore.activity=coreActivity;
window.SeakRCore.getActivity=()=>coreItems.map(item=>({...item}));
window.SeakRCore.markAllRead=()=>{
 coreItems=coreItems.map(item=>item.read?item:{...item,read:true});
 coreSave();renderCoreActivity();window.dispatchEvent(new CustomEvent('seakr:activity-read'));
};
window.SeakRCore.clearActivity=()=>{
 coreItems=[];coreSave();renderCoreActivity();
 window.dispatchEvent(new CustomEvent('seakr:activity-cleared'));
};
window.addEventListener('storage',event=>{
 if(event.key!==CORE_KEY)return;
 try{
  const incoming=JSON.parse(event.newValue||'[]');
  if(!Array.isArray(incoming))return;
  coreItems=incoming.filter(item=>item&&typeof item.message==='string'&&Number.isFinite(item.time)).slice(0,80);
  renderCoreActivity();
 }catch{}
});
const activityButton=document.createElement('button');
activityButton.id='seakr-activity-button';activityButton.type='button';activityButton.setAttribute('aria-label','Aktivitásközpont');activityButton.setAttribute('aria-expanded','false');
activityButton.innerHTML='<span aria-hidden="true">◷</span><i></i>';
const activityPanel=document.createElement('aside');
activityPanel.id='seakr-activity-panel';activityPanel.setAttribute('aria-label','Aktivitásközpont');activityPanel.setAttribute('aria-hidden','true');
activityPanel.innerHTML='<header><div><strong>Aktivitás</strong><small>Fontos történések a SeakR-ben</small></div><button type="button" data-core-close aria-label="Bezárás">×</button></header><div class="sc-activity-tools"><button type="button" data-core-read>Összes olvasottnak</button><button type="button" data-core-clear>Törlés</button></div><div class="sc-activity-list" role="list"></div><footer>Az aktivitások jelenleg ezen az eszközön tárolódnak.</footer>';
document.body.append(activityButton,activityPanel);
const activityStyle=document.createElement('style');
activityStyle.textContent=`
#seakr-activity-button{position:fixed;z-index:9998;right:18px;bottom:18px;width:48px;height:48px;border:1px solid #4386b5;border-radius:50%;background:linear-gradient(145deg,#123b60,#07192c);color:#dff7ff;font-size:23px;box-shadow:0 8px 26px #0007,0 0 18px #25bfff22;cursor:pointer}
#seakr-activity-button i{position:absolute;right:5px;top:5px;min-width:9px;height:9px;border-radius:99px;background:#72dfff;box-shadow:0 0 9px #72dfff;display:none}
#seakr-activity-button i.show{display:block}
#seakr-activity-panel{position:fixed;z-index:10002;right:14px;bottom:76px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,650px);display:flex;flex-direction:column;border:1px solid rgba(100,190,240,.3);border-radius:19px;background:rgba(5,17,33,.97);color:#eaf5ff;box-shadow:0 20px 70px #0009;backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);opacity:0;visibility:hidden;transform:translateY(12px) scale(.98);transform-origin:bottom right;transition:opacity .2s,transform .2s,visibility .2s;overflow:hidden}
#seakr-activity-panel.open{opacity:1;visibility:visible;transform:translateY(0) scale(1)}
#seakr-activity-panel header{display:flex;align-items:center;justify-content:space-between;padding:16px;border-bottom:1px solid #23435e}
#seakr-activity-panel header strong{display:block;font-size:16px}
#seakr-activity-panel header small,#seakr-activity-panel footer{display:block;color:#9bb5ce;font-size:11px;margin-top:3px}
#seakr-activity-panel header button{width:32px;height:32px;border:1px solid #31516c;background:#0b2239;color:#dff7ff;font-size:22px;border-radius:9px;cursor:pointer}
#seakr-activity-panel .sc-activity-tools{display:flex;gap:8px;padding:10px 14px;border-bottom:1px solid #1c3852}
#seakr-activity-panel .sc-activity-tools button{border:1px solid #284d6b;border-radius:9px;background:#0a2035;color:#bfeaff;padding:7px 9px;font-size:11px;cursor:pointer}
#seakr-activity-panel .sc-activity-list{overflow:auto;padding:6px 10px;min-height:80px}
#seakr-activity-panel .sc-activity-item{display:grid;grid-template-columns:30px minmax(0,1fr);gap:10px;padding:11px 8px;border-bottom:1px solid #17334d}
#seakr-activity-panel .sc-activity-item.unread{background:linear-gradient(90deg,#10325066,transparent);border-radius:10px}
#seakr-activity-panel .sc-activity-icon{width:29px;height:29px;border-radius:9px;display:grid;place-items:center;background:#10304b;color:#72dfff}
#seakr-activity-panel .sc-activity-item strong{display:block;font-size:12px;font-weight:600;line-height:1.45;overflow-wrap:anywhere}
#seakr-activity-panel .sc-activity-item small{display:block;color:#91aac4;font-size:10px;margin-top:4px}
#seakr-activity-panel .sc-activity-empty{padding:24px 12px;text-align:center;color:#9bb5ce;font-size:12px}
#seakr-activity-panel footer{padding:10px 14px;border-top:1px solid #1c3852;margin:0}
@media(max-width:520px){#seakr-activity-button{right:12px;bottom:12px;width:44px;height:44px}#seakr-activity-panel{right:8px;bottom:64px;max-height:70vh}}
@media(prefers-reduced-motion:reduce){#seakr-activity-panel{transition:none}}
`;
document.head.append(activityStyle);
function renderCoreActivity(){
 const list=activityPanel.querySelector('.sc-activity-list'),unread=coreItems.some(item=>!item.read);
 activityButton.querySelector('i').classList.toggle('show',unread);
 list.replaceChildren();
 if(!coreItems.length){const empty=document.createElement('div');empty.className='sc-activity-empty';empty.textContent='Még nincs aktivitás. A fontos történések itt jelennek meg.';list.append(empty);return}
 coreItems.slice(0,50).forEach(item=>{
  const row=document.createElement('div');row.className='sc-activity-item'+(item.read?'':' unread');row.setAttribute('role','listitem');
  const icon=document.createElement('span');icon.className='sc-activity-icon';icon.textContent=item.kind==='success'?'✓':item.kind==='error'?'!':'✦';
  const content=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('small');
  title.textContent=item.message;meta.textContent=(coreNames.get(item.module)||'SeakR')+' · '+new Date(item.time).toLocaleString('hu-HU',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
  content.append(title,meta);row.append(icon,content);list.append(row);
 });
}
function openCoreActivity(open){activityPanel.classList.toggle('open',open);activityPanel.setAttribute('aria-hidden',String(!open));activityButton.setAttribute('aria-expanded',String(open));if(open){coreItems=coreItems.map(item=>({...item,read:true}));coreSave();renderCoreActivity();activityPanel.querySelector('[data-core-close]').focus()}}
activityButton.addEventListener('click',()=>openCoreActivity(!activityPanel.classList.contains('open')));
activityPanel.querySelector('[data-core-close]').addEventListener('click',()=>{openCoreActivity(false);activityButton.focus()});
activityPanel.querySelector('[data-core-read]').addEventListener('click',()=>{coreItems=coreItems.map(item=>({...item,read:true}));coreSave();renderCoreActivity()});
activityPanel.querySelector('[data-core-clear]').addEventListener('click',()=>{coreItems=[];coreSave();renderCoreActivity()});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activityPanel.classList.contains('open'))openCoreActivity(false)});
renderCoreActivity();
const previousVisit=coreItems[0];
if(!previousVisit||previousVisit.module!==currentModule[0]||Date.now()-previousVisit.time>120000)coreActivity(currentModule[1]+' megnyitva','module',currentModule[0]);

const launcher=document.createElement('button');
launcher.id='seakr-current-module';
launcher.type='button';
launcher.setAttribute('aria-haspopup','dialog');
launcher.setAttribute('aria-expanded','false');
launcher.innerHTML='<span class="sc-current-mark" aria-hidden="true">✦</span><span class="sc-current-name"></span>';
launcher.querySelector('.sc-current-name').textContent=currentModule[1];
launcher.setAttribute('aria-label','Modulváltó – jelenlegi modul: '+currentModule[1]);
launcher.title='Modulváltó · '+currentModule[1];
document.body.append(launcher);
const compass=document.createElement('div');
compass.id='seakr-compass';
compass.setAttribute('role','dialog');
compass.setAttribute('aria-modal','true');
compass.setAttribute('aria-label','SeakR modulválasztó');
compass.setAttribute('aria-hidden','true');
compass.innerHTML='<button class="sc-backdrop" type="button" aria-label="Bezárás"></button><div class="sc-wheel"><div class="sc-orbit"></div><div class="sc-center"><span class="sc-center-kicker">SEAKR MODULOK</span><strong></strong><small>Válassz egy modult</small></div></div>';
const wheel=compass.querySelector('.sc-wheel');
const centerName=compass.querySelector('.sc-center strong');
centerName.textContent=currentModule[1];
function radialIconMarkup(icon){
 if(icon==='dashboard')return '<svg viewBox="0 0 128 128" aria-hidden="true"><path d="M12 59 64 16l52 43" fill="none" stroke="#72dfff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 54v57h78V54L64 22Z" fill="#0b2440" stroke="#d8f7ff" stroke-width="5" stroke-linejoin="round"/><path d="M51 111V76h26v35" fill="none" stroke="#72dfff" stroke-width="8" stroke-linejoin="round"/></svg>';
 if(icon==='mods')return '<svg viewBox="0 0 128 128" aria-hidden="true"><path d="M48 13h32v18a14 14 0 1 1 0 28v18H48V59a14 14 0 1 0 0-28Z" fill="#a8eaff" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M48 77H30a14 14 0 1 0-28 0v18h18a14 14 0 1 1 28 0v18h32V95a14 14 0 1 1 28 0v18h18V81a14 14 0 1 0-28 0H80V77Z" fill="#0b2440" stroke="#72dfff" stroke-width="5" stroke-linejoin="round" transform="translate(0 -8) scale(1)"/></svg>';
 return '<svg viewBox="0 0 128 128" aria-hidden="true"><use href="'+new URL('assets/icons.svg#'+icon,baseUrl).href+'"></use></svg>';
}
moduleOrder.forEach((m,i)=>{
 const a=document.createElement('a');
 a.className='sc-item';
 a.dataset.module=m[0];
 a.href=new URL(m[2],routeBase).href;
 a.innerHTML='<span class="sc-icon">'+radialIconMarkup(m[3])+'</span><span class="sc-name"></span>';
 a.querySelector('.sc-name').textContent=m[1];
 a.style.setProperty('--delay',(i*28)+'ms');
 a.style.setProperty('--angle',(i*360/moduleOrder.length-90)+'deg');
 wheel.append(a);
});
document.body.append(compass);
/* Route wheel selections by their stable module ID, never by the current page URL. */
compass.addEventListener('click',event=>{
 const link=event.target.closest('a.sc-item[data-module]');
 if(!link)return;
 const selected=modules.find(module=>module[0]===link.dataset.module);
 if(!selected)return;
 event.preventDefault();
 event.stopPropagation();
 const destination=new URL(selected[2],baseUrl);
 if(destination.origin!==location.origin)return;
 sessionStorage.setItem('seakr-transition-to',selected[0]);
 play(selected,false);
 window.setTimeout(()=>location.assign(destination.href),900);
});
const compassStyle=document.createElement('style');
compassStyle.textContent=`
#seakr-current-module{position:fixed;z-index:10001;top:calc(9px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:9px;min-height:42px;padding:7px 15px;border:1px solid rgba(104,205,255,.35);border-radius:999px;background:rgba(5,18,36,.88);color:#eaf8ff;box-shadow:0 6px 24px #0005,0 0 18px #25aaff18;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);cursor:pointer;font:600 13px system-ui,sans-serif;white-space:nowrap}
#seakr-current-module .sc-current-mark{color:#72dfff;font-size:17px;text-shadow:0 0 12px #42cfff}
#seakr-current-module .sc-current-chevron{color:#72dfff;font-size:16px;transition:transform .22s}
/* The global button hover polish must not overwrite the launcher's centering transform. */
#seakr-current-module:hover:not(:disabled),#seakr-current-module:active{transform:translateX(-50%)}

#seakr-compass{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .24s ease,visibility .24s;background:radial-gradient(ellipse at center,rgba(8,31,56,.97),rgba(2,8,18,.97) 68%);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);overflow:hidden}
#seakr-compass.open{opacity:1;visibility:visible;pointer-events:auto}
#seakr-compass .sc-backdrop{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:0;background:transparent;cursor:default}
#seakr-compass .sc-wheel{position:relative;width:100%;height:100%;max-width:100vw;max-height:100dvh}
#seakr-compass .sc-orbit{position:absolute;left:50%;top:50%;width:min(82vw,82vh,680px);aspect-ratio:1;transform:translate(-50%,-50%);border:1px solid rgba(94,190,255,.18);border-radius:50%;box-shadow:0 0 55px #168cff12,inset 0 0 55px #168cff0b}
#seakr-compass .sc-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:clamp(130px,24vw,210px);aspect-ratio:1;border:1px solid rgba(102,218,255,.45);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;text-align:center;background:radial-gradient(circle,#123c60,#07172b 72%);box-shadow:0 0 42px #28bfff25,inset 0 0 25px #5adfff12;padding:12px}
#seakr-compass .sc-center-kicker{font-size:9px;letter-spacing:.2em;color:#72dfff}
#seakr-compass .sc-center strong{font-size:clamp(14px,2.4vw,20px);color:#f0faff}
#seakr-compass .sc-center small{font-size:10px;color:#9dbbd7}
#seakr-compass .sc-item{position:absolute;left:50%;top:50%;width:clamp(150px,16vw,180px);min-height:164px;margin-left:var(--x,0px);margin-top:var(--y,0px);translate:-50% -50%;transform:scale(.25) rotate(-22deg);opacity:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px 5px;border:1px solid rgba(94,178,236,.26);border-radius:17px;background:linear-gradient(145deg,rgba(13,42,70,.97),rgba(5,18,34,.97));color:#d9efff;text-decoration:none;text-align:center;box-shadow:0 8px 28px #0005;transition:border-color .18s,background .18s,box-shadow .18s}
#seakr-compass.open .sc-item{animation:sc-orbit-in .48s cubic-bezier(.16,.85,.25,1.15) var(--delay) forwards}
#seakr-compass .sc-item:hover,#seakr-compass .sc-item:focus-visible{border-color:#72dfff;background:linear-gradient(145deg,#164c72,#0a2038);box-shadow:0 0 25px #24baff35;outline:none}
/* Keep the tile and its icon anchored: focus/press must never replace the
   orbit animation's translate transform. Give press feedback without movement. */
#seakr-compass .sc-item{transition:border-color .18s,background .18s,box-shadow .18s}
#seakr-compass .sc-icon{width:64px;height:64px;display:grid;place-items:center;border-radius:12px;background:#0d2b48;box-shadow:inset 0 0 0 1px #54cfff25;transition:filter .12s ease,box-shadow .12s ease}
/* Lock the actual glyph in place: reset both transform and the independent CSS motion properties. */
#seakr-compass .sc-item:active,#seakr-compass .sc-item:focus,#seakr-compass .sc-item:focus-visible{transform:none!important;translate:-50% -50%!important}
#seakr-compass .sc-icon,#seakr-compass .sc-icon svg,#seakr-compass .sc-icon svg *{transform:none!important;translate:0 0!important;rotate:0deg!important;scale:1!important;offset-path:none!important;animation:none!important}

#seakr-compass .sc-item:active .sc-icon{filter:brightness(1.12);box-shadow:inset 0 0 0 1px #72dfff88,0 0 14px #24baff35}
#seakr-compass .sc-icon svg{width:48px;height:48px;filter:drop-shadow(0 0 5px #36bfff66)}
#seakr-compass .sc-name{font:600 11px system-ui,sans-serif;line-height:1.2;overflow-wrap:anywhere}
@keyframes sc-orbit-in{0%{opacity:0;transform:scale(.25) rotate(-22deg)}75%{opacity:1;transform:scale(1.08) rotate(4deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
body{padding-top:0!important}
@media(max-width:600px){#seakr-current-module{top:calc(7px + env(safe-area-inset-top,0px));min-height:39px;font-size:12px}#seakr-compass .sc-orbit{width:min(90vw,68vh,520px)}#seakr-compass .sc-item{width:72px;min-height:72px;padding:6px 3px;gap:4px;border-radius:14px}#seakr-compass .sc-icon{width:38px;height:38px;border-radius:10px}#seakr-compass .sc-icon svg{width:27px;height:27px}#seakr-compass .sc-name{font-size:9px}#seakr-compass .sc-center{width:116px}#seakr-compass .sc-center small{font-size:9px}}
@media(max-width:380px){#seakr-compass .sc-orbit{width:94vw}#seakr-compass .sc-item{width:64px;min-height:66px}#seakr-compass .sc-icon{width:36px;height:36px}#seakr-compass .sc-icon svg{width:25px;height:25px}}
@media(prefers-reduced-motion:reduce){#seakr-compass,#seakr-compass .sc-item{transition:none!important;animation:none!important}#seakr-compass.open .sc-item{opacity:1;transform:scale(1);translate:-50% -50%}}
`;
document.head.append(compassStyle);
const mobileSwitcherStyle=document.createElement('style');
mobileSwitcherStyle.textContent=`
@media (pointer:coarse) and (max-width:760px){
 #seakr-current-module{
  display:grid!important;place-items:center;position:fixed;z-index:10001;
  top:auto;left:auto;right:12px;
  bottom:calc(12px + env(safe-area-inset-bottom,0px) + 54px);
  width:44px;height:44px;min-width:44px;min-height:44px;
  padding:0;border:1px solid rgba(104,205,255,.55);border-radius:50%;
  transform:none!important;background:linear-gradient(145deg,#123b60,#07192c);
  color:#eaf8ff;box-shadow:0 7px 22px #0008,0 0 15px #25bfff25;
  font-size:20px;line-height:1;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)
 }
 #seakr-current-module:hover:not(:disabled),#seakr-current-module:active{transform:none!important}
 #seakr-current-module .sc-current-name{display:none}
 #seakr-current-module .sc-current-mark{font-size:20px;line-height:1}
 #seakr-activity-button{right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));width:44px;height:44px}
 #seakr-activity-panel{right:8px;bottom:calc(64px + env(safe-area-inset-bottom,0px));max-height:70dvh}
 #seakr-compass{display:block;overflow:hidden}
 #seakr-compass .sc-wheel{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:start;
  gap:9px;width:100%;height:100%;max-height:100dvh;overflow-y:auto;overscroll-behavior:contain;
  padding:calc(12px + env(safe-area-inset-top,0px)) 12px calc(22px + env(safe-area-inset-bottom,0px));
  scrollbar-width:thin
 }
 #seakr-compass .sc-orbit{display:none}
 #seakr-compass .sc-center{
  position:sticky;z-index:2;top:0;left:auto;grid-column:1/-1;
  transform:none;width:100%;aspect-ratio:auto;min-height:72px;margin:0 0 3px;
  border-radius:15px;gap:4px;padding:10px;background:rgba(7,23,43,.96);
  box-shadow:0 8px 22px #0006;backdrop-filter:blur(12px)
 }
 #seakr-compass .sc-center-kicker{font-size:8px}
 #seakr-compass .sc-center strong{font-size:15px}
 #seakr-compass .sc-center small{font-size:10px}
 #seakr-compass .sc-item{
  position:relative;left:auto;top:auto;width:auto;min-width:0;min-height:76px;
  margin:0;padding:7px 4px;translate:0 0;transform:none;opacity:1;
  display:flex;gap:5px;border-radius:12px;animation:none!important;
  box-shadow:0 5px 16px #0004
 }
 #seakr-compass.open .sc-item{animation:none!important;opacity:1;transform:none}
 #seakr-compass .sc-icon{width:42px;height:42px;flex:0 0 42px;border-radius:10px}
 #seakr-compass .sc-icon svg{width:32px;height:32px}
 #seakr-compass .sc-name{font-size:10px;line-height:1.15}
 #seakr-compass .sc-item:active,#seakr-compass .sc-item:focus,#seakr-compass .sc-item:focus-visible{transform:none!important;translate:0 0!important}
}
@media (pointer:coarse) and (max-width:380px){
 #seakr-compass .sc-wheel{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding-inline:10px}
 #seakr-compass .sc-item{min-height:72px}
}
`;
document.head.append(mobileSwitcherStyle);
function positionWheel(){
 const radius=Math.max(108,Math.min(window.innerWidth*.39,window.innerHeight*.39,330));
 const items=[...compass.querySelectorAll('.sc-item')];
 items.forEach((item,i)=>{const angle=(i*2*Math.PI/items.length)-Math.PI/2;item.style.setProperty('--x',(Math.cos(angle)*radius)+'px');item.style.setProperty('--y',(Math.sin(angle)*radius)+'px')});
}
positionWheel();window.addEventListener('resize',positionWheel,{passive:true});
function setWheel(open){
 compass.classList.toggle('open',open);
 compass.setAttribute('aria-hidden',String(!open));
 launcher.setAttribute('aria-expanded',String(open));
 document.body.style.overflow=open?'hidden':'';
 if(open){positionWheel();const active=compass.querySelector('.sc-item[aria-current="page"]')||compass.querySelector('.sc-item');setTimeout(()=>active?.focus(),90)}
 else if(!window.matchMedia('(pointer: coarse)').matches)launcher.focus();
}
launcher.addEventListener('click',()=>setWheel(!compass.classList.contains('open')));

// Mobile navigation is always available through the fixed module button; no hidden long-press gesture.
compass.querySelector('.sc-backdrop').addEventListener('click',()=>setWheel(false));
document.addEventListener('keydown',event=>{
 const isOpen=compass.classList.contains('open');
 const target=event.target;
 const editable=target&&(target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
 if(!isOpen&&!editable&&!window.matchMedia('(pointer: coarse)').matches&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.key.toLowerCase()==='m'){
  event.preventDefault();setWheel(true);return;
 }
 if(!isOpen)return;
 if(event.key==='Escape'){event.preventDefault();setWheel(false);return}
 const items=[...compass.querySelectorAll('.sc-item')];
 if(!items.length)return;
 const currentIndex=Math.max(0,items.indexOf(document.activeElement.closest?.('.sc-item')));
 let nextIndex=-1;
 if(event.key==='ArrowRight'||event.key==='ArrowDown')nextIndex=(currentIndex+1)%items.length;
 else if(event.key==='ArrowLeft'||event.key==='ArrowUp')nextIndex=(currentIndex-1+items.length)%items.length;
 else if(event.key==='Home')nextIndex=0;
 else if(event.key==='End')nextIndex=items.length-1;
 if(nextIndex>=0){event.preventDefault();items[nextIndex].focus();return}
 if(event.key==='Tab'){
  const first=items[0],last=items[items.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
 }
});
/* Numeric keypad arrows (NumLock off) switch between SeakR modules. */
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
 const target=event.target;
 if(target&&((target.isContentEditable)||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)||target.closest?.('[role="dialog"],dialog,[aria-modal="true"]')))return;
 const code=event.code;
 const direction=code==='Numpad4'?-1:code==='Numpad6'?1:0;
 if(!direction)return;
 /* Only react to the physical navigation keys when NumLock is off. */
 if(event.getModifierState?.('NumLock'))return;
 const activeIndex=Math.max(0,moduleOrder.findIndex(m=>moduleForLocation()?.[0]===m[0]));
 const next=moduleOrder[(activeIndex+direction+moduleOrder.length)%moduleOrder.length];
 if(!next)return;
 const link=compass.querySelector('[data-module="'+next[0]+'"]');
 if(!link)return;
 event.preventDefault();
 sessionStorage.setItem('seakr-transition-to',next[0]);
 play(next,false);
 setTimeout(()=>{location.href=link.href},900);
},true);
const current=moduleForLocation();
if(current){try{const key='seakr-recent-modules';const recent=JSON.parse(localStorage.getItem(key)||'[]').filter(id=>id!==current[0]);localStorage.setItem(key,JSON.stringify([current[0],...recent].slice(0,5)));}catch{}const active=compass.querySelector('[data-module="'+current[0]+'"]');if(active){active.classList.add('active');active.setAttribute('aria-current','page');}}

const symbol=overlay.querySelector('#seakr-transition-symbol');
function play(m,opening){overlay.dataset.module=m[0];symbol.setAttribute('href',siteBaseHref+'assets/icons.svg#'+m[3]);overlay.querySelector('#seakr-transition-label').textContent=m[1];overlay.classList.toggle('opening',!!opening);overlay.classList.add('active');overlay.setAttribute('aria-hidden','false');}
const pending=sessionStorage.getItem('seakr-transition-to');
if(pending){sessionStorage.removeItem('seakr-transition-to');const m=modules.find(x=>x[0]===pending);if(m){play(m,true);setTimeout(()=>{overlay.classList.remove('active');overlay.setAttribute('aria-hidden','true')},1150)}}
document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest('a[href]');if(!a||a.target&&a.target!=='_self'||a.hasAttribute('download'))return;const url=new URL(a.href,location.href);if(url.origin!==location.origin)return;const m=moduleForUrl(url);if(!m||(url.pathname===location.pathname&&url.hash===location.hash))return;e.preventDefault();sessionStorage.setItem('seakr-transition-to',m[0]);play(m,false);setTimeout(()=>{location.href=url.href},900)});

}
// Load the manifest once on legacy pages; every launcher now consumes the same source.
function loadScript(src){
 return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error('Nem tölthető be: '+src));document.head.append(script)});
}
(async()=>{
 try{
  if(!window.SEAKR_MODULES)await loadScript(new URL('modules/registry.js',baseUrl).href);
  if(!window.SeakRModules)await loadScript(new URL('modules/runtime.js',baseUrl).href);
  boot();
  await loadScript(new URL('assets/module-share.js',baseUrl).href);
  await loadScript(new URL('assets/minigames-global.js',baseUrl).href);
 }catch(error){console.error('[SeakR modules]',error)}
})();
})();
const STORAGE_KEY='seakr.mods.v1';
const MAX_MOD_BYTES=250000;
const MODULE_ROUTES=Object.freeze({food:'../index.html',chess:'../seakk/index.html',chat:'../chat/index.html',social:'../social/index.html',communities:'../communities/index.html',workspace:'../workspace/index.html',recipes:'../recipes/index.html',gaming:'../gaming/index.html',jarvis:'../jarvis/index.html',account:'../connect/index.html',ai:'../ai/index.html',pulse:'../pulse/index.html',modules:'../modules/index.html'});
const ALLOWED_PERMISSIONS=new Set(['notifications','navigation']);
const safeText=(value,max=160)=>String(value??'').trim().slice(0,max);
function parseStore(){try{const value=JSON.parse(localStorage.getItem(STORAGE_KEY)||'[]');return Array.isArray(value)?value:[]}catch{return[]}}
function saveStore(mods){localStorage.setItem(STORAGE_KEY,JSON.stringify(mods))}
function validateManifest(value,manifestUrl){
 if(!value||typeof value!=='object')throw new Error('A manifest nem érvényes JSON objektum.');
 const id=safeText(value.id,64),name=safeText(value.name,64),version=safeText(value.version,32),entry=safeText(value.entry,500),description=safeText(value.description,240),author=safeText(value.author,80);
 if(!/^[a-z0-9][a-z0-9.-]{2,63}$/.test(id))throw new Error('A mod azonosítója csak kisbetűt, számot, pontot és kötőjelet tartalmazhat.');
 if(!name||!version||!entry)throw new Error('A manifestből hiányzik a név, verzió vagy belépési fájl.');
 const base=new URL(manifestUrl);if(base.protocol!=='https:')throw new Error('Modok telepítéséhez HTTPS-cím szükséges.');
 const entryUrl=new URL(entry,base);if(entryUrl.protocol!=='https:'||entryUrl.origin!==base.origin)throw new Error('A belépési fájlnak a manifesttel azonos HTTPS-domainről kell érkeznie.');
 const requested=Array.isArray(value.permissions)?[...new Set(value.permissions.map(x=>safeText(x,40)).filter(x=>ALLOWED_PERMISSIONS.has(x)))]:[];
 return {id,name,version,entryUrl:entryUrl.href,manifestUrl:base.href,description,author,requestedPermissions:requested};
}
export function listInstalledMods(){return parseStore().map(({code,...mod})=>({...mod,installed:true}))}
export async function installMod(manifestUrl,grantPermissions=[]){
 const url=safeText(manifestUrl,1000);let parsed;try{parsed=new URL(url)}catch{throw new Error('Adj meg egy érvényes manifest URL-t.')}
 if(parsed.protocol!=='https:')throw new Error('Csak HTTPS-modforrás telepíthető.');
 const response=await fetch(parsed.href,{headers:{Accept:'application/json'},cache:'no-store'});if(!response.ok)throw new Error('A manifest letöltése sikertelen ('+response.status+').');
 const raw=await response.text();if(raw.length>30000)throw new Error('A manifest túl nagy.');let json;try{json=JSON.parse(raw)}catch{throw new Error('A manifest nem érvényes JSON.')}
 const manifest=validateManifest(json,parsed.href);
 const codeResponse=await fetch(manifest.entryUrl,{cache:'no-store'});if(!codeResponse.ok)throw new Error('A mod belépési fájlja nem tölthető le ('+codeResponse.status+').');
 const code=await codeResponse.text();if(!code.trim()||new Blob([code]).size>MAX_MOD_BYTES)throw new Error('A mod kódja üres vagy meghaladja a 250 KB-os korlátot.');
 const granted=manifest.requestedPermissions.filter(x=>grantPermissions.includes(x));
 const mods=parseStore().filter(x=>x.id!==manifest.id);mods.push({...manifest,code,grantedPermissions:granted,enabled:false,installedAt:new Date().toISOString()});
 if(new Blob([JSON.stringify(mods)]).size>1500000)throw new Error('A helyi modtár megtelt. Távolíts el néhány modot.');
 saveStore(mods);return {...manifest,grantedPermissions:granted,enabled:false};
}
export function setModEnabled(id,enabled){const mods=parseStore();const mod=mods.find(x=>x.id===id);if(!mod)throw new Error('A mod nem található.');mod.enabled=!!enabled;saveStore(mods);return {...mod,code:undefined}}
export function removeMod(id){saveStore(parseStore().filter(x=>x.id!==id))}
export function runMod(id,mount,onEvent=()=>{}){
 const mod=parseStore().find(x=>x.id===id);if(!mod||!mod.enabled)throw new Error('A mod nincs telepítve vagy nincs engedélyezve.');
 if(!mount)throw new Error('Hiányzik a mod felülete.');
 mount.replaceChildren();const frame=document.createElement('iframe');frame.title=mod.name+' mod';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='no-referrer';frame.style.cssText='width:100%;min-height:320px;border:1px solid #24476c;border-radius:10px;background:#061326';
 const nonce=crypto.randomUUID();const source=JSON.stringify(mod.code).replace(/</g,'\\u003c');
 const boot='<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \\'none\\'; script-src \\'unsafe-inline\\' \\'unsafe-eval\\'; style-src \\'unsafe-inline\\'; img-src data: blob:; font-src data:; connect-src \\'none\\'; object-src \\'none\\'; base-uri \\'none\\'; form-action \\'none\\'; frame-src \\'none\\'; worker-src \\'none\\'"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;padding:12px;background:#061326;color:#e8eefc;font:14px system-ui}#root{min-height:280px}</style></head><body><main id="root"></main><script>const nonce='+JSON.stringify(nonce)+';const send=(type,payload={})=>parent.postMessage({__seakrMod:true,nonce,type,payload},"*");const api=Object.freeze({log:(...args)=>send("log",{message:args.map(x=>{try{return typeof x==="string"?x:JSON.stringify(x)}catch{return String(x)}}).join(" ")}),notify:(title,body="")=>send("notify",{title:String(title).slice(0,100),body:String(body).slice(0,240)}),openModule:id=>send("navigate",{id:String(id).slice(0,40)})});try{const start=new Function("api","root",'+source+');const result=start(api,document.getElementById("root"));if(result&&typeof result.then==="function")result.catch(error=>send("error",{message:String(error?.message||error)}));}catch(error){send("error",{message:String(error?.message||error)})}</script></body></html>';
 frame.srcdoc=boot;mount.append(frame);
 const listener=event=>{if(event.source!==frame.contentWindow||!event.data||event.data.__seakrMod!==true||event.data.nonce!==nonce)return;const {type,payload={}}=event.data;
 if(type==='log'||type==='error')onEvent({type,message:safeText(payload.message,1000),mod:mod.name});
 if(type==='notify'){if(!mod.grantedPermissions.includes('notifications'))return;onEvent({type:'notify',title:safeText(payload.title,100),body:safeText(payload.body,240),mod:mod.name})}
 if(type==='navigate'){if(!mod.grantedPermissions.includes('navigation'))return;const target=MODULE_ROUTES[payload.id];if(target)onEvent({type:'navigate',url:target,mod:mod.name})}
 };
 window.addEventListener('message',listener);
 return ()=>{window.removeEventListener('message',listener);frame.remove();mount.replaceChildren()}
}

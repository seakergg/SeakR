const CACHE='seakr-shell-v70';
const ASSETS=[
 './','./index.html','./manifest.webmanifest',
 './seakk/','./seakk/index.html','./seakk/manifest.json',
 './connect/','./connect/index.html','./connect/config.js',
 './chat/','./chat/index.html','./social/','./social/index.html',
 './communities/','./communities/index.html',
 './dashboard/','./dashboard/index.html','./dashboard/dashboard-app.js','./dashboard/dashboard-enhancements.js','./dashboard/dashboard-enhancements.css',
 './modules/','./modules/index.html','./modules/registry.js','./modules/runtime.js',
 './appearance/','./appearance/index.html','./focus/','./focus/index.html',
 './workspace/','./workspace/index.html','./workspace/runtime.js','./workspace/remote-runner.js','./workspace/editor-languages.js','./workspace/github-repos.js','./workspace/scans.js','./workspace/model-editor.js',
 './model3d/','./model3d/index.html',
 './scanner/','./scanner/index.html','./scanner/model-library.js',
 './recipes/','./recipes/index.html','./gaming/','./gaming/index.html',
 './ai/','./ai/index.html','./jarvis/','./jarvis/index.html','./jarvis/scanner.js',
 './pulse/','./pulse/index.html','./mods/','./mods/index.html','./mods/runtime.js','./mods/examples/hello-mod.json','./mods/examples/hello.js',
 './assets/icons.svg','./assets/seakr-home.svg','./assets/seakr-app-icon.png','./assets/seakr-hub.css','./assets/module-transition.js','./assets/seakr-fx.css','./assets/seakr-fx.js','./assets/seakr-ambient.js','./assets/desktop-parity.css','./assets/seakr-design-system.css','./assets/seakr-social-chat.css','./assets/theme-engine.js',
 './seakk/icon-192.png','./seakk/icon-512.png'
];
self.addEventListener('install',e=>e.waitUntil((async()=>{const cache=await caches.open(CACHE);await Promise.allSettled(ASSETS.map(async asset=>{try{const response=await fetch(asset,{cache:'reload'});if(response.ok&&response.type!=='opaque')await cache.put(asset,response)}catch{}}));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(x=>x.startsWith('seakr-shell-')&&x!==CACHE).map(x=>caches.delete(x)));await self.clients.claim()})()));
self.addEventListener('message',e=>{if(e.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('push',e=>{let data={};try{data=e.data?e.data.json():{}}catch(_){data={body:e.data?.text()||''}}const scope=self.registration.scope;const icon=new URL('./seakk/icon-192.png',scope).href;const badge=new URL('./seakk/icon-192.png',scope).href;e.waitUntil(self.registration.showNotification(data.title||'SeakR',{body:data.body||'Új értesítés érkezett.',icon,badge,tag:data.tag||'seakr-notification',renotify:false,timestamp:Date.now(),actions:[{action:'open',title:'Megnyitás'}],data:{url:data.url||'./'}}))});self.addEventListener('notificationclick',e=>{e.notification.close();const scope=new URL(self.registration.scope);let target;try{target=new URL(e.notification.data?.url||'./',scope)}catch(_){target=new URL('./',scope)}if(target.origin!==scope.origin||!target.pathname.startsWith(scope.pathname))target=new URL('./',scope);e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{for(const client of list){if(new URL(client.url).origin===target.origin&&new URL(client.url).pathname.startsWith(scope.pathname)){return client.navigate(target.href).then(()=>client.focus())}}return clients.openWindow(target.href)}))});self.addEventListener('fetch',e=>{
 const request=e.request,u=new URL(request.url);
 if(request.method!=='GET'||u.origin!==location.origin)return;
 if(request.mode==='navigate'){
  e.respondWith(fetch(request).then(async response=>{
   if(response.ok&&response.type!=='opaque'){const cache=await caches.open(CACHE);await cache.put(request,response.clone())}
   return response;
  }).catch(async()=>{
   return await caches.match(request)||await caches.match('./index.html')||Response.error();
  }));
  return;
 }
 const cacheable=['script','style','image','font','worker'].includes(request.destination);
 if(!cacheable)return;
 const cachedPromise=caches.match(request);
 const refresh=(async()=>{try{const response=await fetch(request);if(response.ok&&response.type!=='opaque'){const cache=await caches.open(CACHE);await cache.put(request,response.clone())}return response}catch{return null}})();
 // Register background cache refresh while the FetchEvent is still dispatching.
 e.waitUntil(refresh.then(()=>undefined));
 e.respondWith((async()=>{
  const cached=await cachedPromise;
  if(cached)return cached;
  const fresh=await refresh;return fresh||Response.error();
 })());
});
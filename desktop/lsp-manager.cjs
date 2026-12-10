'use strict';
const path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),fsp=require('node:fs/promises'),{spawn,execFile}=require('node:child_process'),{promisify}=require('node:util');
const {WebSocketServer,WebSocket}=require('ws');
const execFileAsync=promisify(execFile);
const SERVERS={
 javascript:{tool:'npm:typescript-language-server',version:'latest',command:'typescript-language-server',args:['--stdio'],needsNode:true},
 bun:{tool:'npm:typescript-language-server',version:'latest',command:'typescript-language-server',args:['--stdio'],needsNode:true},
 deno:{tool:'deno',version:'latest',command:'deno',args:['lsp']},
 typescript:{tool:'npm:typescript-language-server',version:'latest',command:'typescript-language-server',args:['--stdio'],needsNode:true},
 python:{tool:'npm:pyright',version:'latest',command:'pyright-langserver',args:['--stdio'],needsNode:true},
 c:{tool:'llvm',version:'latest',command:'clangd',args:['--background-index','--log=error']},
 cpp:{tool:'llvm',version:'latest',command:'clangd',args:['--background-index','--log=error']},
 objc:{tool:'llvm',version:'latest',command:'clangd',args:['--background-index','--log=error']},
 go:{tool:'go:golang.org/x/tools/gopls',version:'latest',command:'gopls',args:[],needsGo:true},
 rust:{tool:'rust-analyzer',version:'latest',command:'rust-analyzer',args:[]},
 java:{tool:'jdtls',version:'latest',command:'jdtls',args:[]},
 php:{tool:'npm:intelephense',version:'latest',command:'intelephense',args:['--stdio'],needsNode:true},
 csharp:{tool:'dotnet:csharp-ls',version:'latest',command:'csharp-ls',args:[],needsDotnet:true},
 fsharp:{tool:'dotnet:fsautocomplete',version:'latest',command:'fsautocomplete',args:[],needsDotnet:true},
 html:{tool:'npm:vscode-langservers-extracted',version:'latest',command:'vscode-html-language-server',args:['--stdio'],needsNode:true},
 css:{tool:'npm:vscode-langservers-extracted',version:'latest',command:'vscode-css-language-server',args:['--stdio'],needsNode:true},
 json:{tool:'npm:vscode-langservers-extracted',version:'latest',command:'vscode-json-language-server',args:['--stdio'],needsNode:true},
 yaml:{tool:'npm:yaml-language-server',version:'latest',command:'yaml-language-server',args:['--stdio'],needsNode:true},
 bash:{tool:'npm:bash-language-server',version:'latest',command:'bash-language-server',args:['start'],needsNode:true},
 sql:{tool:'npm:sql-language-server',version:'latest',command:'sql-language-server',args:['up','--method','stdio'],needsNode:true},
 ruby:{tool:'gem:ruby-lsp',version:'latest',command:'ruby-lsp',args:[],needsRuby:true},
 swift:{tool:'swift',version:'latest',command:'sourcekit-lsp',args:[]},
 dart:{tool:'dart',version:'latest',command:'dart',args:['language-server','--protocol=lsp']},
 flutter:{tool:'flutter',version:'latest',command:'dart',args:['language-server','--protocol=lsp']},
 lua:{tool:'github:LuaLS/lua-language-server',version:'latest',command:'lua-language-server',args:[]},
 zig:{tool:'github:zigtools/zls',version:'latest',command:'zls',args:[]}
};
function envFor(userData){const root=path.join(userData,'seakr-toolchains');return{...process.env,MISE_DATA_DIR:path.join(root,'data'),MISE_CACHE_DIR:path.join(root,'cache'),MISE_CONFIG_DIR:path.join(root,'config'),MISE_INSTALLS_DIR:path.join(root,'installs'),MISE_SHIMS_DIR:path.join(root,'shims'),MISE_YES:'1',MISE_AUTO_INSTALL:'0'};}
function frame(json){const body=Buffer.from(JSON.stringify(json));return Buffer.concat([Buffer.from('Content-Length: '+body.length+'\r\n\r\n'),body]);}
class DesktopLspManager{
 constructor(userData){this.userData=userData;this.sessions=new Map();}
 misePath(){const binary=process.platform==='win32'?'mise.exe':'mise';return path.join(this.userData,'seakr-toolchains','bin',binary);}
 async install(language,win){
  const cfg=SERVERS[language];if(!cfg)throw Error('Ehhez a nyelvhez még nincs konfigurált helyi nyelvi kiszolgáló.');
  const mise=this.misePath();if(!require('node:fs').existsSync(mise))throw Error('Előbb telepíts egy helyi nyelvkörnyezetet a Gépi nyelvkörnyezetek panelen.');
  const run=async args=>new Promise((resolve,reject)=>{const p=spawn(mise,args,{env:envFor(this.userData),windowsHide:true,shell:false});p.stdout.on('data',b=>win?.webContents.send('seakr-runtime:event',{type:'status',value:b.toString().slice(-300)}));p.stderr.on('data',b=>win?.webContents.send('seakr-runtime:event',{type:'status',value:b.toString().slice(-300)}));p.on('error',reject);p.on('close',code=>resolve(code));});
  if(cfg.needsNode){const node=await run(['install','node@lts']);if(node!==0)throw Error('A nyelvi kiszolgálóhoz szükséges Node.js telepítése nem sikerült.');}
  if(cfg.needsGo){const go=await run(['install','go@latest']);if(go!==0)throw Error('A Go nyelvi kiszolgálóhoz szükséges Go telepítése nem sikerült.');}
  if(cfg.needsRuby){const ruby=await run(['install','ruby@latest']);if(ruby!==0)throw Error('A Ruby nyelvi kiszolgálóhoz szükséges Ruby telepítése nem sikerült.');}
  if(cfg.needsDotnet){const dotnet=await run(['install','dotnet@latest']);if(dotnet!==0)throw Error('A C# nyelvi kiszolgálóhoz szükséges .NET SDK telepítése nem sikerült.');}
  const spec=cfg.tool+'@'+cfg.version;const code=await run(['install',spec]);if(code!==0)throw Error('A nyelvi kiszolgáló telepítése nem sikerült: '+spec);if(language==='javascript'||language==='typescript'){const ts=await run(['install','npm:typescript@latest']);if(ts!==0)throw Error('A TypeScript nyelvi szolgáltatás telepítése nem sikerült.');}
  return{language,tool:spec};
 }
 async syncWorkspace(projectId,files){
  const project=String(projectId||'scratch');if(!/^[a-z0-9_-]{1,80}$/i.test(project))throw Error('Érvénytelen projektazonosító.');
  if(!Array.isArray(files)||files.length>100||files.reduce((n,f)=>n+String(f.content||'').length,0)>2000000)throw Error('A helyi szerkesztői projekt legfeljebb 100 fájl és 2 MB lehet.');
  const base=path.join(this.userData,'seakr-workspaces'),root=path.join(base,project);
  await fsp.mkdir(base,{recursive:true});const baseStat=await fsp.lstat(base);if(baseStat.isSymbolicLink()||!baseStat.isDirectory())throw Error('A Workspace gyökérmappája nem biztonságos.');await fsp.mkdir(root,{recursive:true});
  const rootStat=await fsp.lstat(root);if(rootStat.isSymbolicLink()||!rootStat.isDirectory())throw Error('A projektmappa nem biztonságos: szimbolikus hivatkozás vagy nem mappa.');
  const safeTarget=async(rel,createDirs=false)=>{
   const parts=rel.split('/');let dir=root;
   for(const part of parts.slice(0,-1)){dir=path.join(dir,part);try{const st=await fsp.lstat(dir);if(st.isSymbolicLink()||!st.isDirectory())throw Error('A projektútvonal nem biztonságos: '+rel);}catch(e){if(e.code!=='ENOENT')throw e;if(!createDirs)throw e;await fsp.mkdir(dir);}}
   const target=path.join(dir,parts[parts.length-1]);try{const st=await fsp.lstat(target);if(st.isSymbolicLink()||!st.isFile())throw Error('A projektfájl nem biztonságos: '+rel);}catch(e){if(e.code!=='ENOENT')throw e;}
   return target;
  };
  const manifestRel='.seakr-workspace-files.json',manifest=await safeTarget(manifestRel),next=new Set();
  for(const file of files){const rel=String(file.path||'').replace(/\\/g,'/');if(!rel||rel.startsWith('/')||rel.split('/').some(x=>!x||x==='.'||x==='..')||! /^[A-Za-z0-9_.\\/-]{1,180}$/.test(rel)||rel===manifestRel)continue;const target=await safeTarget(rel,true);await fsp.writeFile(target,String(file.content||''),'utf8');next.add(rel);}
  let previous=[];try{const parsed=JSON.parse(await fsp.readFile(manifest,'utf8'));if(Array.isArray(parsed))previous=parsed;}catch{}
  for(const rel of previous){if(typeof rel!=='string'||next.has(rel)||rel.startsWith('/')||rel.split('/').some(x=>!x||x==='.'||x==='..')||! /^[A-Za-z0-9_.\\/-]{1,180}$/.test(rel))continue;try{const target=await safeTarget(rel);await fsp.unlink(target);}catch(e){if(e.code!=='ENOENT')throw e;}}
  await fsp.writeFile(manifest,JSON.stringify([...next].sort()),'utf8');
  return{root,fileCount:next.size};
 }
 async start(language,projectId,filePath,win){
  const cfg=SERVERS[language];if(!cfg)throw Error('Ehhez a nyelvhez még nincs helyi IntelliSense-kiszolgáló.');
  const mise=this.misePath();if(!require('node:fs').existsSync(mise))throw Error('A helyi nyelvkezelő még nincs telepítve.');
  const spec=cfg.tool+'@'+cfg.version;
  try{await execFileAsync(mise,['where',spec],{env:envFor(this.userData),timeout:15000});}catch{throw Error('A nyelv IntelliSense-kiszolgálója nincs telepítve. Telepítsd a nyelvi kiegészítőt.');}
  const project=String(projectId||'scratch');if(!/^[a-z0-9_-]{1,80}$/i.test(project))throw Error('Érvénytelen projektazonosító.');
  const relative=String(filePath||'main.txt').replace(/\\/g,'/');if(relative.startsWith('/')||relative.split('/').some(x=>!x||x==='.'||x==='..')||! /^[A-Za-z0-9_.\\/-]{1,180}$/.test(relative))throw Error('Érvénytelen forrásfájl-útvonal.');
  const root=path.join(this.userData,'seakr-workspaces',project);await fsp.mkdir(root,{recursive:true});
  const sessionId=crypto.randomUUID(),token=crypto.randomBytes(24).toString('hex');
  const wss=new WebSocketServer({host:'127.0.0.1',port:0,verifyClient:(info,done)=>{const ok=info.req.url==='/'+token;done(ok,ok?101:403);}});
  await new Promise((resolve,reject)=>{wss.once('listening',resolve);wss.once('error',reject);});
  const address=wss.address(),port=typeof address==='object'&&address?address.port:0;
  const execTools=[...(cfg.needsNode?['node@lts']:[]),...(cfg.needsGo?['go@latest']:[]),...(cfg.needsRuby?['ruby@latest']:[]),...(cfg.needsDotnet?['dotnet@latest']:[]),spec];
  const child=spawn(mise,['exec',...execTools,'--',cfg.command,...cfg.args],{cwd:root,env:envFor(this.userData),windowsHide:true,shell:false,stdio:['pipe','pipe','pipe']});
  const session={id:sessionId,language,child,wss,buffer:Buffer.alloc(0),closed:false};
  this.sessions.set(sessionId,session);
  wss.on('connection',socket=>{
   socket.on('message',data=>{if(child.stdin.destroyed)return;const raw=Buffer.isBuffer(data)?data.toString():String(data);child.stdin.write(frame(JSON.parse(raw)));});
   socket.on('error',()=>{});
  });
  child.stdout.on('data',chunk=>{
   session.buffer=Buffer.concat([session.buffer,chunk]);
   while(true){
    const split=session.buffer.indexOf('\r\n\r\n');if(split<0)break;
    const header=session.buffer.subarray(0,split).toString('ascii'),match=header.match(/Content-Length:\s*(\d+)/i);if(!match){session.buffer=Buffer.alloc(0);break;}
    const length=Number(match[1]),end=split+4+length;if(session.buffer.length<end)break;
    const body=session.buffer.subarray(split+4,end);session.buffer=session.buffer.subarray(end);
    for(const socket of wss.clients)if(socket.readyState===WebSocket.OPEN)socket.send(body.toString('utf8'));
   }
  });
  child.stderr.on('data',b=>{if(win&&!win.isDestroyed())win.webContents.send('seakr-runtime:event',{type:'lsp-log',language,value:b.toString().slice(-2000)});});
  const close=()=>{if(session.closed)return;session.closed=true;this.sessions.delete(sessionId);for(const socket of wss.clients)socket.close();wss.close();};
  child.on('error',e=>{if(win&&!win.isDestroyed())win.webContents.send('seakr-runtime:event',{type:'lsp-error',language,value:e.message});close();});
  child.on('close',close);
  return{sessionId,url:'ws://127.0.0.1:'+port+'/'+token,rootUri:pathToFileURL(root+path.sep).href,documentUri:pathToFileURL(path.join(root,relative)).href};
 }
 stop(sessionId){const s=this.sessions.get(String(sessionId||''));if(!s)return false;s.child.kill();for(const socket of s.wss.clients)socket.close();s.wss.close();this.sessions.delete(s.id);return true;}
 stopAll(){for(const id of this.sessions.keys())this.stop(id);}
}
module.exports={DesktopLspManager,SERVERS};

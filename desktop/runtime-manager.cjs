'use strict';
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {spawn,execFile}=require('node:child_process'),{promisify}=require('node:util'),execFileAsync=promisify(execFile);
const MISE_VERSION='v2026.12.6';
const CATALOG=[
{id:'javascript',label:'JavaScript / Node.js',tool:'node',version:'lts',ext:'js',command:'node',args:f=>[f]},
{id:'bun',label:'Bun (JavaScript / TypeScript)',tool:'bun',version:'latest',ext:'js',command:'bun',args:f=>['run',f]},
{id:'deno',label:'Deno (JavaScript / TypeScript)',tool:'deno',version:'latest',ext:'ts',command:'deno',args:f=>['run',f]},
{id:'typescript',label:'TypeScript',tool:'node',version:'lts',ext:'ts',command:'node',args:f=>['--experimental-strip-types',f]},
{id:'python',label:'Python',tool:'python',version:'latest',ext:'py',command:'python',args:f=>[f]},
{id:'c',label:'C',tool:'clang',version:'latest',ext:'c',command:'clang',compile:true},
{id:'cpp',label:'C++',tool:'clang',version:'latest',ext:'cpp',command:'clang++',compile:true},
{id:'objc',label:'Objective-C',tool:'clang',version:'latest',ext:'m',command:'clang',compile:true,platforms:['darwin']},
{id:'java',label:'Java',tool:'java',version:'latest',ext:'java',command:'java',compile:true},
{id:'kotlin',label:'Kotlin',tool:'kotlin',version:'latest',ext:'kt',command:'kotlinc',compile:true},
{id:'go',label:'Go',tool:'go',version:'latest',ext:'go',command:'go',args:f=>['run',f]},
{id:'rust',label:'Rust',tool:'rust',version:'stable',ext:'rs',command:'rustc',compile:true},
{id:'csharp',label:'C# / .NET',tool:'dotnet',version:'latest',ext:'cs',command:'dotnet',compile:true},
{id:'fsharp',label:'F#',tool:'dotnet',version:'latest',ext:'fs',command:'dotnet',compile:true},
{id:'vbnet',label:'Visual Basic .NET',tool:'dotnet',version:'latest',ext:'vb',command:'dotnet',compile:true},
{id:'php',label:'PHP',tool:'php',version:'latest',ext:'php',command:'php',args:f=>[f]},
{id:'ruby',label:'Ruby',tool:'ruby',version:'latest',ext:'rb',command:'ruby',args:f=>[f]},
{id:'swift',label:'Swift',tool:'swift',version:'latest',ext:'swift',command:'swift',args:f=>[f],platforms:['darwin','linux']},
{id:'dart',label:'Dart',tool:'dart',version:'latest',ext:'dart',command:'dart',args:f=>['run',f]},
{id:'flutter',label:'Flutter',tool:'flutter',version:'latest',ext:'dart',command:'flutter',compile:true},
{id:'cmake',label:'CMake build',tool:'cmake',version:'latest',ext:'txt',command:'cmake',compile:true},
{id:'lua',label:'Lua',tool:'lua',version:'latest',ext:'lua',command:'lua',args:f=>[f]},
{id:'perl',label:'Perl',tool:'perl',version:'latest',ext:'pl',command:'perl',args:f=>[f]},
{id:'r',label:'R',tool:'r',version:'latest',ext:'r',command:'Rscript',args:f=>[f]},
{id:'haskell',label:'Haskell',tool:'ghc',version:'latest',ext:'hs',command:'runghc',args:f=>[f]},
{id:'elixir',label:'Elixir',tool:'elixir',version:'latest',ext:'ex',command:'elixir',args:f=>[f]},
{id:'erlang',label:'Erlang',tool:'erlang',version:'latest',ext:'erl',command:'escript',args:f=>[f]},
{id:'scala',label:'Scala',tool:'scala',version:'latest',ext:'scala',command:'scala',args:f=>[f]},
{id:'julia',label:'Julia',tool:'julia',version:'latest',ext:'jl',command:'julia',args:f=>[f]},
{id:'zig',label:'Zig',tool:'zig',version:'latest',ext:'zig',command:'zig',args:f=>['run',f]},
{id:'powershell',label:'PowerShell',tool:'powershell',version:'latest',ext:'ps1',command:'pwsh',args:f=>['-NoProfile','-File',f]},
{id:'bash',label:'Bash',tool:'bash',version:'latest',ext:'sh',command:'bash',args:f=>[f],platforms:['darwin','linux']}
,
{id:'groovy',label:'Groovy',tool:'groovy',version:'latest',ext:'groovy',command:'groovy',args:f=>[f]},
{id:'clojure',label:'Clojure',tool:'clojure',version:'latest',ext:'clj',command:'clojure',args:f=>[f]},
{id:'ocaml',label:'OCaml',tool:'ocaml',version:'latest',ext:'ml',command:'ocaml',args:f=>[f]},
{id:'nim',label:'Nim',tool:'nim',version:'latest',ext:'nim',command:'nim',args:f=>['r',f]},
{id:'crystal',label:'Crystal',tool:'crystal',version:'latest',ext:'cr',command:'crystal',args:f=>['run',f]},
{id:'haxe',label:'Haxe',tool:'haxe',version:'latest',ext:'hx',command:'haxe',args:f=>['--interp',f]},
{id:'racket',label:'Racket',tool:'racket',version:'latest',ext:'rkt',command:'racket',args:f=>[f]},
{id:'tcl',label:'Tcl',tool:'tcl',version:'latest',ext:'tcl',command:'tclsh',args:f=>[f]},
{id:'awk',label:'AWK',tool:'gawk',version:'latest',ext:'awk',command:'gawk',args:f=>['-f',f]},
{id:'prolog',label:'Prolog (SWI-Prolog)',tool:'swi-prolog',version:'latest',ext:'pro',command:'swipl',args:f=>['-q','-s',f,'-g','main','-t','halt']},
{id:'lisp',label:'Common Lisp (SBCL)',tool:'sbcl',version:'latest',ext:'lisp',command:'sbcl',args:f=>['--script',f]},
{id:'forth',label:'Forth (Gforth)',tool:'gforth',version:'latest',ext:'forth',command:'gforth',args:f=>[f]},
{id:'pascal',label:'Pascal (Free Pascal)',tool:'fpc',version:'latest',ext:'pas',command:'fpc',args:f=>[f]},
{id:'cobol',label:'COBOL (GnuCOBOL)',tool:'gnucobol',version:'latest',ext:'cob',command:'cobc',args:f=>['-x',f,'-o','seakr-cobol']},
{id:'wasm',label:'WebAssembly (Wasmtime)',tool:'wasmtime',version:'latest',ext:'wasm',command:'wasmtime',args:f=>['run',f]},
{id:'fish',label:'Fish shell',tool:'fish',version:'latest',ext:'fish',command:'fish',args:f=>[f],platforms:['darwin','linux']},
{id:'zsh',label:'Zsh',tool:'zsh',version:'latest',ext:'zsh',command:'zsh',args:f=>[f],platforms:['darwin','linux']},
{id:'nushell',label:'Nushell',tool:'nu',version:'latest',ext:'nu',command:'nu',args:f=>['-n',f]},
];
const safeId=v=>{const s=String(v||'');if(!/^[a-z0-9_-]{1,80}$/i.test(s))throw Error('Érvénytelen projektazonosító.');return s;};
const emit=(win,payload)=>{if(win&&!win.isDestroyed())win.webContents.send('seakr-runtime:event',payload);};
function assetInfo(){
 const archMap={x64:'x64',arm64:'arm64',arm:'armv7'};
 const arch=archMap[process.arch];
 if(!arch)throw Error('A SeakR nyelvkezelő ehhez a processzor-architektúrához nem kínál ellenőrzött csomagot: '+process.arch);
 if(process.platform==='win32'){
  if(arch==='armv7')throw Error('Windows ARM32 nem támogatott; Windows x64 vagy ARM64 szükséges.');
  return{name:'mise-v2026.12.6-windows-'+arch+'.zip',archive:'zip',binary:'mise.exe'};
 }
 if(process.platform==='darwin'){
  if(arch==='armv7')throw Error('macOS ARM32 nem támogatott.');
  return{name:'mise-v2026.12.6-macos-'+arch+'.tar.gz',archive:'tar.gz',binary:'mise'};
 }
 if(process.platform==='linux'){
  const glibc=process.report?.getReport?.().header?.glibcVersionRuntime;
  const musl=!glibc,flavor=musl?'-musl':'';
  return{name:'mise-v2026.12.6-linux-'+arch+flavor+'.tar.gz',archive:'tar.gz',binary:'mise'};
 }
 throw Error('Ezen az operációs rendszeren a helyi nyelvkezelő nem támogatott.');
}
async function ensureMise(userData,win){
 const a=assetInfo(),root=path.join(userData,'seakr-toolchains'),bin=path.join(root,'bin'),exe=path.join(bin,a.binary);
 if(fs.existsSync(exe))return exe;
 await fsp.mkdir(bin,{recursive:true});
 const tmp=await fsp.mkdtemp(path.join(os.tmpdir(),'seakr-mise-'));
 try{
  const base='https://github.com/jdx/mise/releases/download/'+MISE_VERSION+'/';
  emit(win,{type:'status',value:'A SeakR nyelvkezelő letöltése…'});
  const sumsRes=await fetch(base+'SHASUMS256.txt',{signal:AbortSignal.timeout(30000)});
  if(!sumsRes.ok)throw Error('Az ellenőrzőösszeg-lista nem érhető el.');
  const sums=await sumsRes.text(),line=sums.split(/\r?\n/).find(x=>x.trim().endsWith('  '+a.name)||x.trim().endsWith(' *'+a.name));
  if(!line)throw Error('Nem található ellenőrzőösszeg ehhez a géphez.');
  const url=base+a.name,res=await fetch(url,{redirect:'follow',signal:AbortSignal.timeout(180000)});
  if(!res.ok)throw Error('A nyelvkezelő letöltése sikertelen: HTTP '+res.status);
  const bytes=Buffer.from(await res.arrayBuffer());
  if(!bytes.length||bytes.length>180*1024*1024)throw Error('Érvénytelen csomagméret.');
  const expected=line.trim().split(/\s+/)[0].toLowerCase(),actual=crypto.createHash('sha256').update(bytes).digest('hex');
  if(actual!==expected)throw Error('Az ellenőrzőösszeg nem egyezik; telepítés megszakítva.');
  const archive=path.join(tmp,a.name);await fsp.writeFile(archive,bytes,{mode:0o600});
  emit(win,{type:'status',value:'A hitelesített nyelvkezelő kicsomagolása…'});
  if(process.platform==='win32')await execFileAsync('powershell.exe',['-NoProfile','-NonInteractive','-Command',"Expand-Archive -LiteralPath '"+archive.replace(/'/g,"''")+"' -DestinationPath '"+tmp.replace(/'/g,"''")+"' -Force"],{windowsHide:true,timeout:120000});
  else await execFileAsync('/usr/bin/tar',['-xzf',archive,'-C',tmp],{timeout:120000});
  let found=null;
  const walk=async dir=>{for(const e of await fsp.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isFile()&&e.name===a.binary)return p;if(e.isDirectory()){const r=await walk(p);if(r)return r;}}return null;};
  found=await walk(tmp);if(!found)throw Error('A nyelvkezelő futtatható fájlja hiányzik.');
  await fsp.copyFile(found,exe);if(process.platform!=='win32')await fsp.chmod(exe,0o700);
  emit(win,{type:'status',value:'A SeakR nyelvkezelő telepítve.'});return exe;
 }finally{await fsp.rm(tmp,{recursive:true,force:true});}
}
function envFor(userData){const root=path.join(userData,'seakr-toolchains');return{...process.env,MISE_DATA_DIR:path.join(root,'data'),MISE_CACHE_DIR:path.join(root,'cache'),MISE_CONFIG_DIR:path.join(root,'config'),MISE_INSTALLS_DIR:path.join(root,'installs'),MISE_SHIMS_DIR:path.join(root,'shims'),MISE_YES:'1',MISE_AUTO_INSTALL:'0'};}
async function safeProjectFile(root,relative){
 const parts=String(relative).split('/');let dir=root;
 for(const part of parts.slice(0,-1)){
  dir=path.join(dir,part);
  try{const st=await fsp.lstat(dir);if(st.isSymbolicLink()||!st.isDirectory())throw Error('A projektútvonal nem biztonságos: '+relative);}
  catch(error){if(error.code!=='ENOENT')throw error;await fsp.mkdir(dir);}
 }
 const target=path.join(dir,parts[parts.length-1]);
 try{const st=await fsp.lstat(target);if(st.isSymbolicLink()||!st.isFile())throw Error('A projektfájl nem biztonságos: '+relative);}
 catch(error){if(error.code!=='ENOENT')throw error;}
 return target;
}
function runChild(command,args,options,win,runId){return new Promise((resolve,reject)=>{const child=spawn(command,args,{...options,windowsHide:true,shell:false});child.stdout.on('data',b=>emit(win,{type:'output',stream:'stdout',value:b.toString(),runId}));child.stderr.on('data',b=>emit(win,{type:'output',stream:'stderr',value:b.toString(),runId}));child.on('error',reject);child.on('close',(code,signal)=>resolve({code,signal}));});}
class DesktopRuntimeManager{
 constructor(userData){this.userData=userData;this.processes=new Map();}
 catalog(){return CATALOG.filter(x=>!x.platforms||x.platforms.includes(process.platform)).map(x=>({id:x.id,label:x.label,tool:x.tool,version:x.version,extension:x.ext,platforms:x.platforms||['win32','darwin','linux']}));}
 async install(id,version,win){const item=CATALOG.find(x=>x.id===id);if(!item||item.platforms&&!item.platforms.includes(process.platform))throw Error('Ez a nyelv ezen a rendszeren nem támogatott.');const exe=await ensureMise(this.userData,win),v=String(version||item.version).trim();if(!/^[A-Za-z0-9._+-]{1,40}$/.test(v))throw Error('Érvénytelen verzió.');const deps=id==='kotlin'?['java@latest']:id==='elixir'?['erlang@latest']:id==='flutter'?['cmake@latest','ninja@latest']:[];for(const dep of deps){emit(win,{type:'status',value:'Szükséges függőség telepítése: '+dep});const d=await runChild(exe,['install',dep],{env:envFor(this.userData)},win,'install:'+id);if(d.code!==0)throw Error('A szükséges függőség telepítése nem sikerült: '+dep);}emit(win,{type:'status',value:item.label+' letöltése és telepítése…'});const r=await runChild(exe,['install',item.tool+'@'+v],{env:envFor(this.userData)},win,'install:'+id);if(r.code!==0)throw Error(item.label+' telepítése nem sikerült (kód: '+r.code+').');emit(win,{type:'installed',language:id,value:item.label+' telepítve.'});return{id,label:item.label,version:v};}
 async status(win){const a=assetInfo(),exe=path.join(this.userData,'seakr-toolchains','bin',a.binary);if(!fs.existsSync(exe))return{managerInstalled:false,installed:[]};const r=await execFileAsync(exe,['ls','--json'],{env:envFor(this.userData),timeout:30000,maxBuffer:8*1024*1024});let installed=[];try{const p=JSON.parse(r.stdout);installed=Array.isArray(p)?p.map(x=>({name:x.tool||x.name,version:x.version})):Object.entries(p).map(([name,value])=>({name,version:String(value)}));}catch{}const v=await execFileAsync(exe,['--version'],{env:envFor(this.userData),timeout:15000});return{managerInstalled:true,installed,manager:'mise',version:v.stdout.trim()};}
 async run(payload,win){
  const {language,code,filePath,projectId,files=[],stdin=''}=payload||{},item=CATALOG.find(x=>x.id===language);
  if(!item||item.platforms&&!item.platforms.includes(process.platform))throw Error('Ehhez a nyelvhez nincs helyi futtató ezen a rendszeren.');
  if(typeof code!=='string'||!code.trim()||code.length>250000)throw Error('A forráskód üres vagy túl nagy (maximum 250 000 karakter).');
  if(!Array.isArray(files)||files.length>80||files.reduce((n,f)=>n+String(f.content||'').length,0)>2000000)throw Error('A projekt legfeljebb 80 fájlt és 2 MB forrást tartalmazhat.');
  const rel=String(filePath||('main.'+item.ext)).replace(/\\/g,'/');
  if(rel.startsWith('/')||rel.split('/').some(p=>!p||p==='.'||p==='..')||! /^[A-Za-z0-9_.\/-]{1,180}$/.test(rel))throw Error('Érvénytelen forrásfájl-útvonal.');
  const workspaceRoot=path.join(this.userData,'seakr-workspaces');await fsp.mkdir(workspaceRoot,{recursive:true});const workspaceStat=await fsp.lstat(workspaceRoot);if(workspaceStat.isSymbolicLink()||!workspaceStat.isDirectory())throw Error('A Workspace gyökérmappája nem biztonságos.');
  const project=path.join(workspaceRoot,safeId(projectId||'scratch'));await fsp.mkdir(project,{recursive:true});
  const projectStat=await fsp.lstat(project);if(projectStat.isSymbolicLink()||!projectStat.isDirectory())throw Error('A projektmappa nem biztonságos.');
  const projectFiles=new Set();
  for(const f of files){const p=String(f.path||'').replace(/\\/g,'/');if(!p||p.startsWith('/')||p.split('/').some(x=>!x||x==='.'||x==='..')||! /^[A-Za-z0-9_.\/-]{1,180}$/.test(p))continue;const dest=await safeProjectFile(project,p);await fsp.writeFile(dest,String(f.content||''),'utf8');projectFiles.add(p);}
  projectFiles.add(rel);
  const source=await safeProjectFile(project,rel);await fsp.writeFile(source,code,'utf8');
  const runId=crypto.randomUUID();emit(win,{type:'started',runId,language,phase:'preparing'});const managerAsset=assetInfo(),managerExe=path.join(this.userData,'seakr-toolchains','bin',managerAsset.binary);if(!fs.existsSync(managerExe))throw Error('A SeakR nyelvkezelő még nincs telepítve. Nyisd le a Gépi nyelvkörnyezetek panelt, és telepítsd a kiválasztott nyelvet.');const exe=managerExe,toolSpec=item.tool+'@'+(payload.version||item.version),base=['exec',toolSpec,'--'];try{await execFileAsync(exe,['where',toolSpec],{env:envFor(this.userData),timeout:15000});}catch{throw Error('A '+item.label+' nincs telepítve. Telepítsd a Gépi nyelvkörnyezetek panelen.');}let command=item.command,args=[];
  if(payload.action==='doctor'&&language==='flutter'){
   const result=await runChild(exe,[...base,'flutter','doctor','-v'],{cwd:project,env:envFor(this.userData)},win,runId);
   return{runId,completed:true,code:result.code,doctor:true};
  }else if(payload.action==='format'&&(language==='dart'||language==='flutter')){
   const result=await execFileAsync(exe,[...base,'dart','format','--output=show',source],{cwd:project,env:envFor(this.userData),timeout:60000,maxBuffer:2*1024*1024});
   return{runId,completed:true,formatted:String(result.stdout||'')};
  }else if(language==='cmake'){
   const cmakeFile=path.join(project,'CMakeLists.txt');
   if(!fs.existsSync(cmakeFile))throw Error('A CMake buildhez a projekt gyökerében CMakeLists.txt fájl szükséges.');
   const buildDir=path.join(project,'build');
   const configured=await runChild(exe,[...base,'cmake','-S',project,'-B',buildDir,'-DCMAKE_BUILD_TYPE=Release'],{cwd:project,env:envFor(this.userData)},win,runId);
   if(configured.code!==0)throw Error('A CMake konfigurálása sikertelen. Ellenőrizd a CMakeLists.txt fájlt és a natív fordító meglétét.');
   const built=await runChild(exe,[...base,'cmake','--build',buildDir,'--config','Release','--parallel'],{cwd:project,env:envFor(this.userData)},win,runId);
   if(built.code!==0)throw Error('A CMake build sikertelen. Nézd meg a konzol kimenetét.');
   return{runId,completed:true,code:0};
  }else if(language==='flutter'){
   const pubspec=path.join(project,'pubspec.yaml');
   if(!fs.existsSync(pubspec)){
    await fsp.writeFile(pubspec,"name: seakr_workspace_app\ndescription: SeakR Workspace Flutter project\npublish_to: none\nversion: 1.0.0+1\nenvironment:\n  sdk: '>=3.4.0 <4.0.0'\ndependencies:\n  flutter:\n    sdk: flutter\ndev_dependencies:\n  flutter_test:\n    sdk: flutter\n  flutter_lints: ^5.0.0\nflutter:\n  uses-material-design: true\n",'utf8');
   }
   const platform=process.platform==='win32'?'windows':process.platform==='darwin'?'macos':process.platform==='linux'?'linux':'';
   const requestedTarget=payload.action==='build'?String(payload.target||'desktop'):'desktop';
   const target=requestedTarget==='desktop'?platform:requestedTarget;
   const allowed=['android','web','windows','macos','linux','ios'];
   if(!target||!allowed.includes(target))throw Error('A Flutter célplatform nem támogatott ezen a rendszeren.');
   if(['windows','macos','linux'].includes(target)&&target!==platform)throw Error('Desktop buildhez a célplatformnak egyeznie kell az aktuális operációs rendszerrel ('+platform+').');
   if((target==='macos'||target==='ios')&&platform!=='darwin')throw Error('Az iOS és macOS buildeléshez macOS és Xcode szükséges.');
   if(target==='windows'&&platform!=='win32')throw Error('Windows buildeléshez Windows és Visual Studio C++ build eszközök szükségesek.');
   if(target==='linux'&&platform!=='linux')throw Error('Linux buildeléshez Linux és a Flutter által igényelt natív fejlesztői csomagok szükségesek.');
   const platformDir=path.join(project,target);
   if(!fs.existsSync(platformDir)){
    emit(win,{type:'status',value:'Flutter '+target+' projektfájlok előkészítése…'});
    const created=await runChild(exe,[...base,'flutter','create','--project-name=seakr_workspace_app','--platforms='+target,'--no-pub','.'],{cwd:project,env:envFor(this.userData)},win,runId);
    if(created.code!==0)throw Error('A Flutter '+target+' projektfájlok létrehozása nem sikerült.');
   }
   emit(win,{type:'status',value:'Flutter csomagfüggőségek feloldása…'});
   const pub=await runChild(exe,[...base,'flutter','pub','get'],{cwd:project,env:envFor(this.userData)},win,runId);
   if(pub.code!==0)throw Error('A Flutter pub get sikertelen. Ellenőrizd a pubspec.yaml fájlt és a hálózati kapcsolatot.');
   if(payload.action==='build'){
    const buildCommand=target==='android'?'apk':target;const built=await runChild(exe,[...base,'flutter','build',buildCommand,'--release','--no-pub'],{cwd:project,env:envFor(this.userData)},win,runId);
    if(built.code!==0)throw Error('A Flutter '+target+' build sikertelen. Ellenőrizd a Flutter SDK-t és a platform SDK-kat.');
    emit(win,{type:'finished',runId,code:0});return{runId};
   }
   if(!['windows','macos','linux'].includes(target))throw Error('A Futtatás jelenleg a gép asztali platformján indítható. Más platformra a Build gombbal készíthetsz csomagot.');
   command='flutter';args=['run','-d',target,'--no-pub'];
  }else if(language==='c'||language==='cpp'||language==='objc'){
   const output=path.join(project,process.platform==='win32'?'seakr-program.exe':'seakr-program');
   const sourceExt=language==='c'?/\.c$/i:language==='objc'?/\.m$/i:/\.(?:cc|cpp|cxx|c\+\+)$/i;
   const sourceFiles=[...projectFiles].filter(p=>sourceExt.test(p)).map(p=>path.join(project,p));
   if(!sourceFiles.includes(source))sourceFiles.push(source);
   const compileArgs=language==='objc'?['-x','objective-c',...sourceFiles,'-o',output]:[...sourceFiles,'-o',output];const r=await runChild(exe,[...base,command,...compileArgs],{cwd:project,env:envFor(this.userData)},win,runId);if(r.code!==0)throw Error('A fordítás sikertelen. Nézd meg a konzol hibáit.');command=output;
  }else if(language==='rust'){
   if(fs.existsSync(path.join(project,'Cargo.toml'))){command='cargo';args=['run'];}
   else{const output=path.join(project,process.platform==='win32'?'seakr-program.exe':'seakr-program');const r=await runChild(exe,[...base,'rustc',source,'-o',output],{cwd:project,env:envFor(this.userData)},win,runId);if(r.code!==0)throw Error('A Rust-fordítás sikertelen.');command=output;}
  }else if(language==='java'){
   const javaFiles=[...projectFiles].filter(p=>/\.java$/i.test(p)).map(p=>path.join(project,p));
   if(!javaFiles.includes(source))javaFiles.push(source);
   const r=await runChild(exe,[...base,'javac','-encoding','UTF-8',...javaFiles],{cwd:project,env:envFor(this.userData)},win,runId);if(r.code!==0)throw Error('A Java-fordítás sikertelen.');command='java';
   const packageName=(await fsp.readFile(source,'utf8')).match(/^\s*package\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*;/m)?.[1];
   args=['-cp',project,(packageName?packageName+'.':'')+path.basename(source,path.extname(source))];
  }else if(language==='kotlin'){
   const ktFiles=[...projectFiles].filter(p=>/\.kt$/i.test(p)).map(p=>path.join(project,p));
   if(!ktFiles.includes(source))ktFiles.push(source);
   const jar=path.join(project,'seakr-program.jar'),r=await runChild(exe,[...base,'kotlinc',...ktFiles,'-include-runtime','-d',jar],{cwd:project,env:envFor(this.userData)},win,runId);if(r.code!==0)throw Error('A Kotlin-fordítás sikertelen.');command='java';args=['-jar',jar];
  }else if(language==='csharp'||language==='fsharp'||language==='vbnet'){
   const projectName=language==='csharp'?'SeakR.Local.csproj':language==='fsharp'?'SeakR.Local.fsproj':'SeakR.Local.vbproj';
   const proj=path.join(project,projectName);
   let projectXml='<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings><Nullable>enable</Nullable></PropertyGroup>';
   if(language==='fsharp'){const fsFiles=[...projectFiles].filter(p=>/\.fs$/i.test(p));if(!fsFiles.includes(rel))fsFiles.push(rel);projectXml+='<ItemGroup>'+fsFiles.map(p=>'<Compile Include="'+p+'" />').join('')+'</ItemGroup>';}
   projectXml+='</Project>';await fsp.writeFile(proj,projectXml,'utf8');command='dotnet';args=['run','--project',proj,'--verbosity','quiet'];
  }else if(language==='pascal'||language==='cobol'){
   const output=path.join(project,process.platform==='win32'?'seakr-program.exe':'seakr-program');
   const compilerArgs=language==='pascal'?['-o'+output,source]:['-x','-o',output,source];
   const compiler=language==='pascal'?'fpc':'cobc';
   const built=await runChild(exe,[...base,compiler,...compilerArgs],{cwd:project,env:envFor(this.userData)},win,runId);
   if(built.code!==0)throw Error(item.label+' fordítása sikertelen.');
   command=output;args=[];
  }else if(language==='go'){
   const hasModule=fs.existsSync(path.join(project,'go.mod'));command='go';const goFiles=[...projectFiles].filter(p=>/\.go$/i.test(p));if(!goFiles.includes(rel)&&/\.go$/i.test(rel))goFiles.push(rel);args=hasModule?['run','.']:['run',...goFiles];
  }else args=item.args?item.args(source):[source];
  const child=spawn(exe,[...base,command,...args],{cwd:project,env:envFor(this.userData),windowsHide:true,shell:false});this.processes.set(runId,child);
  child.stdout.on('data',b=>emit(win,{type:'output',stream:'stdout',value:b.toString(),runId}));child.stderr.on('data',b=>emit(win,{type:'output',stream:'stderr',value:b.toString(),runId}));
  if(stdin)child.stdin.write(String(stdin).slice(0,20000));child.stdin.end();emit(win,{type:'started',runId,language,phase:'running'});
  child.on('error',e=>emit(win,{type:'error',runId,value:e.message}));child.on('close',(code,signal)=>{this.processes.delete(runId);emit(win,{type:'finished',runId,code,signal});});return{runId};
 }
 stop(runId){const c=this.processes.get(String(runId||''));if(!c)return false;c.kill();this.processes.delete(String(runId));return true;}
}
module.exports={DesktopRuntimeManager,CATALOG};

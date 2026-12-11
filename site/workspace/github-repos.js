import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
(() => {
  'use strict';
  const cfg=window.SEAK_AUTH_CONFIG||{};
  if(!cfg.supabaseUrl||!cfg.supabaseAnonKey)return;
  const db=createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
  const $=id=>document.getElementById(id);
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const section=el('section','card github-storage');
  section.id='githubRepositoryStorage';
  section.innerHTML='<div class="row"><div><h2>GitHub · Repository tárhely</h2><p class="muted">Programozó-projektek, Workspace-fájlok és biztonsági mentések közvetlenül a saját GitHub-repositoryjaidban.</p></div><span class="tag" id="ghStatus">Nincs csatlakoztatva</span></div><div class="editor-actions"><button type="button" id="ghConnect">GitHub összekapcsolása</button><button type="button" class="secondary" id="ghRefresh" disabled>Repositoryk frissítése</button><button type="button" class="secondary" id="ghCreateRepo" disabled>＋ Új publikus repository</button></div><p class="small" id="ghMessage" role="status">A GitHub OAuth-kapcsolat a SeakR-fiókodhoz kötődik. A modul nem ment külön GitHub-tokenfájlt; a bejelentkezési munkamenetet a Supabase Auth kezeli.</p><details class="github-oauth-guide"><summary>Egyszeri GitHub OAuth-beállítás</summary><ol><li>GitHubon hozz létre egy OAuth Appot. Homepage URL: <code>https://seakergg.github.io/SeakR/</code></li><li>Authorization callback URL: <code id="ghOAuthCallback">https://byjgizbdkatasysihsgv.supabase.co/auth/v1/callback</code> <button type="button" class="secondary" id="ghCopyCallback">Callback másolása</button></li><li>Supabase Dashboard → Authentication → Sign In / Providers → GitHub: engedélyezd, majd add meg a GitHub Client ID és Client Secret értékét.</li><li>Supabase → Authentication → URL Configuration → Redirect URLs: add hozzá <code>https://seakergg.github.io/SeakR/workspace/</code> és <code>https://seakergg.github.io/SeakR/workspace/index.html</code> címeket.</li><li>Ha a SeakR-fiókhoz már be vagy jelentkezve, a GitHub-azonosság összekapcsolásához a Supabase Identity Linking kézi összekapcsolási lehetőségének is engedélyezve kell lennie.</li></ol><p class="small">A Client Secretet kizárólag a Supabase Dashboardon add meg, ne a SeakR felületén és ne küldd el üzenetben.</p></details><label class="github-private-scope"><input id="ghPrivateRepos" type="checkbox"> Privát repositoryk engedélyezése is (szélesebb GitHub-hozzáférés)</label><div class="github-repo-controls"><label>Repository<select id="ghRepo" disabled><option value="">Előbb csatlakozz a GitHubhoz</option></select></label><label>Ág<select id="ghBranch" disabled><option value="">—</option></select></label><label class="github-path-field">Fájl útvonala<input id="ghPath" maxlength="240" placeholder="pl. dokumentumok/jegyzet.md"></label><div class="editor-actions"><button type="button" class="secondary" id="ghUpload" disabled>＋ Fájl feltöltése</button><button type="button" class="secondary" id="ghBrowse" disabled>Repository fájljai</button><input id="ghPicker" type="file" hidden></div></div><div class="github-backup-actions"><button type="button" id="ghSyncProject" disabled>Programozó projekt szinkronizálása</button><button type="button" id="ghBackupProject" disabled>Programozó projekt biztonsági mentése</button><button type="button" id="ghBackupWorkspace" class="secondary" disabled>Workspace biztonsági mentése</button><label>Mentés visszaállítása<select id="ghBackupSelect" disabled><option value="">Válassz mentést…</option></select></label><button type="button" id="ghRestore" class="secondary" disabled>Visszaállítás</button></div><div class="github-file-list" id="ghFiles" aria-live="polite"></div><p class="small">A Programozó mentése a projekt fájljait külön-külön és egy manifestet ír a repositoryba. A Workspace mentése a jegyzeteket, dokumentumokat és feladatokat exportálja. A visszaállítás új projektet vagy új Workspace-elemeket hoz létre; a meglévő adatokat nem írja felül.</p>';
  const style=el('style');
  style.textContent='#githubRepositoryStorage{margin:10px 0 12px;border-color:#2b628b;background:linear-gradient(145deg,#0a1c32,#06101d)}#githubRepositoryStorage h2{margin:0 0 5px;color:#bcecff;font-size:17px}#githubRepositoryStorage .github-private-scope{display:flex;align-items:center;gap:8px;margin:7px 0;color:#a9c5e4;font-size:11px}#githubRepositoryStorage .github-private-scope input{width:auto;min-height:0}#githubRepositoryStorage .github-repo-controls{display:grid;grid-template-columns:minmax(180px,1fr) minmax(110px,.55fr) minmax(180px,1fr);gap:8px;align-items:end;margin:10px 0}#githubRepositoryStorage label{display:grid;gap:5px;color:#a9c5e4;font-size:11px}#githubRepositoryStorage .github-path-field{grid-column:1/3}#githubRepositoryStorage .github-backup-actions{display:flex;gap:8px;align-items:end;flex-wrap:wrap;margin:10px 0}#githubRepositoryStorage .github-backup-actions label{min-width:190px;flex:1}#githubRepositoryStorage .github-file-list{display:grid;gap:6px;max-height:250px;overflow:auto;margin-top:10px}#githubRepositoryStorage .github-file-row{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:7px 9px;border:1px solid #244c70;border-radius:8px;background:#041020}#githubRepositoryStorage .github-file-row .path{min-width:0;overflow-wrap:anywhere;color:#d9ecff;font-size:11px}#githubRepositoryStorage .github-oauth-guide{margin:8px 0;padding:9px 11px;border:1px solid #244c70;border-radius:9px;background:#061326;color:#c5dced}#githubRepositoryStorage .github-oauth-guide summary{cursor:pointer;color:#bcecff;font-weight:650}#githubRepositoryStorage .github-oauth-guide ol{padding-left:22px;font-size:12px;line-height:1.55}#githubRepositoryStorage .github-oauth-guide code{overflow-wrap:anywhere;color:#8ceaff}#githubRepositoryStorage #ghStatus.connected{color:#7ee8bd;border-color:#28765e}#githubRepositoryStorage #ghMessage.error{color:#ffc1ca}#githubRepositoryStorage #ghMessage.success{color:#8ce8c0}@media(max-width:700px){#githubRepositoryStorage .github-repo-controls{grid-template-columns:1fr 1fr}#githubRepositoryStorage .github-path-field{grid-column:1/-1}#githubRepositoryStorage .github-file-row{align-items:flex-start}}';
  document.head.append(style);
  const anchor=document.getElementById('desktopToolchains')||document.getElementById('workspaceAiPanel')||document.getElementById('codeStudio')?.firstElementChild;
  if(anchor?.parentNode)anchor.parentNode.insertBefore(section,anchor.nextSibling);else document.querySelector('main')?.append(section);

  let session=null,githubToken=null,githubUser=null,githubSessionUserId=null,repositories=[],repoTree=[];
  const apiBase='https://api.github.com';
  const repoName=()=>$('ghRepo').value;
  const branchName=()=>$('ghBranch').value;
  function message(text,type=''){const node=$('ghMessage');node.textContent=text;node.className='small'+(type?' '+type:'');}
  function status(text,connected=false){const node=$('ghStatus');node.textContent=text;node.classList.toggle('connected',connected);}
  function setButtons(enabled){['ghRefresh','ghCreateRepo','ghRepo','ghBranch','ghUpload','ghBrowse','ghSyncProject','ghBackupProject','ghBackupWorkspace','ghBackupSelect','ghRestore'].forEach(id=>$(id).disabled=!enabled);}
  function b64(bytes){let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary);}
  function fromB64(value){const raw=atob(String(value||'').replace(/\s/g,''));return Uint8Array.from(raw,c=>c.charCodeAt(0));}
  function decodeText(value){return new TextDecoder().decode(fromB64(value));}
  function safePath(path){const clean=String(path||'').replace(/\\/g,'/').replace(/^\/+/,'');const parts=clean.split('/');if(!clean||clean.length>240||parts.some(x=>!x||x==='.'||x==='..'))throw new Error('Érvénytelen repository-fájlútvonal.');return clean;}
  function slug(value){return String(value||'seakr').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70)||'seakr';}
  function repoApi(){const name=repoName();if(!name)throw new Error('Válassz repositoryt.');return '/repos/'+name.split('/').map(encodeURIComponent).join('/');}
  async function gh(path,options={}){
    if(!githubToken)throw new Error('A GitHub-hozzáférés lejárt. Csatlakoztasd újra a GitHubot.');
    const headers={Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+githubToken,...(options.headers||{})};
    const response=await fetch(apiBase+path,{...options,headers});
    const type=response.headers.get('content-type')||'';
    const data=type.includes('json')?await response.json().catch(()=>null):await response.text().catch(()=>null);
    if(!response.ok){const error=new Error(data?.message||'GitHub API hiba ('+response.status+').');error.status=response.status;throw error;}
    return data;
  }
  async function beginGitHubOAuth(){
    if(!session?.user)throw new Error('Előbb jelentkezz be a SeakR-fiókoddal.');
    const {data,error}=await db.auth.getUserIdentities();if(error)throw error;
    const linked=(data?.identities||[]).some(identity=>identity.provider==='github');
    const redirectTo=location.href;
    const options={redirectTo,scopes:$('ghPrivateRepos').checked?'repo':'public_repo'};
    const result=linked?await db.auth.signInWithOAuth({provider:'github',options}):await db.auth.linkIdentity({provider:'github',options});
    if(result.error)throw result.error;
    if(result.data?.url)location.assign(result.data.url);
  }
  async function loadRepos(){
    if(!githubToken){setButtons(false);status('GitHub-hozzáférés szükséges');return;}
    status('Repositoryk betöltése…');
    try{
      const data=await gh('/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator');
      repositories=(data||[]).filter(repo=>repo.permissions?.push);
      const select=$('ghRepo'),previous=select.value||localStorage.getItem('seakr_github_repo')||'';
      select.replaceChildren(el('option','','Válassz repositoryt…'));
      for(const repo of repositories){const option=el('option','',repo.full_name+(repo.private?' · privát':''));option.value=repo.full_name;select.append(option);}
      if(repositories.some(repo=>repo.full_name===previous))select.value=previous;
      setButtons(true);status(githubUser?.login?'@'+githubUser.login+' · GitHub':'GitHub csatlakoztatva',true);
      if(select.value)await loadBranches();else message('Válassz egy repositoryt a fájlok és mentések kezeléséhez.');
    }catch(error){status('GitHub-kapcsolati hiba');message(error.message,'error');}
  }
  async function loadBranches(){
    if(!repoName())return;
    const branches=await gh(repoApi()+'/branches?per_page=100');
    const select=$('ghBranch'),previous=select.value||localStorage.getItem('seakr_github_branch')||'';
    select.replaceChildren();
    for(const branch of branches||[]){const option=el('option','',branch.name);option.value=branch.name;select.append(option);}
    const repo=repositories.find(x=>x.full_name===repoName());
    if(branches?.some(x=>x.name===previous))select.value=previous;else if(repo?.default_branch)select.value=repo.default_branch;
    if(select.value){localStorage.setItem('seakr_github_repo',repoName());localStorage.setItem('seakr_github_branch',select.value);await loadRepoFiles();}
  }
  async function loadRepoFiles(){
    if(!repoName()||!branchName())return;
    $('ghFiles').replaceChildren(el('div','small','Repository tartalmának betöltése…'));
    const tree=await gh(repoApi()+'/git/trees/'+encodeURIComponent(branchName())+'?recursive=1');
    repoTree=(tree?.tree||[]).filter(item=>item.type==='blob').slice(0,2000);
    const files=$('ghFiles');files.replaceChildren();
    const backups=repoTree.filter(item=>item.path.startsWith('SeakR-Backups/')&&item.path.endsWith('/backup.json'));
    const backupSelect=$('ghBackupSelect'),old=backupSelect.value;
    backupSelect.replaceChildren(el('option','','Válassz mentést…'));
    for(const item of backups){const option=el('option','',item.path.replace('SeakR-Backups/',''));option.value=item.path;backupSelect.append(option);}
    if(backups.some(x=>x.path===old))backupSelect.value=old;
    $('ghRestore').disabled=!backupSelect.value;
    const visible=repoTree.filter(item=>!item.path.startsWith('SeakR-Backups/')).slice(0,100);
    if(!visible.length)files.append(el('div','small','A repository még üres. Tölts fel fájlt vagy készíts biztonsági mentést.'));
    for(const item of visible){
      const row=el('div','github-file-row'),name=el('span','path',item.path+' · '+(item.size||0)+' B');
      const download=el('button','secondary','Letöltés');download.type='button';download.addEventListener('click',()=>downloadRepoFile(item.path));
      row.append(name,download);files.append(row);
    }
    message('Repository betöltve · '+repoTree.length+' fájl · '+backups.length+' SeakR-mentés.','success');
  }
  async function getContents(path){return await gh(repoApi()+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(branchName()));}
  async function writeBytes(path,bytes,commitMessage){
    path=safePath(path);if(bytes.byteLength>20*1024*1024)throw new Error('Egy fájl legfeljebb 20 MB lehet ezen a felületen.');
    let sha;try{const existing=await getContents(path);sha=existing?.sha;}catch(error){if(error.status!==404)throw error;}
    const body={message:commitMessage,content:b64(bytes),branch:branchName()};if(sha)body.sha=sha;
    await gh(repoApi()+'/contents/'+path.split('/').map(encodeURIComponent).join('/'),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  }
  async function writeText(path,text,commitMessage){return writeBytes(path,new TextEncoder().encode(String(text)),commitMessage);}
  async function readText(path){const data=await getContents(path);if(data?.content&&data.encoding==='base64')return decodeText(data.content);if(data?.sha){const blob=await gh(repoApi()+'/git/blobs/'+data.sha);if(blob?.content&&blob.encoding==='base64')return decodeText(blob.content);}throw new Error('A fájl nem olvasható a GitHub API-n keresztül: '+path);}
  async function downloadRepoFile(path){
    try{
      const response=await fetch(apiBase+repoApi()+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+encodeURIComponent(branchName()),{headers:{Authorization:'Bearer '+githubToken,Accept:'application/vnd.github.raw','X-GitHub-Api-Version':'2022-11-28'}});
      if(!response.ok)throw new Error('A letöltés nem sikerült ('+response.status+').');
      const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=path.split('/').pop()||'download';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){message(error.message,'error');}
  }
  async function createRepository(){
    const name=String(prompt('Az új publikus GitHub repository neve:','seakr-project')||'').trim();
    if(!/^[A-Za-z0-9._-]{1,100}$/.test(name))throw new Error('A repository neve csak betűket, számokat, pontot, kötőjelet és aláhúzást tartalmazhat.');
    const description=String(prompt('Rövid leírás (nem kötelező):','SeakR projekt')||'').slice(0,350);
    const created=await gh('/user/repos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,description,private:false,auto_init:true})});
    await loadRepos();$('ghRepo').value=created.full_name;await loadBranches();message('Repository létrehozva: '+created.full_name,'success');
  }
  async function syncCodeProject(){
    const snapshot=window.SeakRWorkspaceBridge?.getCodeSnapshot?.();if(!snapshot)throw new Error('Előbb válassz egy Programozó-projektet.');
    if(!snapshot.files?.length)throw new Error('A projektben nincs szinkronizálható fájl.');
    const total=snapshot.files.reduce((sum,file)=>sum+String(file.content||'').length,0);if(snapshot.files.length>300||total>12000000)throw new Error('A szinkronizálás legfeljebb 300 fájl és 12 MB lehet.');
    const base='SeakR-Projects/'+slug(snapshot.project.name),manifest={version:1,type:'programmer',updatedAt:new Date().toISOString(),project:snapshot.project,files:[]};
    for(let i=0;i<snapshot.files.length;i++){
      const file=snapshot.files[i],path=safePath(file.path),stored=base+'/'+path;
      await writeText(stored,file.content,'SeakR project sync · '+snapshot.project.name+' · '+path);manifest.files.push({path,stored});
      message('Programozó projekt szinkronizálása… '+(i+1)+' / '+snapshot.files.length);
    }
    await writeText(base+'/seakr-project.json',JSON.stringify(manifest,null,2),'SeakR project manifest · '+snapshot.project.name);
    await loadRepoFiles();message('A projekt fájljai szinkronizálva a GitHub repositoryba.','success');
  }
  async function backupCodeProject(){
    const snapshot=window.SeakRWorkspaceBridge?.getCodeSnapshot?.();if(!snapshot)throw new Error('Előbb válassz egy Programozó-projektet.');
    if(!snapshot.files?.length)throw new Error('A projektben nincs menthető fájl.');
    const total=snapshot.files.reduce((sum,file)=>sum+String(file.content||'').length,0);if(snapshot.files.length>300||total>12000000)throw new Error('A projekt mentése legfeljebb 300 fájl és 12 MB lehet.');
    const stamp=new Date().toISOString().replace(/[:.]/g,'-'),base='SeakR-Backups/Programmer/'+slug(snapshot.project.name)+'/'+stamp;
    const manifest={version:1,type:'programmer',createdAt:new Date().toISOString(),project:snapshot.project,files:[]};
    for(let i=0;i<snapshot.files.length;i++){
      const file=snapshot.files[i],path=safePath(file.path);const stored=base+'/files/'+path;
      await writeText(stored,file.content,'SeakR backup · '+snapshot.project.name+' · '+path);manifest.files.push({path,stored});
      message('Programozó mentése… '+(i+1)+' / '+snapshot.files.length);
    }
    await writeText(base+'/backup.json',JSON.stringify(manifest,null,2),'SeakR backup manifest · '+snapshot.project.name);
    await loadRepoFiles();message('A Programozó-projekt biztonsági mentése elkészült a GitHubon.','success');
  }
  async function backupWorkspace(){
    const snapshot=await window.SeakRWorkspaceBridge?.getWorkspaceSnapshot?.();
    const shared=snapshot?.sharedWorkspaces||[];
    if(!snapshot||(!snapshot.items?.length&&!shared.length))throw new Error('A Workspace-ben jelenleg nincs menthető tartalom.');
    if((snapshot.items||[]).length>500||shared.length>100)throw new Error('Túl sok Workspace-elem a mentéshez.');
    const stamp=new Date().toISOString().replace(/[:.]/g,'-'),base='SeakR-Backups/Workspace/'+stamp;
    const manifest={version:1,type:'workspace',createdAt:new Date().toISOString(),items:[],sharedWorkspaces:[]};
    for(let i=0;i<(snapshot.items||[]).length;i++){
      const item=snapshot.items[i],stored=base+'/items/'+String(i+1).padStart(4,'0')+'-'+slug(item.title)+'.json';
      await writeText(stored,JSON.stringify(item,null,2),'SeakR Workspace backup · '+String(item.title||'elem').slice(0,80));manifest.items.push({stored});
      message('Saját Workspace mentése… '+(i+1)+' / '+snapshot.items.length);
    }
    for(let w=0;w<shared.length;w++){
      const workspace=shared[w],entry={name:workspace.name,description:workspace.description||'',items:[]};
      if((workspace.items||[]).length>500)throw new Error('A(z) '+workspace.name+' közös Workspace túl sok elemet tartalmaz.');
      for(let i=0;i<(workspace.items||[]).length;i++){
        const item=workspace.items[i],stored=base+'/shared/'+String(w+1).padStart(3,'0')+'/'+String(i+1).padStart(4,'0')+'-'+slug(item.title)+'.json';
        await writeText(stored,JSON.stringify(item,null,2),'SeakR shared Workspace backup · '+String(item.title||'elem').slice(0,80));entry.items.push({stored});
        message('Közös Workspace mentése… '+(w+1)+' / '+shared.length+' · '+(i+1)+' / '+workspace.items.length);
      }
      manifest.sharedWorkspaces.push(entry);
    }
    await writeText(base+'/backup.json',JSON.stringify(manifest,null,2),'SeakR Workspace backup manifest');
    await loadRepoFiles();message('A saját és közös Workspace-ek GitHub-mentése elkészült.','success');
  }
  async function restoreBackup(){
    const path=$('ghBackupSelect').value;if(!path)throw new Error('Válassz ki egy biztonsági mentést.');
    const manifest=JSON.parse(await readText(path));if(manifest.version!==1)throw new Error('Ez a SeakR-mentés verziója nem támogatott.');
    if(manifest.type==='programmer'){
      const files=[];for(let i=0;i<(manifest.files||[]).length;i++){const item=manifest.files[i];files.push({path:item.path,content:await readText(item.stored)});message('Programozó visszaállítása… '+(i+1)+' / '+manifest.files.length);}
      const result=await window.SeakRWorkspaceBridge.restoreCodeSnapshot({version:1,project:manifest.project,files});message('Projekt visszaállítva új Workspace-projektként · '+result.files+' fájl.','success');
    }else if(manifest.type==='workspace'){
      const items=[];for(let i=0;i<(manifest.items||[]).length;i++){items.push(JSON.parse(await readText(manifest.items[i].stored)));message('Saját Workspace visszaállítása… '+(i+1)+' / '+manifest.items.length);}
      const sharedWorkspaces=[];
      for(let w=0;w<(manifest.sharedWorkspaces||[]).length;w++){
        const source=manifest.sharedWorkspaces[w],workspace={name:source.name,description:source.description||'',items:[]};
        for(let i=0;i<(source.items||[]).length;i++){workspace.items.push(JSON.parse(await readText(source.items[i].stored)));message('Közös Workspace visszaállítása… '+(w+1)+' / '+manifest.sharedWorkspaces.length+' · '+(i+1)+' / '+source.items.length);}
        sharedWorkspaces.push(workspace);
      }
      const result=await window.SeakRWorkspaceBridge.restoreWorkspaceSnapshot({version:1,items,sharedWorkspaces});
      message('Workspace visszaállítva · '+result.items+' saját elem · '+result.sharedWorkspaces+' új közös munkaterület. A régi tagok újra meghívhatók.','success');
    }else throw new Error('Ismeretlen mentéstípus.');
  }
  async function uploadPickedFile(file){
    const path=safePath($('ghPath').value.trim()||file.name);await writeBytes(path,new Uint8Array(await file.arrayBuffer()),'SeakR file upload · '+path);
    message('Fájl feltöltve: '+path,'success');await loadRepoFiles();
  }
  async function refreshAuth(){
    const {data,error}=await db.auth.getSession();if(error){message(error.message,'error');return;}
    const incoming=data.session,nextUserId=incoming?.user?.id||null;if(nextUserId!==githubSessionUserId){githubToken=null;githubUser=null;}session=incoming;githubSessionUserId=nextUserId;githubToken=session?.provider_token||null;
    if(!session?.user){githubToken=null;setButtons(false);status('SeakR-bejelentkezés szükséges');message('Előbb jelentkezz be a SeakR-fiókoddal.');return;}
    if(!githubToken){setButtons(false);status('GitHub-hozzáférés szükséges');message('A SeakR-fiók aktív. Kapcsold össze a GitHubot a repositoryk kezeléséhez.');return;}
    try{githubUser=await gh('/user');await loadRepos();}catch(error){githubToken=null;setButtons(false);status('GitHub újracsatlakoztatás szükséges');message(error.message,'error');}
  }
  $('ghConnect').addEventListener('click',async()=>{const button=$('ghConnect');button.disabled=true;try{await beginGitHubOAuth();}catch(error){message(error.message,'error');button.disabled=false;}});
  $('ghRefresh').addEventListener('click',()=>loadRepos().catch(error=>message(error.message,'error')));
  $('ghCopyCallback').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('ghOAuthCallback').textContent);message('Supabase callback cím másolva.','success');}catch(error){message('A másolás nem sikerült; jelöld ki és másold ki kézzel a callback címet.','error');}});
  $('ghCreateRepo').addEventListener('click',async()=>{const b=$('ghCreateRepo');b.disabled=true;try{await createRepository();}catch(error){message(error.message,'error');}finally{b.disabled=!githubToken;}});
  $('ghSyncProject').addEventListener('click',async()=>{const b=$('ghSyncProject');b.disabled=true;try{await syncCodeProject();}catch(error){message(error.message,'error');}finally{b.disabled=!githubToken;}});
  $('ghRepo').addEventListener('change',()=>loadBranches().catch(error=>message(error.message,'error')));
  $('ghBranch').addEventListener('change',()=>{localStorage.setItem('seakr_github_branch',branchName());loadRepoFiles().catch(error=>message(error.message,'error'));});
  $('ghBrowse').addEventListener('click',()=>loadRepoFiles().catch(error=>message(error.message,'error')));
  $('ghUpload').addEventListener('click',()=>$('ghPicker').click());
  $('ghPicker').addEventListener('change',async()=>{const file=$('ghPicker').files?.[0];if(!file)return;const button=$('ghUpload');button.disabled=true;try{await uploadPickedFile(file);}catch(error){message(error.message,'error');}finally{button.disabled=false;$('ghPicker').value='';}});
  $('ghBackupProject').addEventListener('click',async()=>{const b=$('ghBackupProject');b.disabled=true;try{await backupCodeProject();}catch(error){message(error.message,'error');}finally{b.disabled=false;}});
  $('ghBackupWorkspace').addEventListener('click',async()=>{const b=$('ghBackupWorkspace');b.disabled=true;try{await backupWorkspace();}catch(error){message(error.message,'error');}finally{b.disabled=false;}});
  $('ghBackupSelect').addEventListener('change',()=>{$('ghRestore').disabled=!$('ghBackupSelect').value;});
  $('ghRestore').addEventListener('click',async()=>{if(!confirm('A mentés új projektet vagy új Workspace-elemeket hoz létre. Folytatod?'))return;const b=$('ghRestore');b.disabled=true;try{await restoreBackup();}catch(error){message(error.message,'error');}finally{b.disabled=false;}});
  db.auth.onAuthStateChange((event,next)=>{
    const nextUserId=next?.user?.id||null;if(nextUserId!==githubSessionUserId){githubToken=null;githubUser=null;}session=next;githubSessionUserId=nextUserId;if(next?.provider_token)githubToken=next.provider_token;
    if(event==='SIGNED_OUT'){githubToken=null;githubUser=null;githubSessionUserId=null;}
    if(githubToken&&next?.user)loadRepos().catch(error=>message(error.message,'error'));
    else if(next?.user){status('GitHub-hozzáférés szükséges');setButtons(false);}
    else{status('SeakR-bejelentkezés szükséges');setButtons(false);}
  });
  refreshAuth();
})();
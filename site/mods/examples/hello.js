return function(api,root){
  const title=document.createElement('h2');
  title.textContent='Helló, SeakR!';
  title.style.cssText='color:#68ddff;margin:8px 0';
  const text=document.createElement('p');
  text.textContent='Ez egy elkülönített mod. Saját felületet rajzolhat, de a SeakR fiókadataihoz nem fér hozzá.';
  const button=document.createElement('button');
  button.textContent='Üzenet a SeakR-nek';
  button.style.cssText='padding:9px 12px;border:1px solid #3a9bc7;border-radius:8px;background:#124a72;color:white;cursor:pointer';
  button.addEventListener('click',()=>api.log('A Hello SeakR mod gombját megnyomták.'));
  root.append(title,text,button);
  api.log('A példa mod sikeresen elindult.');
};
(()=>{'use strict';
if(window.SeakRMinigamesDock)return;
window.SeakRMinigamesDock=true;
const script=document.currentScript;
const root=new URL('../',script?.src||location.href);
const games=[
['block','🧱','Block Blast','Arcade'],['mahjong','🀄','Mahjong','Logika'],['wordle','🔤','Wordle','Szójáték'],['wow','⚔️','WoW Duel','Stratégia'],['2048','🔢','2048','Logika'],['snake','🐍','Snake','Arcade'],['mines','💣','Aknakereső','Logika'],['memory','🧠','Memória','Memória'],['tictactoe','⭕','Amőba','Stratégia'],['simon','🎵','Simon Says','Memória'],['lights','💡','Lights Out','Logika'],['hangman','📝','Szóvadász','Szójáték'],['connect','🔴','Négyet egy sorba','Stratégia'],['rps','✊','Kő-papír-olló','Arcade'],['reaction','⚡','Reflexpróba','Ügyesség'],['math','➗','Math Rush','Fejtörő'],['color','🎨','Color Match','Ügyesség'],['breakout','🟦','Brick Breaker','Arcade'],['whack','🐹','Mole Smash','Ügyesség'],['guess','🎯','Számvadász','Logika']];
const style=document.createElement('style');style.textContent=`
#seakr-game-launch{position:fixed;z-index:9997;right:18px;bottom:76px;width:48px;height:48px;border:1px solid #4386b5;border-radius:50%;background:linear-gradient(145deg,#16466b,#07192c);color:#eaf8ff;font-size:21px;box-shadow:0 8px 26px #0007,0 0 18px #25bfff22;cursor:pointer}
#seakr-game-panel{position:fixed;z-index:10003;right:14px;bottom:132px;width:min(390px,calc(100vw - 24px));max-height:min(72vh,650px);display:flex;flex-direction:column;border:1px solid #3e7199;border-radius:18px;background:rgba(5,17,33,.98);color:#eaf5ff;box-shadow:0 20px 70px #0009;backdrop-filter:blur(20px);opacity:0;visibility:hidden;transform:translateY(10px);transition:.18s;overflow:hidden}
#seakr-game-panel.open{opacity:1;visibility:visible;transform:none}
#seakr-game-panel header{display:flex;align-items:center;justify-content:space-between;padding:13px 15px;border-bottom:1px solid #23435e}
#seakr-game-panel header strong{font-size:15px}#seakr-game-panel header small{display:block;color:#9bb5ce;font-size:10px;margin-top:3px}
#seakr-game-panel button{color:#eaf5ff;cursor:pointer}
#seakr-game-panel [data-game-close]{border:1px solid #31516c;background:#0b2239;border-radius:8px;padding:5px 9px}
#seakr-game-panel input{margin:10px 12px;width:calc(100% - 24px);background:#061426;border:1px solid #31516c;border-radius:9px;padding:9px;color:white}
#seakr-game-panel .sg-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:0 12px 12px;overflow:auto}
#seakr-game-panel .sg-item{display:flex;align-items:center;gap:8px;text-align:left;border:1px solid #244c70;border-radius:10px;background:#0a1d32;padding:9px;min-width:0}
#seakr-game-panel .sg-item:hover{border-color:#72dfff;background:#103252}
#seakr-game-panel .sg-icon{font-size:20px}#seakr-game-panel .sg-item b{display:block;font-size:11px}#seakr-game-panel .sg-item small{display:block;color:#91aac4;font-size:9px;margin-top:2px}
#seakr-game-panel footer{padding:10px 13px;border-top:1px solid #1c3852;text-align:center}#seakr-game-panel footer a{color:#72dfff;text-decoration:none;font-size:11px}
@media(max-width:520px){#seakr-game-launch{right:12px;bottom:calc(120px + env(safe-area-inset-bottom,0px));width:44px;height:44px}#seakr-game-panel{right:8px;bottom:calc(172px + env(safe-area-inset-bottom,0px));max-height:68vh}}
@media(prefers-reduced-motion:reduce){#seakr-game-panel{transition:none}}
`;document.head.append(style);
const launch=document.createElement('button');launch.id='seakr-game-launch';launch.type='button';launch.textContent='🎮';launch.title='SeakR Minigames';launch.setAttribute('aria-label','Minijátékok megnyitása');launch.setAttribute('aria-expanded','false');
const panel=document.createElement('section');panel.id='seakr-game-panel';panel.setAttribute('aria-label','SeakR Minigames gyorsindító');panel.innerHTML='<header><div><strong>SEAKR ARCADE</strong><small>Játssz bárhol a SeakR-ben</small></div><button type="button" data-game-close>Bezárás ✕</button></header><input type="search" placeholder="Játék keresése…" aria-label="Játék keresése"><div class="sg-list"></div><footer><a href="'+new URL('leaderboard/index.html',root).href+'">🏆 Közös ranglista</a> · <a href="'+new URL('minigames/index.html',root).href+'">Összes minijáték →</a></footer>';
const list=panel.querySelector('.sg-list'),search=panel.querySelector('input');
function render(){const q=search.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();list.replaceChildren();games.filter(g=>(g[2]+' '+g[3]).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q)).forEach(g=>{const a=document.createElement('a');a.className='sg-item';a.href=new URL('minigames/index.html?game='+encodeURIComponent(g[0]),root).href;a.style.textDecoration='none';a.innerHTML='<span class="sg-icon">'+g[1]+'</span><span><b>'+g[2]+'</b><small>'+g[3]+'</small></span>';list.append(a)})}
function open(value){panel.classList.toggle('open',value);launch.setAttribute('aria-expanded',String(value));if(value){search.value='';render();search.focus()}}
launch.addEventListener('click',()=>open(!panel.classList.contains('open')));panel.querySelector('[data-game-close]').addEventListener('click',()=>open(false));search.addEventListener('input',render);document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false)});
document.body.append(launch,panel);render();
})();

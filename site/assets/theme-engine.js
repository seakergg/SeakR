/* SeakR global appearance engine. */
(()=>{'use strict';
const themes=[{"id":"Aurora","label":"Északi fény","bg":"#071326","panel":"#102a43","accent":"#72e5ff","text":"#eaf7ff","muted":"#9ab9d4"},{"id":"Midnight","label":"Éjféli kék","bg":"#050812","panel":"#111827","accent":"#8ab4ff","text":"#edf2ff","muted":"#a3adc2"},{"id":"Cyberpunk","label":"Neon város","bg":"#10051b","panel":"#25103b","accent":"#ff4fd8","text":"#fff0ff","muted":"#c7a6d9"},{"id":"Matrix","label":"Digitális zöld","bg":"#020b07","panel":"#0b2418","accent":"#39ff88","text":"#eafff0","muted":"#8dc9a3"},{"id":"Sunset","label":"Naplemente","bg":"#1a0b12","panel":"#321b27","accent":"#ff9b72","text":"#fff0e8","muted":"#d9a99b"},{"id":"Ocean","label":"Mély óceán","bg":"#04131b","panel":"#0a2935","accent":"#38d5c8","text":"#e6fffb","muted":"#92c5c6"},{"id":"Lavender","label":"Levendula","bg":"#100d20","panel":"#211b38","accent":"#b9a2ff","text":"#f3efff","muted":"#b7add4"},{"id":"Rose","label":"Rózsaszín köd","bg":"#1b0b13","panel":"#351925","accent":"#ff82ad","text":"#fff0f5","muted":"#d8a8bb"},{"id":"Amber","label":"Borostyán","bg":"#171006","panel":"#30200b","accent":"#ffc45c","text":"#fff6df","muted":"#cbb58a"},{"id":"Forest","label":"Erdő mélyén","bg":"#07130d","panel":"#12291b","accent":"#83d69a","text":"#effff2","muted":"#a4c5aa"},{"id":"Arctic","label":"Sarki jég","bg":"#091722","panel":"#183246","accent":"#9cecff","text":"#f2fcff","muted":"#abc8d8"},{"id":"Violet","label":"Ibolya","bg":"#11091b","panel":"#28143a","accent":"#d39aff","text":"#f9efff","muted":"#c2a8d7"},{"id":"Crimson","label":"Bíbor éj","bg":"#18080d","panel":"#35121e","accent":"#ff7189","text":"#fff0f2","muted":"#d3a0a9"},{"id":"Monochrome","label":"Monokróm","bg":"#0c0d0f","panel":"#202225","accent":"#d7dde5","text":"#f5f7fa","muted":"#aeb5bf"},{"id":"Gold","label":"Aranyóra","bg":"#171207","panel":"#30250e","accent":"#f4d06f","text":"#fff8e4","muted":"#cbbd91"},{"id":"Sakura","label":"Cseresznyevirág","bg":"#190d18","panel":"#321b30","accent":"#ffadd8","text":"#fff2fa","muted":"#d5afc7"},{"id":"Mint","label":"Friss menta","bg":"#071612","panel":"#102c24","accent":"#79e7c2","text":"#eafff6","muted":"#9bc9b8"},{"id":"Volcano","label":"Vulkán","bg":"#190b08","panel":"#35180f","accent":"#ff8758","text":"#fff1e9","muted":"#d0a394"},{"id":"Space","label":"Kozmikus","bg":"#08091c","panel":"#171b3b","accent":"#8d9dff","text":"#f0f1ff","muted":"#a8add6"},{"id":"Coffee","label":"Kávéház","bg":"#17110d","panel":"#30241b","accent":"#d8ae83","text":"#fff5e9","muted":"#c2aa94"},{"id":"Terminal","label":"Retro terminál","bg":"#06100d","panel":"#10251d","accent":"#a7f36a","text":"#f2ffe8","muted":"#a9c59a"},{"id":"Glacier","label":"Gleccser","bg":"#07131b","panel":"#112b3a","accent":"#76c9ff","text":"#edf8ff","muted":"#a4c4d9"},{"id":"Plum","label":"Szilva","bg":"#170d1b","panel":"#301b36","accent":"#e2a2ee","text":"#fff0ff","muted":"#c9a9d0"},{"id":"Coral","label":"Korallpart","bg":"#160d0a","panel":"#302019","accent":"#ff9c87","text":"#fff2ed","muted":"#d0aaa0"},{"id":"Slate","label":"Palakő","bg":"#10151b","panel":"#202b35","accent":"#9bbbd4","text":"#f1f6fa","muted":"#a8b7c5"}];const key='seakr-appearance-v1';
function apply(id){const t=themes.find(x=>x.id===id)||themes[0],r=document.documentElement,s=r.style;r.dataset.seakrTheme=t.id;s.setProperty('--seakr-night',t.bg);s.setProperty('--seakr-panel',t.panel);s.setProperty('--seakr-panel-raised',t.panel);s.setProperty('--seakr-border',t.accent+'55');s.setProperty('--seakr-cyan',t.accent);s.setProperty('--seakr-ice',t.text);s.setProperty('--seakr-muted',t.muted);s.setProperty('--bg',t.bg);s.setProperty('--panel',t.panel);s.setProperty('--line',t.accent+'55');s.setProperty('--cyan',t.accent);s.setProperty('--text',t.text);s.setProperty('--muted',t.muted);}
const fonts=[
 {id:'system',label:'Rendszer',value:'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'},
 {id:'arial',label:'Arial',value:'Arial,Helvetica,sans-serif'},
 {id:'verdana',label:'Verdana',value:'Verdana,Geneva,sans-serif'},
 {id:'trebuchet',label:'Trebuchet MS',value:'"Trebuchet MS",Arial,sans-serif'},
 {id:'georgia',label:'Georgia',value:'Georgia,serif'},
 {id:'mono',label:'Monospace',value:'ui-monospace,SFMono-Regular,Consolas,monospace'}
];
const iconStyles=[
 {id:'brand',label:'SeakR logó',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4fdff"/><stop offset=".48" stop-color="#83cfff"/><stop offset="1" stop-color="#2477c8"/></linearGradient><linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0d3d69"/><stop offset="1" stop-color="#041326"/></linearGradient><filter id="glow"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect x="7" y="7" width="242" height="242" rx="48" fill="#061326" stroke="#1268a8" stroke-width="5"/><rect x="17" y="17" width="222" height="222" rx="40" fill="url(#glass)" stroke="#42cfff" stroke-opacity=".5" stroke-width="2"/><g filter="url(#glow)" stroke="#40d9ff" stroke-width="5" stroke-linejoin="round"><path d="M37 112 128 35l91 77-13 15-78-66-78 66Z" fill="url(#metal)"/><path d="M57 112v91h142v-91l-71-60Z" fill="url(#glass)" stroke="#238ed8" stroke-width="4"/><rect x="80" y="116" width="39" height="35" rx="6" fill="#13a9ed"/><rect x="137" y="116" width="39" height="35" rx="6" fill="#13a9ed"/><rect x="80" y="163" width="39" height="27" rx="6" fill="#087bc9"/><rect x="137" y="163" width="39" height="27" rx="6" fill="#087bc9"/><path d="M110 203v-27a18 18 0 0 1 36 0v27" fill="#061326" stroke="#8beaff"/></g><path d="M38 218h180" stroke="#42dfff" stroke-width="4" stroke-linecap="round" opacity=".8" filter="url(#glow)"/></svg>'},
 {id:'neon',label:'Neon',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#10051b"/><path d="M64 15 112 64 64 113 16 64Z" fill="none" stroke="#ff4fd8" stroke-width="9"/><path d="M64 34 92 64 64 94 36 64Z" fill="#ff4fd8"/></svg>'},
 {id:'minimal',label:'Minimal',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#102a43"/><circle cx="64" cy="64" r="37" fill="none" stroke="#72e5ff" stroke-width="9"/><circle cx="64" cy="64" r="10" fill="#eaf7ff"/></svg>'},
 {id:'matrix',label:'Matrix',svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#020b07"/><path d="M27 29h74v70H27z" fill="none" stroke="#39ff88" stroke-width="7"/><path d="M42 49h44M42 64h44M42 79h27" stroke="#39ff88" stroke-width="7" stroke-linecap="round"/></svg>'}
];
const fontKey='seakr-font-v1',iconKey='seakr-app-icon-style-v1';
function applyFont(id){
 const font=fonts.find(x=>x.id===id)||fonts[0];
 document.documentElement.style.setProperty('--seakr-font-family',font.value);
 document.documentElement.style.fontFamily=font.value;
 document.documentElement.dataset.seakrFont=font.id;
}
function applyIcon(id){
 const icon=iconStyles.find(x=>x.id===id)||iconStyles[0];
 const href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(icon.svg);
 let links=[...document.querySelectorAll('link[rel~="icon"]')];
 if(!links.length){const link=document.createElement('link');link.rel='icon';document.head.append(link);links=[link]}
 for(const link of links)link.href=href;
 document.documentElement.dataset.seakrIcon=icon.id;
 try{window.seakrDesktop?.setAppIcon?.(icon.id)?.catch?.(()=>{})}catch{}
}
let saved='Aurora';let savedFont='system',savedIcon='brand';
try{saved=localStorage.getItem(key)||saved;savedFont=localStorage.getItem(fontKey)||savedFont;savedIcon=localStorage.getItem(iconKey)||savedIcon}catch{}
apply(saved);applyFont(savedFont);applyIcon(savedIcon);
window.SeakRAppearance=Object.freeze({
 themes:Object.freeze(themes),fonts:Object.freeze(fonts),iconStyles:Object.freeze(iconStyles),
 get:()=>saved,apply:id=>{if(!themes.some(t=>t.id===id))return false;saved=id;apply(id);try{localStorage.setItem(key,id)}catch{};window.dispatchEvent(new CustomEvent('seakr:themechange',{detail:{id}}));return true;},
 getFont:()=>savedFont,setFont:id=>{if(!fonts.some(x=>x.id===id))return false;savedFont=id;applyFont(id);try{localStorage.setItem(fontKey,id)}catch{};window.dispatchEvent(new CustomEvent('seakr:fontchange',{detail:{id}}));return true;},
 getIcon:()=>savedIcon,setIcon:id=>{if(!iconStyles.some(x=>x.id===id))return false;savedIcon=id;applyIcon(id);try{localStorage.setItem(iconKey,id)}catch{};window.dispatchEvent(new CustomEvent('seakr:iconchange',{detail:{id}}));return true;}
});
})();

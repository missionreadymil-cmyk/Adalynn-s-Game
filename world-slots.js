/* World selection and legacy migration. No save data is ever deleted. */
const SLOT_PREFIX='hm_slot_';
const LEGACY_KEYS=['hm_wondercraft_v1','hm_wondercraft_v2','hm_profile_v1'];
function worldSlots(){
 const ids=new Set();
 for(let i=0;i<localStorage.length;i++){
  const m=/^hm_(?:slot|hero|world)_(\d+)$/.exec(localStorage.key(i)||'');
  if(m)ids.add(+m[1]);
 }
 return [...ids].filter(n=>Number.isSafeInteger(n)&&n>0).map(seed=>{
  let meta={},hero={};
  try{meta=JSON.parse(localStorage.getItem(SLOT_PREFIX+seed)||'{}')||{}}catch(e){}
  try{hero=JSON.parse(localStorage.getItem('hm_hero_'+seed)||'{}')||{}}catch(e){}
  return {seed,name:meta.name||'World '+seed,created:meta.created||hero.made||0,ended:!!(meta.ended||hero.survEnded),mode:hero.mode||'New world'};
 }).sort((a,b)=>b.created-a.created);
}
function newWorldSlot(name){
 const used=new Set(worldSlots().map(w=>w.seed));let seed;
 do{seed=1+Math.floor(Math.random()*1e9)}while(used.has(seed));
 localStorage.setItem(SLOT_PREFIX+seed,JSON.stringify({name:name.trim().slice(0,60)||'New world',created:Date.now()}));
 return seed;
}
function migrateLegacyWorld(seed){
 if(!seed||localStorage.getItem('hm_slot_migration_v1'))return;
 if(!localStorage.getItem('hm_hero_'+seed)&&!localStorage.getItem('hm_world_'+seed))return;
 if(!localStorage.getItem(SLOT_PREFIX+seed))localStorage.setItem(SLOT_PREFIX+seed,JSON.stringify({name:'Original meadow',created:Date.now()}));
 for(const k of LEGACY_KEYS){const v=localStorage.getItem(k);if(v!==null&&localStorage.getItem(k+'_'+seed)===null)localStorage.setItem(k+'_'+seed,v)}
 localStorage.setItem('hm_slot_migration_v1','1');
}
function selectWorld(){
 return new Promise(resolve=>{
  const el=document.createElement('section');
  el.style.cssText='position:fixed;inset:0;z-index:40;overflow:auto;display:grid;place-items:center;background:radial-gradient(ellipse at 12% 8%,#ffe4bb 0%,transparent 43%),radial-gradient(ellipse at 85% 12%,#e7c7fc 0%,transparent 52%),linear-gradient(155deg,#c6e6fa,#c1ebc9);font:16px system-ui;color:#42375b;padding:16px;box-sizing:border-box';
  const panel=document.createElement('div');
  panel.style.cssText='width:min(520px,100%);box-sizing:border-box;background:linear-gradient(145deg,#fffdf6,#faf0ff);border:1px solid #fff;border-radius:26px;padding:26px;box-shadow:0 14px 50px #4d366333';
  el.append(panel);document.body.append(el);
  const title=document.createElement('h1');title.textContent='🌿 Wonderquest';title.style.cssText='margin:0;color:#694791;letter-spacing:.02em;font-size:clamp(28px,6vw,40px)';panel.append(title);
  const sub=document.createElement('p');sub.textContent='Choose a saved world or begin a new adventure. Existing worlds stay safe.';panel.append(sub);
  const error=document.createElement('p');error.setAttribute('role','alert');error.style.color='#9e2636';
  const button=(label,act)=>{const b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;text-align:left;border:1px solid #d9c8f1;background:#f4ecff;padding:12px 14px;margin:8px 0;border-radius:12px;font:600 15px system-ui;color:#493763;cursor:pointer';b.onclick=()=>{try{act()}catch(e){error.textContent='Could not open or save a world. Browser storage may be unavailable or full.'}};panel.append(b);return b};
  const open=seed=>{localStorage.setItem('hm_seed',String(seed));el.remove();resolve(seed)};
  for(const w of worldSlots()){const b=button(w.name+' · '+w.mode+(w.ended?' · ended':''),()=>open(w.seed));if(w.ended){b.disabled=true;b.style.opacity='.6'}}
  const name=document.createElement('input');name.placeholder='Name your new world';name.maxLength=60;name.setAttribute('aria-label','New world name');name.style.cssText='width:100%;box-sizing:border-box;padding:12px;border:1px solid #c7b1e0;border-radius:10px;font:16px system-ui;margin-top:14px';panel.append(name);
  const create=button('＋ Create new world',()=>open(newWorldSlot(name.value)));create.style.background='linear-gradient(120deg,#7651ad,#9253a0)';create.style.color='#fff';create.style.textAlign='center';panel.append(error);
 });
}

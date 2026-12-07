/* A restaurant owns its room selection and saved Studio overrides. */
(function (G) {
'use strict';
const PAGE = 'native-page:sit_down';
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
const states = ['Clear sky','Passing clouds','Overcast','Drizzle','Steady rain','Thunderstorm','Snow flurries','Steady snowfall','Sleet','Patchy fog'];
const weatherIds = ['clear','clouds','overcast','drizzle','rain','storm','flurries','snow','sleet','fog'];
const editable = ['scene','view','menu','table','finish','weather','intensity','wind','windSpeed','fog','skyMessage','skyStreams','motion','menuScale','menuTilt','skyPosition','skyTone','storeWeather','weatherTown','diningGuests','runes','menuLayout','tableHeight','menuHeight','menuPosition','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos'];
const privateLayoutKeys=new Set(['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','runes','menuRuneOpacity','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos']);
const hash = text => Array.from(String(text)).reduce((n,c)=>Math.imul(n ^ c.charCodeAt(0),16777619) >>> 0,2166136261);
function settingsIn(doc) { return doc?.edits?.[PAGE]?.diningRoom || {}; }
function mergeSettings(doc, store, current, touched) {
  const result={...(doc||{version:1,storeId:store}),edits:{...doc?.edits}};
  const page={...result.edits[PAGE]}, settings={...page.diningRoom};
  for(const key of touched) {
    if(!editable.includes(key))continue;
    if(current[key]===undefined) delete settings[key]; else settings[key]=current[key];
  }
  page.diningRoom=settings;result.edits[PAGE]=page;return result;
}
function changedByOthers(base, remote, values, keys) {
  return keys.some(k=>base[k]!==remote[k] && remote[k]!==values[k]);
}
function defaultsFor(catalog, preset) {
  const first=catalog.scenes.find(s=>s.id===preset.scene);
  if(!first)throw Error('The assigned dining room is unavailable.');
  const family=catalog.tables.find(t=>t.id===(preset.table||first.table)) || catalog.tables[0];
  const wx=weatherIds.includes(preset.weather)?preset.weather:'clear';
  return {scene:first.id,view:preset.view||first.view,menu:preset.menu||catalog.menus[0].id,table:family.id,finish:preset.finish||first.finish||family.finishes[0].id,
    weather:wx,intensity:55,wind:-10,windSpeed:30,fog:preset.fog===true,skyMessage:false,skyStreams:false,
    skyTone:'original',storeWeather:false,weatherTown:'',diningGuests:true,motion:true,menuLayout:'single',tableHeight:42,menuHeight:65,menuPosition:100,menuTextSize:14,menuDescriptions:false,menuScale:100,menuTilt:8,menuNameSize:16,menuPriceSize:16,menuPhotoSize:84,menuItemsPerPage:4,menuPhotoSlots:'{}',menuTextSlots:'{}',menuNameWeight:600,menuPriceWeight:600,menuNameColor:'#2a2018',menuPriceColor:'#784528',menuPhotoLift:7,menuShadowX:0,menuShadowY:3,menuShadowBlur:8,menuShadowOpacity:32,menuShadowWidth:80,menuRuneOpacity:9,menuRuneSpeed:35,menuRuneDirection:'right',menuShowOriginalPhotos:false,skyPosition:24,runes:false};
}
function spreadPages(rows) {
  const sections=new Map();
  for(const row of rows) {
    const section=(row.category||'Menu').split(/\s*\*\*\*/)[0].trim()||'Menu';
    if(!sections.has(section))sections.set(section,[]);
    sections.get(section).push(row);
  }
  const ordered=[...sections];
  // Give a single-dish opener a facing page with actual photographed specialties.
  if(ordered[0]?.[1].length===1){
    const candidates=ordered.slice(1).filter(([,items])=>items.length>=2 && items.some(r=>r.image_url));
    const facing=candidates.find(([name])=>/breakfast favorites/i.test(name))||candidates[0];
    if(facing){const next=ordered.indexOf(facing);ordered.splice(next,1);ordered.splice(1,0,facing);}
  }
  const leaves=[];
  for(const [name,items] of ordered){
    for(let i=0;i<items.length;i+=2)leaves.push({name,items:items.slice(i,i+2)});
  }
  const pages=[];
  for(let i=0;i<leaves.length;i+=2){
    const left=leaves[i], right=leaves[i+1];
    pages.push({name:left.name,labels:[left.name,right?.name||''],columns:[left.items,right?.items||[]]});
  }
  return pages;
}
// Houligan’s open book projects to a trapezoid on the table. Only its placement
// changes between room photographs. The photographed opener has its own crop.
function tabletopMenuQuad(top = .585) {
  const bottom = top + .323;
  return [[.103,top],[.894,top],[.982,bottom],[.015,bottom]];
}
function perspectiveMatrix(quad, width, height, paperWidth, paperHeight) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad.map(([x,y])=>[x*width,y*height]);
  const dx1=x1-x2, dx2=x3-x2, dx3=x0-x1+x2-x3, dy1=y1-y2, dy2=y3-y2, dy3=y0-y1+y2-y3;
  const det=dx1*dy2-dx2*dy1;
  const g=det?(dx3*dy2-dx2*dy3)/det:0, h=det?(dx1*dy3-dx3*dy1)/det:0;
  return [(x1-x0+g*x1)/paperWidth,(y1-y0+g*y1)/paperWidth,0,g/paperWidth,(x3-x0+h*x3)/paperHeight,(y3-y0+h*y3)/paperHeight,0,h/paperHeight,0,0,1,0,x0,y0,0,1];
}
function activeRoom(scene, view) {
  const id=Object.hasOwn(scene.views||{},view)?view:scene.view;
  const art=scene.views?.[id];
  return {...scene,...scene.viewGeometry?.[id],activeView:id,image:typeof art==='string'?art:art?.image||scene.image};
}
function selectedArtwork(preset, scene) {
  return preset.scene===scene.id && scene.activeView===scene.view && preset.sceneImage ? preset.sceneImage : scene.image;
}
const publicApi={settingsIn,mergeSettings,changedByOthers,defaultsFor,spreadPages,tabletopMenuQuad,perspectiveMatrix,selectedArtwork,activeRoom};
if(typeof module!=='undefined')module.exports=publicApi;
if(!G.document)return;
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const on=(node,name,fn,options)=>node.addEventListener(name,fn,options);
const query=new URLSearchParams(location.search), phone=query.get('view')==='phone';
const SB=G.StudioTransferConfig;
const originalBoothId='8f94c0df-d958-4a5f-973e-1a76ddfc050e';
const booth=G.HouligansRoom;
const isBooth=()=>!!booth && selected?.preset.id===booth.id;
const dataCache=new Map(), localWeather={key:'',request:0,reading:null,checked:0,pending:false,status:'',phase:'',timer:0};
let catalog, menuIndex=0, tab='layout', selected, renderOptions, resize, weatherStop=null, revision=0;
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const price=value=>value!==null&&value!==undefined&&Number.isFinite(Number(value))?currency.format(Number(value)):'';
const idIn=(list,id)=>list.find(x=>x.id===id)||list[0];
const assignedScene=()=>catalog.scenes.find(s=>s.id===selected.preset.scene);
function sceneFor(){
  const scene=activeRoom(assignedScene(),renderOptions.view);
  if(scene.activeView===scene.view && renderOptions.diningGuests!==false && scene.guestCutouts?.length){
    scene.cutouts=[...(scene.cutouts||[]),...scene.guestCutouts];
  }
  return scene;
}
function status(text,error=false){const node=$('#status');node.textContent=text;node.classList.toggle('status-error',error);}
function productPhoto(row){
  const source=row.image_url||row.serving_suggestion_url;
  if(!source)return '';
  try{const url=new URL(source,SB.url+'/storage/v1/object/public/menu-images/');return url.protocol==='https:'?url.href:'';}catch{return '';}
}
// Menu-only transparent cutouts. Original catalog photographs remain in
// dishDetail. Only exact SKU IDs with completed cutouts are mapped.
const menuCutoutIds=new Set([
  '31cb905f-098f-4163-9b13-34b61c8c5caa',
  'a65cb1d0-df0b-4e73-89d4-e4c3976d896b',
  '54c4653e-3719-4dd1-806b-c5b4594b9a6a',
  'c6deb82a-25d7-4245-b2ab-0da20dc10d04',
  'e7f1f419-d319-4d2c-9d23-a1e9e8cab487',
  '9ce9aff9-9c90-4d3a-bbd2-830f04369fa7',
  'edb6e060-d980-49b9-8555-9f17e6f63dea',
  'f8dbc843-4b66-4bf4-b049-f9ad8af51221'
]);
// Only read the existing shopper-facing cutout asset directory; no catalog writes.
async function loadMenuCutoutIds(){
  try {
    const limit=500;
    for(let offset=0;offset<20000;offset+=limit){
      const response=await fetch(SB.url+'/storage/v1/object/list/menu-images',{
        method:'POST',signal:AbortSignal.timeout(10000),
        headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json'},
        body:JSON.stringify({prefix:'restaurant-menu-cutouts',limit,offset,sortBy:{column:'name',order:'asc'}})
      });
      if(!response.ok)break;
      const files=await response.json();
      if(!Array.isArray(files))break;
      for(const file of files){
        const match=/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.webp$/i.exec(file.name||'');
        if(match && file.metadata?.mimetype==='image/webp')menuCutoutIds.add(match[1]);
      }
      if(files.length<limit)break;
    }
  }catch(error){console.warn('Menu cutout directory unavailable; retaining known cutouts.');}
}
function menuCutoutPhoto(row){
  return menuCutoutIds.has(String(row.id))?SB.url+'/storage/v1/object/public/menu-images/restaurant-menu-cutouts/'+row.id+'.webp':'';
}
function menuArtwork(row){return menuCutoutPhoto(row)||(renderOptions.menuShowOriginalPhotos?productPhoto(row):'');}
async function api(path, opt={}){
  const response=await fetch(SB.url+'/rest/v1/'+path,{signal:AbortSignal.timeout(14000),...opt,headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json',...opt.headers}});
  if(!response.ok){const error=new Error('Studio data request failed ('+response.status+').');error.status=response.status;throw error;}
  return response.status===204?null:response.json();
}
function cachedMenu(id) {
  try { const cached=JSON.parse(localStorage.getItem('asgard.catalog.'+id)||'[]');
    return Array.isArray(cached)?cached.filter(r=>r.store_id===id && r.name):[];
  } catch { return []; }
}
function rememberMenu(id,rows) {
  try { localStorage.setItem('asgard.catalog.'+id,JSON.stringify(rows)); } catch {}
}
async function restaurantMenuFile(venue) {
  const response=await fetch(venue.menuFile);
  if(!response.ok)throw Error('The published restaurant menu could not be loaded.');
  const menu=await response.json();
  if(!Array.isArray(menu.rows)||!menu.rows.length)throw Error('No verified menu entries.');
  return menu.rows.map(row=>({...row,store_id:venue.id}));
}
async function isConnectedBranch(venue) {
  const params=new URLSearchParams({p_store_ids:'{'+venue.catalogStoreId+'}'});
  const rows=await api('rpc/studio_palm_coast_editor_locations?'+params);
  // The same chain's catalog ID can be reassigned to an entirely different branch.
  const streetKey=a=>String(a||'').split(',')[0].toLowerCase()
    .replace(/\bdrive\b/g,'dr').replace(/\bparkway\b/g,'pkwy')
    .replace(/\b(?:state highway|state road|highway|hwy|fl)[ -]*(\d+)\b/g,'route$1')
    .replace(/[^a-z0-9]/g,'');
  const streets=[venue.address,venue.catalogAddress].map(streetKey);
  return rows.some(r=>r.id===venue.catalogStoreId && r.is_live===true && r.is_valhalla===false &&
    r.app_surface==='ordinary' && r.menu_type==='sit_down' &&
    /,\s*palm coast\s*,\s*(?:FL|Florida)\b/i.test(r.address) && streets.includes(streetKey(r.address)));
}
async function menuForRoom(venue){
  if(!venue.menuFile)return {rows:await menuItems(venue.id),source:'catalog'};
  if(venue.catalogStoreId){
    try{
      if(await isConnectedBranch(venue)){
        const rows=await menuItems(venue.catalogStoreId);
        if(rows.length)return {rows,source:'catalog'};
      }
    }catch{/* A published branch menu remains available during a directory or catalog outage. */}
  }
  return {rows:await restaurantMenuFile(venue),source:'restaurant'};
}
async function menuItems(id){
  const rows=[]; const columns='id,name,description,price,image_url,category,store_id,section_rank,sort_order';
  for(let offset=0;;offset+=500){
    const params=new URLSearchParams({select:columns,store_id:'eq.'+id,order:'section_rank.asc.nullslast,category,sort_order.asc.nullslast,name,id',limit:'500',offset:String(offset)});
    const batch=await api('products?'+params);
    rows.push(...batch.filter(r=>r.store_id===id && r.name));if(batch.length<500)return rows;
  }
}
function loadDoc(id){return api('studio_designs?'+new URLSearchParams({id:'eq.store_components_'+id,select:'id,data,updated_at',limit:1})).then(rows=>rows[0]||null);}
function localLayoutKey(id){return 'asgard.dining-room.private-layout.v2.'+id;}
function readLocalLayout(id){try{const v=JSON.parse(localStorage.getItem(localLayoutKey(id))||'{}');return Object.fromEntries(Object.entries(v).filter(([k])=>privateLayoutKeys.has(k)));}catch{return {};}}
function saveLocalLayout(id,values,keys){const saved=readLocalLayout(id);for(const k of keys){if(values[k]===undefined)delete saved[k];else saved[k]=values[k];}localStorage.setItem(localLayoutKey(id),JSON.stringify(saved));return saved;}
function backupKey(id){return 'asgard.dining-room.v1.'+id}
function readBackup(id){try{return JSON.parse(localStorage.getItem(backupKey(id))||'null');}catch{return null;}}
function keepBackup(s){try{if(!s.touched.size){localStorage.removeItem(backupKey(s.preset.id));return;}
  localStorage.setItem(backupKey(s.preset.id),JSON.stringify({base:s.base,values:s.values,keys:[...s.touched]}));
}catch{}}
function effective(s){
  const o={...defaultsFor(catalog,s.preset),...s.values};
  const valid=(v,d,lo,hi)=>Number.isFinite(Number(v))?clamp(Number(v),lo,hi):d;
  // Existing room photographs, table controls and menu bindings are retained.
   // Migrate saved spread presets for the one-page reader without writing
   // anything until the owner actually saves.
   const wasSpread=o.menuLayout==='spread';
   o.menuLayout='single';
   if(wasSpread){o.menuHeight=Math.max(Number(o.menuHeight)||34,65);o.menuPosition=100;}
   o.menuDescriptions=false;
   o.menuNameSize=valid(o.menuNameSize,16,10,30);
   o.menuPriceSize=valid(o.menuPriceSize,16,10,30);
   o.menuPhotoSize=valid(o.menuPhotoSize,84,24,190);
   o.menuItemsPerPage=Math.round(valid(o.menuItemsPerPage,4,1,8));
   o.menuNameWeight=Math.round(valid(o.menuNameWeight,600,400,800)/100)*100;
   o.menuPriceWeight=Math.round(valid(o.menuPriceWeight,600,400,800)/100)*100;
   o.menuPhotoSlots=typeof o.menuPhotoSlots==='string'?o.menuPhotoSlots:'{}';
   o.menuTextSlots=typeof o.menuTextSlots==='string'?o.menuTextSlots:'{}';
   o.menuNameColor=/^#[0-9a-f]{6}$/i.test(o.menuNameColor)?o.menuNameColor:'#2a2018';
   o.menuPriceColor=/^#[0-9a-f]{6}$/i.test(o.menuPriceColor)?o.menuPriceColor:'#784528';
   o.menuPhotoLift=valid(o.menuPhotoLift,7,0,32);
   o.menuShadowX=valid(o.menuShadowX,0,-40,40);
   o.menuShadowY=valid(o.menuShadowY,3,-12,40);
   o.menuShadowBlur=valid(o.menuShadowBlur,8,0,30);
   o.menuShadowOpacity=valid(o.menuShadowOpacity,32,0,100);
   o.menuShadowWidth=valid(o.menuShadowWidth,80,25,100);
   o.menuRuneOpacity=valid(o.menuRuneOpacity,9,0,100);
   o.menuRuneSpeed=valid(o.menuRuneSpeed,35,0,100);
   o.menuRuneDirection=o.menuRuneDirection==='left'?'left':'right';
   o.menuShowOriginalPhotos=o.menuShowOriginalPhotos===true;
  o.tableHeight=valid(o.tableHeight,42,20,80);
  o.menuHeight=valid(o.menuHeight,34,22,86);
  o.menuPosition=valid(o.menuPosition,92,0,100);
  o.menuTextSize=valid(o.menuTextSize,11,8,20);
  o.menuScale=valid(o.menuScale,100,55,105);
  o.menuTilt=valid(o.menuTilt,14,-15,28);
  return o;
}
function applyBackup(s, remote) {
  const local=phone?null:readBackup(s.preset.id);
  const localSaved=readLocalLayout(s.preset.id);s.base={...remote,...localSaved};s.values={...s.base};s.touched=new Set();
  if(local && Array.isArray(local.keys)){
    for(const k of local.keys.filter(k=>editable.includes(k))){
      s.base[k]=local.base?.[k];
      if(local.values?.[k]===undefined)delete s.values[k];else s.values[k]=local.values[k];
      s.touched.add(k);
    }
  }
}
function syncStatus(){
  const s=selected;$('#save').disabled=!s||!s.ready||!s.touched.size||s.saving;
  if(!s)return;
  if(s.error){status(s.error,true);return;}
  if(s.saving){status('Saving…');return;}
  status(s.touched.size?'Unsaved changes':s.ready?(s.snapshot?'Saved menu catalog':Object.keys(readLocalLayout(s.preset.id)).length?'Private menu layout saved in this browser':'Store settings loaded'):'Loading store…');
}
async function save(){
  const s=selected;if(!s||s.saving||!s.ready||!s.touched.size)return;
  s.saving=true;s.error='';syncStatus();
  const id=s.preset.id, allKeys=[...s.touched],keys=allKeys.filter(k=>!privateLayoutKeys.has(k)),
    localKeys=allKeys.filter(k=>privateLayoutKeys.has(k)),values={...s.values},base={...s.base};
  try{
    let localSaved=readLocalLayout(id);
    if(localKeys.length){
      localSaved=saveLocalLayout(id,values,localKeys);
      for(const k of localKeys){if(s.values[k]===values[k])s.touched.delete(k);if(values[k]===undefined)delete s.base[k];else s.base[k]=values[k];}
      keepBackup(s);
    }
    if(!keys.length)return;
    let saved;
    for(let attempt=0;attempt<3;attempt++){
      const current=await loadDoc(id), remote=settingsIn(current?.data);
      if(changedByOthers(base,remote,values,keys))throw Error('These room settings changed elsewhere. Your edits are kept here. Reload saved settings to compare.');
      const doc=mergeSettings(current?.data,id,values,keys), timestamp=new Date().toISOString();
      const change={data:doc,updated_at:timestamp,updated_by:'dining-room-studio'};
      const params=new URLSearchParams({select:'id,data,updated_at',id:'eq.store_components_'+id});
      if(current)params.set('updated_at','eq.'+current.updated_at);
      try{
        const rows=await api('studio_designs'+(current?'?'+params:''),{method:current?'PATCH':'POST',headers:{Prefer:'return=representation'},
          body:JSON.stringify(current?change:{...change,id:'store_components_'+id,page:'store_components'})});
        if(rows?.[0]){saved=rows[0];break;}
      }catch(err){if(err.status!==409 || attempt===2)throw err;}
    }
    if(!saved)throw Error('A newer edit reached Studio first. Your changes are still here; save again.');
    const remote=settingsIn(saved.data), pending={...s.values};
    for(const k of keys){if(pending[k]===values[k])s.touched.delete(k);}
    s.base={...remote,...localSaved};s.values={...s.base};for(const k of s.touched){if(pending[k]===undefined)delete s.values[k];else s.values[k]=pending[k];}
    keepBackup(s);
  }catch(err){s.error=err.message;}finally{s.saving=false;if(s===selected){renderOptions=effective(s);syncStatus();if(s.error)options();}}
}
function change(patch){
   const s=selected;if(!s)return;
   const layoutKeys=['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos'];
   if(s.values.menuLayout==='spread'&&Object.keys(patch).some(k=>layoutKeys.includes(k))){
     patch={menuLayout:'single',menuDescriptions:false,menuHeight:renderOptions.menuHeight,menuPosition:renderOptions.menuPosition,...patch};
   }
  for(const [key,value] of Object.entries(patch)){
    if(!editable.includes(key))continue;
    if(value===undefined)delete s.values[key];else s.values[key]=value;
    if(s.values[key]===s.base[key])s.touched.delete(key);else s.touched.add(key);
  }
  s.error='';renderOptions=effective(s);keepBackup(s);syncStatus();preview();options();if(Object.hasOwn(patch,'storeWeather')||Object.hasOwn(patch,'weatherTown'))manageStoreWeather();
}
function setStoreUrl(id){const url=new URL(location.href);url.searchParams.set('store',id);history.replaceState(null,'',url);}
function existingRow(preset){return {preset,base:{},values:{},touched:new Set(),rows:[],ready:false,catalogReady:false,menuError:'',error:''};}
function menuScope(state){
  const p=state.preset;
  if(state.snapshot)return 'Previously loaded menu on this device';
  if(state.menuSource==='catalog'){
    if(p.branchNote)return p.branchNote;
    return p.catalogStoreId?'Connected Palm Coast store catalog':'';
  }
  if(state.menuSource==='restaurant')return [p.catalogStoreId?'Published menu fallback':'',p.menuScope].filter(Boolean).join(' · ');
  return p.branchNote||(!p.catalogStoreId?p.menuScope:'')||'';
}
function syncMenuOrigin(state){
  const p=state.preset, link=$('#toolsLink');
  $('#place').textContent=[p.address,menuScope(state)].filter(Boolean).join(' · ');
  $('#branchNotice').textContent=p.branchNote||'';
  if(p.menuFile && state.menuSource!=='catalog'){
    link.href=p.menuUrl;link.textContent='Official menu';link.target='_blank';link.rel='noopener';return;
  }
  const id=p.catalogStoreId||p.id;
  link.href='https://olympusmajoris-star.github.io/sleipnir-ai/store-editor.html?'+new URLSearchParams({store:id,type:'sit_down',classic:'1',native:'1',tab:'menu'});
  link.textContent='Classic menu-book tools';link.removeAttribute('target');
}
async function selectStore(preset){
  const ticket=++revision;menuIndex=0;selectedPhotoKey="";
  const s=dataCache.get(preset.id)||existingRow(preset);dataCache.set(preset.id,s);selected=s;renderOptions=effective(s);
  $('#stores').value=preset.id;$('#restaurantName').textContent=preset.name;document.title=preset.name+' · Dining rooms';
  $('#phoneLink').href=(isBooth()?'houligans.html?':'dining-room-studio.html?')+new URLSearchParams({store:preset.id,view:'phone'});
  syncMenuOrigin(s);
  for(const link of document.querySelectorAll('.restaurant-list a')) {
    if(link.dataset.id===preset.id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  setStoreUrl(preset.id);if($('#dish').open)$('#dish').close();
  preview();options();syncStatus();manageStoreWeather();
  if(s.ready && s.catalogReady)return;
  if(!s.pending){
    function redraw(){
      if(selected!==s)return;
      renderOptions=effective(s);syncMenuOrigin(s);syncStatus();preview();options();manageStoreWeather();
    }
    const cached=(async()=>{
      const snapshot=cachedMenu(preset.catalogStoreId||preset.id);
      if (!snapshot.length || s.liveRows) return;
      s.rows=snapshot;s.catalogReady=true;s.snapshot=true;s.menuError='';redraw();
    })();
    const shared=loadDoc(preset.id).then(doc=>{
      applyBackup(s,settingsIn(doc?.data));s.ready=true;s.error='';redraw();
    }).catch(()=>{s.error='Saved controls could not load. Retry before saving.';redraw();});
    const live=menuForRoom(preset).then(({rows,source})=>{
      s.menuSource=source;
      if(source==='catalog'||!preset.catalogStoreId)rememberMenu(preset.catalogStoreId||preset.id,rows);s.rows=rows;s.liveRows=true;s.catalogReady=true;s.snapshot=false;s.menuError='';redraw();
    }).catch(async()=>{
      await cached.catch(()=>{});
      if(!s.catalogReady)s.menuError='Menu couldn’t load.';
      if(selected===s){syncStatus();options();if(!s.catalogReady)preview();}
    });
    s.pending=Promise.allSettled([shared,live,cached]).finally(()=>{s.pending=null;});
  }
  await s.pending;
  if(ticket===revision)syncStatus();
}
function field(label,control){const box=el('div','field'),lab=el('label','',label);lab.append(control);box.append(lab);return box;}
function dropdown(label,items,value,handler){
  const select=el('select');select.setAttribute('aria-label',label);
  for(const item of items){const option=el('option',null,item.label||item.name);option.value=item.id;option.selected=item.id===value;select.append(option);}
  on(select,'change',()=>handler(select.value));return field(label,select);
}
let draftFrame=0;
function range(label,min,max,key,suffix,{reflow=false,step=1}={}){
  const line=el('div','slider-line'),slider=el('input'),val=el('output','',renderOptions[key]+suffix);
  slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=renderOptions[key];slider.setAttribute('aria-label',label);
  on(slider,'input',()=>{
    renderOptions[key]=+slider.value;val.textContent=slider.value+suffix;
    if(reflow){if(draftFrame)cancelAnimationFrame(draftFrame);draftFrame=requestAnimationFrame(()=>{draftFrame=0;preview();});}
    else visualUpdate();
  });
  on(slider,'change',()=>{if(draftFrame){cancelAnimationFrame(draftFrame);draftFrame=0;}change({[key]:+slider.value});});
  line.append(slider,val);return field(label,line);
}
function toggle(label,key){const wrap=el('label','check'),input=el('input');input.type='checkbox';input.checked=!!renderOptions[key];on(input,'change',()=>change({[key]:input.checked}));wrap.append(input,document.createTextNode(label));return wrap;}
function group(host,title,list,value,handler,swatch){
  host.append(el('h3','section-title',title));const wrap=el('div','group');
  for(const item of list){const b=el('button','choice');b.type='button';b.setAttribute('aria-pressed',String(item.id===value));if(swatch)b.append(swatch(item));b.append(document.createTextNode(item.label));on(b,'click',()=>handler(item.id));wrap.append(b);}
  host.append(wrap);
}
function swatch(color1,color2,cls=''){const s=el('span','chip-swatch '+cls);s.style.background='linear-gradient(115deg,'+color1+' 0% 45%,'+color2+' 100%)';return s;}

 let selectedPhotoKey='';
 let visibleMenuPages=[];
 const photoKey=row=>String(row.id||row.name+'|'+row.category);
 function photoSlots(){
   try{const data=JSON.parse(renderOptions.menuPhotoSlots||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?Object.assign(Object.create(null),data):Object.create(null);}catch{return Object.create(null);}
 }
 function photoSlot(row){
   const override=photoSlots()[photoKey(row)]||{};
   return {enabled:typeof override.enabled==='boolean'?override.enabled:!!menuArtwork(row),
     size:Number.isFinite(Number(override.size))?clamp(Number(override.size),24,190):renderOptions.menuPhotoSize,
     side:override.side==='right'?'right':'left',dx:clamp(Number(override.dx)||0,-350,350),dy:clamp(Number(override.dy)||0,-700,700)};
 }
 function editPhotoSlot(row,patch){
   const slots=photoSlots(),key=photoKey(row);
   slots[key]={...(slots[key]||{}),...patch};
   change({menuPhotoSlots:JSON.stringify(slots)});
 }

 function currentDish(){
   const rows=(visibleMenuPages[menuIndex]?.blocks||[]).filter(b=>b.row).map(b=>b.row);
   if(!rows.some(r=>photoKey(r)===selectedPhotoKey))selectedPhotoKey=rows.length?photoKey(rows[0]):'';
   return rows.find(r=>photoKey(r)===selectedPhotoKey)||null;
 }
 function textSlots(){
   try{const data=JSON.parse(renderOptions.menuTextSlots||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?Object.assign(Object.create(null),data):Object.create(null);}catch{return Object.create(null);}
 }
 function textSlot(row,kind){const v=textSlots()[photoKey(row)]?.[kind]||{};return {dx:clamp(Number(v.dx)||0,-350,350),dy:clamp(Number(v.dy)||0,-700,700)};}
 function editTextSlot(row,kind,patch){const slots=textSlots(),key=photoKey(row),entry=slots[key]||{};slots[key]={...entry,[kind]:{...(entry[kind]||{}),...patch}};change({menuTextSlots:JSON.stringify(slots)});}
 function colorField(label,key){
   const input=el('input');input.type='color';input.value=renderOptions[key];input.setAttribute('aria-label',label);
   on(input,'input',()=>{renderOptions[key]=input.value;for(const n of document.querySelectorAll('.reader-book'))applyMenuText(n);});
   on(input,'change',()=>change({[key]:input.value}));return field(label,input);
 }
 function positionFields(host,row,kind){
   if(!row)return;
   const isImage=kind==='image',v=isImage?photoSlot(row):textSlot(row,kind);
   for(const [axis,label,limit] of [['dx','Left / right',350],['dy','Up / down',700]]){
     const line=el('div','slider-line'),input=el('input'),out=el('output','',Math.round(v[axis])+' px');
     input.type='range';input.min=-limit;input.max=limit;input.step=1;input.value=v[axis];input.setAttribute('aria-label',kind+' '+label);
     on(input,'input',()=>{out.textContent=input.value+' px';const n=document.querySelector('.sit-book-leaf [data-dish-part="'+kind+'"][data-dish-key="'+CSS.escape(photoKey(row))+'"]');if(n){n.style.setProperty(axis==='dx'?'--dish-dx':'--dish-dy',input.value+'px');}});
     on(input,'change',()=>isImage?editPhotoSlot(row,{[axis]:+input.value}):editTextSlot(row,kind,{[axis]:+input.value}));
     line.append(input,out);host.append(field(label,line));
   }
   const reset=el('button','reset','Reset '+kind+' position');on(reset,'click',()=>isImage?editPhotoSlot(row,{dx:0,dy:0}):editTextSlot(row,kind,{dx:0,dy:0}));host.append(reset);
 }
 let suppressDishUntil=0;
 function movableDishPart(node,row,kind,slot){
   node.dataset.dishKey=photoKey(row);node.dataset.dishPart=kind;
   node.classList.add('movable-dish-part');
   node.style.setProperty('--dish-dx',(slot.dx||0)+'px');node.style.setProperty('--dish-dy',(slot.dy||0)+'px');
   if(phone)return;
   node.classList.add('studio-draggable');
   let drag=null;
   on(node,'pointerdown',e=>{
     if(e.button!==0)return;
     e.stopPropagation();selectedPhotoKey=photoKey(row);
     const paper=node.closest('.reader-paper'),bounds=paper?.getBoundingClientRect(),box=node.getBoundingClientRect();
     const sx=bounds&&paper.clientWidth?bounds.width/paper.clientWidth:1,sy=bounds&&paper.clientHeight?bounds.height/paper.clientHeight:1;
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:slot.dx||0,startY:slot.dy||0,sx:sx||1,sy:sy||1,bounds,box,moved:false,dx:slot.dx||0,dy:slot.dy||0};
     try{node.setPointerCapture(e.pointerId);}catch{}
     options();
   });
   on(node,'pointermove',e=>{
     if(!drag||e.pointerId!==drag.id)return;e.stopPropagation();
     const x=e.clientX-drag.x,y=e.clientY-drag.y;if(!drag.moved&&Math.abs(x)+Math.abs(y)<5)return;
     drag.moved=true;e.preventDefault();
     const b=drag.bounds,r=drag.box,dx=b?clamp(x,b.left-r.left,b.right-r.right):x,dy=b?clamp(y,b.top-r.top,b.bottom-r.bottom):y;
     drag.dx=clamp(Math.round(drag.startX+dx/drag.sx),-350,350);drag.dy=clamp(Math.round(drag.startY+dy/drag.sy),-700,700);
     node.style.setProperty('--dish-dx',drag.dx+'px');node.style.setProperty('--dish-dy',drag.dy+'px');
   });
   const finish=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;e.stopPropagation();if(d.moved){suppressDishUntil=Date.now()+500;const v={dx:d.dx,dy:d.dy};kind==='image'?editPhotoSlot(row,v):editTextSlot(row,kind,v);}};
   on(node,'pointerup',finish);on(node,'pointercancel',()=>{if(drag){drag=null;preview();options();}});
 }
 function photoInspector(host){
   host.append(el('h3','section-title','Image squares'),el('p','layout-note','Only finished transparent cutouts float. Original photography remains in the item popup. Select a dish on the visible page. Drag the image anywhere on the page, or use its size and position sliders. Add or remove squares for the selected dish.'));
   const current=visibleMenuPages[menuIndex],rows=(current?.blocks||[]).filter(b=>b.row).map(b=>b.row);
   if(!rows.length){host.append(el('p','note','No dishes on this page.'));return;}
   if(!rows.some(r=>photoKey(r)===selectedPhotoKey))selectedPhotoKey=photoKey(rows[0]);
   const row=rows.find(r=>photoKey(r)===selectedPhotoKey),slot=photoSlot(row);
   host.append(dropdown('Dish image square',rows.map(r=>({id:photoKey(r),label:r.name})),selectedPhotoKey,value=>{selectedPhotoKey=value;options();}));
   const actions=el('div','layout-presets'),add=el('button','choice',slot.enabled?'Image square added':'+ Add image square'),remove=el('button','choice','Remove image square');
   add.type=remove.type='button';add.disabled=slot.enabled;remove.disabled=!slot.enabled;
   on(add,'click',()=>editPhotoSlot(row,{enabled:true}));on(remove,'click',()=>editPhotoSlot(row,{enabled:false}));actions.append(add,remove);host.append(actions);
   if(slot.enabled){
     const line=el('div','slider-line'),slider=el('input'),value=el('output','',Math.round(slot.size)+' px');
     slider.type='range';slider.min=24;slider.max=190;slider.step=1;slider.value=slot.size;slider.setAttribute('aria-label','Selected image square size');
     on(slider,'input',()=>{value.textContent=slider.value+' px';const slots=photoSlots();slots[photoKey(row)]={...(slots[photoKey(row)]||{}),enabled:true,size:+slider.value};renderOptions.menuPhotoSlots=JSON.stringify(slots);if(draftFrame)cancelAnimationFrame(draftFrame);draftFrame=requestAnimationFrame(()=>{draftFrame=0;preview();});});
     on(slider,'change',()=>{if(draftFrame){cancelAnimationFrame(draftFrame);draftFrame=0;}editPhotoSlot(row,{enabled:true,size:+slider.value});});
     line.append(slider,value);host.append(field('Selected image size',line),
       dropdown('Image position',[{id:'left',label:'Left of name and price'},{id:'right',label:'Right of name and price'}],slot.side,side=>editPhotoSlot(row,{side})));
   }
   if(slot.enabled)positionFields(host,row,'image');
   const reset=el('button','reset','Use default image square');on(reset,'click',()=>{const slots=photoSlots();delete slots[photoKey(row)];change({menuPhotoSlots:JSON.stringify(slots)});});host.append(reset);
 }
function options(){
  if(phone || !selected)return;
  const host=$('#options');host.replaceChildren();
  const scene=sceneFor(), o=renderOptions;
  if(tab==='layout'){
    host.append(el('h3','section-title','Table & menu layout'),el('p','layout-note','Adjust the actual phone view. Table height, book size, vertical position, tilt and typography are independent. Menu layout edits are saved privately in this browser for this restaurant. Existing room controls save as before.'));
     const readable=el('button','choice','Readable single-page menu');
     readable.type='button';
     on(readable,'click',()=>change({menuLayout:'single',menuHeight:65,menuPosition:100,menuTextSize:14,menuDescriptions:false,menuScale:100,menuTilt:8,menuNameSize:16,menuPriceSize:16,menuPhotoSize:84,menuItemsPerPage:4}));
     host.append(readable,
       el('p','layout-note','One menu page at a time. Turn left or right. Tap a dish to view its larger photo and description.'),
       range('Table height',20,80,'tableHeight','%'),
       range('Menu vertical position (up / down)',0,100,'menuPosition','%'),
       range('Menu height',22,86,'menuHeight','%',{reflow:true}),
       range('Menu width',55,105,'menuScale','%',{reflow:true}),
       range('Menu forward tilt',-15,28,'menuTilt','°'),
       range('Dishes per page',1,8,'menuItemsPerPage','',{reflow:true}),
       el('h3','section-title','Name controls'),
       dropdown('Selected dish',(visibleMenuPages[menuIndex]?.blocks||[]).filter(b=>b.row).map(b=>({id:photoKey(b.row),label:b.row.name})),currentDish()?photoKey(currentDish()):'',value=>{selectedPhotoKey=value;options();}),
       range('Dish name size',10,30,'menuNameSize',' px',{reflow:true}),
       range('Dish name weight',400,800,'menuNameWeight','',{reflow:true,step:100}),colorField('Name color','menuNameColor')
     );
     positionFields(host,currentDish(),'name');
     host.append(el('h3','section-title','Price controls'),
       range('Price size',10,30,'menuPriceSize',' px',{reflow:true}),
       range('Price weight',400,800,'menuPriceWeight','',{reflow:true,step:100}),colorField('Price color','menuPriceColor')
     );
     positionFields(host,currentDish(),'price');
     host.append(el('h3','section-title','Default photo size'),
       range('Image square size',24,190,'menuPhotoSize',' px',{reflow:true}),
       toggle('Show original photos while cutouts are pending','menuShowOriginalPhotos')
     );
     photoInspector(host);
     host.append(el('h3','section-title','Floating dishes · all images'),el('p','layout-note','One set of controls moves the height and shadow for every dish together. Individual image position and size are independent.'),
       range('Dish height above paper',0,32,'menuPhotoLift',' px',{reflow:true}),
       range('Shadow left / right',-40,40,'menuShadowX',' px',{reflow:true}),
       range('Shadow up / down',-12,40,'menuShadowY',' px',{reflow:true}),
       range('Shadow blur',0,30,'menuShadowBlur',' px',{reflow:true}),
       range('Shadow opacity',0,100,'menuShadowOpacity','%',{reflow:true}),
       range('Shadow width',25,100,'menuShadowWidth','%',{reflow:true}));
     const all=el('button','choice','Apply height and shadow to all dishes');all.type='button';
     on(all,'click',()=>change(Object.fromEntries(['menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth'].map(k=>[k,renderOptions[k]]))));host.append(all);
     host.append(el('h3','section-title','Rolling Norse background'),
       toggle('Show Norse artwork','runes'),
       range('Norse opacity',0,100,'menuRuneOpacity','%',{reflow:true}),
       range('Rolling speed',0,100,'menuRuneSpeed','%',{reflow:true}),
       dropdown('Rolling direction',[{id:'right',label:'Left to right'},{id:'left',label:'Right to left'}],o.menuRuneDirection,menuRuneDirection=>change({menuRuneDirection})));
  }else if(tab==='scene'){
    const views=catalog.views.filter(v=>Object.hasOwn(scene.views||{},v.id)||v.id===scene.view);
    host.append(el('h3','section-title',scene.label));
    if(views.length>1)host.append(dropdown('View across your table',views,scene.activeView,view=>change({view})));
    if(scene.quietImage && scene.activeView===scene.view)host.append(toggle('Diners and staff','diningGuests'));
  }else if(tab==='menu'){
    group(host,'Menu case and binding',catalog.menus,o.menu,id=>change({menu:id}),m=>swatch(m.cover||m.accent,m.accent,'mini-page'));
    host.append(toggle('Rolling Norse artwork','runes'),range('Norse opacity',0,100,'menuRuneOpacity','%',{reflow:true}),range('Rolling speed',0,100,'menuRuneSpeed','%',{reflow:true}),el('p','layout-note','Book dimensions, tilt, names, prices, image squares and shadow controls are under Layout.'));
  }else if(tab==='table'){
    host.append(dropdown('Table material',catalog.tables,o.table,id=>{const t=idIn(catalog.tables,id);change({table:id,finish:t.finishes[0].id});}));
    const family=idIn(catalog.tables,o.table);group(host,family.label+' finishes',family.finishes,o.finish,id=>change({finish:id}),f=>swatch(f.color,f.accent||f.color));
  }else{
    const town=G.DiningTown.parseTown(o.weatherTown);
    host.append(toggle('Match town weather and time','storeWeather'),el('p','note',G.DiningTown.townLabel(town)),
      G.DiningTown.townPicker(town,value=>change({weatherTown:value})));
    const clock=el('p','note');clock.id='townClock';host.append(clock);
    const report=el('p','note');report.id='weatherReport';host.append(report);
    const manual=el('fieldset','manual-weather');
    manual.disabled=!!o.storeWeather;
    manual.append(dropdown('Outside weather',states.map((label,i)=>({id:weatherIds[i],label})),o.weather,id=>change({weather:id})),range('Intensity',5,100,'intensity','%'),range('Wind direction',-90,90,'wind','°'),range('Wind speed',0,100,'windSpeed','%'),toggle('Patchy window fog','fog'),
      dropdown('Sky appearance',[{id:'original',label:'Photographed sky'},{id:'golden',label:'Golden hour'},{id:'twilight',label:'Twilight'},{id:'night',label:'Night sky'}],o.skyTone,id=>change({skyTone:id})));
    host.append(manual,toggle('Animate weather and sky','motion'),el('h3','section-title','Sky previews'),toggle('Sample Raven message','skyMessage'),toggle('White-hot live-stream black hole','skyStreams'),range('Sky height',0,100,'skyPosition','%'));
    updateWeatherStatus();
  }
  const reset=el('button','reset','Restore this store’s '+({layout:'menu layout',scene:'room',menu:'menu style',table:'table',weather:'weather and sky'}[tab]));
  const keys={layout:['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos'],scene:['scene','view','diningGuests'],menu:['menu','runes','menuRuneOpacity','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos'],table:['table','finish'],weather:['weather','fog','intensity','wind','windSpeed','skyPosition','skyStreams','skyMessage','motion','skyTone','storeWeather','weatherTown']}[tab];on(reset,'click',()=>change(Object.fromEntries(keys.map(k=>[k,undefined]))));host.append(reset);
  if(selected.error || selected.menuError){
    const retry=el('button','reset',selected.ready?'Reload saved settings':'Retry loading');
    on(retry,'click',async()=>{const s=selected;if(s.ready && s.touched.size && !confirm('Replace unsaved room edits for this restaurant with the saved settings?'))return;
      if(s.ready){s.touched.clear();s.values={};s.base={};keepBackup(s);}s.ready=false;s.catalogReady=false;await selectStore(s.preset);});host.append(retry);
  }
}
function dishDetail(row){
  const content=$('#dishBody');content.replaceChildren(el('h2','',row.name),el('b','',price(row.price)));
  const source=productPhoto(row);
  if(source){const im=el('img');im.src=source;im.alt=row.name;on(im,'error',()=>im.remove());content.append(im);}
  if(row.description)content.append(el('p','',row.description));
  if(selected.preset.menuFile){
    const note=el('p','note',menuScope(selected));
    const link=el('a','','Official restaurant menu');link.href=selected.preset.menuUrl;link.target='_blank';link.rel='noopener';
    content.append(note, link);
  }
  $('#dish').showModal();
}
function readerFraction(){return 1-clamp(Number(renderOptions.tableHeight)/100,.20,.80);}
function readerGeometry(w,h){
  const width=w*.92*clamp(Number(renderOptions.menuScale)/100,.55,1.05);
  const height=Math.max(1,h*clamp(Number(renderOptions.menuHeight)/100,.22,.86)-8);
  const top=4+Math.max(0,h-height-8)*clamp(Number(renderOptions.menuPosition)/100,0,1);
  return {width,height,top,roomH:h*readerFraction()};
}
function applyMenuText(node){
   const body=clamp(Number(renderOptions.menuTextSize),8,20);
   node.style.setProperty('--reader-text',body+'px');
   node.style.setProperty('--reader-name',renderOptions.menuNameSize+'px');
   node.style.setProperty('--reader-price',renderOptions.menuPriceSize+'px');
   node.style.setProperty('--reader-name-weight',String(renderOptions.menuNameWeight));
   node.style.setProperty('--reader-price-weight',String(renderOptions.menuPriceWeight));
   node.style.setProperty('--reader-name-color',renderOptions.menuNameColor);
   node.style.setProperty('--reader-price-color',renderOptions.menuPriceColor);
   node.style.setProperty('--reader-heading',Math.max(10,body)+'px');
   node.style.setProperty('--reader-photo',renderOptions.menuPhotoSize+'px');
   node.style.setProperty('--dish-lift',renderOptions.menuPhotoLift+'px');
   node.style.setProperty('--shadow-x',renderOptions.menuShadowX+'px');
   node.style.setProperty('--shadow-y',renderOptions.menuShadowY+'px');
   node.style.setProperty('--shadow-blur',renderOptions.menuShadowBlur+'px');
   node.style.setProperty('--shadow-opacity',renderOptions.menuShadowOpacity/100);
   node.style.setProperty('--shadow-width',renderOptions.menuShadowWidth+'%');
   node.style.setProperty('--rune-opacity',renderOptions.menuRuneOpacity/100);
   node.style.setProperty('--rune-duration',Math.max(6,105-renderOptions.menuRuneSpeed)+'s');
   node.style.setProperty('--rune-play',renderOptions.menuRuneSpeed===0?'paused':'running');
   node.style.setProperty('--rune-direction',renderOptions.menuRuneDirection==='left'?'reverse':'normal');
 }
 function readerRow(item,measure=false,spread=false){
   const b=el('button','reader-item reference-item-words single-photo-row');b.type='button';
   if(!measure)b.setAttribute('aria-label',item.name+' '+price(item.price));
   const source=menuArtwork(item),cutout=!!menuCutoutPhoto(item),slot=photoSlot(item);
   if(slot.enabled&&(source||!phone)){
     const square=el('span','reader-image-square'+(cutout?' floating-photo':'')+(!source?' missing-image-square':''));
     square.style.setProperty('--dish-square',slot.size+'px');
     if(source){const im=el(measure?'span':'img','reader-food-photo');if(!measure){im.loading='lazy';im.alt=item.name;im.src=source;on(im,'error',()=>im.style.visibility='hidden');}square.append(im);}
     else if(!measure)square.append(el('span','image-square-caption','Image square'));
     if(!measure)movableDishPart(square,item,'image',slot);b.append(square);b.dataset.photoSide=slot.side;
   }
   const words=el('div','reader-words'),heading=el('div','reader-name-line'),cost=price(item.price);
   const title=el('strong','',item.name);heading.append(title);if(!measure)movableDishPart(title,item,'name',textSlot(item,'name'));if(cost){const value=el('b','',cost);heading.append(value);if(!measure)movableDishPart(value,item,'price',textSlot(item,'price'));}
   words.append(heading);b.append(words);
   if(!measure)on(b,'click',()=>{if(Date.now()>suppressDishUntil)dishDetail(item);});return b;
 }
function focusPages(rows,w,h){
  const groups=new Map();
  for(const row of rows){const name=row.category||'Menu';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(row);}
  const spread=false,geometry=readerGeometry(w,h);
  const measure=el('div','reader-measure');applyMenuText(measure);
  document.body.append(measure);
  const leaves=[];let blocks=[],used=0,first='',dishCount=0;
  function dimensions(){
    const right=leaves.length%2===0;
    const cover=right?[.075,.075,.856,.961]:[.226,.077,.958,.945],paper=right?[.089,.093,.824,.920]:[.252,.093,.939,.920];
    const cw=spread?Math.max(1,(geometry.width-16)/2-14):Math.max(1,geometry.width*(paper[2]-paper[0])/(cover[2]-cover[0])-24);
    const ph=spread?geometry.height-26:geometry.height*(paper[3]-paper[1])/(cover[3]-cover[1]);
    measure.style.width=cw+'px';
    const crest=spread?14:(selected.preset.logoUrl?52:Math.max(30,measureBlock(el('div','reader-wordmark',selected.preset.name))));
    return Math.max(36,ph-(spread?4:6)-(spread?4:8)-crest-(spread?18:2));
  }
  function measureBlock(node){
    measure.replaceChildren(node);
    const style=getComputedStyle(node);
    return node.getBoundingClientRect().height+parseFloat(style.marginTop||0)+parseFloat(style.marginBottom||0);
  }
  const rowH=row=>measureBlock(readerRow(row,true,spread));
  const headH=name=>measureBlock(el('h3',spread?'spread-reader-section':'reader-section',name));
  const flush=()=>{if(blocks.length)leaves.push({name:first,blocks,labels:blocks.filter(b=>b.header).map(b=>b.header)});blocks=[];used=0;first='';dishCount=0;};
  try{
    let height=dimensions();
    for(const [name,items] of groups){
      if(used&&dishCount>=renderOptions.menuItemsPerPage){flush();height=dimensions();}
      if(!first)first=name;blocks.push({header:name});used+=headH(name);
      let firstRow=true;
      for(const row of items){
        let rh=rowH(row);
        if(!firstRow&&dishCount>=renderOptions.menuItemsPerPage){flush();height=dimensions();first=name;const cont=name+' (cont.)';blocks.push({header:cont});used+=headH(cont);rh=rowH(row);}
        blocks.push({row});used+=rh;dishCount++;firstRow=false;
      }
    }
    flush();
    if(!leaves.length)leaves.push({name:'Menu',blocks:[],labels:[]});
    if(!spread)return leaves;
    const pages=[];
    for(let i=0;i<leaves.length;i+=2){
      const left=leaves[i],right=leaves[i+1];
      pages.push({name:left.name,labels:[...left.labels,...(right?.labels||[])],leaves:[left,right||{name:'',blocks:[],labels:[]}]});
    }
    return pages;
  }finally{measure.remove();}
}
function setCrop(el,url,r){
  const [l,t,rr,b]=r,ww=rr-l,hh=b-t;
  el.style.backgroundImage='url("'+url+'")';
  el.style.backgroundSize=(100/ww)+'% '+(100/hh)+'%';
  el.style.backgroundPosition=(l/(1-ww)*100)+'% '+(t/(1-hh)*100)+'%';
}
function singlePaperFor(page,idx){
  const o=renderOptions,style=idIn(catalog.menus,o.menu);
  const config=selected.preset.menuCase;
  const chosen=o.menu===selected.preset.menu&&config ? config : {color:style.cover||style.accent,binding:style.binding};
  const right=idx%2===0;
  const url='assets/sit-down/menu/menu-page-'+(right?'right':'left')+'.png.png';
  const coverCrop=right?[.075,.075,.856,.961]:[.226,.077,.958,.945];
  const paperCrop=right?[.089,.093,.824,.920]:[.252,.093,.939,.920];
  const article=el('article','reader-book');article.dataset.binding=chosen.binding||'leather';article.style.setProperty('--case',chosen.color||'#392519');applyMenuText(article);
  setCrop(article,url,coverCrop);
  article.append(el('span','reader-case-tint'));
  const paper=el('section','reader-paper reference-menu-paper');setCrop(paper,url,paperCrop);
  const [l,t,r,b]=coverCrop;paper.style.left=(paperCrop[0]-l)/(r-l)*100+'%';paper.style.right=(r-paperCrop[2])/(r-l)*100+'%';
  paper.style.top=(paperCrop[1]-t)/(b-t)*100+'%';paper.style.bottom=(b-paperCrop[3])/(b-t)*100+'%';
  if(o.runes){
    const art=['ancient-norse-valknut','ancient-viking-runestone','ancient-viking-carving','ancient-runic-circle'];
    const rune=el('span','reader-rune reader-rune-rolling');rune.style.backgroundImage='url("'+SB.url+'/storage/v1/object/public/Vahalla%20bg/'+art[(hash(selected.preset.id)+idx)%4]+'-stockcake.jpg")';paper.append(rune);
  }
  const content=el('div','reader-paper-scroll');
  if(selected.preset.logoUrl){
    const logo=el('img','reader-crest');logo.src=selected.preset.logoUrl;logo.alt=selected.preset.name;
    on(logo,'error',()=>logo.replaceWith(el('div','reader-wordmark',selected.preset.name)));content.append(logo);
  }else content.append(el('div','reader-wordmark',selected.preset.name));
  for(const block of page.blocks){
    if(block.header){content.append(el('h3','reader-section',block.header));continue;}
    content.append(readerRow(block.row));
  }
  if(!page.blocks.length)content.append(el('p','reader-description',selected.catalogReady?'No menu items for this restaurant yet.':selected.menuError||'Loading dishes…'));
  paper.append(content);article.append(paper);
  if(['brass-post','field-guide'].includes(chosen.binding))article.append(el('span','reader-rivets'));
  if(chosen.binding==='clipboard')article.append(el('span','reader-clip'));
  article.append(el('span','reader-case-rim'));
  return article;
}
function spreadPaperFor(page,idx){
  const o=renderOptions,style=idIn(catalog.menus,o.menu),config=selected.preset.menuCase;
  const chosen=o.menu===selected.preset.menu&&config?config:{color:style.cover||style.accent,binding:style.binding};
  const book=el('article','book editor-spread');
  book.dataset.binding=chosen.binding||'leather';
  book.style.setProperty('--paper',style.paper||'#f2e5cb');
  book.style.setProperty('--ink',style.ink||'#2a2018');
  book.style.setProperty('--accent',style.accent||'#6a462d');
  book.style.setProperty('--cover',chosen.color||'#503320');
  book.style.setProperty('--book-font','Arial,system-ui,sans-serif');applyMenuText(book);
  for(let side=0;side<2;side++){
    const leaf=el('section','leaf reference-menu-paper');
    if(side===0)leaf.append(el('div','spread-venue',selected.preset.name));
    else leaf.append(el('div','spread-venue spread-venue-blank',' '));
    const content=el('div','spread-content');
    for(const block of page.leaves[side].blocks){
      if(block.header)content.append(el('h3','spread-reader-section',block.header));
      else content.append(readerRow(block.row,false,true));
    }
    if(!page.leaves[side].blocks.length&&side===0)content.append(el('p','reader-description',selected.catalogReady?'No menu items yet.':selected.menuError||'Loading dishes…'));
    leaf.append(content,el('div','page-no',String(idx*2+side+1)));book.append(leaf);
  }
  return book;
}
function paperFor(page,idx){return singlePaperFor(page,idx);}
function observedWeather(properties,now=Date.now()){
  const observed=Date.parse(properties?.timestamp);
  if(!Number.isFinite(observed)||observed>now+600000||now-observed>3*3600000)return null;
  const description=String(properties.textDescription||'').trim();
  const reports=(properties.presentWeather||[]).filter(r=>r&&!/^(?:VC|RE)/i.test(r.rawString||'')).map(r=>r.weather||'');
  const words=(description.replace(/(?:rain|showers?|snow|fog|mist|thunderstorms?) (?:nearby|in (?:the )?vicinity)/ig,'')+' '+reports.join(' ')).toLowerCase();
  if(!words.trim()||/^(?:unknown|unavailable|n\/a)$/i.test(words.trim()))return null;
  const mode=/thunder/.test(words)?'storm':/sleet|ice pellets|freezing rain/.test(words)?'sleet':/snow/.test(words)?(/light|flurr/.test(words)?'flurries':'snow'):/drizzle/.test(words)?'drizzle':/rain|shower/.test(words)?'rain':/fog|mist/.test(words)?'fog':/overcast|mostly cloudy/.test(words)?'overcast':/cloud/.test(words)?'clouds':'clear';
  const speed=properties.windSpeed, highCloud=(properties.cloudLayers||[]).map(layer=>({CLR:0,FEW:20,SCT:45,BKN:75,OVC:100})[layer.amount]).filter(Number.isFinite);
  return {mode,fog:/fog|mist/.test(words),description:description||reports.join(', '),observed,
    source:'National Weather Service · Flagler Executive Airport',cover:highCloud.length?Math.max(...highCloud):undefined,
    windSpeed:Number.isFinite(speed?.value)?speed.value*(String(speed.unitCode).includes('m_s')?3.6:1):undefined,windFrom:properties.windDirection?.value};
}
const weatherTown=()=>G.DiningTown.parseTown(renderOptions?.weatherTown);
const townKey=t=>[t.lat,t.lon,t.zone].join('/');
function currentWeather(){
  if(!renderOptions?.storeWeather || localWeather.key!==townKey(weatherTown()))return null;
  const r=localWeather.reading;return r&&Date.now()-r.observed<3*3600000?r:null;
}
function updateWeatherStatus(){
  if(!renderOptions)return;
  const town=weatherTown(), clock=G.DiningTown.formatTime(town), phase=G.DiningTown.solar(town),live=renderOptions.storeWeather;
  const time=$('#townClock'), report=$('#weatherReport'), label=$('.phone-top-label'),reading=currentWeather();
  if(time)time.textContent=clock+' · '+phase.label;
  if(report){
    report.hidden=!live;
    const age=reading?Math.max(0,Math.round((Date.now()-reading.observed)/60000)):0;
    const reportTime=reading?.issued?'For '+G.DiningTown.formatTime(town,reading.observed)+' · issued '+G.DiningTown.formatTime(town,reading.issued):
      reading?G.DiningTown.formatTime(town,reading.observed)+' ('+(age?age+' min ago':'just now')+')':'';
    const observed=reading?(reading.description||states[weatherIds.indexOf(reading.mode)])+' · '+reading.source+' · '+reportTime:'';
    report.textContent=[observed,localWeather.status].filter(Boolean).join(' · ')||'Checking current conditions…';
  }
  if(label){
    label.textContent=live?[town.name,clock,phase.label,reading?(reading.description||states[weatherIds.indexOf(reading.mode)]):localWeather.status.startsWith('Current weather unavailable')?'Weather unavailable':'Weather pending'].join(' · '):'Table menu';
    if(reading?.credit){
      const link=el('a','weather-credit',reading.credit);link.href='https://creativecommons.org/licenses/by/4.0/';
      link.target='_blank';link.rel='noopener';link.title=reading.credit+' · CC BY 4.0 · adapted as sky and weather effects';
      label.append(' · ',link);
    }
  }
}
async function readTownWeather(town){
  const home=G.DiningTown.home;
  if(town.zone===home.zone && Math.abs(town.lat-home.lat)<.09 && Math.abs(town.lon-home.lon)<.09){
    try{
      const response=await fetch('https://api.weather.gov/stations/KFIN/observations/latest',{headers:{Accept:'application/geo+json'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
      if(response.ok){const data=await response.json(),r=observedWeather(data.properties);if(r)return r;}
    }catch{/* Open-Meteo covers gaps when the station is unavailable. */}
  }
  return G.DiningTown.conditions(town);
}
async function refreshStoreWeather(force=false){
  if(!selected || !renderOptions.storeWeather || document.hidden)return;
  const town=weatherTown(), key=townKey(town), phase=G.DiningTown.solar(town).tone;
  if(key!==localWeather.key){
    Object.assign(localWeather,{key,checked:0,reading:null,pending:false,status:'',phase:''});
    localWeather.request++;
  }
  const stale=localWeather.reading&&!currentWeather();
  if(stale)localWeather.reading=null;
  if(phase!==localWeather.phase||stale){localWeather.phase=phase;visualUpdate();}
  updateWeatherStatus();
  const now=Date.now(),retryAfter=currentWeather()?15*60000:2*60000;
  if(localWeather.pending || !force&&now-localWeather.checked<retryAfter)return;
  const ticket=++localWeather.request;
  localWeather.pending=true;localWeather.checked=now;localWeather.status='Checking current conditions…';updateWeatherStatus();
  try{
    const reading=await readTownWeather(town);
    if(ticket!==localWeather.request)return;
    localWeather.reading=reading;localWeather.status='';
  }catch{
    if(ticket!==localWeather.request)return;
    localWeather.status=currentWeather()?'Update unavailable. Showing the last report.':'Current weather unavailable. Showing your manual weather.';
  }finally{
    if(ticket===localWeather.request){
      localWeather.pending=false;updateWeatherStatus();visualUpdate();
    }
  }
}
function manageStoreWeather(){
  clearInterval(localWeather.timer);localWeather.timer=0;
  if(renderOptions.storeWeather){
    refreshStoreWeather();localWeather.timer=setInterval(()=>refreshStoreWeather(),60000);
  }else{
    localWeather.request++;Object.assign(localWeather,{key:'',checked:0,reading:null,status:'',pending:false,phase:''});updateWeatherStatus();
    if(!phone)localWeather.timer=setInterval(()=>{if(!document.hidden)updateWeatherStatus();},60000);
  }
}
function polygon(points){return 'polygon('+points.map(([x,y])=>(x*100).toFixed(3)+'% '+(y*100).toFixed(3)+'%').join(',')+')';}
function photoPath(image){return typeof image==='string'&&/^assets\/sit-down\/[a-z\d/_-]+\.webp$/i.test(image)?image:'';}
const materialImages=new Map();
function textureAsset(family){
  if(!materialImages.has(family)){
    const im=new Image();on(im,'load',visualUpdate);im.src='assets/sit-down/surfaces/'+encodeURIComponent(family)+'.webp';
    materialImages.set(family,im);
  }
  return materialImages.get(family);
}
function trace(ctx,shape,w,h){
  if(!shape?.length)return;
  ctx.moveTo(shape[0][0]*w,shape[0][1]*h);
  for(const [x,y] of shape.slice(1))ctx.lineTo(x*w,y*h);ctx.closePath();
}
function paintTable(canvas,scene,preset,o,w,h,ratio){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const sourceFamily=scene.table, sourceFinish=scene.finish;
  if(o.table===sourceFamily && o.finish===sourceFinish)return;
  const family=idIn(catalog.tables,o.table), f=idIn(family.finishes,o.finish), texture=textureAsset(family.id);
  const shape=scene.tablePolygon||[[0,.6],[1,.6],[1,1],[0,1]];
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.save();ctx.beginPath();trace(ctx,shape,w,h);ctx.clip();
  if(sourceFamily===family.id){
    // Retain the grain, stone flecks and reflections in the photographed material.
    canvas.style.mixBlendMode='color';ctx.globalAlpha=.81;ctx.fillStyle=f.color;ctx.fillRect(0,0,w,h);
  }else{
    canvas.style.mixBlendMode='normal';
    const top=Math.min(...shape.map(p=>p[1]))*h;
    ctx.fillStyle=f.color;ctx.fillRect(0,top,w,h-top);
    if(texture.complete && texture.naturalWidth){
      // Perspective foreshortening: distant rows sample more grain horizontally.
      for(let y=Math.floor(top);y<h;y+=2){
        const depth=clamp((y-top)/Math.max(1,h-top),0,1);
        const sw=texture.naturalWidth*(.98-.24*depth),sy=(depth*(.64+.36*depth))*texture.naturalHeight;
        ctx.drawImage(texture,(texture.naturalWidth-sw)/2,Math.min(texture.naturalHeight-4,sy),sw,3,0,y,w,2.4);
      }
      ctx.globalCompositeOperation='color';ctx.globalAlpha=.74;ctx.fillStyle=f.color;ctx.fillRect(0,top,w,h-top);
      ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.42;ctx.fillStyle=f.accent||f.color;ctx.fillRect(0,top,w,h-top);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }else{
      const grad=ctx.createLinearGradient(0,top,w*.3,h);grad.addColorStop(0,f.accent||f.color);grad.addColorStop(.45,f.color);grad.addColorStop(1,f.accent||f.color);ctx.fillStyle=grad;ctx.fillRect(0,top,w,h-top);
    }
    const light=ctx.createLinearGradient(0,top,0,h);light.addColorStop(0,'#2c201e28');light.addColorStop(.2,'#ffedcd14');light.addColorStop(.84,'#33211609');light.addColorStop(1,'#170f1233');ctx.fillStyle=light;ctx.fillRect(0,top,w,h-top);
  }
  ctx.restore();
}
function skyMask(scene){
  return {panes:scene.windows||[],cutouts:scene.cutouts||[],sky:scene.skyWindows||scene.windows||[]};
}
function windowMist(ctx,w,h,t,amount){
  ctx.save();
  for(let i=0;i<16;i++){
    const x=((i*141.7+t*(.5+i%3))%(w*1.6+w*.5))-w*.24,y=h*(.06+(i*37%26)/100);
    const rx=w*(.1+(i%5)*.07),ry=h*(.025+(i%4)*.018);
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const mist=ctx.createRadialGradient(0,0,0,0,0,1);
    mist.addColorStop(0,'rgba(225,233,238,'+amount+')');mist.addColorStop(1,'rgba(225,233,238,0)');ctx.fillStyle=mist;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }ctx.restore();
}
// Seamless bands of multi-scale density move at different speeds behind the window frames.
const cloudTiles=new Map();
function cloudTile(band,dense,tone){
  const night=tone==='night',twilight=tone==='twilight',warm=tone==='golden';
  const key=[band,dense,tone].join('/');
  if(cloudTiles.has(key))return cloudTiles.get(key);
  const tile=document.createElement('canvas');tile.width=384;tile.height=112;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(tile.width,tile.height);
  const values=new Float32Array(64*48);let state=band===0?3571:9437;
  for(let i=0;i<values.length;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;values[i]=state/4294967296;}
  function noise(u,v,cols,rows){
    const x=u*cols,y=v*rows,xi=Math.floor(x),yi=Math.floor(y);
    const dx=x-xi,dy=y-yi,sx=dx*dx*(3-2*dx),sy=dy*dy*(3-2*dy);
    const a=(yi%48)*64,b=((yi+1)%48)*64,i=xi%cols,j=(xi+1)%cols;
    const upper=values[a+i]+(values[a+j]-values[a+i])*sx;
    const lower=values[b+i]+(values[b+j]-values[b+i])*sx;
    return upper+(lower-upper)*sy;
  }
  const shadow=night?[32,43,67]:twilight?[79,77,101]:warm?[112,100,104]:dense?[77,89,104]:[107,130,149];
  const light=night?[135,148,171]:twilight?[204,174,184]:warm?[253,211,169]:[248,247,239];
  for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
    const u=x/tile.width,v=y/(tile.height-1);
    const n=.46*noise(u,v,6,3)+.29*noise(u,v+.32,12,7)+.16*noise(u,v+.13,24,13)+.09*noise(u,v+.41,48,24);
    const body=clamp((n-(dense?.21:.34))/(dense?.49:.34),0,1);
    const fade=Math.pow(Math.sin(Math.PI*v),.63);
    const shine=clamp(.11+n*.96+(1-v)*.34-v*.16,0,1);
    const ix=(y*tile.width+x)*4;
    for(let c=0;c<3;c++)img.data[ix+c]=shadow[c]+(light[c]-shadow[c])*shine;
    img.data[ix+3]=255*body*fade;
  }
  ctx.putImageData(img,0,0);cloudTiles.set(key,tile);return tile;
}
function drawCloudBanks(ctx,bounds,t,clouds){
  const {left,top,width,height}=bounds;
  for(let band=0;band<2;band++){
    const sw=width*(band?1.6:2),sh=height*(band?.91:.98);
    const vx=(.014+Math.abs(clouds.wind)*.022)*(band?1.6:1)*clouds.direction;
    const dx=(t*vx*width+sw*(band?.34:.07))%sw;
    const start=left+((dx%sw)+sw)%sw-sw;
    const y=top+height*(band?.13:-.23);
    const tile=cloudTile(band,clouds.dense,clouds.tone);
    ctx.globalAlpha=band?clouds.alpha*.84:clouds.alpha;
    for(let x=start;x<left+width;x+=sw)ctx.drawImage(tile,x,y,sw+.5,sh);
  }
  ctx.globalAlpha=1;
}
function effectLayer(canvas,scene,o,w,h,ratio){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
  const mask=skyMask(scene), areas=mask.panes.filter(p=>p.length>=3);
  if(!areas.length)return ()=>{};
  const coords=(mask.sky.length?mask.sky:areas).flat(), minX=Math.min(...coords.map(p=>p[0])), maxX=Math.max(...coords.map(p=>p[0])), minY=Math.min(...coords.map(p=>p[1])), maxY=Math.max(...coords.map(p=>p[1]));
  const observed=currentWeather(),tone=o.storeWeather?G.DiningTown.solar(weatherTown()).tone:o.skyTone;
  const mode=observed?.mode||o.weather,snow=['flurries','snow','sleet'].includes(mode),rain=['drizzle','rain','storm','sleet'].includes(mode);
  const dense=['overcast','storm','rain','snow','sleet','fog'].includes(mode);
  const cloudsOn=mode!=='clear'||observed?.cover>=28,haze=observed?!!observed.fog:!!(o.fog||mode==='fog');
  if(!snow&&!rain&&!cloudsOn&&!haze&&!o.skyStreams&&!o.skyMessage&&tone==='original')return ()=>{};
  const power=observed?clamp(({drizzle:.27,flurries:.30,rain:.72,snow:.80,storm:.97,sleet:.58})[mode]||.54,.05,1):clamp(Number(o.intensity)/100,.05,1);
  const direction=Number.isFinite(observed?.windFrom)?-Math.sin(observed.windFrom*Math.PI/180):Math.sin(Number(o.wind)/180*Math.PI);
  const wind=Number.isFinite(observed?.windSpeed)?clamp(observed.windSpeed/50,0,1):Number(o.windSpeed)/100;
  const skyBounds={left:minX*w,top:minY*h,width:Math.max(1,(maxX-minX)*w),height:Math.max(1,(maxY-minY)*h)};
  const count=Math.round((rain?126:87)*(mode==='flurries'||mode==='drizzle'?.48:1)*(.24+.76*power));
  let seed=hash(scene.id);const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const particles=Array.from({length:count},()=>({x:random(),y:random(),z:random(),a:random()*6.28}));
  const rainyGlass=scene.outdoor!==true && !/patio|terrace|porch|veranda/.test(scene.id);
  const beads=Array.from({length:Math.round(count*.7)},()=>({x:random(),y:random(),size:.35+random()*1.1}));
  const moving=o.motion&&(snow||rain||cloudsOn||o.skyStreams||o.skyMessage)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,last=0;
  function paint(t){
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();for(const p of areas)trace(ctx,p,w,h);ctx.clip();
    if(mask.cutouts.length){ctx.beginPath();ctx.rect(0,0,w,h);for(const p of mask.cutouts)trace(ctx,p,w,h);ctx.clip('evenodd');}
    // Extend the exposure adjustment across the window, then refine the actual sky separately.
    if(tone!=='original'){
      const outside={daylight:['#c6e2f63c','#ffe0b015'],golden:['#e6963a69','#f6b57c36'],twilight:['#3e416da1','#6a58764f'],night:['#08172bdc','#152436a6']}[tone];
      if(outside){
        const all=areas.flat(),bottom=Math.max(...all.map(p=>p[1]))*h;
        const shade=ctx.createLinearGradient(0,minY*h,0,Math.max(minY*h+1,bottom));
        shade.addColorStop(0,outside[0]);shade.addColorStop(1,outside[1]);ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      }
    }
    ctx.save();ctx.beginPath();for(const p of mask.sky)trace(ctx,p,w,h);ctx.clip();
    if(tone!=='original'){
      const palette={daylight:['#8ecaf989','#dbedfb28'],golden:['#efad6bb3','#ffd1a167'],twilight:['#515684ba','#dd948855'],night:['#091329ed','#20314fb8']}[tone];
      if(palette){const wash=ctx.createLinearGradient(0,minY*h,0,Math.max(minY*h+1,maxY*h));wash.addColorStop(0,palette[0]);wash.addColorStop(1,palette[1]);ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);}
    }
    if(tone==='night'&&!dense&&!snow&&!rain){
      ctx.fillStyle='#edf2f9a8';for(const dot of particles.slice(0,mode==='clouds'?5:17)){ctx.beginPath();ctx.arc((minX+dot.x*(maxX-minX))*w,(minY+dot.y*(maxY-minY)*.48)*h,.34+.5*dot.z,0,Math.PI*2);ctx.fill();}
    }
    if(dense){ctx.fillStyle=mode==='storm'?'#202c4166':tone==='night'?'#15223556':'#73839143';ctx.fillRect(0,0,w,h);}
    if(cloudsOn)drawCloudBanks(ctx,skyBounds,t,{dense,tone,wind,direction:direction<-.08?-1:1,alpha:dense?.92:.89});
    if(o.skyMessage || o.skyStreams){
      const y=h*(minY+(maxY-minY)*(.12+.7*o.skyPosition/100)),x=(minX+(maxX-minX)*(.52+Math.sin(t*.038)*.27))*w;
      if(o.skyStreams){
        const ringX=o.skyMessage?x+w*.12:x,ringY=y-(o.skyMessage?10:0);ctx.save();ctx.translate(ringX,ringY);ctx.rotate(-.22);
        ctx.fillStyle='#070a0e';ctx.beginPath();ctx.arc(0,0,6.1,0,2*Math.PI);ctx.fill();ctx.strokeStyle='#fff8db';ctx.shadowColor='#ffecbe';ctx.shadowBlur=3;ctx.lineWidth=1;ctx.stroke();
        ctx.beginPath();ctx.ellipse(0,1,13,2.3,0,0,2*Math.PI);ctx.stroke();ctx.restore();
      }
      if(o.skyMessage){ctx.save();ctx.font='600 '+Math.max(10,w*.034)+'px Arial';ctx.textAlign='center';ctx.shadowBlur=3;ctx.shadowColor='#142539';ctx.lineWidth=2;ctx.strokeStyle='#334c5caa';ctx.strokeText('Meet me for dinner.',x,y+4);ctx.fillStyle='#fffaf2';ctx.fillText('Meet me for dinner.',x,y+4);ctx.restore();}
    }
    ctx.restore();
    if(haze)windowMist(ctx,w,h,2,.32);
    if(snow||rain){
      particles.forEach((p,i)=>{
        const flake=snow && (mode!=='sleet'||i%2===0);
        const speed=flake?(9+14*p.z):(90+90*p.z);
        const y=(p.y*(h+30)+t*speed)%(h+30)-15;
        const drift=t*direction*(3+32*wind)*(1+p.z)+(flake?Math.sin(t*.6+p.a)*5:0);
        const x=((p.x*w+drift)%(w+10)+(w+10))%(w+10)-5;
        if(flake){ctx.fillStyle='rgba(246,249,251,'+(.45+p.z*.5)+')';ctx.beginPath();ctx.arc(x,y,.55+1.35*p.z,0,2*Math.PI);ctx.fill();}
        else{ctx.strokeStyle='rgba(220,237,248,'+(.25+p.z*.34)+')';ctx.lineWidth=.55+p.z*.55;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+direction*(2+3*wind),y+3+p.z*6);ctx.stroke();}
      });
      if(rain&&rainyGlass){
        for(const b of beads){const x=b.x*w,y=b.y*h;ctx.fillStyle='#e7f2f575';ctx.beginPath();ctx.ellipse(x,y,b.size*.65,b.size,0,0,Math.PI*2);ctx.fill();}
      }
    }
    ctx.restore();
  }
  function tick(now){frame=0;if(document.hidden||!canvas.isConnected)return;if(now-last>=32){last=now;paint(now/1000+5);}frame=requestAnimationFrame(tick);}
  function visibility(){cancelAnimationFrame(frame);frame=0;if(moving&&!document.hidden)frame=requestAnimationFrame(tick);}
  paint(moving?performance.now()/1000+5:5);if(moving){on(document,'visibilitychange',visibility);visibility();}
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);};
}
function visualUpdate(){
  if(!selected)return;
  const plane=$('#reader .sit-book-plane');if(!plane)return;
  const w=plane.clientWidth,h=plane.clientHeight;if(!w||!h)return;
  const ratio=Math.min(G.devicePixelRatio||1,2),scene=sceneFor(),o=renderOptions;
  const paper=plane.querySelector('.sit-book-pages'),geometry=readerGeometry(w,h),roomH=geometry.roomH;
  paper.style.left=((w-geometry.width)/2)+'px';paper.style.top=geometry.top+'px';paper.style.width=geometry.width+'px';paper.style.height=geometry.height+'px';
  paper.style.transformOrigin='bottom center';paper.style.transform='perspective('+Math.max(400,w*1.65)+'px) rotateX('+o.menuTilt+'deg)';

  // Independent foreground: raising the tabletop occludes the fixed camera
  // view rather than resizing the room. Keep the original photo aspect ratio
  // and project the windows/weather in precisely the same coordinate space.
  const edge=(scene.tablePolygon||[]).map(p=>p[1]).filter(y=>y<.85);
  const roomEdge=clamp(edge.length?Math.min(...edge):.59,.40,.75);
  const tableEdge=clamp(edge.length?Math.max(...edge):.59,.40,.75);
  const band=plane.querySelector('.reader-room-band'),photo=band.querySelector('.reader-room-photo');
  const aspect=photo.naturalWidth&&photo.naturalHeight?photo.naturalWidth/photo.naturalHeight:2/3;
  const topCrop=.035;
  // Use one fixed camera for the reference and raised-table positions.
  // A very low table may need a proportional camera crop to expose enough
  // real room pixels; never stretch the image or invent a second tabletop.
  const fixedH=Math.max(w/aspect,h*.58/(roomEdge-topCrop));
  const sourceH=Math.max(fixedH,roomH/(roomEdge-topCrop)),sourceW=sourceH*aspect;
  const offset=-sourceH*topCrop,left=(w-sourceW)/2;
  band.style.height=roomH+'px';
  for(const layer of band.children){
    layer.style.left=left+'px';layer.style.right='auto';layer.style.top=offset+'px';
    layer.style.width=sourceW+'px';layer.style.height=sourceH+'px';
  }

  // The foreground is independently cropped from the photographed tabletop.
  // Scale uniformly to cover its available area; the room never inherits
  // the table's transformation. Surface finishes use the same source space.
  const lower=plane.querySelector('.reader-table-band'),lowerH=h-roomH;
  const lowerSourceH=Math.max(w/aspect,lowerH/(1-tableEdge)),lowerSourceW=lowerSourceH*aspect;
  lower.style.top=roomH+'px';lower.style.height=lowerH+'px';
  for(const layer of lower.children){
    layer.style.left=((w-lowerSourceW)/2)+'px';layer.style.right='auto';
    layer.style.top=(-lowerSourceH*tableEdge)+'px';
    layer.style.width=lowerSourceW+'px';layer.style.height=lowerSourceH+'px';
  }
  paintTable(lower.querySelector('.surface'),scene,selected.preset,o,lowerSourceW,lowerSourceH,ratio);
  if(weatherStop)weatherStop();weatherStop=effectLayer(band.querySelector('.sky-canvas'),scene,o,sourceW,sourceH,ratio);
}
function preview(){
  if(!selected||!catalog)return;
  if(weatherStop){weatherStop();weatherStop=null;}if(resize){resize.disconnect();resize=null;}
  const body=$('#reader'),bar=$('#bar');body.replaceChildren();bar.replaceChildren();
  const pages=focusPages(selected.rows,body.clientWidth||390,body.clientHeight||650);visibleMenuPages=pages;
  menuIndex=clamp(menuIndex,0,pages.length-1);
  G.SitDownBook.mount({body,root:bar,pages,current:menuIndex,tilt:0,memoryKey:'dining:'+selected.preset.id,makePage:i=>paperFor(pages[i],i,i===0),onPage:i=>{menuIndex=i;selectedPhotoKey='';preview();options();}});
  const pick=el('select','section-picker');pick.setAttribute('aria-label','Menu sections');const seen=new Set(),placeholder=el('option','','Sections');placeholder.value='';placeholder.selected=true;placeholder.disabled=true;pick.append(placeholder);
  pages.forEach((p,i)=>{for(const section of p.sectionLinks||p.labels||[p.name]){if(!section||seen.has(section))continue;seen.add(section);const opt=el('option','',section);opt.value=String(i);pick.append(opt);}});
  on(pick,'change',()=>{menuIndex=Number(pick.value);selectedPhotoKey='';preview();options();});bar.firstElementChild.prepend(pick);
  const plane=body.querySelector('.sit-book-plane'),scene=sceneFor(),src=photoPath(renderOptions.diningGuests===false && scene.activeView===scene.view && scene.quietImage?scene.quietImage:selectedArtwork(selected.preset,scene));
  const photo=el('img','room-photo');photo.alt=scene.label+', seen from your table';photo.draggable=false;
  if(src)photo.src=src;
  on(photo,'error',()=>{const fallback=photoPath(scene.image);if(fallback && photo.getAttribute('src')!==fallback)photo.src=fallback;else if(selected)status('That dining-room photograph could not load. The store menu is available.',true);});
  const surface=el('canvas','surface'),effects=el('canvas','sky-canvas');surface.setAttribute('aria-hidden','true');effects.setAttribute('aria-hidden','true');
  const layers=[photo];
  if(scene.tableFront && scene.activeView===scene.view && renderOptions.diningGuests!==false){
    // The guest's tabletop occludes diners across the aisle independently of changes to the room photograph.
    const front=el('img','room-table-front');front.alt='';front.draggable=false;front.src=photoPath(scene.tableFront);
    front.style.clipPath=polygon(scene.tablePolygon);layers.push(front);
  }
  const band=el('div','reader-room-band'),bandPhoto=photo.cloneNode(true);bandPhoto.alt='';bandPhoto.className='room-photo reader-room-photo';
  if(src)bandPhoto.src=src;
  on(bandPhoto,'error',()=>{const f=photoPath(scene.image);if(f&&bandPhoto.getAttribute('src')!==f)bandPhoto.src=f;});
  band.append(bandPhoto,effects);
  const lower=el('div','reader-table-band');lower.append(...layers);
  lower.append(surface);plane.prepend(lower,band);
  resize=new ResizeObserver(visualUpdate);resize.observe(plane);visualUpdate();
}
async function start(){
  if(!booth && query.get('store')===originalBoothId){
    const url=new URL('houligans.html',location.href);url.search=location.search;location.replace(url);return;
  }
  if(phone)document.body.classList.add('phone-only');
  if(query.get('embed')==='1'||window.self!==window.top)document.body.classList.add('studio-embedded');
  on(document,'visibilitychange',()=>{if(!document.hidden && renderOptions){updateWeatherStatus();refreshStoreWeather();}});
  on($('#save'),'click',save);on($('#closeDish'),'click',()=>$('#dish').close());
  on($('#dish'),'click',e=>{if(e.target===$('#dish'))$('#dish').close();});
  for(const b of document.querySelectorAll('[data-tab]'))on(b,'click',()=>{
    tab=b.dataset.tab;for(const other of document.querySelectorAll('[data-tab]'))other.setAttribute('aria-pressed',String(other===b));options();
  });
  const [response]=await Promise.all([fetch('dining-room-catalog.json'),loadMenuCutoutIds()]);if(!response.ok)throw Error('The dining room catalog could not be loaded.');
  catalog=await response.json();if(booth)catalog=booth.configure(catalog);
  if(!catalog.stores?.length||!catalog.scenes?.length||!catalog.menus?.length||!catalog.tables?.length)throw Error('The Palm Coast dining room catalog is empty.');
  const choices=[...catalog.stores].sort((a,b)=>a.name.localeCompare(b.name));
  const venues=[...choices];
  if(!booth)venues.push({id:originalBoothId,name:'Houligan’s Palm Coast'});
  venues.sort((a,b)=>a.name.localeCompare(b.name));
  const directory=$('.room-directory'),links=$('.restaurant-list');
  directory.querySelector('summary').textContent='All '+venues.length+' Palm Coast restaurants';
  directory.open=false;
  for(const venue of venues){
    const link=el('a','',venue.name);
    link.dataset.id=venue.id;
    const path=venue.id===originalBoothId?'houligans.html':'dining-room-studio.html';
    link.href=path+'?'+new URLSearchParams({store:venue.id});
    links.append(link);
  }
  for(const store of venues){const option=el('option','',store.name);option.value=store.id;$('#stores').append(option);}
  $('#stores').disabled=false;on($('#stores'),'change',()=>{const match=venues.find(s=>s.id===$('#stores').value);if(!match)return;
    if(!booth && match.id===originalBoothId){const url=new URL('houligans.html',location.href);url.search=location.search;url.searchParams.set('store',originalBoothId);location.assign(url);return;}
    if(booth && match.id!==booth.id){const url=new URL('dining-room-studio.html',location.href);url.search=location.search;url.searchParams.set('store',match.id);location.assign(url);return;}
    selectStore(match);});
  const requested=query.get('store')||booth?.id, current=choices.find(s=>s.id===requested || (requested && s.catalogStoreId===requested));
  if(requested && !current){
    // Never open a design or fetch catalog items for a restaurant outside this roster.
    document.body.classList.remove('phone-only');
    const select=$('#stores'), blank=el('option','','Choose a Palm Coast restaurant');blank.value='';blank.selected=true;select.prepend(blank);
    $('#restaurantName').textContent='Choose a restaurant';$('#bootError').hidden=false;$('#bootError').textContent='Choose a regular Palm Coast restaurant from the Studio directory to open its room.';
    on(select,'change',()=>{$('#bootError').hidden=true;},{once:true});status('Select a Palm Coast restaurant'); 
  }else await selectStore(current||choices.find(s=>/Outback Steakhouse/i.test(s.name))||choices[0]);
}
start().catch(error=>{status(error.message,true);$('#bootError').hidden=false;$('#bootError').textContent=error.message;});
})(typeof window==='undefined'?globalThis:window);

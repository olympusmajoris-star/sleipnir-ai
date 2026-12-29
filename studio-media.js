/* Shared design assets. Existing storage policies are used without widening access. */
(function(G){
'use strict';
const kind=u=>/\.(mp4|webm|mov|m4v)(?:[?#]|$)/i.test(u)?'video':'image';
const clean=p=>String(p||'').split('/').filter(x=>x&&x!=='.'&&x!=='..').join('/');
const enc=p=>clean(p).split('/').map(encodeURIComponent).join('/');
function safeURL(u){try{const x=new URL(u,typeof location==='undefined'?'https://example.org/':location.href);return ['http:','https:'].includes(x.protocol)?x.href:'';}catch{return '';}}
function localList(assets,source,path,search=''){
 const prefix=path?clean(path)+'/':''; const out=new Map();
 for(const a of assets){if(a.source!==source||!a.path.startsWith(prefix))continue;const rest=a.path.slice(prefix.length),at=rest.indexOf('/');const name=at<0?rest:rest.slice(0,at);if(!name.toLowerCase().includes(search.toLowerCase()))continue;out.set(name,at<0?{...a,name,folder:false}:{name,folder:true,path:prefix+name});}
 return [...out.values()].sort((a,b)=>Number(b.folder)-Number(a.folder)||a.name.localeCompare(b.name));
}
const backgroundThemes={
 space:/space|cosmic|galax|nebula|black[ _-]?hole|stars?|planets?|saturn|milky|webb|raven_sky|gas|dust|quasar/i,
 art:/\bart\b|artwork|illustration|painting|drawing|abstract|texture|pattern|ragnarok|asgard_ui|render/i,
 nature:/\b(?:nature|forests?|trees?|woods?|mountains?|ocean|sea|beaches?|water|waterfalls?|rivers?|lakes?|clouds?|earth|landscapes?|flowers?|gardens?|sunset|sunrise)\b/i,
 cities:/cit(?:y|ies)|urban|buildings?|architecture|street|storefront|town|interior|rooms?|cabin|restaurant|valhalla|vahalla/i
};
function backgroundText(a){return [a.name,a.path,a.source,a.category,a.cat,a.theme,...(Array.isArray(a.tags)?a.tags:[]),...(Array.isArray(a.categories)?a.categories:[])].filter(v=>typeof v==='string').join(' ');}
function backgroundAssets(assets,{category='all',search='',accept='image/*,video/*'}={}){
 const terms=String(search).trim().toLowerCase().split(/\s+/).filter(Boolean),seen=new Set();
 return (Array.isArray(assets)?assets:[]).filter(a=>{
  if(!a||a.folder||(!a.path&&!a.url))return false;
  const type=a.kind||kind(a.path||a.url),file=a.path||a.url;
  if(!['image','video'].includes(type)||!(/\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|m4v)(?:[?#]|$)/i.test(file))||!accept.includes(type))return false;
  const key=a.url||a.source+'/'+a.path,text=backgroundText(a);
  if(seen.has(key)||!terms.every(term=>text.toLowerCase().includes(term)))return false;
  if(category==='videos'&&type!=='video'||category==='photos'&&type!=='image')return false;
  if(backgroundThemes[category]&&!backgroundThemes[category].test(category==='nature'?text.replace(/[_.\/-]+/g,' '):text))return false;
  seen.add(key);return true;
 }).slice().sort((a,b)=>(a.name||a.path||a.url).localeCompare(b.name||b.path||b.url));
}
const util={kind,clean,enc,safeURL,localList,backgroundAssets};
if(typeof module!=='undefined'&&module.exports)module.exports=util;
if(!G.document)return;
const E=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
function create({url,headers}){
 let manifestPromise,lastSource='studio',lastPath='';
 const manifest=()=>manifestPromise||(manifestPromise=fetch('shared-media-catalog.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Could not load shared folders');return r.json();}).catch(e=>{manifestPromise=null;throw e;}));
 const assetURL=a=>a.url||(a.source==='Studio files'?new URL(enc(a.path),location.href).href:url+'/storage/v1/object/public/'+encodeURIComponent(a.source)+'/'+enc(a.path));
 async function upload(file){
  if(!/^(image|video)\//.test(file.type))throw Error('Choose an image or video file.');
  const path='uploads/shared/'+Date.now()+'-'+crypto.randomUUID()+'-'+file.name.replace(/[^\w.-]/g,'_');
  const r=await fetch(url+'/storage/v1/object/studio/'+path,{method:'POST',headers:headers({'Content-Type':file.type}),body:file});
  if(!r.ok)throw Error('Upload failed. Your previous selection is unchanged.');
  return {url:url+'/storage/v1/object/public/studio/'+path,kind:file.type.startsWith('video/')?'video':'image',name:file.name};
 }
 function field(label,value,onChange,accept='image/*'){
  const row=E('div','pg-row sm-field'),lab=E('label',null,label),actions=E('div','sm-actions');row.append(lab,actions);
  const browse=E('button','ghost','Browse all folders');browse.type='button';browse.onclick=()=>open({accept,onSelect:onChange});
  const pick=E('input');pick.type='file';pick.accept=accept;pick.setAttribute('aria-label','Upload '+label);
  const status=E('small','sm-status',value?decodeURIComponent(String(value).split('/').pop().split('?')[0]):'Nothing selected');status.setAttribute('role','status');
  pick.onchange=async()=>{const f=pick.files[0];if(!f)return;pick.disabled=true;status.textContent='Uploading…';try{onChange(await upload(f));}catch(e){status.textContent=e.message;}finally{pick.disabled=false;}};
  const clear=E('button','ghost','Clear');clear.type='button';clear.disabled=!value;clear.onclick=()=>onChange({url:'',kind:'image',name:''});actions.append(browse,clear);row.append(pick,status);return row;
 }
 async function openBackgrounds({accept='image/*,video/*',multiple=false,onSelect,initialSource=null,initialPath=null}){
  const previous=document.activeElement,dialog=E('dialog','sm-dialog sm-background-dialog'),head=E('header'),title=E('h2',null,'Backgrounds'),close=E('button','ghost','Close');
  dialog.setAttribute('aria-label','Backgrounds');close.type='button';head.append(title,close);
  const categories=E('nav','sm-background-categories');categories.setAttribute('aria-label','Background categories');
  const tools=E('div','sm-tools'),search=E('input','pg-sel');search.type='search';search.placeholder='Search your saved gallery';search.setAttribute('aria-label','Search background gallery');tools.append(search);
  const coverage=E('p','sm-status sm-background-coverage','Search covers the saved gallery. Browse folders also opens current Studio upload folders.');
  const body=E('div','sm-background-body'),status=E('p','sm-status','Loading your gallery…'),grid=E('div','sm-grid'),colorPanel=E('section','sm-background-colors'),pager=E('div','sm-actions'),prev=E('button','ghost','Previous'),next=E('button','ghost','Next');
  status.setAttribute('role','status');colorPanel.hidden=true;pager.append(prev,next);body.append(status,grid,colorPanel,pager);
  const footer=E('footer'),chosen=E('span',null,'Choose a background to preview'),apply=E('button','primary','Use selected');apply.type='button';apply.disabled=true;footer.append(chosen,apply);
  const file=E('input');file.type='file';file.accept=accept;file.hidden=true;file.setAttribute('aria-label','Upload a background');
  dialog.append(head,categories,tools,coverage,body,footer,file);document.body.append(dialog);dialog.showModal();
  let data=null,loadError='',category='all',offset=0,selected=null,closed=false,uploading=false,timer;const uploaded=[],selections=new Map();
  const key=a=>a.url||JSON.stringify(a);
  function stopMedia(){grid.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});}
  function finish(){if(closed)return;closed=true;clearTimeout(timer);stopMedia();dialog.close();dialog.remove();previous?.focus();}
  close.onclick=finish;dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
  function mark(){
   dialog.querySelectorAll('.sm-card').forEach(card=>{const yes=multiple?selections.has(card.dataset.asset):selected&&key(selected)===card.dataset.asset;card.classList.toggle('selected',!!yes);card.setAttribute('aria-pressed',String(!!yes));});
   apply.disabled=multiple?!selections.size:!selected;apply.textContent=multiple?'Add '+selections.size+' selected':'Use selected';
   chosen.textContent=multiple?(selections.size?selections.size+' backgrounds selected':'Choose backgrounds to preview'):selected?.name||'Choose a background to preview';
  }
  function choose(asset,media){
   grid.querySelectorAll('video').forEach(v=>v.pause());selected=asset;
   if(multiple){const id=key(asset);if(selections.has(id))selections.delete(id);else selections.set(id,asset);}
   mark();if(media?.tagName==='VIDEO'&&(!multiple||selections.has(key(asset))))media.play().catch(()=>{if(!closed)status.textContent='Video preview is unavailable in this browser. You can still choose the file.';});
  }
  apply.onclick=()=>{if(apply.disabled)return;const result=multiple?[...selections.values()]:selected;finish();onSelect(result);};
  function action(label,run){const b=E('button','ghost',label);b.type='button';b.onclick=run;categories.append(b);return b;}
  const tabs=new Map();
  for(const [id,label]of [['all','All assets'],['space','Space'],['art','Art'],['photos','Photos'],['nature','Nature'],['cities','Cities & buildings'],['videos','Videos'],['colors','Colors & gradients']]){
   if(id==='videos'&&!accept.includes('video'))continue;
   const b=action(label,()=>{category=id;offset=0;draw();});b.setAttribute('aria-pressed',String(id==='all'));tabs.set(id,b);
  }
  action('Browse folders',()=>open({accept,multiple,initialSource,initialPath,onSelect:assets=>{if(closed)return;finish();onSelect(assets);}}));
  const uploadButton=action('Upload',()=>file.click());
  file.onchange=async()=>{
   const f=file.files?.[0];file.value='';if(!f||uploading)return;
   if(!accept.includes(f.type.split('/')[0])){status.textContent='Choose a supported image or video.';return;}
   uploading=true;uploadButton.disabled=true;status.textContent='Uploading '+f.name+'…';
   try{const asset=await upload(f);if(closed)return;uploaded.unshift(asset);category='all';offset=0;search.value='';draw();choose(asset);status.textContent='Uploaded '+asset.name+'. Choose Use selected to apply it.';}
   catch(error){if(!closed)status.textContent=error.message;}
   finally{uploading=false;if(!closed)uploadButton.disabled=false;}
  };
  function colorCard(asset,background){const card=E('button','sm-card sm-color-card');card.type='button';card.dataset.asset=key(asset);card.setAttribute('aria-label','Select '+asset.name);const swatch=E('span','sm-color-swatch');swatch.style.background=background;card.append(swatch,E('span',null,asset.name));card.onclick=()=>choose(asset);return card;}
  function colors(){
   colorPanel.replaceChildren();const presets=E('div','sm-grid sm-color-grid');
   for(const [name,color]of [['Black','#000000'],['Charcoal','#182028'],['White','#ffffff'],['Deep blue','#102745'],['Soft blue','#b9d9e8'],['Warm cream','#f3e6cf']])presets.append(colorCard({kind:'color',color,name},color));
   for(const [name,a,b,angle]of [['Blue dusk','#102745','#4868a9',160],['Warm horizon','#f2a56a','#643a71',180],['Forest mist','#103d36','#b2c9a5',145],['Silver','#e7edf0','#667782',135]])presets.append(colorCard({kind:'gradient',colors:[a,b],angle,name},'linear-gradient('+angle+'deg,'+a+','+b+')'));
   const custom=E('div','sm-custom-color'),heading=E('h3',null,'Make your own'),type=E('select');
   for(const [v,l]of [['color','Solid color'],['gradient','Gradient']]){const o=E('option',null,l);o.value=v;type.append(o);}type.setAttribute('aria-label','Custom background type');
   function input(label,tag){const row=E('label','sm-color-input'),caption=E('span',null,label),el=E('input');el.type=tag;row.append(caption,el);custom.append(row);return {row,el};}
   custom.append(heading,type);const first=input('First color','color'),second=input('Second color','color'),angle=input('Gradient angle','range');first.el.value='#102745';second.el.value='#4868a9';angle.el.min='0';angle.el.max='360';angle.el.step='1';angle.el.value='160';
   const preview=E('div','sm-custom-swatch'),select=E('button','primary','Select custom color');select.type='button';preview.setAttribute('role','img');custom.append(preview,select);colorPanel.append(presets,custom);
   const value=()=>type.value==='color'?{kind:'color',color:first.el.value,name:'Custom color'}:{kind:'gradient',colors:[first.el.value,second.el.value],angle:Number(angle.el.value),name:'Custom gradient'};
   function update(selectNow=false){const gradient=type.value==='gradient';second.row.hidden=angle.row.hidden=!gradient;preview.style.background=gradient?'linear-gradient('+angle.el.value+'deg,'+first.el.value+','+second.el.value+')':first.el.value;preview.setAttribute('aria-label',gradient?'Custom gradient preview':'Custom color preview');select.textContent=gradient?'Select custom gradient':'Select custom color';if(selectNow&&!multiple)choose(value());}
   type.onchange=()=>update();for(const control of [first.el,second.el,angle.el])control.oninput=()=>update(true);select.onclick=()=>choose(value());update();mark();
  }
  function draw(){
   if(closed)return;clearTimeout(timer);stopMedia();grid.replaceChildren();for(const [id,b]of tabs)b.setAttribute('aria-pressed',String(id===category));
   const isColor=category==='colors';tools.hidden=isColor;grid.hidden=isColor;colorPanel.hidden=!isColor;pager.hidden=isColor;
   if(isColor){status.textContent='Choose a solid color or gradient, or make your own.';colors();return;}
   if(!data&&!uploaded.length){
    prev.disabled=next.disabled=true;status.textContent=loadError?loadError+'. You can still upload a background or choose a color.':'Loading your gallery…';
    if(loadError){const retry=E('button','ghost','Retry gallery');retry.type='button';retry.onclick=()=>{retry.disabled=true;loadGallery();};grid.append(retry);}return;
   }
   const assets=backgroundAssets([...uploaded,...(data?.assets||[])],{category,search:search.value,accept}),visible=assets.slice(offset,offset+60);
   prev.disabled=offset===0;next.disabled=offset+60>=assets.length;
   for(const original of visible){
    const asset={...original,name:original.name||String(original.path||original.url).split('/').pop(),kind:original.kind||kind(original.path||original.url),url:assetURL(original)},card=E('button','sm-card');
    card.type='button';card.title=asset.name;card.dataset.asset=key(asset);card.setAttribute('aria-label','Select '+asset.name);
    const media=E(asset.kind==='video'?'video':'img');media.src=asset.url;if(asset.kind==='video'){media.muted=true;media.loop=true;media.playsInline=true;media.preload='none';}else{media.loading='lazy';media.alt='';}
    media.onerror=()=>card.classList.add('sm-broken');card.append(media,E('span',null,asset.name),E('small',null,(asset.kind==='video'?'Video':'Image')+(asset.source?' · '+asset.source:'')));card.onclick=()=>choose(asset,media);grid.append(card);
   }
   status.textContent=assets.length?(offset+1)+'–'+Math.min(offset+60,assets.length)+' of '+assets.length+' matching gallery items':'No matching gallery items. Try All assets, Browse folders, or Upload.';if(loadError)status.textContent+=' Saved gallery unavailable: '+loadError;mark();body.scrollTop=0;
  }
  prev.onclick=()=>{offset=Math.max(0,offset-60);draw();};next.onclick=()=>{offset+=60;draw();};search.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{offset=0;draw();},200);};
  async function loadGallery(){loadError='';draw();try{data=await manifest();}catch(error){loadError=error.message;}draw();}
  await loadGallery();
 }
 async function open({accept='image/*,video/*',multiple=false,onSelect,initialSource=null,initialPath=null,purpose=null}){
  if(purpose==='backgrounds')return openBackgrounds({accept,multiple,onSelect,initialSource,initialPath});
  const previous=document.activeElement,dialog=E('dialog','sm-dialog'),head=E('header'),title=E('h2',null,'Shared images & videos'),close=E('button','ghost','Close');close.type='button';head.append(title,close);
  dialog.setAttribute('aria-label','Shared images and videos');
  const tools=E('div','sm-tools'),source=E('select','pg-sel'),up=E('button','ghost','↑ Parent folder'),search=E('input','pg-sel'),type=E('select','pg-sel');
  source.setAttribute('aria-label','Image folder source');search.type='search';search.placeholder='Search this folder';search.setAttribute('aria-label','Search this folder');type.setAttribute('aria-label','Media type');
  for(const [v,l]of [['all','Images & videos'],['image','Images'],['video','Videos']]){if(v==='video'&&!accept.includes('video'))continue;const o=E('option',null,l);o.value=v;type.append(o);}if(!accept.includes('video'))type.value='image';
  const category=E('select','pg-sel');category.setAttribute('aria-label','Asset category');const all=E('option',null,'All asset categories');all.value='';category.append(all);tools.append(category,source,up,search,type);const pathLabel=E('div','sm-path'),status=E('p','sm-status','Loading folders…'),grid=E('div','sm-grid'),pager=E('div','sm-actions'),prev=E('button','ghost','Previous'),next=E('button','ghost','Next'),foot=E('footer'),chosen=E('span',null,'Choose a file to preview'),apply=E('button','primary','Use selected');apply.disabled=true;pager.append(prev,next);foot.append(chosen,apply);dialog.append(head,tools,pathLabel,status,grid,pager,foot);document.body.append(dialog);dialog.showModal();
  let path='',offset=0,revision=0,selected=null,data=null,abort=null;const selections=new Map();
  function stopMedia(){grid.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load();});}
  function finish(){revision++;abort?.abort();stopMedia();dialog.close();dialog.remove();previous?.focus();}
  close.onclick=finish;dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
  apply.onclick=()=>{if(multiple?!selections.size:!selected)return;const a=multiple?[...selections.values()]:selected;finish();onSelect(a);};
  async function draw(){
   const rev=++revision;abort?.abort();abort=new AbortController();selected=null;apply.disabled=multiple?selections.size===0:true;chosen.textContent=multiple&&selections.size?selections.size+' files selected':'Choose a file to preview';stopMedia();grid.replaceChildren();status.textContent='Loading…';up.disabled=!path;prev.disabled=!offset;next.disabled=true;pathLabel.textContent=source.options[source.selectedIndex]?.text+' / '+(path||'');
   try{
    const src=data.sources.find(s=>s.id===source.value);let entries,total;
    if(src.live){const r=await fetch(url+'/storage/v1/object/list/'+encodeURIComponent(src.id),{method:'POST',headers:headers({'Content-Type':'application/json'}),signal:abort.signal,body:JSON.stringify({prefix:path,offset,limit:60,sortBy:{column:'name',order:'asc'},search:search.value})});if(!r.ok)throw Error('This folder could not be loaded. Retry or choose another folder.');const rows=await r.json();if(!Array.isArray(rows))throw Error('Unexpected folder response');entries=rows.map(a=>({source:src.id,name:a.name,path:clean(path+'/'+a.name),folder:a.id===null,kind:kind(a.name)}));total=rows.length;next.disabled=total<60;}
    else {const all=localList(data.assets,src.id,path,search.value);total=all.length;entries=all.slice(offset,offset+60);next.disabled=offset+60>=total;}
    if(rev!==revision)return;
    const visible=entries.filter(a=>a.folder||(/\.(png|jpe?g|gif|webp|avif|svg|mp4|webm|mov|m4v)$/i.test(a.path)&&(type.value==='all'||a.kind===type.value)));
    for(const a of visible){const card=E('button','sm-card');card.type='button';card.title=a.name;card.setAttribute('aria-label',(a.folder?'Open folder ':'Select ')+a.name);
     if(a.folder){card.append(E('span','sm-folder','▱'),E('span',null,a.name));card.onclick=()=>{path=a.path;offset=0;search.value='';draw();};}
     else {a.url=assetURL(a);const media=E(a.kind==='video'?'video':'img');if(a.kind==='video'){media.muted=true;media.loop=true;media.playsInline=true;media.preload='none';}else{media.loading='lazy';media.alt=a.name;}media.src=a.url;media.onerror=()=>{card.classList.add('sm-broken');};card.append(media,E('span',null,a.name),E('small',null,a.kind==='video'?'Video · click to play':'Image'));card.classList.toggle('selected',selections.has(a.url));card.onclick=()=>{if(!multiple)grid.querySelectorAll('.selected').forEach(n=>n.classList.remove('selected'));grid.querySelectorAll('video').forEach(v=>v.pause());selected=a;if(multiple){if(selections.has(a.url))selections.delete(a.url);else selections.set(a.url,a);card.classList.toggle('selected',selections.has(a.url));chosen.textContent=selections.size+' files selected';apply.disabled=selections.size===0;apply.textContent='Add '+selections.size+' selected';}else{card.classList.add('selected');chosen.textContent=a.name;apply.disabled=false;}if(a.kind==='video')media.play().catch(()=>{status.textContent='Video preview unavailable in this browser.';});};}
     grid.append(card);
    }
    lastSource=source.value;lastPath=path;status.textContent=visible.length?`${visible.length} items on this page`:'No matching media on this page.';if(!next.disabled)status.textContent+=' More items available with Next.';
   }catch(e){if(rev!==revision||e.name==='AbortError')return;status.textContent=e.message;const retry=E('button','ghost','Retry');retry.onclick=draw;grid.append(retry);}
  }
  source.onchange=()=>{path='';offset=0;search.value='';draw();};up.onclick=()=>{path=path.split('/').slice(0,-1).join('/');offset=0;search.value='';draw();};prev.onclick=()=>{offset=Math.max(0,offset-60);draw();};next.onclick=()=>{offset+=60;draw();};type.onchange=()=>{offset=0;draw();};let timer;search.oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{offset=0;draw();},250);};dialog.addEventListener('close',()=>clearTimeout(timer));
  try{data=await manifest();if(!dialog.isConnected)return;for(const s of data.sources){const o=E('option',null,s.label);o.value=s.id;source.append(o);}for(const c of data.categories||[]){for(const p of c.paths||[]){const o=E('option',null,c.label+(c.paths.length>1?' · '+p:''));o.value=JSON.stringify({source:c.source,path:p});category.append(o);}}category.onchange=()=>{if(!category.value)return;const c=JSON.parse(category.value);source.value=c.source;path=c.path;offset=0;search.value='';draw();};source.value=initialSource||lastSource;if(!source.value)source.selectedIndex=0;path=initialPath??lastPath;await draw();}catch(e){status.textContent=e.message;}
 }
 return {open,field,upload,assetURL};
}
G.SharedStudioMedia={...util,create};
})(typeof window==='undefined'?globalThis:window);


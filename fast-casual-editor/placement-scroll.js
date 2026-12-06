/* Placement Studio: fixed phone frame, numbered people, actual catalog,
 * independently saved per-store drafts. No customer-facing release changes. */
(()=>{'use strict';
const $=id=>document.getElementById(id), E=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!==undefined)e.textContent=txt;return e};
const SB=window.StudioTransferConfig,PAGE='native-page:fast_casual';
const fmt=n=>String(n).padStart(2,'0'), clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),num=(x,f)=>Number.isFinite(+x)?+x:f;
const SID='30dd81a7-bb35-4d97-bb37-51291524312c';
let suppressMenuClick=false;
const MIN_BOARD_HEIGHT=12;
const PHOTO_FLOW_VERSION=1, DEFAULT_PHOTO_BOARD_HEIGHT=61.5;
function upgradedBoard(d,preserve=false){const saved=d?.boardLayout||store.board;return (!preserve&&d?.photoFlowVersion!==PHOTO_FLOW_VERSION&&num(saved.h,store.board.h)<40)?{...saved,h:DEFAULT_PHOTO_BOARD_HEIGHT}:saved;}
const BASE_ASPECT=941/1672;
let sceneGrowth=0;
function baseSceneHeight(){return $('stage').getBoundingClientRect().width/BASE_ASPECT}
function setRoomGeometry(y,h){
 const stage=$('stage'),top=$('scene'),middle=$('scene-middle'),lower=$('scene-lower'),people=$('peopleLayer'),pending=$('pending');
 const extendedFinal=finalPreview, original=extendedFinal?finalForStore().board:store.board, end=original.y+original.h;
 const aspect=finalPreview?finalForStore().aspect[0]/finalForStore().aspect[1]:BASE_ASPECT;
 sceneGrowth=finalPreview&&!extendedFinal?0:Math.max(0,y+h-end);
 const total=100+sceneGrowth, base=10000/total, shift=sceneGrowth/total*100;
 stage.style.aspectRatio=String(aspect*100/total);
 const src=top.getAttribute('src');
 for(const layer of [middle,lower]){layer.hidden=(finalPreview&&!extendedFinal)||!src||sceneGrowth===0;if(src&&layer.getAttribute('src')!==src)layer.setAttribute('src',src);}
 const split=(!finalPreview||extendedFinal)&&src&&sceneGrowth>0;
 for(const layer of [top,middle,lower]){layer.style.height=base+'%';layer.style.width='100%';layer.style.top='0';layer.style.bottom='auto';layer.style.transform='none';layer.style.clipPath='none';}
 if(split){
  top.style.clipPath=`inset(0 0 ${100-original.y}% 0)`;
  middle.style.clipPath=`inset(${original.y}% 0 ${100-end}% 0)`;
  middle.style.transformOrigin=`center ${original.y}%`;
  middle.style.transform=`scaleY(${1+sceneGrowth/original.h})`;
  lower.style.top=shift+'%';lower.style.clipPath=`inset(${end}% 0 0 0)`;
 }
 for(const layer of [people,pending]){layer.style.top=shift+'%';layer.style.height=base+'%';layer.style.bottom='auto';}
 $('scene-scroll').classList.toggle('extended',sceneGrowth>0);
 $('scene-length').textContent=Math.round(total)+'%';
 return total;
}
let boardLayout=null;
let finalScenes={},finalPreview=false;
let roster=[],figures=[],figureMap=new Map(),store=null,placements=[],storeNotes='',selected=null,filter='All',showLabels=true,ready=false,saving=false,dirty=false,rev=0,baseStamp=null,baseDoc=null,baseFingerprint='',pages=[],current=0,scrollRAF=0,menuRows=[],storeDrafts=new Map();
function status(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error)}
function normalizeBoard(layout){
 const original=store.board;
 const h=clamp(num(layout?.h??original.h,original.h),MIN_BOARD_HEIGHT,100);
 const y=clamp(num(layout?.y??original.y,original.y),0,100-h);
 return {y:Math.round(y*100)/100,h:Math.round(h*100)/100};
}
function finalForStore(){return finalScenes[store?.scene]||null}
function setFinalPreview(value){
 finalPreview=!!(value&&finalForStore());
 const final=finalForStore();
 $('scene-mode').hidden=!final;
 $('scene-mode').textContent=finalPreview?'Edit placement draft':'View final scene';
 $('scene').src=finalPreview?final.image:store.scene;
 $('scene').hidden=!store.scene;
 $('stage').style.aspectRatio=finalPreview?final.aspect.join('/'):'941/1672';
 $('peopleLayer').hidden=finalPreview;
 document.querySelector('.board-controls').hidden=finalPreview;
 document.querySelector('.placement-controls').hidden=finalPreview;
 document.querySelector('.stage-note').textContent=finalPreview?'Final photographic scene. Swipe the board or tap menu items to explore.':'Drag people by their feet. Enlarging the board extends the scene; scroll the phone to see the counter and customers.';
 $('scene-status').textContent=finalPreview?'Final scene · interactive catalog':'Counter scene ready for placement · '+store.product_count+' menu items';
 renderBoardLayout();syncSave();
}
function renderBoardLayout(){
 const draft={...store.board,...boardLayout};
 const photographed=finalPreview?finalForStore().board:null;
 const {x,w,y,h}=finalPreview?{...photographed,h:Math.min(draft.h,100-photographed.y)}:draft;
 const total=setRoomGeometry(y,h);
 for(const id of ['bezel','board-handles']){
  const el=$(id);el.style.left=x+'%';el.style.width=w+'%';el.style.top=(y/total*100)+'%';el.style.height=(h/total*100)+'%';el.style.right='auto';
 }
 $('board-handles').classList.toggle('at-top',y<2);
 $('board-handles').classList.toggle('at-bottom',y+h>98);
 $('stage').style.setProperty('--board-font-scale',h<17?'.96':'1');
 $('board-height').max=100-y;$('board-height').value=h;
 $('board-y').max=100-h;$('board-y').value=y;
 $('board-height-value').textContent=(Math.round(h*10)/10)+'%';
 $('board-y-value').textContent=(Math.round(y*10)/10)+'%';
 $('board-handles').hidden=finalPreview||!ready||!$('board-edit').checked;
 for(const id of ['board-height','board-y','board-reset','board-edit'])$(id).disabled=finalPreview||!ready;
}
function setBoard(layout){
 const next=normalizeBoard(layout);
 if(next.y===boardLayout.y&&next.h===boardLayout.h)return;
 boardLayout=next;renderBoardLayout();changed();
}
function startBoardDrag(e,mode){
 if(!ready||e.button!==0)return;
 e.preventDefault();e.stopPropagation();
 const handle=e.currentTarget,id=e.pointerId,start=boardLayout,startY=e.clientY;
 const stageHeight=baseSceneHeight(),ticket=rev;
 handle.setPointerCapture(id);
 const move=ev=>{
  if(ev.pointerId!==id||ticket!==rev)return;
  const delta=(ev.clientY-startY)/stageHeight*100;
  if(mode==='move')setBoard({y:clamp(start.y+delta,0,100-start.h),h:start.h});
  else if(mode==='top'){
   const y=clamp(start.y+delta,0,start.y+start.h-MIN_BOARD_HEIGHT);
   setBoard({y,h:start.y+start.h-y});
  }else setBoard({y:start.y,h:clamp(start.h+delta,MIN_BOARD_HEIGHT,100-start.y)});
 };
 const end=ev=>{
  if(ev.pointerId!==id)return;
  handle.removeEventListener('pointermove',move);
  handle.removeEventListener('lostpointercapture',end);
 };
 handle.addEventListener('pointermove',move);
 handle.addEventListener('lostpointercapture',end);
}
function syncSave(){$('save').disabled=finalPreview||!store||!ready||saving||!dirty}
const safePhoto=x=>{try{const u=new URL(x,SB.url+'/storage/v1/object/public/menu-images/');return x&&u.protocol==='https:'?u.href:''}catch{return ''}};
const money=x=>x!==null&&x!==''&&Number.isFinite(+x)?'$'+Number(x).toFixed(2):'—';
async function req(path,opt={}){const r=await fetch(SB.url+'/rest/v1/'+path,{...opt,headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json',...(opt.headers||{})},signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('Studio request failed ('+r.status+').');return r.status===204?null:r.json()}
function readDoc(doc){return doc?.edits?.[PAGE]?.peoplePlacement||null}
function draftKey(id){return 'fastcasual-placement-v1:'+id}
function selectedPerson(){return placements.find(p=>p.instance===selected)}
function snapshot(){return {version:1,scene:store?.scene||null,storeId:store?.id,people:placements.map(p=>({...p})),notes:storeNotes,phoneAspect:[941,1672],labels:showLabels,boardLayout:{...boardLayout},photoFlowVersion:PHOTO_FLOW_VERSION}}
function localDraft(){if(!store)return;try{localStorage.setItem(draftKey(store.id),JSON.stringify({draft:snapshot(),baseFingerprint,dirty}));}catch(_){}}
function changed(){dirty=true;status('Unsaved placement');localDraft();syncSave()}
function maleIcon(f){const d=E('div','male-icon'+(f.maleAppearance==='black'?' black-marker':''));d.innerHTML='<svg viewBox="0 0 145 450" xmlns="http://www.w3.org/2000/svg"><ellipse cx="72.5" cy="420" rx="56" ry="9" fill="#0004"/><circle cx="73" cy="42" r="35" fill="#a6b5be" stroke="#edf2f5" stroke-width="2"/><path d="M37 83 Q73 70 108 83 L126 184 121 270 96 267 96 437 78 440 70 290 63 440 46 437 46 267 22 270 18 184Z" fill="#7d8f9d" stroke="#d7e1e7" stroke-width="2"/><path d="M24 159 14 252 32 256 46 164 M121 159 132 252 114 256 99 164" fill="#a6b5be" stroke="#d7e1e7" stroke-width="2"/></svg>';return d}
function sprite(f){if(f.male)return maleIcon(f);const n=E('div','sprite');n.style.backgroundImage='url("'+f.sheet+'")';n.style.backgroundSize=(f.sw/f.w*100)+'% '+(f.sh/f.h*100)+'%';n.style.backgroundPosition=(f.x/(f.sw-f.w)*100)+'% '+(f.y/(f.sh-f.h)*100)+'%';return n}
function labelOf(p){const matches=placements.filter(x=>x.figure===p.figure);return '#'+fmt(p.figure)+(matches.length>1?'-'+(matches.findIndex(x=>x.instance===p.instance)+1):'')}
function heightOf(p){const floor=store.floor||.76;const t=clamp((p.y-floor)/Math.max(.08,.98-floor),0,1);return (0.41+0.13*t)*(p.scale/100)}
function makePlaced(p){const f=figureMap.get(p.figure),b=E('button','placed'+(p.instance===selected?' selected':''));b.type='button';b.dataset.instance=p.instance;b.setAttribute('aria-label','Move '+labelOf(p)+' '+f.label);const h=heightOf(p),w=h*(1672/941)*(f.w/f.h);
 b.style.cssText='left:'+(p.x*100)+'%;top:'+(p.y*100)+'%;height:'+(h*100)+'%;width:'+(w*100)+'%;z-index:'+Math.round(p.y*1000);
 b.append(sprite(f));b.append(E('span','person-number',labelOf(p)));b.onpointerdown=e=>startPlaced(e,p,b);b.onclick=e=>{e.stopPropagation();select(p.instance)};return b}
function renderPeople(){const layer=$('peopleLayer');layer.classList.toggle('hide-numbers',!showLabels);layer.replaceChildren(...placements.filter(p=>figureMap.has(p.figure)).map(makePlaced));$('placed-count').textContent=placements.length;
 const list=$('placed-list');list.replaceChildren(...placements.map(p=>{const b=E('button',p.instance===selected?'on':'',labelOf(p)+' '+(figureMap.get(p.figure)?.pose||''));b.onclick=()=>select(p.instance);return b}));$('clear').disabled=!placements.length;updateSelection()}
function select(id){selected=id;renderPeople()}
function updateSelection(){const p=selectedPerson();$('selection-panel').hidden=!p;if(!p)return;
 $('selected-title').textContent=labelOf(p)+' · '+figureMap.get(p.figure).label;$('note-number').textContent=labelOf(p);
 for(const k of ['x','y','scale']){const v=k==='scale'?p.scale:p[k]*100;$(k).value=v;$(k+'-value').textContent=(Math.round(v*10)/10)+'%'}
 $('y').min=String(Math.round((store.floor||.76)*100));$('figure-notes').value=p.notes||''}
function pointerCoords(e){const r=$('peopleLayer').getBoundingClientRect(),v=$('scene-scroll').getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width,.045,.955),y:clamp((e.clientY-r.top)/r.height,store.floor||.76,.98),inside:e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=Math.max(r.top,v.top)&&e.clientY<=Math.min(r.bottom,v.bottom)}}
function addFigure(id,x=.5,y=.90){if(!figureMap.has(id)||!store)return;const p={instance:crypto.randomUUID(),figure:id,x:clamp(x,.045,.955),y:clamp(y,store.floor||.76,.98),scale:100,notes:figureMap.get(id).maleAppearance==='black'?'Black adult male in final render.':figureMap.get(id).maleAppearance==='white'?'White adult male in final render.':''};placements.push(p);selected=p.instance;changed();renderPeople()}
function startPlaced(e,p,node){if(e.button!==0)return;e.preventDefault();e.stopPropagation();selected=p.instance;node.setPointerCapture(e.pointerId);node.classList.add('dragging');const r=$('peopleLayer').getBoundingClientRect(),start={x:p.x,y:p.y,sx:e.clientX,sy:e.clientY};let moved=false;node.onpointermove=evt=>{
 const dx=(evt.clientX-start.sx)/r.width,dy=(evt.clientY-start.sy)/r.height;if(Math.abs(dx)+Math.abs(dy)>.005)moved=true;p.x=clamp(start.x+dx,.045,.955);p.y=clamp(start.y+dy,store.floor||.76,.98);const h=heightOf(p),f=figureMap.get(p.figure);node.style.left=p.x*100+'%';node.style.top=p.y*100+'%';node.style.height=h*100+'%';node.style.width=h*(1672/941)*(f.w/f.h)*100+'%';node.style.zIndex=Math.round(p.y*1000);updateSelection()};
 const done=()=>{node.onpointermove=null;node.onpointerup=null;node.onpointercancel=null;if(moved)changed();renderPeople()};node.onpointerup=done;node.onpointercancel=done}
function galleryDrag(e,f,card){if(e.button!==0)return;e.preventDefault();card.setPointerCapture(e.pointerId);let moved=false,ghost=null;const start={x:e.clientX,y:e.clientY};card.onpointermove=ev=>{if(!moved&&Math.hypot(ev.clientX-start.x,ev.clientY-start.y)>7){moved=true;ghost=E('div','drag-ghost');ghost.style.aspectRatio=f.w+'/'+f.h;ghost.append(sprite(f));document.body.append(ghost)}if(ghost){ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'}};
 function end(ev,cancel=false){card.onpointermove=null;card.onpointerup=null;card.onpointercancel=null;ghost?.remove();if(cancel)return;if(moved){const p=pointerCoords(ev);if(p.inside)addFigure(f.id,p.x,p.y)}else addFigure(f.id,.5,Math.max(.9,store.floor+.04))}
 card.onpointerup=ev=>end(ev);card.onpointercancel=ev=>end(ev,true)}
function renderGallery(){const shown=figures.filter(f=>filter==='All'||f.pose===filter||f.group===filter);$('range-count').textContent=shown.length+' / '+figures.length;
 $('gallery').replaceChildren(...shown.map(f=>{const b=E('button','gallery-card');b.type='button';b.setAttribute('aria-label','Add figure '+fmt(f.id)+' '+f.label+' '+f.pose);b.dataset.figure=f.id;const im=E('div','gallery-img');im.style.setProperty('--ratio',f.w+'/'+f.h);const pic=sprite(f);pic.style.width='100%';pic.style.height='100%';im.append(pic);b.append(E('span','card-number','#'+fmt(f.id)),im,E('span','gallery-label',f.label));b.onpointerdown=e=>galleryDrag(e,f,b);b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();addFigure(f.id)}};return b}));$('filters').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.filter===filter))}
function initial(store){if(store.name==='Burger Bros PC')return [{figure:1,x:.16,y:.83,scale:96,notes:'Woman in shorts — adjust appearance in final if desired.'},{figure:12,x:.37,y:.92,scale:100,notes:'Woman in shorts.'},{figure:8,x:.69,y:.81,scale:90,notes:''},{figure:41,x:.85,y:.91,scale:100,notes:'Male placeholder — replace with a real adult man in final.'}].map(p=>({...p,instance:crypto.randomUUID()}));if(store.name==='Subway')return [{figure:6,x:.85,y:.86,scale:100,notes:'Muted dusty pink scrubs, retain approved appearance.'},{figure:41,x:.16,y:.86,scale:102,notes:'Good-looking adult man in white polo, from approved image.'}].map(p=>({...p,instance:crypto.randomUUID()}));return []}
function applyDraft(d,preserveHeight=false){placements=(d?.people||[]).filter(p=>figureMap.has(+p.figure)).map(p=>({instance:typeof p.instance==='string'?p.instance:crypto.randomUUID(),figure:+p.figure,x:clamp(num(p.x,.5),.045,.955),y:clamp(num(p.y,.9),store.floor||.76,.98),scale:clamp(num(p.scale,100),65,140),notes:typeof p.notes==='string'?p.notes:''}));storeNotes=typeof d?.notes==='string'?d.notes:'';showLabels=d?.labels!==false;boardLayout=normalizeBoard(upgradedBoard(d,preserveHeight));renderBoardLayout();selected=null;$('store-notes').value=storeNotes;$('labels').checked=showLabels;renderPeople()}
function setupScene(s){$('phonename').textContent=s.name.toUpperCase();$('phonehead').style.background=s.accent;$('address').textContent=s.address;$('description').textContent=s.description;$('design').textContent='Design direction (draft): '+s.design;$('source').href=s.source;$('scene-status').textContent=s.scene?'Counter scene ready for placement · '+s.product_count+' menu items':'Counter scene not yet rendered · placement guide only · '+s.product_count+' menu items';
 $('approved-link').hidden=s.name!=='Subway';$('scene').hidden=!s.scene;$('pending').hidden=!!s.scene;if(s.scene)$('scene').src=s.scene;else $('scene').removeAttribute('src');
 const t=s.menuTheme||{};const stage=$('stage');stage.dataset.theme=t.rule||'default';stage.dataset.typography=t.typography||'default';stage.style.setProperty('--board-ink',t.ink||'#2e211c');stage.style.setProperty('--board-heading',t.heading||s.accent);$('bezel').style.border='0';$('bezel').style.boxShadow='none';
 $('stage').style.setProperty('--accent',s.accent);$('stage').style.setProperty('--board-paper',s.paper);
}
function openDetails(){
 const dialog=$('details'),device=document.querySelector('.place-device'),r=device.getBoundingClientRect(),top=Math.max(8,r.top+7),left=Math.max(8,r.left+7);
 dialog.style.setProperty('--detail-left',left+'px');dialog.style.setProperty('--detail-top',top+'px');dialog.style.setProperty('--detail-width',Math.min(r.width-14,innerWidth-left-8)+'px');dialog.style.setProperty('--detail-height',Math.min(r.height-14,innerHeight-top-8)+'px');dialog.style.setProperty('--detail-accent',store?.accent||'#8fdcc5');if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function studioPhoto(row){return window.FastCasualSourcePhotos?.[store?.id]?.[row.id]||(store?.id===SID?window.BurgerBrosStudioPhotos?.[row.id]||null:null)}
function photoFor(row){return studioPhoto(row)?.photo||safePhoto(row.image_url)}
function productPhoto(row){
 const photo=photoFor(row);if(!photo)return null;
 const im=E('img');im.src=photo;im.alt=row.name;im.draggable=false;im.onerror=()=>im.remove();return im;
}
function displayedPrice(row){return row.price==null?'Check local price':money(row.price)}
function openCategory(cat,rows){
 const d=$('detail-body');d.replaceChildren(E('h2','',cat),E('p','category-count',rows.length+' choices'));
 const input=E('input','menu-search');input.type='search';input.placeholder='Find an item';input.setAttribute('aria-label','Search '+cat);
 const list=E('div','popup-menu-list');d.append(input,list);
 const render=()=>{
  const q=input.value.trim().toLowerCase();
  list.replaceChildren(...rows.filter(r=>r.name.toLowerCase().includes(q)).map(row=>{
   const b=E('button','popup-menu-item');b.type='button';const im=productPhoto(row);if(im)b.append(im);
   const info=E('div','popup-menu-copy');info.append(E('strong','',row.name),E('span','popup-price',displayedPrice(row)));
   if(row.availability)info.append(E('small','',row.availability));
   b.append(info,E('span','popup-chevron','›'));b.onclick=()=>openProduct(row,()=>openCategory(cat,rows));return b;
  }));
  if(!list.childElementCount)list.append(E('p','','No matching items'));
 };
 input.oninput=render;render();openDetails();
}
function optionPhoto(option){
 const key=String(option).replace(/\s*\(\+\$[^)]*\)\s*$/,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const source=window.FastCasualIngredientPhotos?.[store?.id]?.[key];if(source)return source;
 const match=menuRows.find(r=>r.name.toLowerCase().replace(/[^a-z0-9]/g,'')===key);return match?photoFor(match):'';
}
function showOptions(d,row,groups,heading='Customize'){
 if(!groups.length)return null;
 const form=E('div','builder-form'),summary=E('p','builder-summary');
 const controls=[],visuals=[];
 function values(){return controls.flatMap(({name,input})=>input.type==='checkbox'?(input.checked?[name]:[]):(input.value&&input.value!=='Keep recipe'?[name+': '+input.value]:[]));}
 function update(){
  const size=controls.find(c=>c.name==='Size')?.input.value;
  for(const c of controls.filter(c=>c.sizeOptions)){
   const allowed=c.sizeOptions[size];for(const opt of c.input.options)opt.disabled=!!(opt.value&&allowed&&!allowed.includes(opt.value));
   if(c.input.selectedOptions[0]?.disabled)c.input.value='';
  }
  for(const v of visuals){const selected=v.input.type==='checkbox'?v.input.checked:v.input.value===v.option;v.button.classList.toggle('selected',selected);v.button.setAttribute('aria-pressed',String(selected));if(v.input.tagName==='SELECT'){v.button.disabled=[...v.input.options].find(o=>o.value===v.option)?.disabled||false;}}
  const selected=values();summary.textContent=selected.length?selected.join(' · '):'Select your options above.';
 }
 function visualChoice(option,input,activate){
  const b=E('button','visual-choice');b.type='button';const src=optionPhoto(option);
  if(src){const im=E('img');im.src=src;im.alt=option;im.draggable=false;im.onerror=()=>{im.remove();b.classList.remove('with-photo')};b.classList.add('with-photo');b.append(im);}
  b.append(E('span','choice-label',option),E('span','choice-check','✓'));b.onclick=activate;visuals.push({button:b,input,option});return b;
 }
 for(const group of groups){
  if(!group.options.length)continue;
  const field=E('fieldset','builder-group');field.append(E('legend','',group.label));
  if(group.multiple){
   const choices=E('div','visual-choices'),inputs=[];
   for(const option of group.options){
    const input=E('input');input.type='checkbox';input.value=option;input.hidden=true;
    inputs.push(input);controls.push({name:option,input});
    const b=visualChoice(option,input,()=>{if(!input.checked&&group.max&&inputs.filter(x=>x.checked).length>=group.max)return;input.checked=!input.checked;update()});
    b.append(input);choices.append(b);
   }
   field.append(choices);
  }else if(group.topping){
   const list=E('div','topping-list');
   for(const topping of group.options){
    const label=E('label','topping-row'),lead=E('span','topping-label',topping),input=E('select');const src=optionPhoto(topping);
    if(src){const im=E('img');im.src=src;im.alt=topping;im.onerror=()=>im.remove();label.append(im);}
    label.append(lead);input.setAttribute('aria-label',topping);
    for(const opt of (group.halves?(group.custom?['','Whole','Left half','Right half','Extra whole']:['','Remove','Add whole','Add left half','Add right half','Extra whole']):(group.custom?['','Add','Extra']:['','Remove','Add','Extra']))){const item=E('option','',opt||(group.custom?'None':'Keep recipe'));item.value=opt;input.append(item);}
    controls.push({name:topping,input});input.onchange=update;label.append(input);list.append(label);
   }field.append(list);
  }else{
   const input=E('select');input.hidden=true;input.setAttribute('aria-label',group.label);
   for(const opt of [...new Set([group.value||'',...group.options])]){const item=E('option','',opt||'Choose…');item.value=opt;input.append(item);}
   input.value=group.value||'';controls.push({name:group.label,input,sizeOptions:group.sizeOptions});field.append(input);
   const choices=E('div','visual-choices');for(const opt of [...new Set([group.value,...group.options])].filter(Boolean)){choices.append(visualChoice(opt,input,()=>{input.value=opt;update()}));}field.append(choices);
  }form.append(field);
 }
 d.append(E('h3','builder-title',heading),form,E('h3','builder-title','Your selections'),summary);update();return values;
}

// Independent Studio deli order builder: merchant-derived data only.
function renderDominicsOrder(host,row,onChange){
 const data=window.DominicsVerifiedOptions,record=data?.items?.[row.id],states=[];
 if(!record){host.append(E('p','deli-unverified','Item-specific ordering choices are awaiting verification. No unverified customization is offered.'));return {verified:false,values:()=>[],total:()=>0,valid:()=>false};}
 const title=E('h3','builder-title','Make it yours'),summary=E('p','builder-summary'),form=E('div','deli-options-form');
 host.append(title,form,summary);
 const fmt=c=>(c<0?'−':'+')+'
function previewBag(){if(!studioPreviewBag.has(store.id))studioPreviewBag.set(store.id,[]);return studioPreviewBag.get(store.id)}
function openPreviewBag(){const d=$('detail-body'),bag=previewBag();d.replaceChildren(E('h2','','Preview cart'),E('p','builder-footnote','Studio preview only — no real order or payment.'));
 for(const [i,line] of bag.entries()){const item=E('div','preview-bag-line');const im=productPhoto(line.row);if(im)item.append(im);const copy=E('div','popup-menu-copy');copy.append(E('strong','',line.qty+' × '+line.row.name),E('span','popup-price',line.row.price==null?'Price to confirm':money((+line.row.price+(line.extras||0))*line.qty)));if(line.options.length)copy.append(E('small','',line.options.join(' · ')));const remove=E('button','popup-back','Remove');remove.onclick=()=>{bag.splice(i,1);openPreviewBag()};item.append(copy,remove);d.append(item)}
 if(!bag.length)d.append(E('p','','Your preview cart is empty.'));else d.append(E('p','popup-price','Catalog subtotal '+money(bag.reduce((n,x)=>n+((+x.row.price||0)+(x.extras||0))*x.qty,0))));
 d.append(E('p','builder-footnote','Options and extras may change the final price.'));openDetails();
}
async function openProduct(row,back){
 const d=$('detail-body');d.replaceChildren();
 if(back){const b=E('button','popup-back','‹ All items');b.type='button';b.onclick=back;d.append(b)}
 d.append(E('h2','',row.name));const im=productPhoto(row);if(im){im.className='popup-product-photo';d.append(im);const kind=studioPhoto(row)?.kind;if(kind?.includes('format'))d.append(E('p','photo-source-note',kind));}
 d.append(E('p','popup-price',row.price==null?'Confirm local price':'Catalog price '+money(row.price)));
 if(row.description)d.append(E('p','',row.description));if(row.availability)d.append(E('p','builder-footnote',row.availability));
 const groups=window.FastCasualMenus.groups(store,row,menuRows);
 const optionsHost=E('div','product-options');d.append(optionsHost);const selections=[];const isDeli=store.name==='Dominics Deli';let deli=null;let refreshAction=()=>{};if(isDeli){deli=renderDominicsOrder(optionsHost,row,()=>refreshAction());if(deli.verified)selections.push(deli.values);}else{const first=showOptions(optionsHost,row,groups);if(first)selections.push(first);}
 const actions=E('div','product-preview-actions'),qtyRow=E('div','product-quantity'),minus=E('button','','−'),plus=E('button','','+'),amount=E('strong','','1');let qty=1;minus.type=plus.type='button';minus.setAttribute('aria-label','Decrease quantity');plus.setAttribute('aria-label','Increase quantity');minus.onclick=()=>{qty=Math.max(1,qty-1);amount.textContent=qty;refreshAction()};plus.onclick=()=>{qty=Math.min(20,qty+1);amount.textContent=qty;refreshAction()};qtyRow.append(E('span','','Quantity'),minus,amount,plus);
 const add=E('button','preview-add','Add to preview cart');add.type='button';add.onclick=()=>{if(deli&&!deli.valid())return;previewBag().push({row,qty,extras:deli?.total()||0,options:selections.flatMap(f=>f())});openPreviewBag()};refreshAction=()=>{if(!deli)return;add.disabled=!deli.valid();add.textContent=!deli.verified?'Options not verified':deli.valid()?'Add to preview cart · '+money((+row.price+deli.total())*qty):'Complete required selections';};refreshAction();const bag=E('button','preview-bag-button','View preview cart ('+previewBag().length+')');bag.type='button';bag.onclick=openPreviewBag;actions.append(qtyRow,add,bag,E('p','builder-footnote','Studio only. Catalog base price; any extras must be confirmed.'));d.append(actions);openDetails();
 const linked=[];
 if(!isDeli&&!row.id?.startsWith('studio-')){
  try{
   const links=await req('product_modifier_groups?'+new URLSearchParams({select:'modifier_groups(name,min_select,max_select,modifier_options(name,price_delta,sort_order))',product_id:'eq.'+row.id}));
   for(const {modifier_groups:g} of links||[]){
    if(!g||!g.modifier_options?.length)continue;
    const opts=[...g.modifier_options].sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(o=>o.name+(+o.price_delta>0?' (+$'+Number(o.price_delta).toFixed(2)+')':''));
    linked.push({label:g.name,options:opts,multiple:g.max_select!==1,max:g.max_select});
   }
  }catch(_){}
 }
 if(optionsHost.isConnected&&linked.length){const more=showOptions(optionsHost,row,linked,'Catalog options');if(more)selections.push(more);}

}
function productCard(row,forcePlain=false){
 const b=E('button','menu-item'),w=E('div','words');b.setAttribute('aria-label',row.name+' '+displayedPrice(row));const im=forcePlain?null:productPhoto(row);if(im){b.append(im);b.classList.add('has-photo');im.onerror=()=>{const grid=b.closest('.photo-grid');if(!grid){im.remove();return;}const host=grid.parentElement;let plain=host.querySelector('.plain-menu-list');if(!plain){plain=E('div','plain-menu-list');host.append(plain);}plain.append(productCard(row,true));b.remove();if(!grid.children.length)grid.remove();};}
 const price=E('div','price',row.price==null?'Tap for options':money(row.price));
 if(!im){b.classList.add('plain-menu-item');const title=E('div','plain-title-line');title.append(E('b','',row.name),price);w.append(title);if(row.description?.trim())w.append(E('p','plain-description',row.description.trim()));}
 else {w.append(E('b','',row.name));if(store.style==='china')w.append(E('span','leader'));w.append(price);}
 b.append(w);
 b.onclick=()=>{if(!suppressMenuClick)openProduct(row)};return b;
}
function renderMenu(){const map=new Map();for(const row of menuRows){const c=row.category||'Menu';if(!map.has(c))map.set(c,[]);map.get(c).push(row)}const photoFlow=true,textOnly=!menuRows.some(r=>photoFor(r)),china=store.style==='china';
 const compact=store.board.h<21;const per=china?(compact?4:5):textOnly?(compact?4:6):4; if(china){const order=['appetizer','soup','fried rice','lo mein','chow mein','chop suey','egg foo young','pork','chicken','beef','seafood','vegetable'];const rank=c=>{const i=order.findIndex(k=>c.toLowerCase().includes(k));return i<0?99:i}; const sorted=[...map].sort((a,b)=>rank(a[0])-rank(b[0]));map.clear();for(const [k,v] of sorted)map.set(k,v);}pages=[];for(const [cat,rs] of map){
 const pizza=/pizza/i.test(cat)&&["Domino's Pizza","Pizza Hut","Rustic Dough Works"].includes(store.name);
 if(photoFlow||rs.length>=8||pizza&&rs.length>per){pages.push({cat,rows:rs,number:1,of:1,scroll:true});continue}
 for(let i=0;i<rs.length;i+=per)pages.push({cat,rows:rs.slice(i,i+per),number:Math.floor(i/per)+1,of:Math.ceil(rs.length/per)});
}
 const host=$('boards');host.replaceChildren();$('sections').replaceChildren();for(const cat of map.keys()){const o=E('option','',cat);o.value=cat;$('sections').append(o)};
 host.classList.toggle('has-scrollable-topic',pages.some(p=>p.scroll));host.classList.toggle('fast-casual-free-flow',photoFlow);
 for(const p of pages){const board=E('section','board'+(textOnly?' text-only':'')+(china?' china':'')+(p.scroll?' scrollable-topic':'')+(photoFlow?' fast-casual-photo-board':''));const head=E('div','board-heading');head.append(E('h3','',p.cat));
 if(p.scroll){const all=E('button','topic-view-all','All '+p.rows.length+' ›');all.type='button';all.setAttribute('aria-label','View all '+p.cat);all.onclick=()=>{if(!suppressMenuClick)openCategory(p.cat,p.rows)};head.append(all)}else head.append(E('span','',p.number+'/'+p.of));
 const grid=E('div','menu-grid'+(china?' one-col':''));if(p.scroll){grid.tabIndex=0;grid.setAttribute('aria-label','Scroll '+p.cat+' items');}
 if(photoFlow){
  const photoRows=p.rows.filter(r=>photoFor(r)),plainRows=p.rows.filter(r=>!photoFor(r));
  if(photoRows.length){const photoGrid=E('div','photo-grid');for(const row of photoRows)photoGrid.append(productCard(row));grid.append(photoGrid);}
  if(plainRows.length){const plainList=E('div','plain-menu-list');for(const row of plainRows)plainList.append(productCard(row));grid.append(plainList);}
 }else for(const row of p.rows)grid.append(productCard(row));
 const foot=E('div','screen-footer');foot.append(E('span','',store.name.toUpperCase()),E('span','','SWIPE  ›'));board.append(head,grid,foot);host.append(board)}
 if(!pages.length)host.append(E('div','empty-board','Loading the menu…'));current=0;jump(0,'instant')}
function jump(i,behavior='smooth'){current=clamp(i,0,Math.max(0,pages.length-1));$('boards').scrollTo({left:current*$('boards').clientWidth,behavior});nav()}
function nav(){$('pagecount').textContent=pages.length?(current+1)+' / '+pages.length:'—';$('prev').disabled=current<=0;$('next').disabled=current>=pages.length-1;if(pages[current])$('sections').value=pages[current].cat}
async function loadStore(id){
 if(store&&dirty)localDraft();let ticket=++rev;store=roster.find(r=>r.id===id)||roster[0];$('store').value=store.id;
 const url=new URL(location.href);url.searchParams.set('store',store.id);history.replaceState(null,'',url);
 finalPreview=false;ready=false;dirty=false;selected=null;baseDoc=null;baseStamp=null;baseFingerprint='';menuRows=[];pages=[];setupScene(store);$('peopleLayer').hidden=false;document.querySelector('.board-controls').hidden=false;document.querySelector('.placement-controls').hidden=false;$('scene-mode').hidden=true;$('stage').style.aspectRatio='941/1672';$('boards').replaceChildren(E('div','empty-board','Loading actual menu…'));nav();applyDraft({people:[]});status('Loading store…');syncSave();
 const mine=store;
 try{const [rows,docs]=await Promise.all([req('products?'+new URLSearchParams({select:'id,name,description,price,image_url,category,sort_order',store_id:'eq.'+mine.id,order:'sort_order.asc.nullslast,name.asc',limit:'500'})),req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.store_components_'+mine.id,limit:'1'}))]);if(ticket!==rev)return;
  menuRows=window.FastCasualMenus.menu(store,rows.filter(r=>r.name));baseDoc=docs[0]?.data||null;baseStamp=docs[0]?.updated_at||null;const remote=readDoc(baseDoc);baseFingerprint=JSON.stringify(remote);ready=true;
  let local=null;try{local=JSON.parse(localStorage.getItem(draftKey(mine.id))||'null')}catch(e){}
  if(local?.dirty&&local.baseFingerprint===baseFingerprint){applyDraft(local.draft,true);dirty=true;status('Unsaved placement recovered')}
  else if(remote){applyDraft(remote);status('Saved placement loaded')}
  else {applyDraft({people:initial(mine),notes:'',labels:true});dirty=placements.length>0;status(dirty?'Placement example · unsaved':'Draft ready')}
  renderMenu();setFinalPreview(!dirty&&!!finalForStore());syncSave();
 }catch(e){if(ticket===rev){status(e.message,true);$('boards').replaceChildren(E('div','empty-board','Menu could not load. Reload to retry.'));applyDraft({people:initial(mine)});}}
}
async function save(){
 if(finalPreview||!store||!ready||!dirty||saving)return;const target=store,token=rev,payloadSnapshot=snapshot();saving=true;status('Saving…');syncSave();
 try{const id='store_components_'+target.id,docs=await req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.'+id,limit:'1'})),doc=docs[0];if(JSON.stringify(readDoc(doc?.data))!==baseFingerprint)throw Error('Placement changed elsewhere. Reload to compare.');
 const raw=doc?.data||{version:1,storeId:target.id},edits={...raw.edits};edits[PAGE]={...edits[PAGE],peoplePlacement:payloadSnapshot};
 const body={data:{...raw,edits},updated_by:'fast-casual-placement-studio',updated_at:new Date().toISOString()};const filter=new URLSearchParams({id:'eq.'+id,updated_at:'eq.'+doc?.updated_at,select:'id,updated_at'});
 const result=await req('studio_designs'+(doc?'?'+filter:''),{method:doc?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(doc?body:{...body,id,page:'store_components'})});if(!result?.length)throw Error('Could not save; reload and retry.');
 if(token===rev){baseFingerprint=JSON.stringify(payloadSnapshot);dirty=JSON.stringify(snapshot())!==baseFingerprint;status(dirty?'Newer unsaved changes':'Placement saved');localDraft()}
 }catch(e){if(token===rev)status(e.message,true)}finally{saving=false;syncSave()}
}
function exportBrief(){if(!store)return;const d=snapshot();d.storeName=store.name;d.designDirection=store.design;d.referenceStatus=store.scene?'draft scene':'scene pending';d.people=d.people.map(p=>({...p,label:labelOf(p),galleryLabel:figureMap.get(p.figure).label,pose:figureMap.get(p.figure).pose,maleAppearance:figureMap.get(p.figure).maleAppearance,depthHeight:heightOf(p)}));const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const a=E('a');a.href=url;a.download=store.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-placement.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
$('scene-mode').onclick=()=>setFinalPreview(!finalPreview);
$('board-height').oninput=()=>setBoard({y:boardLayout.y,h:+$('board-height').value});
$('board-y').oninput=()=>setBoard({y:+$('board-y').value,h:boardLayout.h});
$('board-reset').onclick=()=>setBoard({...store.board,h:DEFAULT_PHOTO_BOARD_HEIGHT});
$('board-edit').onchange=renderBoardLayout;
for(const handle of document.querySelectorAll('[data-board-drag]')){
 handle.onpointerdown=e=>startBoardDrag(e,handle.dataset.boardDrag);
 handle.onkeydown=e=>{
  if(!ready||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const delta=(e.key==='ArrowUp'?-1:1)*(e.shiftKey?5:1),{y,h}=boardLayout;
  if(handle.dataset.boardDrag==='move')setBoard({y:y+delta,h});
  else if(handle.dataset.boardDrag==='top'){const top=clamp(y+delta,0,y+h-MIN_BOARD_HEIGHT);setBoard({y:top,h:y+h-top})}
  else setBoard({y,h:clamp(h+delta,MIN_BOARD_HEIGHT,100-y)});
 };
}
$('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;renderGallery()};
$('store').onchange=()=>loadStore($('store').value);$('clear').onclick=()=>{placements=[];selected=null;changed();renderPeople()};$('remove').onclick=()=>{placements=placements.filter(p=>p.instance!==selected);selected=null;changed();renderPeople()};
for(const k of ['x','y','scale'])$(k).oninput=()=>{const p=selectedPerson();if(!p)return;p[k]=k==='scale'?+$(k).value:+$(k).value/100;changed();renderPeople()};
$('figure-notes').oninput=()=>{const p=selectedPerson();if(p){p.notes=$('figure-notes').value;changed()}};$('store-notes').oninput=()=>{storeNotes=$('store-notes').value;changed()};$('labels').onchange=()=>{showLabels=$('labels').checked;changed();renderPeople()};
$('export').onclick=exportBrief;$('save').onclick=save;$('close-details').onclick=()=>$('details').close();
$('prev').onclick=()=>jump(current-1);$('next').onclick=()=>jump(current+1);$('sections').onchange=()=>jump(pages.findIndex(p=>p.cat===$('sections').value));
$('boards').addEventListener('scroll',()=>{cancelAnimationFrame(scrollRAF);scrollRAF=requestAnimationFrame(()=>{if(!$('boards').clientWidth)return;current=clamp(Math.round($('boards').scrollLeft/$('boards').clientWidth),0,Math.max(0,pages.length-1));nav()})},{passive:true});
let glideRAF=0;
function stopBoardGlide(){cancelAnimationFrame(glideRAF);glideRAF=0;$('boards').style.scrollSnapType='';}
$('boards').addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'||e.button!==0)return;
 stopBoardGlide();
 const host=$('boards'),x=e.clientX,y=e.clientY,start=host.scrollLeft,id=e.pointerId,free=true;
 let moved=false,vertical=false,lastX=x,lastT=performance.now(),velocity=0,previousSnap=host.style.scrollSnapType;
 const move=ev=>{
  if(ev.pointerId!==id)return;
  const dx=ev.clientX-x,dy=ev.clientY-y;
  if(!moved&&!vertical&&Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)*1.2)vertical=true;
  if(!moved&&!vertical&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)){moved=true;suppressMenuClick=true;host.setPointerCapture(id);host.style.scrollSnapType='none';}
  if(moved){ev.preventDefault();const now=performance.now(),dt=Math.max(8,now-lastT);velocity=velocity*.45+((lastX-ev.clientX)/dt)*.55;lastX=ev.clientX;lastT=now;host.scrollLeft=start-dx;}
 };
 const end=ev=>{
  if(ev.pointerId!==id)return;
  host.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
  if(!moved){host.style.scrollSnapType=previousSnap;return}
  if(!free){host.style.scrollSnapType=previousSnap;jump(Math.round(host.scrollLeft/host.clientWidth));}
  else{
   let v=clamp(velocity,-2.2,2.2);if(performance.now()-lastT>100)v=0;let t=performance.now();
   const glide=now=>{const dt=Math.min(32,now-t);t=now;const prev=host.scrollLeft;host.scrollLeft+=v*dt;v*=Math.pow(.91,dt/16);
    if(Math.abs(v)<.045||Math.abs(host.scrollLeft-prev)<.1){stopBoardGlide();return}glideRAF=requestAnimationFrame(glide);
   };
   glideRAF=requestAnimationFrame(glide);
  }
  setTimeout(()=>suppressMenuClick=false,120);
 };
 host.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
});
$('boards').addEventListener('wheel',()=>{if(glideRAF)stopBoardGlide()},{passive:true});
$('boards').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(current+(e.key==='ArrowRight'?1:-1))}});
$('back').onclick=()=>{if(window.parent!==window&&window.parent.SleipnirCounterWorkspace)window.parent.SleipnirCounterWorkspace.close();else location.href='../raven-studio-1119.html'};
new ResizeObserver(()=>{if(pages.length)jump(current,'instant')}).observe($('boards'));
Promise.all([fetch('placement-roster.json?v=2').then(r=>{if(!r.ok)throw Error('Could not load store profiles');return r.json()}),fetch('people-gallery.json?v=5').then(r=>{if(!r.ok)throw Error('Could not load gallery');return r.json()}),fetch('final-scenes.json?v=3').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([stores,people,finals])=>{
 finalScenes=finals;
 roster=stores;figures=people;figureMap=new Map(people.map(f=>[f.id,f]));$('store').replaceChildren(...roster.map(s=>{const o=E('option','',s.name+(s.scene?'':' · scene pending'));o.value=s.id;return o}));renderGallery();loadStore(new URLSearchParams(location.search).get('store')||SID)
}).catch(e=>status(e.message,true));
})();
+(Math.abs(c)/100).toFixed(2);
 // Selected default ingredients are included in the displayed catalog base price.
 function makeGroup(spec,container,parentActive=()=>true,path=''){
  const [gid,defs]=spec,[name,min,max,ids]=data.groups[gid];
  const field=E('fieldset','deli-option-group'),legend=E('legend','',name.replace(/\s+n\/c$|\s+\$/,''));
  const rule=E('div','deli-group-rule',min?'Required · '+(max===1?'Choose one':'Choose at least '+min):max?'Optional · Up to '+max:'Optional');
  const list=E('div','deli-choice-list'),state={name,min,max,choices:[],active:parentActive,path};
  states.push(state);field.append(legend,rule,list);container.append(field);
  for(const oid of ids){
   const [label,price,hasNested]=data.options[oid],def=defs.find(x=>x[0]===oid),checked=!!def?.[1];
   const wrapper=E('div','deli-choice-wrapper'),button=E('button','deli-choice');button.type='button';button.setAttribute('aria-pressed',String(checked));
   const src=data.images[label];if(src){const im=E('img','deli-ingredient-photo');im.src=src;im.alt=label;im.loading='lazy';im.onerror=()=>im.remove();button.append(im)}
   const copy=E('span','deli-choice-copy');copy.append(E('strong','',label));if(price)copy.append(E('small','',fmt(price)+(checked?' · included by default':'')));
   if(hasNested)copy.append(E('small','',def?.[2]?'Adjust ingredient':'Additional adjustment details pending verification'));
   const mark=E('span','deli-choice-mark',checked?'✓':'+');button.append(copy,mark);wrapper.append(button);list.append(wrapper);
   const choice={label,price,checked,initial:checked,button,mark,child:null};state.choices.push(choice);
   if(def?.[2]){const sub=E('div','deli-nested');wrapper.append(sub);choice.child=sub;makeGroup(def[2],sub,()=>parentActive()&&choice.checked,path+label+' › ');}
   button.onclick=()=>{if(!choice.checked&&max===1)for(const other of state.choices)other.checked=false;else if(!choice.checked&&max&&state.choices.filter(c=>c.checked).length>=max)return;choice.checked=!choice.checked;update();};
  }
  state.field=field;return state;
 }
 function active(){return states.filter(g=>g.active())}
 function valid(){return active().every(g=>g.choices.filter(c=>c.checked).length>=g.min)}
 function total(){return active().reduce((sum,g)=>sum+g.choices.reduce((n,c)=>n+(c.checked&&!c.initial?c.price:0),0),0)/100}
 function values(){return active().flatMap(g=>g.choices.filter(c=>c.checked).map(c=>g.path+g.name+': '+c.label+(c.price&&!c.initial?' ('+fmt(c.price)+')':'')))}
 function update(){
  for(const g of states){g.field.hidden=!g.active();for(const c of g.choices){c.button.classList.toggle('selected',c.checked);c.button.setAttribute('aria-pressed',String(c.checked));c.mark.textContent=c.checked?'✓':'+';if(c.child)c.child.hidden=!c.checked;}}
  const remain=active().filter(g=>g.choices.filter(c=>c.checked).length<g.min).length;
  summary.textContent=remain?remain+' required selection group'+(remain===1?' remains':'s remain'): 'Selections ready · Extras '+money(total());
  onChange?.();
 }
 for(const g of record)makeGroup(g,form);
 const instructions=E('label','deli-instructions');instructions.append(E('span','','Special instructions'));const note=E('textarea');note.placeholder='Any preparation requests?';note.maxLength=500;instructions.append(note);host.append(instructions);
 update();return {verified:true,valid,total,values:()=>[...values(),...(note.value.trim()?['Special instructions: '+note.value.trim()]:[])]};
}

const studioPreviewBag=new Map();
function previewBag(){if(!studioPreviewBag.has(store.id))studioPreviewBag.set(store.id,[]);return studioPreviewBag.get(store.id)}
function openPreviewBag(){const d=$('detail-body'),bag=previewBag();d.replaceChildren(E('h2','','Preview cart'),E('p','builder-footnote','Studio preview only — no real order or payment.'));
 for(const [i,line] of bag.entries()){const item=E('div','preview-bag-line');const im=productPhoto(line.row);if(im)item.append(im);const copy=E('div','popup-menu-copy');copy.append(E('strong','',line.qty+' × '+line.row.name),E('span','popup-price',line.row.price==null?'Price to confirm':money(+line.row.price*line.qty)));if(line.options.length)copy.append(E('small','',line.options.join(' · ')));const remove=E('button','popup-back','Remove');remove.onclick=()=>{bag.splice(i,1);openPreviewBag()};item.append(copy,remove);d.append(item)}
 if(!bag.length)d.append(E('p','','Your preview cart is empty.'));else d.append(E('p','popup-price','Catalog subtotal '+money(bag.reduce((n,x)=>n+(+x.row.price||0)*x.qty,0))));
 d.append(E('p','builder-footnote','Options and extras may change the final price.'));openDetails();
}
async function openProduct(row,back){
 const d=$('detail-body');d.replaceChildren();
 if(back){const b=E('button','popup-back','‹ All items');b.type='button';b.onclick=back;d.append(b)}
 d.append(E('h2','',row.name));const im=productPhoto(row);if(im){im.className='popup-product-photo';d.append(im);const kind=studioPhoto(row)?.kind;if(kind?.includes('format'))d.append(E('p','photo-source-note',kind));}
 d.append(E('p','popup-price',row.price==null?'Confirm local price':'Catalog price '+money(row.price)));
 if(row.description)d.append(E('p','',row.description));if(row.availability)d.append(E('p','builder-footnote',row.availability));
 const groups=window.FastCasualMenus.groups(store,row,menuRows);
 const optionsHost=E('div','product-options');d.append(optionsHost);const selections=[];const first=showOptions(optionsHost,row,groups);if(first)selections.push(first);
 const actions=E('div','product-preview-actions'),qtyRow=E('div','product-quantity'),minus=E('button','','−'),plus=E('button','','+'),amount=E('strong','','1');let qty=1;minus.type=plus.type='button';minus.setAttribute('aria-label','Decrease quantity');plus.setAttribute('aria-label','Increase quantity');minus.onclick=()=>{qty=Math.max(1,qty-1);amount.textContent=qty};plus.onclick=()=>{qty=Math.min(20,qty+1);amount.textContent=qty};qtyRow.append(E('span','','Quantity'),minus,amount,plus);
 const add=E('button','preview-add','Add to preview cart');add.type='button';add.onclick=()=>{previewBag().push({row,qty,options:selections.flatMap(f=>f())});openPreviewBag()};const bag=E('button','preview-bag-button','View preview cart ('+previewBag().length+')');bag.type='button';bag.onclick=openPreviewBag;actions.append(qtyRow,add,bag,E('p','builder-footnote','Studio only. Catalog base price; any extras must be confirmed.'));d.append(actions);openDetails();
 const linked=[];
 if(!row.id?.startsWith('studio-')){
  try{
   const links=await req('product_modifier_groups?'+new URLSearchParams({select:'modifier_groups(name,min_select,max_select,modifier_options(name,price_delta,sort_order))',product_id:'eq.'+row.id}));
   for(const {modifier_groups:g} of links||[]){
    if(!g||!g.modifier_options?.length)continue;
    const opts=[...g.modifier_options].sort((a,b)=>(a.sort_order||0)-(b.sort_order||0)).map(o=>o.name+(+o.price_delta>0?' (+$'+Number(o.price_delta).toFixed(2)+')':''));
    linked.push({label:g.name,options:opts,multiple:g.max_select!==1,max:g.max_select});
   }
  }catch(_){}
 }
 if(optionsHost.isConnected&&linked.length){const more=showOptions(optionsHost,row,linked,'Catalog options');if(more)selections.push(more);}

}
function productCard(row,forcePlain=false){
 const b=E('button','menu-item'),w=E('div','words');b.setAttribute('aria-label',row.name+' '+displayedPrice(row));const im=forcePlain?null:productPhoto(row);if(im){b.append(im);b.classList.add('has-photo');im.onerror=()=>{const grid=b.closest('.photo-grid');if(!grid){im.remove();return;}const host=grid.parentElement;let plain=host.querySelector('.plain-menu-list');if(!plain){plain=E('div','plain-menu-list');host.append(plain);}plain.append(productCard(row,true));b.remove();if(!grid.children.length)grid.remove();};}
 const price=E('div','price',row.price==null?'Tap for options':money(row.price));
 if(!im){b.classList.add('plain-menu-item');const title=E('div','plain-title-line');title.append(E('b','',row.name),price);w.append(title);if(row.description?.trim())w.append(E('p','plain-description',row.description.trim()));}
 else {w.append(E('b','',row.name));if(store.style==='china')w.append(E('span','leader'));w.append(price);}
 b.append(w);
 b.onclick=()=>{if(!suppressMenuClick)openProduct(row)};return b;
}
function renderMenu(){const map=new Map();for(const row of menuRows){const c=row.category||'Menu';if(!map.has(c))map.set(c,[]);map.get(c).push(row)}const photoFlow=true,textOnly=!menuRows.some(r=>photoFor(r)),china=store.style==='china';
 const compact=store.board.h<21;const per=china?(compact?4:5):textOnly?(compact?4:6):4; if(china){const order=['appetizer','soup','fried rice','lo mein','chow mein','chop suey','egg foo young','pork','chicken','beef','seafood','vegetable'];const rank=c=>{const i=order.findIndex(k=>c.toLowerCase().includes(k));return i<0?99:i}; const sorted=[...map].sort((a,b)=>rank(a[0])-rank(b[0]));map.clear();for(const [k,v] of sorted)map.set(k,v);}pages=[];for(const [cat,rs] of map){
 const pizza=/pizza/i.test(cat)&&["Domino's Pizza","Pizza Hut","Rustic Dough Works"].includes(store.name);
 if(photoFlow||rs.length>=8||pizza&&rs.length>per){pages.push({cat,rows:rs,number:1,of:1,scroll:true});continue}
 for(let i=0;i<rs.length;i+=per)pages.push({cat,rows:rs.slice(i,i+per),number:Math.floor(i/per)+1,of:Math.ceil(rs.length/per)});
}
 const host=$('boards');host.replaceChildren();$('sections').replaceChildren();for(const cat of map.keys()){const o=E('option','',cat);o.value=cat;$('sections').append(o)};
 host.classList.toggle('has-scrollable-topic',pages.some(p=>p.scroll));host.classList.toggle('fast-casual-free-flow',photoFlow);
 for(const p of pages){const board=E('section','board'+(textOnly?' text-only':'')+(china?' china':'')+(p.scroll?' scrollable-topic':'')+(photoFlow?' fast-casual-photo-board':''));const head=E('div','board-heading');head.append(E('h3','',p.cat));
 if(p.scroll){const all=E('button','topic-view-all','All '+p.rows.length+' ›');all.type='button';all.setAttribute('aria-label','View all '+p.cat);all.onclick=()=>{if(!suppressMenuClick)openCategory(p.cat,p.rows)};head.append(all)}else head.append(E('span','',p.number+'/'+p.of));
 const grid=E('div','menu-grid'+(china?' one-col':''));if(p.scroll){grid.tabIndex=0;grid.setAttribute('aria-label','Scroll '+p.cat+' items');}
 if(photoFlow){
  const photoRows=p.rows.filter(r=>photoFor(r)),plainRows=p.rows.filter(r=>!photoFor(r));
  if(photoRows.length){const photoGrid=E('div','photo-grid');for(const row of photoRows)photoGrid.append(productCard(row));grid.append(photoGrid);}
  if(plainRows.length){const plainList=E('div','plain-menu-list');for(const row of plainRows)plainList.append(productCard(row));grid.append(plainList);}
 }else for(const row of p.rows)grid.append(productCard(row));
 const foot=E('div','screen-footer');foot.append(E('span','',store.name.toUpperCase()),E('span','','SWIPE  ›'));board.append(head,grid,foot);host.append(board)}
 if(!pages.length)host.append(E('div','empty-board','Loading the menu…'));current=0;jump(0,'instant')}
function jump(i,behavior='smooth'){current=clamp(i,0,Math.max(0,pages.length-1));$('boards').scrollTo({left:current*$('boards').clientWidth,behavior});nav()}
function nav(){$('pagecount').textContent=pages.length?(current+1)+' / '+pages.length:'—';$('prev').disabled=current<=0;$('next').disabled=current>=pages.length-1;if(pages[current])$('sections').value=pages[current].cat}
async function loadStore(id){
 if(store&&dirty)localDraft();let ticket=++rev;store=roster.find(r=>r.id===id)||roster[0];$('store').value=store.id;
 const url=new URL(location.href);url.searchParams.set('store',store.id);history.replaceState(null,'',url);
 finalPreview=false;ready=false;dirty=false;selected=null;baseDoc=null;baseStamp=null;baseFingerprint='';menuRows=[];pages=[];setupScene(store);$('peopleLayer').hidden=false;document.querySelector('.board-controls').hidden=false;document.querySelector('.placement-controls').hidden=false;$('scene-mode').hidden=true;$('stage').style.aspectRatio='941/1672';$('boards').replaceChildren(E('div','empty-board','Loading actual menu…'));nav();applyDraft({people:[]});status('Loading store…');syncSave();
 const mine=store;
 try{const [rows,docs]=await Promise.all([req('products?'+new URLSearchParams({select:'id,name,description,price,image_url,category,sort_order',store_id:'eq.'+mine.id,order:'sort_order.asc.nullslast,name.asc',limit:'500'})),req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.store_components_'+mine.id,limit:'1'}))]);if(ticket!==rev)return;
  menuRows=window.FastCasualMenus.menu(store,rows.filter(r=>r.name));baseDoc=docs[0]?.data||null;baseStamp=docs[0]?.updated_at||null;const remote=readDoc(baseDoc);baseFingerprint=JSON.stringify(remote);ready=true;
  let local=null;try{local=JSON.parse(localStorage.getItem(draftKey(mine.id))||'null')}catch(e){}
  if(local?.dirty&&local.baseFingerprint===baseFingerprint){applyDraft(local.draft,true);dirty=true;status('Unsaved placement recovered')}
  else if(remote){applyDraft(remote);status('Saved placement loaded')}
  else {applyDraft({people:initial(mine),notes:'',labels:true});dirty=placements.length>0;status(dirty?'Placement example · unsaved':'Draft ready')}
  renderMenu();setFinalPreview(!dirty&&!!finalForStore());syncSave();
 }catch(e){if(ticket===rev){status(e.message,true);$('boards').replaceChildren(E('div','empty-board','Menu could not load. Reload to retry.'));applyDraft({people:initial(mine)});}}
}
async function save(){
 if(finalPreview||!store||!ready||!dirty||saving)return;const target=store,token=rev,payloadSnapshot=snapshot();saving=true;status('Saving…');syncSave();
 try{const id='store_components_'+target.id,docs=await req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.'+id,limit:'1'})),doc=docs[0];if(JSON.stringify(readDoc(doc?.data))!==baseFingerprint)throw Error('Placement changed elsewhere. Reload to compare.');
 const raw=doc?.data||{version:1,storeId:target.id},edits={...raw.edits};edits[PAGE]={...edits[PAGE],peoplePlacement:payloadSnapshot};
 const body={data:{...raw,edits},updated_by:'fast-casual-placement-studio',updated_at:new Date().toISOString()};const filter=new URLSearchParams({id:'eq.'+id,updated_at:'eq.'+doc?.updated_at,select:'id,updated_at'});
 const result=await req('studio_designs'+(doc?'?'+filter:''),{method:doc?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(doc?body:{...body,id,page:'store_components'})});if(!result?.length)throw Error('Could not save; reload and retry.');
 if(token===rev){baseFingerprint=JSON.stringify(payloadSnapshot);dirty=JSON.stringify(snapshot())!==baseFingerprint;status(dirty?'Newer unsaved changes':'Placement saved');localDraft()}
 }catch(e){if(token===rev)status(e.message,true)}finally{saving=false;syncSave()}
}
function exportBrief(){if(!store)return;const d=snapshot();d.storeName=store.name;d.designDirection=store.design;d.referenceStatus=store.scene?'draft scene':'scene pending';d.people=d.people.map(p=>({...p,label:labelOf(p),galleryLabel:figureMap.get(p.figure).label,pose:figureMap.get(p.figure).pose,maleAppearance:figureMap.get(p.figure).maleAppearance,depthHeight:heightOf(p)}));const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const a=E('a');a.href=url;a.download=store.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-placement.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
$('scene-mode').onclick=()=>setFinalPreview(!finalPreview);
$('board-height').oninput=()=>setBoard({y:boardLayout.y,h:+$('board-height').value});
$('board-y').oninput=()=>setBoard({y:+$('board-y').value,h:boardLayout.h});
$('board-reset').onclick=()=>setBoard({...store.board,h:DEFAULT_PHOTO_BOARD_HEIGHT});
$('board-edit').onchange=renderBoardLayout;
for(const handle of document.querySelectorAll('[data-board-drag]')){
 handle.onpointerdown=e=>startBoardDrag(e,handle.dataset.boardDrag);
 handle.onkeydown=e=>{
  if(!ready||!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();
  const delta=(e.key==='ArrowUp'?-1:1)*(e.shiftKey?5:1),{y,h}=boardLayout;
  if(handle.dataset.boardDrag==='move')setBoard({y:y+delta,h});
  else if(handle.dataset.boardDrag==='top'){const top=clamp(y+delta,0,y+h-MIN_BOARD_HEIGHT);setBoard({y:top,h:y+h-top})}
  else setBoard({y,h:clamp(h+delta,MIN_BOARD_HEIGHT,100-y)});
 };
}
$('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;renderGallery()};
$('store').onchange=()=>loadStore($('store').value);$('clear').onclick=()=>{placements=[];selected=null;changed();renderPeople()};$('remove').onclick=()=>{placements=placements.filter(p=>p.instance!==selected);selected=null;changed();renderPeople()};
for(const k of ['x','y','scale'])$(k).oninput=()=>{const p=selectedPerson();if(!p)return;p[k]=k==='scale'?+$(k).value:+$(k).value/100;changed();renderPeople()};
$('figure-notes').oninput=()=>{const p=selectedPerson();if(p){p.notes=$('figure-notes').value;changed()}};$('store-notes').oninput=()=>{storeNotes=$('store-notes').value;changed()};$('labels').onchange=()=>{showLabels=$('labels').checked;changed();renderPeople()};
$('export').onclick=exportBrief;$('save').onclick=save;$('close-details').onclick=()=>$('details').close();
$('prev').onclick=()=>jump(current-1);$('next').onclick=()=>jump(current+1);$('sections').onchange=()=>jump(pages.findIndex(p=>p.cat===$('sections').value));
$('boards').addEventListener('scroll',()=>{cancelAnimationFrame(scrollRAF);scrollRAF=requestAnimationFrame(()=>{if(!$('boards').clientWidth)return;current=clamp(Math.round($('boards').scrollLeft/$('boards').clientWidth),0,Math.max(0,pages.length-1));nav()})},{passive:true});
let glideRAF=0;
function stopBoardGlide(){cancelAnimationFrame(glideRAF);glideRAF=0;$('boards').style.scrollSnapType='';}
$('boards').addEventListener('pointerdown',e=>{
 if(e.pointerType!=='mouse'||e.button!==0)return;
 stopBoardGlide();
 const host=$('boards'),x=e.clientX,y=e.clientY,start=host.scrollLeft,id=e.pointerId,free=true;
 let moved=false,vertical=false,lastX=x,lastT=performance.now(),velocity=0,previousSnap=host.style.scrollSnapType;
 const move=ev=>{
  if(ev.pointerId!==id)return;
  const dx=ev.clientX-x,dy=ev.clientY-y;
  if(!moved&&!vertical&&Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)*1.2)vertical=true;
  if(!moved&&!vertical&&Math.abs(dx)>7&&Math.abs(dx)>Math.abs(dy)){moved=true;suppressMenuClick=true;host.setPointerCapture(id);host.style.scrollSnapType='none';}
  if(moved){ev.preventDefault();const now=performance.now(),dt=Math.max(8,now-lastT);velocity=velocity*.45+((lastX-ev.clientX)/dt)*.55;lastX=ev.clientX;lastT=now;host.scrollLeft=start-dx;}
 };
 const end=ev=>{
  if(ev.pointerId!==id)return;
  host.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);
  if(!moved){host.style.scrollSnapType=previousSnap;return}
  if(!free){host.style.scrollSnapType=previousSnap;jump(Math.round(host.scrollLeft/host.clientWidth));}
  else{
   let v=clamp(velocity,-2.2,2.2);if(performance.now()-lastT>100)v=0;let t=performance.now();
   const glide=now=>{const dt=Math.min(32,now-t);t=now;const prev=host.scrollLeft;host.scrollLeft+=v*dt;v*=Math.pow(.91,dt/16);
    if(Math.abs(v)<.045||Math.abs(host.scrollLeft-prev)<.1){stopBoardGlide();return}glideRAF=requestAnimationFrame(glide);
   };
   glideRAF=requestAnimationFrame(glide);
  }
  setTimeout(()=>suppressMenuClick=false,120);
 };
 host.addEventListener('pointermove',move);window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
});
$('boards').addEventListener('wheel',()=>{if(glideRAF)stopBoardGlide()},{passive:true});
$('boards').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(current+(e.key==='ArrowRight'?1:-1))}});
$('back').onclick=()=>{if(window.parent!==window&&window.parent.SleipnirCounterWorkspace)window.parent.SleipnirCounterWorkspace.close();else location.href='../raven-studio-1119.html'};
new ResizeObserver(()=>{if(pages.length)jump(current,'instant')}).observe($('boards'));
Promise.all([fetch('placement-roster.json?v=2').then(r=>{if(!r.ok)throw Error('Could not load store profiles');return r.json()}),fetch('people-gallery.json?v=5').then(r=>{if(!r.ok)throw Error('Could not load gallery');return r.json()}),fetch('final-scenes.json?v=3').then(r=>r.ok?r.json():{}).catch(()=>({}))]).then(([stores,people,finals])=>{
 finalScenes=finals;
 roster=stores;figures=people;figureMap=new Map(people.map(f=>[f.id,f]));$('store').replaceChildren(...roster.map(s=>{const o=E('option','',s.name+(s.scene?'':' · scene pending'));o.value=s.id;return o}));renderGallery();loadStore(new URLSearchParams(location.search).get('store')||SID)
}).catch(e=>status(e.message,true));
})();

/* Palm Coast Subway only. Scene art and actual menu data stay independent. */
(()=>{'use strict';
const SID='daf5b3e3-d19d-4409-ae9f-e6e499bce227',DOC='store_components_'+SID,
PAGE='native-page:fast_casual',SB=window.StudioTransferConfig,
defaults={boardHeight:25,fontSize:11.5,perPage:4,photos:true,scene:'subway-palm-coast-pink-scrubs-v1'};
const $=id=>document.getElementById(id), el=(tag,klass,text)=>{const n=document.createElement(tag);if(klass)n.className=klass;if(text!==undefined)n.textContent=text;return n};
const storeOrder=['Combo Meals','Sandwiches','Wraps','Salads','Sides','Drinks'];
let data=[],pages=[],settings={...defaults},base={},stamp=null,current=0,ready=false,dirty=false,saving=false,suppress=false,raf=0;
const numeric=(val,lo,hi,fallback)=>Number.isFinite(Number(val))?Math.min(hi,Math.max(lo,Number(val))):fallback;
const money=val=>val!==null&&val!==''&&Number.isFinite(Number(val))?'$'+Number(val).toFixed(2):'';
function safePhoto(value){if(!value)return '';try{const u=new URL(value,SB.url+'/storage/v1/object/public/menu-images/');return u.protocol==='https:'?u.href:''}catch{return ''}}
async function req(path,opt={}){const r=await fetch(SB.url+'/rest/v1/'+path,{...opt,headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json',...(opt.headers||{})},signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('Studio request failed ('+r.status+').');return r.status===204?null:r.json()}
function status(msg,error=false){$('status').textContent=msg;$('status').classList.toggle('error',error)}
function readSettings(doc){return doc?.edits?.[PAGE]?.counterRoom||{}}
function clean(s){return {boardHeight:numeric(s.boardHeight,25,29,defaults.boardHeight),fontSize:numeric(s.fontSize,10,14,defaults.fontSize),perPage:[2,4,6].includes(+s.perPage)?+s.perPage:4,photos:s.photos!==false,scene:defaults.scene}}
function groupRows(rows){
 const by=new Map();
 for(const row of rows){const cat=row.category||'Menu';if(!by.has(cat))by.set(cat,[]);const groups=by.get(cat);
 const m=row.name.match(/^(.*?)\s*\((Small|Medium|Large)\)$/i);
 const name=m?m[1]:row.name;const match=m?groups.find(g=>g.name===name&&g.variant):null;
 if(match){match.rows.push(row);if(!match.photo)match.photo=safePhoto(row.image_url);}
 else groups.push({name,variant:!!m,rows:[row],photo:safePhoto(row.image_url)});
 }
 return [...by].sort(([a],[b])=>(storeOrder.includes(a)?storeOrder.indexOf(a):99)-(storeOrder.includes(b)?storeOrder.indexOf(b):99)||a.localeCompare(b));
}
function makePages(){
 const out=[];
 for(const [cat,groups] of groupRows(data)){
  for(let i=0;i<groups.length;i+=settings.perPage)out.push({cat,groups:groups.slice(i,i+settings.perPage),number:Math.floor(i/settings.perPage)+1,of:Math.ceil(groups.length/settings.perPage)})
 }
 return out;
}
function details(group){
 const body=$('detail-body');body.replaceChildren();
 if(settings.photos&&group.photo){const img=el('img','detail-photo');img.src=group.photo;img.alt=group.name;img.onerror=()=>img.remove();body.append(img);}
 body.append(el('h2','',group.name));
 const desc=group.rows.find(r=>r.description)?.description;
 if(desc)body.append(el('p','',desc));
 for(const row of group.rows){const l=el('div','detail-line');l.append(el('span','',row.name),el('span','',money(row.price)||'Price unavailable'));body.append(l);}
 body.append(el('p','detail-note','Studio preview · Item details and prices come from this location’s catalog. No order is placed.'));
 $('details').showModal();
}
function card(group){
 const b=el('button','menu-item');b.type='button';b.setAttribute('aria-label',group.rows.map(r=>r.name+' '+money(r.price)).join('; '));
 if(settings.photos&&group.photo){const im=el('img');im.src=group.photo;im.alt='';im.draggable=false;im.onerror=()=>im.remove();b.append(im);}
 const w=el('div','words');w.append(el('b','',group.name));
 if(group.variant&&group.rows.length>1){const prices=el('div','variant-price price');for(const r of group.rows){const size=r.name.match(/\((Small|Medium|Large)\)$/i)?.[1]?.[0]?.toUpperCase()||'';prices.append(el('span','',size+' '+(money(r.price)||'—')))}w.append(prices);}
 else w.append(el('div','price',money(group.rows[0].price)||'Price unavailable'));
 b.append(w);b.onclick=()=>{if(!suppress)details(group)};return b;
}
function syncNavigation(){
 const total=pages.length;
 $('pagecount').textContent=total?String(current+1)+' / '+total:'—';
 $('prev').disabled=current<=0;$('next').disabled=current>=total-1;
 if(total)$('sections').value=pages[current].cat;
}
function jump(i,behavior='smooth'){current=Math.max(0,Math.min(i,pages.length-1));$('boards').scrollTo({left:current*$('boards').clientWidth,behavior});syncNavigation()}
function render(preserve=true){
 const old=pages[current],cat=old?.cat,idx=old?.number;
 pages=makePages();const host=$('boards');host.replaceChildren();
 $('counter').style.setProperty('--board-height',settings.boardHeight+'%');$('counter').style.setProperty('--menu-font',settings.fontSize+'px');
 if(!pages.length){host.append(el('div','empty-board',ready?'No menu items available.':'Loading the live menu…'));syncNavigation();return}
 const cats=[...new Set(pages.map(p=>p.cat))];$('sections').replaceChildren(...cats.map(cat=>{const o=el('option','',cat);o.value=cat;return o}));
 for(const page of pages){const board=el('section','board');board.setAttribute('aria-label',page.cat+' screen '+page.number+' of '+page.of);
 const heading=el('div','board-heading');heading.append(el('h3','',page.cat),el('span','',page.number+'/'+page.of));const grid=el('div','menu-grid');if(settings.perPage===2)grid.classList.add('one-col');
 for(const g of page.groups)grid.append(card(g));const footer=el('div','screen-footer');footer.append(el('span','','SUBWAY'),el('span','','SWIPE FOR MORE  ›'));board.append(heading,grid,footer);host.append(board);}
 const wanted=preserve&&cat?pages.findIndex(p=>p.cat===cat&&p.number===idx):-1;current=wanted>=0?wanted:0;
 requestAnimationFrame(()=>jump(current,'instant'));syncNavigation();
}
function syncControls(){
 for(const k of ['boardHeight','fontSize','perPage']){$(k).value=settings[k];if($(k+'-value'))$(k+'-value').textContent=settings[k]+(k==='fontSize'?' px':'%')}
 $('photos').checked=settings.photos;$('save').disabled=!ready||!dirty||saving;
}
function change(key,value){settings=clean({...settings,[key]:value});dirty=JSON.stringify(settings)!==JSON.stringify(base);status(dirty?'Unsaved changes':'Draft loaded');syncControls();render()}
async function load(){
 if(!SB)throw Error('Studio connection not loaded.');
 const [rows,docs]=await Promise.all([req('products?'+new URLSearchParams({select:'id,name,description,price,image_url,category,sort_order',store_id:'eq.'+SID,order:'sort_order.asc.nullslast,name.asc',limit:'500'})),req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.'+DOC,limit:'1'}))]);
 data=rows.filter(r=>r.id&&r.name);stamp=docs[0]?.updated_at||null;settings=clean(readSettings(docs[0]?.data));base={...settings};ready=true;dirty=false;
 const count=data.filter(r=>safePhoto(r.image_url)).length;$('catalog-count').textContent=data.length+' menu items · '+count+' with photos · '+(data.length-count)+' text only';
 status('Draft loaded');syncControls();render(false)
}
async function save(){
 if(!dirty||saving||!ready)return;saving=true;syncControls();status('Saving…');
 try{const docs=await req('studio_designs?'+new URLSearchParams({select:'id,data,updated_at',id:'eq.'+DOC,limit:'1'})),doc=docs[0];const other=clean(readSettings(doc?.data));
 if(JSON.stringify(other)!==JSON.stringify(base))throw Error('The draft changed in another session. Reload before saving.');
 const raw=doc?.data||{version:1,storeId:SID},edits={...raw.edits},old={...edits[PAGE]};
 const saved={...settings};edits[PAGE]={...old,counterRoom:saved};const payload={data:{...raw,edits},updated_at:new Date().toISOString(),updated_by:'fast-casual-studio'};
 const filter=new URLSearchParams({id:'eq.'+DOC,updated_at:'eq.'+doc?.updated_at,select:'id'});
 const result=await req('studio_designs'+(doc?'?'+filter:''),{method:doc?'PATCH':'POST',headers:{Prefer:'return=representation'},body:JSON.stringify(doc?payload:{...payload,id:DOC,page:'store_components'})});
 if(!result?.length)throw Error('Could not save; try again.');base=saved;dirty=JSON.stringify(settings)!==JSON.stringify(base);status(dirty?'Newer unsaved changes':'Saved Studio draft');
 }catch(e){status(e.message,true)}finally{saving=false;syncControls()}
}
$('prev').onclick=()=>jump(current-1);$('next').onclick=()=>jump(current+1);
$('sections').onchange=()=>jump(pages.findIndex(p=>p.cat===$('sections').value));
$('boards').addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!$('boards').clientWidth||!pages.length)return;current=Math.max(0,Math.min(pages.length-1,Math.round($('boards').scrollLeft/$('boards').clientWidth)));syncNavigation()})},{passive:true});
let down=null;
$('boards').addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;down={x:e.clientX,left:$('boards').scrollLeft,id:e.pointerId,moved:false};suppress=false});
$('boards').addEventListener('pointermove',e=>{if(!down||down.id!==e.pointerId)return;if(!down.moved&&Math.abs(e.clientX-down.x)>7){down.moved=true;suppress=true;$('boards').classList.add('dragging');$('boards').setPointerCapture(e.pointerId)}if(down.moved){$('boards').scrollLeft=down.left+down.x-e.clientX;e.preventDefault()}});
for(const type of ['pointerup','pointercancel','lostpointercapture'])$('boards').addEventListener(type,e=>{if(!down)return;const moved=down.moved;down=null;$('boards').classList.remove('dragging');if(moved){jump(Math.round($('boards').scrollLeft/$('boards').clientWidth));setTimeout(()=>suppress=false,120)}});
$('boards').addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();jump(current+(e.key==='ArrowRight'?1:-1))}});
$('boards').addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))return; if(e.shiftKey){e.preventDefault();$('boards').scrollLeft+=e.deltaY}},{passive:false});
for(const k of ['boardHeight','fontSize','perPage'])$(k).addEventListener('input',()=>change(k,+$(k).value));$('photos').onchange=()=>change('photos',$('photos').checked);
$('reset').onclick=()=>{settings={...defaults};dirty=JSON.stringify(settings)!==JSON.stringify(base);status(dirty?'Unsaved changes':'Draft loaded');syncControls();render()};
$('save').onclick=save;$('close-details').onclick=()=>$('details').close();$('details').onclick=e=>{if(e.target===$('details'))$('details').close()};
$('fullscreen').onclick=()=>{document.body.classList.add('phone-only');requestAnimationFrame(()=>jump(current,'instant'))};
$('back').onclick=()=>{if(document.body.classList.contains('phone-only')){document.body.classList.remove('phone-only');requestAnimationFrame(()=>jump(current,'instant'));return}if(window.parent!==window&&window.parent.SleipnirCounterWorkspace)window.parent.SleipnirCounterWorkspace.close();else location.href='../raven-studio-1119.html'};
new ResizeObserver(()=>{if(pages.length)jump(current,'instant')}).observe($('boards'));
syncControls();render();load().catch(e=>{status(e.message,true);$('catalog-count').textContent='Could not load the store catalog. Reload this page to retry.';$('boards').replaceChildren(el('div','empty-board','Menu could not load.'));});
})();

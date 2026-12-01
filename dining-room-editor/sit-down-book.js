/* The editable sit-down book. A neighboring printed page sits behind the leaf as it turns. */
(function(G){
 'use strict';
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const node=(tag,cls)=>{const el=document.createElement(tag);el.className=cls;return el;};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const center=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const viewMemory=new Map();

 function paginate(groups,cfg={}){
  const pages=[];let page=[],used=0;
  // The editor canvas is a 390×844 phone. Use the same name, description,
  // and thumbnail allowances as native, reserving room for the crest and controls.
  const nameSize=Number(cfg.sdItemNameSize)||16,descSize=Number(cfg.sdItemDescriptionSize)||14;
  const photoSize=Number(cfg.sdImageSize)||40,rowsPadding=Number(cfg.sdRowPadding??7);
  const flush=()=>{if(page.length)pages.push(page);page=[];used=0;};
  for(const group of groups){
   let section=null;
   for(const row of group.items){
    const photo=!!(row.image_url||row.image_url_orig||row.sitDownSuggestion);
    const width=294-(photo?photoSize+9:0);
    const names=Math.max(1,Math.ceil(String(row.name||'').length*nameSize*.52/(width-60)));
    const lines=row.description?Math.min(Number(cfg.sdDescriptionLines)||3,Math.max(1,Math.ceil(row.description.length*descSize*.5/(width-12)))):0;
    const height=Math.max(64,rowsPadding*2+Math.max(photo?photoSize:0,names*nameSize*1.2+lines*descSize*1.35+20));
    if(page.length&&used+height+(section?0:39)>287){flush();section=null;}
    if(!section){section={name:group.name,items:[]};page.push(section);used+=39;}
    section.items.push(row);used+=height;
   }
  }
  flush();return pages.length?pages:[[]];
 }

 function mount({body,root,pages,current,makePage,onPage,memoryKey,tilt=-12.6}){
  const page=clamp(current,0,pages.length-1);
  const viewport=node('div','sit-book-viewport'),sizer=node('div','sit-book-size'),plane=node('div','sit-book-plane');
  const leaves=node('div','sit-book-pages'),top=node('div','sit-book-leaf'),tools=node('div','sit-book-tools');
  leaves.style.transform='perspective(1200px) rotateX('+tilt+'deg)';
  top.append(makePage(page));leaves.append(top);plane.append(leaves);sizer.append(plane);viewport.append(sizer);body.append(viewport);root.append(tools);
  viewport.tabIndex=0;viewport.setAttribute('aria-label','Menu book');
  const remembered=viewMemory.get(memoryKey)||{};
  let zoom=remembered.zoom||1, direction=0, progress=0, cursorY=.5, under,fold,shade;
  let turnFrame=0, mode='',start=null,pinch=null,last=null,suppressClickUntil=0;
  const pointers=new Map();
  function control(label,text,action){
   const b=node('button','sit-book-control');b.type='button';b.title=label;b.setAttribute('aria-label',label);b.textContent=text;b.onclick=action;tools.append(b);return b;
  }
  const previous=control('Previous menu page','‹',()=>finishTurn(-1));
  const counter=node('span','sit-book-counter');counter.textContent=(page+1)+' / '+pages.length;counter.setAttribute('aria-label','Menu page '+(page+1)+' of '+pages.length);tools.append(counter);
  const next=control('Next menu page','›',()=>finishTurn(1));
  const minus=control('Zoom out','−',()=>setZoom(zoom-.25));
  const fit=control('Fit menu to screen','Fit',()=>setZoom(1));
  const plus=control('Zoom in','+',()=>setZoom(zoom+.25));

  const size=()=>({w:viewport.clientWidth||390,h:viewport.clientHeight||650});
  const remember=()=>viewMemory.set(memoryKey,{zoom,x:viewport.scrollLeft||0,y:viewport.scrollTop||0});
  function styleZoom(){
   const {w,h}=size();
   plane.style.width=w+'px';plane.style.height=h+'px';
   // Preserve the complete upper 706px of the 1024px-wide room photograph.
   // Only the empty table below the seated guests scales to fill a tall canvas.
   plane.style.setProperty('--sit-room-height',(w*706/1024)+'px');
   sizer.style.width=(w*zoom)+'px';sizer.style.height=(h*zoom)+'px';
   plane.style.transform='scale('+zoom+')';viewport.dataset.zoom=String(zoom);viewport.classList.toggle('is-zoomed',zoom>1.001);
   minus.disabled=zoom<=1.001;plus.disabled=zoom>=2.999;fit.textContent='Fit';fit.title='Fit menu to screen · '+Math.round(zoom*100)+'%';
   previous.disabled=page===0;next.disabled=page===pages.length-1;
  }
  function scroll(x,y){
   const {w,h}=size();viewport.scrollLeft=clamp(x,0,w*(zoom-1));viewport.scrollTop=clamp(y,0,h*(zoom-1));remember();
  }
  function setZoom(value,at,anchor){
   if(direction)resetTurn();
   const {w,h}=size();at=at||{x:w/2,y:h/2};
   anchor=anchor||{x:((viewport.scrollLeft||0)+at.x)/zoom,y:((viewport.scrollTop||0)+at.y)/zoom};
   zoom=clamp(value,1,3);styleZoom();scroll(anchor.x*zoom-at.x,anchor.y*zoom-at.y);
  }
  styleZoom();scroll(remembered.x||0,remembered.y||0);
  if(typeof ResizeObserver==='function'){
   const observer=new ResizeObserver(()=>{if(viewport.isConnected)styleZoom();else observer.disconnect?.();});
   observer.observe(viewport);
  }

  function resetTurn(){
   if(turnFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(turnFrame);
   turnFrame=0;direction=0;progress=0;top.style.clipPath='';top.style.pointerEvents='';
   for(const el of [under,fold,shade])el?.remove();under=fold=shade=null;
  }
  function startTurn(dir){
   if(page+dir<0||page+dir>=pages.length)return false;
   if(direction===dir)return true;
   resetTurn();direction=dir;
   under=node('div','sit-book-under');under.setAttribute('aria-hidden','true');under.inert=true;under.append(makePage(page+dir));
   fold=node('div','sit-book-fold');shade=node('div','sit-book-shadow');
   const reverse=node('div','sit-book-backprint');
   for(const printed of under.querySelectorAll('.reference-menu-paper h3, .reference-item-words strong')){
    const line=node('p','');line.textContent=printed.textContent;reverse.append(line);
   }
   fold.append(reverse);
   for(const el of [fold,shade])el.setAttribute('aria-hidden','true');
   leaves.insertBefore(under,top);leaves.append(shade,fold);top.style.pointerEvents='none';return true;
  }
  function draw(p,y=cursorY){
   progress=clamp(p,0,1);cursorY=clamp(y,0,1);
   const flex=Math.sin(progress*Math.PI),front=[],back=[],shadow=[];
   const orient=x=>direction===1?x:1-x;
   const point=(x,y)=> (orient(x)*100).toFixed(2)+'% '+(y*100).toFixed(2)+'%';
   for(let i=0;i<=12;i++){
    const t=i/12,dy=t-cursorY;
    const x=1-progress + flex*(dy*.12+dy*dy*.055);
    const width=flex*(.21+.09*(1-Math.abs(dy)));
    front.push(point(x,t));back.push(point(x+width,t));shadow.push(point(x+width+.045*flex,t));
   }
   top.style.clipPath='polygon('+[point(-.1,0),...front,point(-.1,1)].join(',')+')';
   fold.style.clipPath='polygon('+[...front,...back.slice().reverse()].join(',')+')';
   shade.style.clipPath='polygon('+[...back,...shadow.reverse()].join(',')+')';
   const h=(1-progress)*100,b=flex*26;
   fold.firstElementChild.style.transformOrigin=(orient(1-progress)*100)+'% center';
   fold.style.background='linear-gradient('+(direction===1?96:264)+'deg, #a99880 '+(h-2)+'%, #c9b99d '+(h+b*.17)+'%, #e7d7ba '+(h+b*.52)+'%, #f6ead3 '+(h+b*.78)+'%, #a48e70 '+(h+b)+'%)';
   shade.style.opacity=String(flex*.31);
  }
  function transition(end,commit){
   const initial=progress,duration=Math.max(100,260*Math.abs(end-initial));
   const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
   function done(){
    const dest=page+direction;
    if(commit){zoom=1;scroll(0,0);onPage(dest);}else resetTurn();
   }
   if(reduced||typeof requestAnimationFrame!=='function'){draw(end);done();return;}
   const started=performance.now();
   const step=now=>{const t=Math.min(1,(now-started)/duration);draw(initial+(end-initial)*(1-(1-t)**3));
    if(t<1)turnFrame=requestAnimationFrame(step);else{turnFrame=0;done();}
   };
   turnFrame=requestAnimationFrame(step);
  }
  function finishTurn(dir){
   if(turnFrame||page+dir<0||page+dir>=pages.length)return;
   if(zoom!==1)setZoom(1);
   if(startTurn(dir)){draw(0,.68);transition(1,true);}
  }
  function point(e){
   const r=viewport.getBoundingClientRect(),{w,h}=size();
   return{x:(e.clientX-r.left)*(r.width?w/r.width:1),y:(e.clientY-r.top)*(r.height?h/r.height:1),time:e.timeStamp||Date.now()};
  }
  function capture(id){try{viewport.setPointerCapture?.(id);}catch(_){}}
  function down(e){
   if(turnFrame||(e.button!=null&&e.button!==0))return;
   const p=point(e);pointers.set(e.pointerId,p);
   if(pointers.size===2){
    if(direction)resetTurn();
    const [a,b]=pointers.values(),mid=center(a,b);
    pinch={distance:Math.max(1,distance(a,b)),scale:zoom,anchor:{x:((viewport.scrollLeft||0)+mid.x)/zoom,y:((viewport.scrollTop||0)+mid.y)/zoom}};
    mode='pinch';for(const id of pointers.keys())capture(id);suppressClickUntil=Date.now()+450;return;
   }
   if(pointers.size===1){start=p;last=p;mode='pending';}
  }
  function move(e){
   if(!pointers.has(e.pointerId))return;
   const p=point(e);pointers.set(e.pointerId,p);
   if(mode==='pinch'&&pointers.size>=2){
    const [a,b]=pointers.values();setZoom(pinch.scale*distance(a,b)/pinch.distance,center(a,b),pinch.anchor);
    e.preventDefault();return;
   }
   if(!start||!last)return;
   const dx=p.x-start.x,dy=p.y-start.y;
   if(mode==='pending'&&Math.max(Math.abs(dx),Math.abs(dy))>7){
    if(zoom>1.001)mode='pan';
    else if(Math.abs(dx)>Math.abs(dy)*1.15&&startTurn(dx<0?1:-1))mode='turn';
    else mode='vertical';
    if(mode==='turn'||mode==='pan')capture(e.pointerId);
   }
   if(mode==='pan'){scroll((viewport.scrollLeft||0)+last.x-p.x,(viewport.scrollTop||0)+last.y-p.y);e.preventDefault();}
   if(mode==='turn'){
    const {w,h}=size(),paperTop=parseFloat(leaves.style.top)||h*.32,paperHeight=Math.max(1,parseFloat(leaves.style.height)||h-paperTop);
    draw(-dx*direction/(w*.83),(p.y-paperTop)/paperHeight);e.preventDefault();
   }
   last=p;
  }
  function up(e,cancelled=false){
   if(!pointers.has(e.pointerId))return;
   pointers.delete(e.pointerId);
   if(mode==='turn'){
    const dx=(last?.x||0)-(start?.x||0),elapsed=Math.max(1,(last?.time||0)-(start?.time||0));
    const commit=!cancelled&&(progress>.27||(-dx*direction>28&&Math.abs(dx)/elapsed>.55));
    transition(commit?1:0,commit);
   }
   if(['turn','pinch','pan'].includes(mode))suppressClickUntil=Date.now()+400;
   if(pointers.size===1){start=last=[...pointers.values()][0];mode=zoom>1?'pan':'vertical';}
   else{start=last=pinch=null;mode='';}
  }
  viewport.addEventListener('pointerdown',down);
  viewport.addEventListener('pointermove',move);
  viewport.addEventListener('pointerup',e=>up(e));
  viewport.addEventListener('pointercancel',e=>up(e,true));
  viewport.addEventListener('lostpointercapture',e=>up(e,true));
  let wheelDistance=0,wheelAt=0,wheelPageAt=0;
  viewport.addEventListener('wheel',e=>{
   const now=Date.now();
   if(e.ctrlKey){e.preventDefault();setZoom(zoom*Math.exp(-e.deltaY*.012),point(e));return;}
   if(zoom>1||Math.abs(e.deltaX)<=Math.abs(e.deltaY)*1.35)return;
   e.preventDefault();
   if(now-wheelAt>170)wheelDistance=0;
   wheelAt=now;wheelDistance+=e.deltaX;
   if(!turnFrame&&Math.abs(wheelDistance)>70&&now-wheelPageAt>450){
    wheelPageAt=now;finishTurn(wheelDistance>0?1:-1);wheelDistance=0;
   }
  },{passive:false});
  viewport.addEventListener('scroll',remember,{passive:true});
  viewport.addEventListener('click',e=>{if(Date.now()<suppressClickUntil){e.stopPropagation();e.preventDefault();}},true);
  viewport.addEventListener('keydown',e=>{
   if(e.target!==viewport)return;
   const actions={ArrowLeft:()=>finishTurn(-1),ArrowRight:()=>finishTurn(1),'+':()=>setZoom(zoom+.25),'-':()=>setZoom(zoom-.25),'0':()=>setZoom(1)};
   if(actions[e.key]){e.preventDefault();actions[e.key]();}
  });
 }
 G.SitDownBook={mount,paginate};
})(typeof window==='undefined'?globalThis:window);

/* Ragnarök — independent visual-only Sleipnir homepage draft.
   Photo/rock media is reused from Studio and the owner-supplied motion reference. No live app routes,
   marketplace records, customer data, or existing design documents are changed. */
(() => {
  'use strict';
  const K = window.StudioKit;
  const { clamp } = K;
  const ID = 'ragnarok-home-draft';
  const ART = {}, media = {};
  const tau = Math.PI * 2;
  const M = {time:0, active:false, drag:null, ready:false, g:{}, dustKey:'', clip:null, searchDialog:null};
  const makeCanvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const lightBuffer=makeCanvas(760,430), dustBuffer=makeCanvas(780,600), rockBuffer=makeCanvas(256,256), searchBuffer=makeCanvas(720,180), armsBuffer=makeCanvas(840,840), starBuffer=makeCanvas(360,360), fadeBuffer=makeCanvas(390,844), fadeMask=makeCanvas(180,360), letterBuffer=makeCanvas(640,160), foregroundBuffer=makeCanvas(402,874), heatCanvas=makeCanvas(402,874), heatCpuInput=makeCanvas(402,874), heatCpuOutput=makeCanvas(402,874), gazeMask=makeCanvas(480,144), gazeLayer=makeCanvas(480,144), gazeRim=makeCanvas(480,144), gazeTexture=makeCanvas(240,96), eyeBuffer=makeCanvas(300,154);
  const clips=[
    ['v4-pale-disk','White gold • gravitational lens',.49,.48,0],
    ['v1-garg-close','Golden ultramassive',.59,.54,.12],
    ['v1-garg-edge','Edge-on white-gold',.47,.43,.12],
    ['v1-white-tilt','Tilted white accretion disk',.50,.50,.12],
    ['ragnarok-interaction','Your interaction footage • live flowing light',.47,.49,0],
    ['ragnarok-solar','Star · real solar footage',.50,.50,0]
  ];
  const img = src => {const i=new Image(); i.src=src; return i;};
  // A reversible visual comparison only; never change the owner's saved rock or search settings.
  const treePreview = typeof location !== 'undefined' && new URLSearchParams(location.search).get('searchIconPreview') === 'yggdrasil';
  const treePreviewArt = treePreview ? img('yggdrasil-search-preview.svg') : null;
  const treeReady = () => !!(treePreviewArt?.complete && treePreviewArt.naturalWidth);
  // Comparison mode is local to this URL; selecting a category material in Studio
  // takes precedence, and the ordinary Home continues to use its saved material.
  const requestedCategoryPreview = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('categoryArtPreview') : null;
  let categoryPreview = ['originalTiles','glassTiles'].includes(requestedCategoryPreview) ? requestedCategoryPreview : null;
  clips.forEach(([id])=>{ media[id]={still:img('lib/stills/'+id+'.jpg')}; });
  // Solar footage: NASA/GSFC/SDO, Solar Visualization Studio (SVS 5577).
  // Dust photograph: NASA, ESA, Hubble Heritage (STScI/AURA)-ESA/Hubble Collaboration;
  // acknowledgement R. Chandar (University of Toledo) and J. Miller (University of Michigan).
  // The actual M74 dust lanes are projected at an oblique angle; no generated stripe texture.
  const dustPhoto=img('lib/stills/ragnarok-dust-m74.jpg');
  const gasPhoto=dustPhoto,moonFissureAtlas=img('home/moons/fissure-atlas-1204.webp');
  const guardianEyes=[img('home/heimdall-left.webp'),img('home/heimdall-right.webp')];
  // A fifth rune uses the existing navigation stone family and its relief renderer.
  const runeNav=window.AsgardRockNav;
  // The actual previously approved navigation textures and independently
  // carved surface grooves are reused here, rather than bare rock photos.
  const savedNavRocks={"home":{"x":0,"y":0,"lean":0,"rune":{"x":0.48,"y":0.45,"size":0.565,"angle":-7,"color":"#66e4ff","depth":0.85,"pulse":0,"slant":0,"width":0.067,"follow":0.7,"height":1,"spread":0.8,"softness":0.6,"intensity":1.39,"roughness":0.72,"pulseSpeed":0.12},"size":1,"turn":1.3,"drift":2,"cracks":{"color":"#66e4ff","spread":0.15,"recolor":false,"intensity":1},"rotation":0,"brightness":1,"driftSpeed":0.16},"swap":{"x":0,"y":0,"lean":0,"rune":{"x":0.51,"y":0.48,"size":0.36,"angle":7,"color":"#66e4ff","depth":0.85,"pulse":0,"slant":-0.12,"width":0.078,"follow":0.7,"height":0.82,"spread":0.8,"softness":0.6,"intensity":2.17,"roughness":0.72,"pulseSpeed":0.12},"size":1,"turn":1.3,"drift":2,"cracks":{"color":"#66e4ff","spread":0.15,"recolor":false,"intensity":1},"rotation":0,"brightness":1,"driftSpeed":0.16},"share":{"x":0,"y":0,"lean":0,"rune":{"x":0.63,"y":0.58,"size":0.37,"angle":-26,"color":"#66e4ff","depth":0.85,"pulse":0,"slant":0.16,"width":0.038,"follow":0.7,"height":0.82,"spread":0.8,"softness":0.6,"intensity":1.1,"roughness":0.72,"pulseSpeed":0.12},"size":1,"turn":1.3,"drift":2,"cracks":{"color":"#66e4ff","spread":0.15,"recolor":false,"intensity":1},"rotation":0,"brightness":1,"driftSpeed":0.16},"track":{"x":0,"y":0,"lean":0,"rune":{"x":0.7,"y":0.32,"size":0.31,"angle":-28,"color":"#66e4ff","depth":0.85,"pulse":0,"slant":0.05,"width":0.07,"follow":0.7,"height":1,"spread":0.8,"softness":0.6,"intensity":1.88,"roughness":0.72,"pulseSpeed":0.12},"size":1,"turn":1.3,"drift":2,"cracks":{"color":"#66e4ff","spread":0.15,"recolor":false,"intensity":1},"rotation":0,"brightness":1,"driftSpeed":0.16},"messages":{"x":0,"y":0,"lean":0,"rune":{"x":0.39,"y":0.46,"size":0.44,"angle":-14,"color":"#66e4ff","depth":0.85,"pulse":0,"slant":0.14,"width":0.084,"follow":1.21,"height":1.1,"spread":0.8,"symbol":"raven","softness":0.6,"intensity":1.46,"roughness":0.72,"pulseSpeed":0.12},"size":1,"turn":1.3,"drift":2,"cracks":{"color":"#66e4ff","spread":0.15,"recolor":false,"intensity":1},"rotation":0,"brightness":1,"driftSpeed":0.16}};
  const rockAssets=['home','swap','track','messages','share'];
  const rockAssetOptions=[['home','Stone 1 · Asgard'],['swap','Stone 2 · Birka'],['track','Stone 3 · Track'],['messages','Stone 4 · Raven'],['share','Stone 5 · Share']];
  const carvedAssets=new Map();
  const navDebris=new Image();navDebris.crossOrigin='anonymous';
  const navBase='https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/studio/navigation/rocks-v1/';
  navDebris.src=navBase+'debris.png';
  if(runeNav?.RockTexture){
    // A balanced, original Nordic-style eye: clean angular eyelids cut
    // into the broad face and a distinct, round iris. No extra decoration.
    function iris(cx,cy,rx,ry,n=24){const out=[];for(let i=0;i<n;i++){const a=i*tau/n,b=(i+1)*tau/n;out.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a),cx+rx*Math.cos(b),cy+ry*Math.sin(b)]);}return out;}
    runeNav.PATHS.gaze=[
      [-.58,-.01,-.30,-.22],[-.30,-.22,0,-.29],[0,-.29,.30,-.22],[.30,-.22,.58,-.01],
      [-.58,.06,-.30,.24],[-.30,.24,0,.31],[0,.31,.30,.24],[.30,.24,.58,.06],
      ...iris(0,.01,.145,.155)
    ];
    // Balanced open-eye rune based on the owner's four-stroke sketch.
    // Opposite strokes have nearly identical lengths and spacing, with
    // minute hand-cut deviations; the relief renderer follows stone facets.
    runeNav.PATHS.gazeSketch=[
      [-.585,.115,-.410,-.035],[-.410,-.035,-.225,-.205],
      [-.585,.280,-.385,.265],[-.385,.265,-.145,.240],
      [.145,-.243,.365,-.266],[.365,-.266,.580,-.278],
      [.225,.205,.410,.043],[.410,.043,.585,-.109],
      ...iris(0,0,.169,.169,32)
    ];

  }
  function carvedAsset(glyph,source){
    if(!runeNav?.RockTexture)return null;
    if(!rockAssets.includes(source))source=glyph.startsWith('gaze')?'home':glyph;
    const key=glyph+'|'+source;
    if(!carvedAssets.has(key))carvedAssets.set(key,new runeNav.RockTexture(glyph,navBase+source+'.png'));
    return carvedAssets.get(key);
  }
  // Warm loading of the five selected stones. Asset and rune can be swapped independently.
  for(const id of ['home','swap','track','messages'])carvedAsset(id,id);
  carvedAsset('gazeSketch','home');
  const eyeStoneBuffer=makeCanvas(512,512);
  const layerOptions=[['all','Complete engraved rock'],['rock','Original rock texture'],['carving','Carving only'],['rune','Rune light only'],['cracks','Crack light only']];
  function paintCarved(ctx,asset,S,x,y,size,t,opacity,layer){
    if(!asset?.ready)return;
    // Draw emission into a transparent buffer so it stays on the rock and
    // does not become a flat glow on the scene. Extra canvas margin prevents clipping.
    const q=eyeStoneBuffer.getContext('2d');q.clearRect(0,0,512,512);
    asset.draw(q,S,256,256,350,t,1,layer||'all');
    // The original renderer reaches its alpha ceiling above about 3.3.
    // Extend high-power illumination with additional soft emission, for ALL
    // five stones, so the upper range of the brightness control is meaningful.
    const pulse=1-S.rune.pulse*(.5+.5*Math.sin(t*S.rune.pulseSpeed));
    const power=S.rune.intensity*pulse;
    if(power>3.33&&(layer==='all'||layer==='rune')){
      const extra=power-3.33,glow={...S,rune:{...S.rune,pulse:0,intensity:extra*.46,spread:S.rune.spread+extra*.65}};
      asset.draw(q,glow,256,256,350,t,1,'rune');
    }
    ctx.save();ctx.globalAlpha=opacity;
    const d=size*512/350;ctx.drawImage(eyeStoneBuffer,x-d/2,y-d/2,d,d);ctx.restore();
  }
  function navSeed(n){const x=Math.sin(n*127.17+91.79)*43758.5453;return x-Math.floor(x);}
  function navFragment(ctx,i,x,y,size,a,opacity){
    if(size<=0||opacity<=0)return;
    const im=navDebris;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.globalAlpha=clamp(opacity,0,1);
    if(im.naturalWidth){const cw=im.naturalWidth/3,ch=im.naturalHeight/2,k=(i%6+6)%6;ctx.drawImage(im,k%3*cw,Math.floor(k/3)*ch,cw,ch,-size/2,-size*.75,size,size*1.5);}
    else actualRock(ctx,i%6,size);
    ctx.restore();
  }
  const pageDebrisSeeds=Array.from({length:600},(_,i)=>({x:navSeed(i+1931),y:navSeed(i+3511),z:navSeed(i+7501),art:i%6,angle:navSeed(i+8801)*tau,rate:navSeed(i+1223),phase:navSeed(i+3209)*tau,spin:navSeed(i+4213)<.5?-1:1}));
  function debrisTop(H){return clamp(H*N('home.brandY')+N('home.brandFont')*.75+N('pageDebris.titleGap'),0,H);}
  function pageDebrisBounds(W,H){const top=debrisTop(H),bottom=Math.max(top,H-N('pageDebris.bottomGap'));return {x:0,y:top,w:W,h:bottom-top};}
  function advancePageDebris(dt){
    if((noMotion&&!M.previewControl?.sceneRate)||!N('pageDebris.on')||!N('pageDebris.move'))return;
    const a=N('pageDebris.direction')*Math.PI/180,s=N('pageDebris.speed');
    M.pageDebrisX=(M.pageDebrisX||0)+Math.cos(a)*s*dt;M.pageDebrisY=(M.pageDebrisY||0)+Math.sin(a)*s*dt;M.pageDebrisTime=(M.pageDebrisTime||0)+dt;
    M.pageDebrisSpin=(M.pageDebrisSpin||0)+dt*N('pageDebris.spinSpeed')*Math.PI/180;
  }
  function pageDebrisParticles(W,H,front){
    const b=pageDebrisBounds(W,H);if(!N('pageDebris.on')||b.h<1)return [];
    const wrap=(v,span)=>((v%span)+span)%span,t=M.pageDebrisTime||0,lo=N('pageDebris.minSize'),hi=Math.max(lo,N('pageDebris.maxSize')),depth=N('pageDebris.depth'),variation=N('pageDebris.speedVariation'),drift=N('pageDebris.wander'),edge=N('pageDebris.edgeFade'),dir=N('pageDebris.spinDirection'),out=[];
    for(const p of pageDebrisSeeds.slice(0,Math.round(N('pageDebris.count')))){
      if((p.z>1-N('pageDebris.front'))!==front)continue;
      const rate=Math.max(.08,1+(p.rate-.5)*2*variation+(p.z-.5)*depth),x=wrap(p.x*b.w+(M.pageDebrisX||0)*rate+drift*Math.sin(t*.37+p.phase),b.w),y=wrap(p.y*b.h+(M.pageDebrisY||0)*rate+drift*Math.sin(t*.51+p.phase+1.7),b.h);
      const fade=edge>0?clamp(Math.min(x,b.w-x,y,b.h-y)/edge,0,1):1;
      const size=(lo+(hi-lo)*Math.pow(p.z,1.65)),spin=dir==='clockwise'?1:dir==='reverse'?-1:p.spin;
      out.push({x,y:b.y+y,size,art:p.art,angle:p.angle+(M.pageDebrisSpin||0)*spin*(.4+p.rate),opacity:N('pageDebris.opacity')*(1-depth*.55*(1-p.z))*fade});
    }
    return out;
  }
  function drawPageDebris(ctx,W,H,front){
    if(!brightHome()||!N('pageDebris.on'))return;const b=pageDebrisBounds(W,H);if(b.h<1)return;
    const particles=pageDebrisParticles(W,H,front);
    M.g[front?'frontPageDebris':'backPageDebris']=particles;
    ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();
    if(M.lighting?.enabled&&N('cycle.allObjectShadows'))for(const p of particles)if(p.size>=9)shadow(ctx,p,M.lighting.shadowSun,p.size,p.opacity*.5);
    for(const p of particles)navFragment(ctx,p.art,p.x,p.y,p.size,p.angle,p.opacity);ctx.restore();
  }
  function localDebris(ctx,k,positions,x,y,span,t,front){
    if(!N(k+'on'))return;
    const lo=N(k+'min'),hi=Math.max(lo,N(k+'max')),speed=N(k+'speed'),depth=N(k+'depth'),opacity=N(k+'opacity'),dir=Number(N(k+'direction')),field=N(k+'spread'),spin=N(k+'spin'),seed=k.startsWith('gaze')?80:20;
    const group=k.startsWith('gaze')?'Hamdils Gaze':'Bottom navigation';
    const targets=M.g.localDebris;
    const paintFragment=(id,fx,fy,size,angle,alpha)=>{
      navFragment(ctx,id,fx,fy,size,angle,alpha);
      if(!targets||alpha<=.035)return;
      const g=group==='Hamdils Gaze'&&M.g.search;
      const ca=g?Math.cos(g.angle):1,sa=g?Math.sin(g.angle):0;
      targets.push({x:(g?g.x:0)+fx*ca-fy*sa,y:(g?g.y:0)+fx*sa+fy*ca,size,opacity:alpha,front,group});
    };
    y+=N(k+'y');span=Math.max(20,span);
    for(let i=0;i<Math.round(N(k+'count'));i++){
      const j=i+seed,z=navSeed(j+6);if((z>.65)!==front)continue;
      const travel=speed*(1-depth*.8+depth*z*1.7),f=((navSeed(j+91)*span+t*travel*dir)%span+span)%span;
      // Fade at the ends of the local field so fragments never pop into view.
      const edge=Math.min(1,f/Math.max(1,span*.12),(span-f)/Math.max(1,span*.12));
      paintFragment(j,x-span/2+f,y+(navSeed(j+70)-.5)*field,lo+(hi-lo)*z,t*spin*(navSeed(j+81)-.5)+j,opacity*(.35+.65*z)*edge);
    }
    for(const [i,p] of positions.entries()){
      const n=Math.round(N(k+'orbit')),r=N(k+'orbitRadius'),orbitSpeed=N(k+'orbitSpeed');
      for(let j=0;j<n;j++){
        const a=t*orbitSpeed+j*2.399+i*1.7,z=Math.sin(a);if((z>0)!==front)continue;
        paintFragment(j+i+seed,p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*N(k+'orbitTilt'),(lo+(hi-lo)*.38)*(.8+z*.2),a*spin*.35,opacity*(.5+z*.15));
      }
    }
  }
  const isStar=()=>N('light.kind')!=='blackhole';
  const activeSource=()=>isStar()?'ragnarok-solar':N('light.source');
  const noMotion=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function ensureVideo(id) {
    const m=media[id];if(!m)return null;
    if(m.video)return m.video;
    const v=document.createElement('video');
    v.muted=true;v.defaultMuted=true;v.autoplay=false;v.loop=true;v.playsInline=true;v.preload='auto';
    v.setAttribute('playsinline','');v.setAttribute('muted','');
    v.setAttribute('aria-hidden','true');v.dataset.ragnarokVideo=id;
    // Keep the media attached for consistent canvas video decoding on mobile.
    v.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1';
    v.src='lib/clips/'+id+'.mp4';document.body.appendChild(v);m.video=v;
    return v;
  }
  function syncVideos() {
    const flowOn=M.active&&!isStar()&&N('search.mode')!=='off'&&N('search.motion')&&!noMotion;
    const liveOn=M.active&&N('light.motion')&&!noMotion;
    if(flowOn)ensureVideo('ragnarok-interaction');
    if(liveOn)ensureVideo(activeSource());
    for(const [id,m] of Object.entries(media)){
      const v=m.video;if(!v)continue;
      try{v.playbackRate=Math.min(8,M.previewControl?.sceneRate||1);}catch(e){}
      const wanted=(liveOn&&id===activeSource())||(flowOn&&id==='ragnarok-interaction');
      if(wanted){if(v.paused)v.play().catch(()=>{});}else if(!v.paused)v.pause();
    }
  }
  function goClip(id) {
    if(M.clip===id)return;
    M.clip=id;
    ensureVideo(id);
    syncVideos();
  }
  async function getArt() {
    const files=['runtime-art-01.json','runtime-art-02.json','runtime-art-04.json','runtime-art-05.json'];
    await Promise.allSettled(files.map(async file=>{
      const r=await fetch('birka-media/'+file);if(!r.ok)throw new Error(file);
      const o=await r.json();
      await Promise.all(Object.entries(o).map(async([k,v])=>{
        const i=new Image();i.src=v;
        try {await i.decode();ART[k]=i;} catch(_){}
      }));
    }));
    M.ready=true;
  }
  getArt();
  // Individually cropped actual transparent rock photographs, not drawn polygons.
  const crops=[[36,65,113,156],[194,102,111,107],[363,81,128,136],
    [24,312,132,120],[206,317,117,113],[374,313,110,126]];
  const categories=[
    {id:'grocery',label:'Grocery',x:-.70,z:.10,size:49,art:3,rot:-8},
    {id:'fastfood',label:'Fast food',x:.68,z:.24,size:48,art:1,rot:7},
    {id:'retail',label:'Retail',x:-.38,z:.45,size:46,art:2,rot:-22},
    {id:'fastcasual',label:'Fast casual',x:.24,z:.56,size:49,art:4,rot:3},
    {id:'restaurant',label:'Restaurants',x:-.76,z:-.49,size:44,art:0,rot:8},
    {id:'valhalla',label:'Valhalla',x:.74,z:-.62,size:48,art:5,rot:-4},
    {id:'convenience',label:'Convenience',x:-.24,z:.88,size:47,art:6,rot:11},
    {id:'pharmacy',label:'Pharmacy',x:.53,z:.83,size:45,art:7,rot:-5}
  ];
  // Restore the original home category subjects, as free-standing photo-real objects.
  // No tile/card backgrounds. The five sprite crops retain their generated alpha.
  const homeObjects=[
    {id:'grocery',label:'Grocery',x:.25,y:.44,size:118},
    {id:'fastfood',label:'Fast Food',x:.75,y:.44,size:118},
    {id:'restaurant',label:'Restaurant',x:.25,y:.61,size:118},
    {id:'retail',label:'Retail',x:.75,y:.61,size:118},
    {id:'convenience',label:'Convenience Store',x:.50,y:.785,size:116},
    {id:'fastcasual',label:'Fast Casual',x:.375,y:.58,size:82,asset:'fastcasual-icon.svg'},
    {id:'pharmacy',label:'Pharmacy',x:.625,y:.58,size:82},
    {id:'valhalla',label:'Valhalla',x:.875,y:.58,size:82,asset:'valhalla-icon.svg'},
    {id:'picscan',label:'Odin ID',x:.125,y:.73,size:82,asset:'odin-id-matte-1203.webp'},
    {id:'virtualshop',label:'Live Shop',x:.375,y:.73,size:82,asset:'live-shop-matte-1203.webp'},
    {id:'p2p',label:'P2P',x:.625,y:.73,size:82,asset:'p2p-icon.svg'},
    {id:'talktoorder',label:'Talk to Order',x:.875,y:.73,size:82,asset:'talk-to-order-sandstone-1204.webp'}
  ];
  const objectsById=Object.fromEntries(homeObjects.map(a=>[a.id,a]));
  const objectArt={},objectClean={},tileRockCache={};
  // Exact original home tile illustrations, embedded into the real debris
  // surface rather than placed on a card or a diorama.
  const tileRockIds=['home','swap','track','messages','share'];
  const originalTileArt={};
  for(const a of homeObjects)originalTileArt[a.id]=img('home/'+(a.asset||a.id+'.webp'));
  // One transparent photographic atlas; crops are fitted without stretching.
  const remnantAtlas=img('home/ragnarok-asgard-remnants.webp');
  const remnantCrops={grocery:[0,28,540,476],fastfood:[594,0,951,508],restaurant:[1010,0,1536,500],retail:[0,540,540,1024],convenience:[590,512,955,1024]};
  for(const a of homeObjects.slice(0,5)){
    objectArt['modern:'+a.id]=img('home/ragnarok-'+a.id+'.webp');
    objectArt['norse:'+a.id]=img('home/ragnarok-norse-'+a.id+'.webp');
  }
  const brand=new Image();brand.crossOrigin='anonymous';
  brand.src='https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/slei-logo/logo%20trans.png';
  const brightHome=()=>N('home.style')!=='rocks';
  function activeCategories(){return brightHome()?homeObjects.filter(a=>N('object.'+a.id+'.on')):categories;}
  function tileRock(id){
    const a=originalTileArt[id],k='object.'+id+'.',rockId=N(k+'rockAsset'),rock=ART[rockId];
    if(!a?.naturalWidth||!rock?.naturalWidth)return null;
    const names=['rockAsset','rockBrightness','rockCyan','tileX','tileY','tileScale','tileRotation','tileSquash','tileSlant','tileOpacity','tileSaturation','tileRelief','tileFollow','tileBrightness'];
    const key=names.map(n=>N(k+n)).join('|');if(tileRockCache[id]?.key===key)return tileRockCache[id].canvas;
    const n=384,c=makeCanvas(n,n),q=c.getContext('2d',{willReadFrequently:true}),art=makeCanvas(n,n),p=art.getContext('2d',{willReadFrequently:true});
    // Match the debris rock's photographic silhouette; the symbol is an
    // independent, editable surface image using the same source as Home.
    const rs=n*.93/Math.max(rock.naturalWidth,rock.naturalHeight),rw=rock.naturalWidth*rs,rh=rock.naturalHeight*rs;
    q.drawImage(rock,(n-rw)/2,(n-rh)/2,rw,rh);
    const base=q.getImageData(0,0,n,n),b=base.data;
    const scale=n*N(k+'tileScale')/Math.max(a.naturalWidth,a.naturalHeight),aw=a.naturalWidth*scale,ah=a.naturalHeight*scale;
    p.translate(n*N(k+'tileX'),n*N(k+'tileY'));p.rotate(N(k+'tileRotation')*Math.PI/180);
    p.transform(1,0,N(k+'tileSlant'),N(k+'tileSquash'),0,0);p.drawImage(a,-aw/2,-ah/2,aw,ah);
    const t=p.getImageData(0,0,n,n).data,src=new Uint8ClampedArray(b),op=N(k+'tileOpacity'),sat=N(k+'tileSaturation'),relief=N(k+'tileRelief'),follow=N(k+'tileFollow'),light=N(k+'tileBrightness'),rb=N(k+'rockBrightness'),cyan=N(k+'rockCyan');
    const lum=(x,y)=>{const j=4*(clamp(y,0,n-1)*n+clamp(x,0,n-1));return (src[j]*.22+src[j+1]*.70+src[j+2]*.08)/255;};
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x);if(!src[i+3])continue;
      const v=lum(x,y),gx=lum(x+5,y)-lum(x-5,y),gy=lum(x,y+5)-lum(x,y-5);
      const sx=clamp(Math.round(x+gx*14*follow),0,n-1),sy=clamp(Math.round(y+gy*14*follow),0,n-1),j=4*(sy*n+sx);
      const grain=clamp(.80+(v-.2)*.50+(gx+gy)*.45*relief,.36,1.32);
      const gray=t[j]*.2126+t[j+1]*.7152+t[j+2]*.0722,alpha=t[j+3]/255*op*(.94+.06*grain);
      const stone=[(v*255*1.15+12)*rb,(v*255*1.03+9)*rb,(v*255*.89+7)*rb];
      for(let ch=0;ch<3;ch++){
        const rockColor=stone[ch]*(1-cyan)+src[i+ch]*rb*cyan,original=gray+(t[j+ch]-gray)*sat;
        // The original colored image survives, but the relief is shaped
        // by real rock ridges instead of a floating sticker or square tile.
        const surface=original*light*(1-relief+grain*relief)+rockColor*(.08*relief);
        b[i+ch]=clamp(rockColor*(1-alpha)+surface*alpha,0,255);
      }
    }
    q.putImageData(base,0,0);tileRockCache[id]={key,canvas:c};return c;
  }
  function categoryArtwork(id){
    const material=categoryMaterial();if(material==='debrisTiles')return tileRock(id);
    if(material==='originalTiles'||material==='glassTiles'||!remnantCrops[id]){
      const glass=material==='glassTiles',i=originalTileArt[id];if(!i?.naturalWidth||!i.naturalHeight)return null;
      const key=glass?['glass',N('home.glassTint'),N('home.glassOpacity'),N('home.glassRadius'),N('home.glassBorder'),N('home.glassArtScale'),N('home.glassGloss')].join('|'):'original';
      const cacheKey='flat:'+id;if(objectClean[cacheKey]?.key===key)return objectClean[cacheKey].canvas;
      const c=makeCanvas(384,384),q=c.getContext('2d');
      if(glass){
        const pad=17,sz=350,r=N('home.glassRadius')*sz,op=N('home.glassOpacity'),edge=N('home.glassBorder'),gloss=N('home.glassGloss');
        const grad=q.createLinearGradient(0,pad,sz,sz+pad);grad.addColorStop(0,holoRGBA('#fff3de',op*.83));grad.addColorStop(.48,holoRGBA(N('home.glassTint'),op*.70));grad.addColorStop(1,holoRGBA('#151c2b',op*.80));
        q.save();q.beginPath();q.roundRect(pad,pad,sz,sz,r);q.fillStyle=grad;q.fill();q.clip();
        const shine=q.createLinearGradient(0,pad,0,sz*.77);shine.addColorStop(0,holoRGBA('#ffffff',gloss*.65));shine.addColorStop(.35,holoRGBA('#ffffff',gloss*.14));shine.addColorStop(1,'rgba(255,255,255,0)');q.fillStyle=shine;q.fillRect(pad,pad,sz,sz);q.restore();
        if(edge>0){q.beginPath();q.roundRect(pad+2,pad+2,sz-4,sz-4,r);q.strokeStyle=holoRGBA('#fff4dc',edge);q.lineWidth=4;q.stroke();}
      }
      const s=c.width*(glass?N('home.glassArtScale'):.93)/Math.max(i.naturalWidth,i.naturalHeight),w=i.naturalWidth*s,h=i.naturalHeight*s;
      q.drawImage(i,(c.width-w)/2,(c.height-h)/2,w,h);objectClean[cacheKey]={key,canvas:c};return c;
    }
    const key=(material==='remnants'?'remnants':material==='modern'?'modern':'norse')+':'+id;
    if(objectClean[key])return objectClean[key];
    const i=material==='remnants'?remnantAtlas:objectArt[key];if(!i?.naturalWidth)return null;
    const c=material==='remnants'?makeCanvas(384,384):makeCanvas(i.naturalWidth,i.naturalHeight),q=c.getContext('2d',{willReadFrequently:true});
    if(material==='remnants'){
      const [x0,y0,x1,y1]=remnantCrops[id],sx=i.naturalWidth/1536,sy=i.naturalHeight/1024;
      const sw=(x1-x0)*sx,sh=(y1-y0)*sy,z=c.width*.91/Math.max(sw,sh);
      q.drawImage(i,x0*sx,y0*sy,sw,sh,(c.width-sw*z)/2,(c.height-sh*z)/2,sw*z,sh*z);
    }else q.drawImage(i,0,0);
    // Suppress partially transparent neutral studio-backdrop haze around each cutout.
    const d=q.getImageData(0,0,c.width,c.height);
    for(let j=3;j<d.data.length;j+=4){
      const a=d.data[j];d.data[j]=Math.round(clamp((a-145)/100,0,1)*255);
    }
    q.putImageData(d,0,0);return objectClean[key]=c;
  }
  // Built-in commerce cutouts use the same surface for the icon and its
  // projected shadow. Keep only the latest processed artwork per icon.
  const iconSurfaces = new Map();
  const iconSymbolImages = new Map();
  let iconGallery, componentSymbolsRequested = false;
  function iconSymbolRenderer() {
    if (!window.StudioSymbols && K.componentInstance && !componentSymbolsRequested) {
      componentSymbolsRequested = true;
      const script=document.createElement('script');
      script.src='studio-symbols.js?v=symbols-1203b';
      document.head.append(script);
    }
    return window.StudioSymbols;
  }
  function iconArtURL(source) {
    if (!source) return '';
    try {
      const url=new URL(source,location.href);
      return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }
  function chooseIconSymbol(id) {
    const media = window.SharedStudioMedia, cfg = window.StudioTransferConfig;
    if (!media?.create || !cfg) { K.status?.('The artwork gallery is loading. Try again in a moment.'); return; }
    iconGallery ||= media.create({url:cfg.url, headers:extra=>({
      apikey:cfg.key, Authorization:'Bearer '+(window.StudioJobs?.current?.()?.access_token || cfg.key), ...extra
    })});
    iconGallery.open({accept:'image/*', onSelect:asset=>{
      if (K.cur !== sc || K.componentInstance || !asset?.url || asset.kind !== 'image') return;
      const url = media.safeURL(asset.url);
      if (!url) return;
      K.setVal('object.'+id+'.symbolImage',url);
      K.setVal('object.'+id+'.symbolMode','image');
      K.commit();
    }});
  }
  function symbolImageForIcon(id, src) {
    if (!src) return null;
    const url = iconArtURL(src);
    if (!url) return null;
    let entry = iconSymbolImages.get(id);
    if (entry?.url !== url) {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.src = url;
      entry = {url,image};
      iconSymbolImages.set(id,entry);
    }
    return entry.image.complete && entry.image.naturalWidth ? entry.image : null;
  }
  function cleanObject(id) {
    const original = categoryArtwork(id);
    if (!original) return null;
    const key = 'object.'+id+'.';
    const brightness=N(key+'surfaceBrightness')??1, contrast=N(key+'surfaceContrast')??1;
    const saturation=N(key+'surfaceSaturation')??1, opacity=N(key+'surfaceOpacity')??1;
    const tintAmount=N(key+'surfaceTintAmount')??0, tint=N(key+'surfaceTint');
    const mode=N(key+'symbolMode')||'off';
    if (brightness===1 && contrast===1 && saturation===1 && opacity===1 && !tintAmount && mode==='off') return original;

    const symbols=mode==='off'?null:iconSymbolRenderer();
    const source=N(key+'symbolImage')||'', image=mode==='image'?symbolImageForIcon(id,source):null;
    const mark = mode==='off' ? null : {
      id:'attached',kind:mode,src:source,text:N(key+'symbolText'),look:N(key+'symbolLook'),
      relief:N(key+'symbolDepth'),color:N(key+'symbolColor'),opacity:N(key+'symbolOpacity'),
      x:N(key+'symbolX'),y:N(key+'symbolY'),width:N(key+'symbolSize'),height:N(key+'symbolSize'),
      rotation:N(key+'symbolAngle')
    };
    const settings=JSON.stringify([brightness,contrast,saturation,opacity,tintAmount,tint,mark,!!image,!!symbols]);
    const previous=iconSurfaces.get(id);
    if (previous?.original===original && previous.settings===settings) return previous.canvas;
    const canvas=previous?.canvas || makeCanvas(original.width,original.height);
    if(canvas.width!==original.width)canvas.width=original.width;
    if(canvas.height!==original.height)canvas.height=original.height;
    const q=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    q.save();
    q.clearRect(0,0,w,h);
    q.globalAlpha=opacity;
    q.filter='brightness('+brightness+') contrast('+contrast+') saturate('+saturation+')';
    q.drawImage(original,0,0);
    q.filter='none';q.globalAlpha=1;
    // Pigment and carving stay inside the cutout, including hollow spaces.
    q.globalCompositeOperation='source-atop';
    if(tintAmount>0){q.globalAlpha=tintAmount;q.fillStyle=tint;q.fillRect(0,0,w,h);q.globalAlpha=1;}
    if(mark && symbols)symbols.draw(q,[mark],w,h,()=>image);
    q.restore();
    iconSurfaces.set(id,{original,settings,canvas});
    return canvas;
  }
  const dock=[['home','Asgard'],['swap','Birka'],['track','Track'],['messages','Raven']];
  const num=(d,g,s,t,key,label,value,min,max,step=.01,unit='')=>d(g,s,t,key,label,'num',value,{min,max,step,unit});
  const N=(k)=>sc.P[k];
  const categoryMaterial=()=>categoryPreview||N('home.objectMaterial');
  function seeded(seed){let a=seed>>>0;return ()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296;};}
  const rng=seeded(42);
  const fragments=Array.from({length:1200},(_,i)=>({x:(rng()*2-1)*1.33,z:rng()*2-.82,s:2+rng()*9,rot:rng()*tau,phase:rng()*tau,art:i%6,rate:.5+rng(),r:.13+Math.sqrt(rng())*.92,branch:i%5,scatter:(rng()-.5)*.55}));
  const large=Array.from({length:12},(_,i)=>({x:(rng()*2-1)*1.7,z:rng()*1.72-.65,s:35+rng()*55,rot:rng()*tau,phase:rng()*tau,art:(i+2)%6,rate:.55+rng()*.55}));
  const stars=Array.from({length:185},()=>[rng(),rng(),.12+rng()*.65,.14+rng()*.85]);
  function project(x,z){
    const W=K.W,H=K.H;
    const depth=clamp(z,-1.2,1.4),s=Math.max(.35,1+depth*N('camera.depth'));
    return {x:W*N('light.x')+x*W*.47*s,
      y:H*N('light.y')+z*H*.51*N('camera.tilt'),s};
  }
  function inverse(p){
    const z=clamp((p.y-K.H*N('light.y'))/(K.H*.51*N('camera.tilt')),-.95,1.25);
    return {z,x:clamp((p.x-K.W*N('light.x'))/(K.W*.47*Math.max(.35,1+z*N('camera.depth'))),-1.15,1.15)};
  }
  function cover(ctx,i,x,y,w,h){
    if(!i||!i.naturalWidth)return;
    const scale=Math.max(w/i.naturalWidth,h/i.naturalHeight);
    ctx.drawImage(i,x+(w-i.naturalWidth*scale)/2,y+(h-i.naturalHeight*scale)/2,i.naturalWidth*scale,i.naturalHeight*scale);
  }
  function fillRadial(ctx,x,y,r,stops){
    const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));for(const [t,v] of stops)g.addColorStop(t,v);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function drawSky(ctx,W,H,spaceOnly=false,now=0){
    ctx.fillStyle='#03050a';ctx.fillRect(0,0,W,H);
    const i=ART[N('sky.photo')];
    // A chosen page background replaces only the distant sky. The authored
    // light, dust, objects, carvings and controls retain their existing values.
    const chosen=typeof K.drawElementBackground==='function'&&!!K.hasElementBackground?.(ID);
    ctx.save();
    if(chosen)K.drawElementBackground(ctx,ID,now);
    else{ctx.globalAlpha=N('sky.strength');cover(ctx,i,0,0,W,H);}
    ctx.restore();
    const v=ctx.createLinearGradient(0,0,0,H);
    v.addColorStop(0,'rgba(1,3,7,.37)');v.addColorStop(.5,'rgba(2,4,7,.58)');v.addColorStop(1,'rgba(1,3,8,.27)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(brightHome()&&!spaceOnly){
      // Warm light travels over the whole photo field, rather than stopping at the central disk.
      const C=M.lighting,day=C?.enabled?clamp(C.day*N('cycle.sunPower'),0,1):1,strength=N('home.illumination')*day;
      const base=ctx.createLinearGradient(0,0,W*.65,H);
      base.addColorStop(0,'rgba(247,222,183,'+strength*.88+')');
      base.addColorStop(.38,'rgba(230,203,165,'+strength*.88+')');
      base.addColorStop(.73,'rgba(205,177,140,'+strength*.82+')');
      base.addColorStop(1,'rgba(190,164,132,'+strength*.78+')');
      ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=base;ctx.fillRect(0,0,W,H);if(C?.enabled&&C.day<1){const a=(1-C.day)*N('cycle.nightAmbient'),night=ctx.createLinearGradient(0,0,W,H);night.addColorStop(0,holoRGBA(N('cycle.nightColor'),a));night.addColorStop(1,holoRGBA(N('cycle.nightColor'),a*.2));ctx.fillStyle=night;ctx.fillRect(0,0,W,H);}ctx.restore();
    }
    if(!chosen&&!i){for(const [x,y,s,a] of stars){ctx.fillStyle='rgba(195,209,224,'+(a*.6)+')';ctx.fillRect(x*W,y*H,s,s);}}
  }
  function drawSpaceFade(ctx,W,H,now=0){
    if(!brightHome()||!N('home.fadeOn'))return;
    const start=N('home.fadeStart'),end=Math.max(start+.025,N('home.fadeEnd')),rough=N('home.fadeRough'),opacity=N('home.fadeDark');
    const key=[start,end,rough,opacity,!!dustPhoto.naturalWidth].join('|');
    if(M.fadeKey!==key){
      M.fadeKey=key;const q=fadeMask.getContext('2d',{willReadFrequently:true}),w=fadeMask.width,h=fadeMask.height;
      q.clearRect(0,0,w,h);if(dustPhoto.naturalWidth)q.drawImage(dustPhoto,0,0,w,h);
      const d=q.getImageData(0,0,w,h);
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=(y*w+x)*4,v=(d.data[i]+d.data[i+1]+d.data[i+2])/765;
        const edge=(v-.48)*rough*.30;
        let f=clamp((y/h-start-edge)/(end-start),0,1);f=f*f*(3-2*f);
        d.data[i]=255;d.data[i+1]=255;d.data[i+2]=255;d.data[i+3]=Math.round(255*f*opacity);
      }
      q.putImageData(d,0,0);
    }
    if(fadeBuffer.width!==W||fadeBuffer.height!==H){fadeBuffer.width=W;fadeBuffer.height=H;}
    const q=fadeBuffer.getContext('2d');q.clearRect(0,0,W,H);drawSky(q,W,H,true,now);
    q.globalCompositeOperation='destination-in';q.drawImage(fadeMask,0,0,W,H);q.globalCompositeOperation='source-over';
    ctx.drawImage(fadeBuffer,0,0,W,H);
  }
  // Local wall-clock phases. Studio can freeze the time or accelerate it for visual review.
  function clockHours(){
    if(M.previewControl)return wrap(M.previewControl.hour);
    const now=new Date(),real=now.getHours()+now.getMinutes()/60+now.getSeconds()/3600+now.getMilliseconds()/3600000;
    const mode=N('clock.mode');
    if(mode==='live')return real;
    if(mode==='fixed')return N('clock.hour');
    return ((M.previewClock??N('clock.hour'))%24+24)%24;
  }
  // The inner minute remnant has its own preview clock. Outer ring acceleration
  // must never change its real-time orbital period.
  function innerClockHours(){
    return M.previewControl?clockHours():N('clock.mode')==='preview'?((M.innerPreviewClock??N('clock.hour'))%24+24)%24:clockHours();
  }
  function clockPhaseHours(){
    const now=new Date(),localDay=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/3600000;
    return localDay+(M.previewControl?M.previewControl.hour:N('clock.mode')==='preview'?(M.previewClock??N('clock.hour')):clockHours());
  }
  function starPosition(W,H){
    const p={x:W*N('light.x'),y:H*(brightHome()?N('home.starY'):N('light.y'))};
    if(brightHome()&&isStar()&&N('clock.solarPath')){
      const pos=virtualSun(W,H,clockHours());Object.assign(p,pos);
      p.day=intersectsSky(W,H,p,sunMargin(W)-4);
      const daylight=timeWindow(clockHours(),N('clock.sunrise'),N('clock.sunset'),N('cycle.twilight')).weight;
      Object.assign(p,starShadowState(W,H,p,daylight,daylight*N('cycle.sunPower')));
    }
    return p;
  }
  // A cinematic local-time sky. Night and twilight use the actual light-source
  // positions, colors and powers. The previous static daytime scene is still
  // available by turning the cycle off.
  const moonSurfaces=[
    ['silver','Silver cratered'],['basalt','Blue-gray basalt'],['ice','Fractured ice'],['iron','Rust iron'],['volcanic','Volcanic basalt'],['sandstone','Dusty sandstone'],['teal','Teal mineral'],['carbon','Charcoal carbon'],['ochre','Golden ochre'],['crystal','Lavender crystal'],
    ['io','Io · Jupiter inspired'],['europa','Europa · Jupiter inspired'],['ganymede','Ganymede · Jupiter inspired'],['callisto','Callisto · Jupiter inspired'],['titan','Titan · Saturn inspired'],['enceladus','Enceladus · Saturn inspired'],['mimas','Mimas · Saturn inspired'],['tethys','Tethys · Saturn inspired'],['dione','Dione · Saturn inspired'],['rhea','Rhea · Saturn inspired'],['iapetus','Iapetus · Saturn inspired'],['hyperion','Hyperion · Saturn inspired']
  ];
  const moonTextures={},moonMaps={},moonRenders=[makeCanvas(160,160),makeCanvas(160,160)],moonDirectRenders=[makeCanvas(160,160),makeCanvas(160,160)],moonKeys=['',''],litIcon=makeCanvas(160,160);
  const wrap=(v,span=24)=>((v%span)+span)%span;
  function cycleSmooth(a,b,x){const t=clamp((x-a)/Math.max(.00001,b-a),0,1);return t*t*(3-2*t);}
  function rgbOf(hex){const v=String(hex).replace('#','');return [0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255);}
  function mixColor(a,b,t){const x=rgbOf(a),y=rgbOf(b);return '#'+x.map((v,i)=>Math.round(clamp(v+(y[i]-v)*t,0,1)*255).toString(16).padStart(2,'0')).join('');}
  function timeWindow(hour,rise,set,fade){
    const span=Math.max(.1,set-rise>=24?24:wrap(set-rise)),u=wrap(hour-rise),t=clamp(u/span,0,1);
    if(fade<=0)return {t,weight:u<=span?1:0};
    // Signed distance to the nearest edge on a circular clock; wrap smoothly at midnight.
    const edge=u<=span?Math.min(u,span-u):-Math.min(u-span,24-u);
    return {t:u<=span?t:(u-span<24-u?1:0),weight:cycleSmooth(-fade/2,fade/2,edge)};
  }
  // A complete 24-hour route. The upper arc preserves authored center, height
  // and width; its endpoints extend beyond the screen. The other half returns
  // continuously outside the frame, never teleporting or fading a visible disc.
  function skyArc(W,H,t,cx,cy,width,height,dir,margin,edgeEase=3){
    const start=dir>0?-margin:W+margin,end=dir>0?W+margin:-margin;
    const a=cx*W-dir*width*W/2,b=cx*W+dir*width*W/2;
    const left=Math.pow(Math.max(0,1-2*t),edgeEase),right=Math.pow(Math.max(0,2*t-1),edgeEase);
    return {x:a+(b-a)*t+(start-a)*left+(end-b)*right,y:H*(cy+height*(1-Math.sin(Math.PI*t)))};
  }
  function closedSkyPath(W,H,hour,rise,set,cx,cy,width,height,dir,margin,edgeEase=3){
    const span=clamp(wrap(set-rise),.1,23.9),u=wrap(hour-rise);
    if(u<=span)return skyArc(W,H,u/span,cx,cy,width,height,dir,margin,edgeEase);
    const f=(u-span)/(24-span),start=dir>0?-margin:W+margin,end=dir>0?W+margin:-margin,edgeY=H*(cy+height),below=H+margin;
    // The lower return is entirely offscreen: move down beyond one edge,
    // traverse below the page, then rise beyond the opposite edge.
    if(f<.25)return {x:end,y:edgeY+(below-edgeY)*cycleSmooth(0,.25,f)};
    if(f<.75)return {x:end+(start-end)*cycleSmooth(.25,.75,f),y:below};
    return {x:start,y:below+(edgeY-below)*cycleSmooth(.75,1,f)};
  }
  function intersectsSky(W,H,p,r){return p.x+r>0&&p.x-r<W&&p.y+r>0&&p.y-r<H;}
  function sunMargin(W){return W*N('home.starSize')*.59+4;}
  function sunArc(W,H,t){return skyArc(W,H,t,N('light.x'),N('home.starY'),N('clock.solarWidth'),N('clock.solarHeight'),1,sunMargin(W));}
  // The star has an independent offscreen return. Moon sky paths are not changed.
  // In live mode, the default 18:00-to-06:00 return is twelve real hours.
  function solarNightReturn(W,H,f,margin,edgeY,lateral,low){
    f=clamp(f,0,1);
    const east=W+margin,west=-margin,reach=W*lateral,below=H+margin+H*low;
    const outward=t=>1-Math.pow(1-clamp(t,0,1),3);
    const descent=t=>Math.pow(cycleSmooth(0,1,t),2);
    if(f<.25){const t=f*4;return {x:east+reach*outward(t),y:edgeY+(below-edgeY)*descent(t)};}
    if(f<.75){const t=(f-.25)*2;return {x:east+reach+(west-reach-east-reach)*cycleSmooth(0,1,t),y:below};}
    const t=(1-f)*4;return {x:west-reach*outward(t),y:edgeY+(below-edgeY)*descent(t)};
  }
  function virtualSun(W,H,hour){
    const rise=N('clock.sunrise'),set=Math.max(rise+.25,N('clock.sunset')),span=clamp(wrap(set-rise),.1,23.9),u=wrap(hour-rise),margin=sunMargin(W);
    const p=u<=span?sunArc(W,H,u/span):solarNightReturn(W,H,(u-span)/(24-span),margin,H*(N('home.starY')+N('clock.solarHeight')),N('clock.returnLateral'),N('clock.returnLow'));
    const a=u<=span?Math.PI*u/span:Math.PI+Math.PI*(u-span)/(24-span);
    return {...p,z:W*N('cycle.solarDepth')*Math.sin(a)};
  }
  function starDistanceFalloff(W,H,sun){const d=Math.hypot(sun.x-W/2,sun.y-H/2,sun.z||0)/Math.max(1,W);return 1/(1+N('cycle.shadowFalloff')*d*d);}
  const defaultOffscreenShadowStrength = .34;
  function starShadowState(W,H,projected,day,sunPower){
    const night = 1 - day;
    const offscreen = N('cycle.offscreenShadows');
    const residual = night * offscreen * starDistanceFalloff(W,H,projected);
    const power = sunPower + residual;
    const normalStrength = Math.sqrt(clamp(power,0,1));
    // The far-return setting is a fraction of the daytime silhouette. Turning
    // the shared offscreen source down also fades its floor smoothly to zero.
    const sourceScale = Math.min(1, offscreen / defaultOffscreenShadowStrength);
    const floor = night * sourceScale * N('cycle.iconShadowFloor');
    const iconStrength = normalStrength + (1 - normalStrength) * floor;
    return {...projected, id:'sun', power, shadow:1, iconStrength, night,
      shadowSoftnessScale:1 + night * (N('cycle.offscreenShadowSoftness') - 1),
      shadowLengthScale:1 + night * (N('cycle.offscreenShadowLength') - 1)};
  }
  function updateStarLitMoon(m,W,H,sun,absolute){
    const k=m.k;
    const epoch=Date.UTC(2026,11,4)/3600000,orbitalPhase=tau*((absolute-epoch)/Math.max(.1,N(k+'phasePeriod')*24)+N(k+'phaseOffset')/360);
    m.solarDepth=(m.depth||0)+W*N(k+'phaseDepth')*Math.cos(orbitalPhase);
    if(N(k+'phaseMode')!=='star'){m.phase=N(k+'phase');m.angle=N(k+'phaseAngle')*Math.PI/180;m.reflection=N(k+'phaseLightPower');return;}
    const dx=sun.x-m.x,dy=sun.y-m.y,dz=(sun.z||0)-m.solarDepth,distance=Math.max(.001,Math.hypot(dx,dy,dz));
    m.angle=Math.atan2(dy,dx);m.phase=clamp((1+dz/distance)/2,0,1);
    m.reflection=N(k+'phaseLightPower')*(.68+.32/(1+Math.pow(distance/(W*2),2)));
  }
  // Each surface point sees two apparent discs: the finite star and the other
  // moon. Their angular overlap removes direct starlight, not ambient or
  // self-emitting fissures. No screen-overlap or scheduled eclipse shortcut.
  function eclipseDiscOverlap(a,b,d){
    if(d>=a+b)return 0;
    if(d<=Math.abs(a-b))return Math.min(1,b*b/(a*a));
    const x=clamp((d*d+a*a-b*b)/(2*d*a),-1,1),y=clamp((d*d+b*b-a*a)/(2*d*b),-1,1);
    return clamp((a*a*Math.acos(x)+b*b*Math.acos(y)-.5*Math.sqrt(Math.max(0,(-d+a+b)*(d+a-b)*(d-a+b)*(d+a+b))))/(Math.PI*a*a),0,1);
  }
  function eclipseAt(e,x,y,z){
    if(!e)return 0;
    const sx=e.sx-x,sy=e.sy-y,sz=e.sz-z,cx=e.cx-x,cy=e.cy-y,cz=e.cz-z;
    const sd=Math.hypot(sx,sy,sz),cd=Math.hypot(cx,cy,cz),dot=sx*cx+sy*cy+sz*cz;
    if(cd>=sd||dot<=0||sd<.0001)return 0;
    if(cd<=e.cr)return 1;
    const a=Math.asin(clamp(e.sr/sd,0,1)),b=Math.asin(clamp(e.cr/cd,0,1)),d=Math.acos(clamp(dot/(sd*cd),-1,1));
    return eclipseDiscOverlap(Math.max(.00001,a),b,d);
  }
  function moonEclipseGeometry(receiver,caster,sun,starRadius){
    const r=Math.max(.001,receiver.size*.5),z=receiver.solarDepth||0;
    const e={sx:(sun.x-receiver.x)/r,sy:(sun.y-receiver.y)/r,sz:((sun.z||0)-z)/r,sr:starRadius/r,cx:(caster.x-receiver.x)/r,cy:(caster.y-receiver.y)/r,cz:((caster.solarDepth||0)-z)/r,cr:caster.size*.5/r};
    const sd=Math.hypot(e.sx,e.sy,e.sz),cd=Math.hypot(e.cx,e.cy,e.cz);
    if(sd<.001||cd>sd+2)return null;
    const along=(e.cx*e.sx+e.cy*e.sy+e.cz*e.sz)/sd,perp=Math.sqrt(Math.max(0,cd*cd-along*along));
    // Conservative bound: if the caster cannot cross any ray from the
    // receiving sphere to any part of the stellar disc, skip the pixel work.
    if(along < -1 || along > sd+1 || perp>e.cr+2+e.sr*(Math.max(0,along+1.0)/Math.max(.001,sd-1)))return null;
    return e;
  }
  function applyMutualMoonShadows(W,moons,sun){
    if(!N('binary.mutualShadows'))return;
    for(const [receiver,caster] of [[moons[0],moons[1]],[moons[1],moons[0]]]){
      if(!N(receiver.k+'on')||!N(caster.k+'on'))continue;
      const e=moonEclipseGeometry(receiver,caster,sun,W*N('home.starSize')*.5);
      if(!e)continue;
      receiver.eclipse=e;
      // Reflected glow and page illumination also dim with the intercepted
      // direct light; intrinsic crack light is intentionally unchanged.
      let total=0,blocked=0;
      const profile=moonLightProfile(receiver);
      for(let y=-.8;y<=.81;y+=.4)for(let x=-.8;x<=.81;x+=.4){
        if(x*x+y*y>=1)continue;
        const z=Math.sqrt(1-x*x-y*y),w=Math.max(0,x*profile.sx+y*profile.sy+z*profile.sz);
        total+=w;blocked+=w*eclipseAt(e,x,y,z);
      }
      receiver.eclipseCoverage=total>0?clamp(blocked/total,0,1):0;
      receiver.power*=1-.9*receiver.eclipseCoverage;
    }
  }
  function moonMargin(W,k){return W*(N(k+'size')*Math.max(.5,N(k+'glowReach'))+N(k+'orbitRadius'))+4;}
  function moonArc(W,H,k,t){return skyArc(W,H,t,N(k+'x'),N(k+'y'),N(k+'pathWidth'),N(k+'pathHeight'),N(k+'direction')==='reverse'?-1:1,moonMargin(W,k));}
  function moonSkyPosition(W,H,k,hour){return closedSkyPath(W,H,hour,N(k+'rise'),N(k+'set'),N(k+'x'),N(k+'y'),N(k+'pathWidth'),N(k+'pathHeight'),N(k+'direction')==='reverse'?-1:1,moonMargin(W,k));}
  function moonLightingWeight(k,hour,day,shared){
    const w=timeWindow(hour,N(shared+'rise'),N(shared+'set'),N('cycle.twilight')).weight;
    return N(k+'on')?w*(1-day+day*N(k+'dayVisible')):0;
  }
  function setMoonLight(m,weight){
    m.power=weight*N(m.k+'lightPower')*(.10+.90*m.phase);
    m.emission=weight*m.crackLightPower*N(m.k+'crackLight')*.025;
  }
  function setMoonVisibility(W,H,m){m.visibility=N(m.k+'on')&&intersectsSky(W,H,m,m.size*Math.max(.5,N(m.k+'glowReach')))?1:0;}
  // Real-time, independently editable motions. The fast-day preview is a
  // temporary transport, never a write to the shared design document.
  const orbitPresets={
    independent:{label:'Independent sky paths'},
    balanced:{label:'Balanced circular binary',distance:.31,balance:.50,eccentricity:0,inclination:0,axis:0,period:10},
    companion:{label:'Large primary + orbiting companion',distance:.31,balance:.16,eccentricity:.05,inclination:26,axis:-12,period:9},
    tilted:{label:'Tilted elliptical binary',distance:.36,balance:.36,eccentricity:.15,inclination:56,axis:-29,period:13},
    eclipses:{label:'Edge-on passing / eclipses',distance:.39,balance:.34,eccentricity:0,inclination:83,axis:-8,period:11},
    eccentric:{label:'Eccentric close approach',distance:.39,balance:.38,eccentricity:.48,inclination:30,axis:18,period:15},
    wide:{label:'Wide graceful binary',distance:.50,balance:.42,eccentricity:.10,inclination:20,axis:24,period:18},
    polar:{label:'Vertical / polar binary',distance:.29,balance:.40,eccentricity:.12,inclination:24,axis:90,period:12}
  };
  function applyOrbitPreset(name,write){
    const p=orbitPresets[name];if(!p||name==='independent')return false;
    for(const k of ['distance','balance','eccentricity','inclination','axis','period'])write('binary.'+k,p[k]);
    return true;
  }
  function orbitOffset(W,angle){
    const e=clamp(N('binary.eccentricity'),0,.75),mean=wrap(angle,tau),a=N('binary.axis')*Math.PI/180,inc=N('binary.inclination')*Math.PI/180,d=W*N('binary.distance');
    let E=mean;for(let i=0;i<6;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
    const x=d*(Math.cos(E)-e),y=d*Math.sqrt(1-e*e)*Math.sin(E),py=y*Math.cos(inc);
    return {x:x*Math.cos(a)-py*Math.sin(a),y:x*Math.sin(a)+py*Math.cos(a),z:y*Math.sin(inc)};
  }
  // Earlier orbit tests let owners edit and save the binary geometry without
  // choosing a named preset. Treat that saved custom geometry as an active
  // orbit, not as independent paths. An explicit Independent choice still
  // overrides it and is now persisted (the authored default is Automatic).
  const binaryGeometryDefaults={distance:.31,balance:.5,eccentricity:0,inclination:0,axis:0,phase:0,period:10,periodHours:4,centerX:0,centerY:0,direction:'forward',clock:'real',skyTravel:true,pathSource:'midpoint',syncVisibility:true};
  function hasCustomBinaryGeometry(){return Object.entries(binaryGeometryDefaults).some(([k,v])=>N('binary.'+k)!==v);}
  function configuredPair(){const preset=N('binary.preset');return preset==='auto'?hasCustomBinaryGeometry():preset!=='independent';}
  const pairActive=()=>configuredPair()||!!M.previewControl?.example;
  function pairMoons(W,H,m1,m2,absolute,hour,day,sun){
    if(!pairActive())return null;
    const balance=clamp(N('binary.balance'),0,1),mode=N('binary.pathSource'),k=mode==='moon2'?'moon2.':'moon1.';
    // A pair has one coherent sky journey. Opposite directions previously
    // cancelled each other, freezing the shared barycenter near the middle.
    const avg=name=>mode==='midpoint'?(N('moon1.'+name)+N('moon2.'+name))/2:N(k+name);
    const margin=Math.max(moonMargin(W,'moon1.'),moonMargin(W,'moon2.'))+W*(N('binary.distance')*(1+N('binary.eccentricity'))+Math.abs(N('binary.centerX'))+Math.abs(N('binary.centerY')))+8;
    const p=closedSkyPath(W,H,hour,N(k+'rise'),N(k+'set'),avg('x'),avg('y'),avg('pathWidth'),avg('pathHeight'),N(k+'direction')==='reverse'?-1:1,margin,12);
    let cx=p.x,cy=p.y;
    if(!N('binary.skyTravel')){cx=W*.5;cy=H*.145;}
    cx+=W*N('binary.centerX');cy+=H*N('binary.centerY');
    const sign=N('binary.direction')==='reverse'?-1:1;
    const phase=N('binary.phase')*Math.PI/180+(N('binary.clock')==='day'&&M.previewControl?.mode!=='orbit'?tau*absolute/Math.max(.05,N('binary.periodHours'))*sign:(M.binaryAngle||0));
    const off=orbitOffset(W,phase);
    m1.x=cx-off.x*balance;m1.y=cy-off.y*balance;m1.depth=-off.z*balance;
    m2.x=cx+off.x*(1-balance);m2.y=cy+off.y*(1-balance);m2.depth=off.z*(1-balance);
    for(const m of [m1,m2]){
      const mk=m.k;setMoonVisibility(W,H,m);
      updateStarLitMoon(m,W,H,sun,absolute);
      setMoonLight(m,moonLightingWeight(mk,hour,day,N('binary.syncVisibility')?k:mk));
    }
    return {x:cx,y:cy,balance,phase};
  }
  function advanceCelestialMotion(dt){
    if(noMotion&&!M.previewControl)return;
    if(!M.moonSpin)M.moonSpin=[0,0];
    for(let i=1;i<=2;i++){const k='moon'+i+'.';if(N(k+'spinMode')==='real')M.moonSpin[i-1]=wrap(M.moonSpin[i-1]+dt*N(k+'spinRate')*Math.PI/180*(N(k+'spinDirection')==='reverse'?-1:1),tau);}
    if((N('binary.clock')==='real'||M.previewControl?.mode==='orbit')&&pairActive())M.binaryAngle=wrap((M.binaryAngle||0)+dt*tau/Math.max(.25,N('binary.period'))*(N('binary.direction')==='reverse'?-1:1),tau);
  }
  function previewDayStart(){
    M.crackPreview=null;M.inspectMoonSurfaces=false;M.previewControl={mode:'day',example:false,hour:wrap(N('clock.sunrise')-Math.max(.5,N('cycle.twilight'))),speed:N('clock.speed')>0?N('clock.speed'):3600,paused:false};
    M.motionFrame=null;updateSkyReadout(true);K.status?.('Accelerated day started. Use the Time acceleration slider to change speed; Return to saved time stops testing.');
  }
  function previewEverythingStart(){
    previewDayStart();M.previewControl.sceneRate=Math.max(1,N('preview.sceneRate'));M.motionFrame=null;updateSkyReadout(true);syncVideos();
    K.status?.('Full-scene preview: accelerated day and every enabled moving object. Your saved speeds remain unchanged.');
  }
  function previewOffscreenShadows(hour){
    previewDayStart();
    M.previewControl.hour = wrap(hour);
    M.previewControl.paused = true;
    updateSkyReadout(true);
    K.status?.('Star held at the selected time. Resume the day to watch the shadows travel.');
  }
  function openLinkedShadowPreview(){
    if(M.linkedShadowChecked)return;
    M.linkedShadowChecked=true;
    const params=new URLSearchParams(window.location?.search||'');
    if(params.get('nav')!=='sleipnir/home/icon-shadows'||params.get('shadowPreview')!=='midnight')return;
    const sunset=N('clock.sunset'),sunrise=N('clock.sunrise');
    previewOffscreenShadows(sunset+wrap(sunrise-sunset)/2);
  }
  function openCrackControls(i){M.inspectMoonSurfaces=false;K.openSectionOf(sc,'Light source','Moon '+i+' · Crack glow');updateSkyReadout(true);}
  function previewCracks(i){
    if(M.crackPreview===i){M.crackPreview=null;K.status?.('Maximum crack preview off. Your saved brightness is restored.');return;}
    M.inspectMoonSurfaces=false;previewOrbitsStart();M.crackPreview=i;
    K.status?.('Moon '+i+' maximum crack brightness preview: actual fissures only. Press again to restore your saved brightness.');
  }
  function previewOrbitsStart(){
    const rise=N('moon1.rise'),set=N('moon1.set'),span=Math.max(.1,wrap(set-rise));M.previewControl={mode:'orbit',hour:wrap(rise+span*.5),paused:true,example:!configuredPair()};M.motionFrame=null;updateSkyReadout(true);
    K.status?.(M.previewControl.example?'Showing a temporary balanced binary example. Pick a preset to retain it; distance, orbit speed and axis controls work live.':'Moon orbit test: sky held at night. Real-time orbit and axial spin keep moving.');
  }
  function previewPause(){
    if(!M.previewControl)M.previewControl={mode:'day',hour:clockHours(),speed:N('clock.speed')>0?N('clock.speed'):3600,paused:true};
    else if(M.previewControl.mode==='orbit'){M.previewControl.mode='day';M.previewControl.speed=N('clock.speed')>0?N('clock.speed'):3600;M.previewControl.paused=false;}
    else M.previewControl.paused=!M.previewControl.paused;
    updateSkyReadout(true);
  }
  function previewReturn(){M.crackPreview=null;M.previewControl=null;M.motionFrame=null;updateSkyReadout(true);syncVideos();K.status?.('Returned to your saved clock mode. Test playback did not change the saved design.');}
  function useRealTime(){
    M.crackPreview=null;M.inspectMoonSurfaces=false;M.previewControl=null;M.motionFrame=null;
    if(N('clock.mode')!=='live'){K.setVal('clock.mode','live');K.commit?.();}
    updateSkyReadout(true);syncVideos();K.status?.('Real time is active (1×). Preview ended. Star travel is a separate setting; all other saved settings are unchanged.');
  }
  function updateSkyReadout(force=false){
    const el=document.getElementById?.('celestial-clock-readout');if(!el)return;
    const p=M.previewControl,mode=N('clock.mode'),live=!p&&mode==='live',now=new Date();
    const fmt=h=>{const m=Math.floor(wrap(h)*60+1e-7)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
    const actual=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),sky=live?actual:fmt(clockHours());
    const text=live?'LIVE 1× · '+actual:p?(p.mode==='orbit'?'ORBIT TEST':p.paused?'PREVIEW PAUSED':'PREVIEW '+(p.speed??N('clock.speed'))+'×')+' · '+sky+' | Local '+actual:mode==='fixed'?'FIXED · '+sky+' | Local '+actual:'ACCELERATED '+N('clock.speed')+'× · '+sky+' | Local '+actual;
    const shown=text+(!N('clock.solarPath')&&!p?' · Star parked':'')+(M.crackPreview?' · Moon '+M.crackPreview+' max crack glow':'')+(p?.sceneRate?' · Scene '+p.sceneRate+'×':'')+(moonSurfaceInspection()?' · Surface inspection':'');
    // The home clock is reachable from every home editor, including the
    // gas, moon and object pages. It is never a hidden pin in the toolbar.
    const slot=document.getElementById('homePreviewBtns');
    if(slot&&K.cur===sc){slot.hidden=false;if(el.parentNode!==slot)slot.appendChild(el);}
    let b=document.getElementById('celestial-clock-live');
    if(!b&&el.parentNode){b=document.createElement('button');b.id='celestial-clock-live';b.type='button';b.textContent='Real time (1×)';b.title='End every temporary time preview and use your actual device clock';b.onclick=useRealTime;el.parentNode.insertBefore(b,el);}
    if(b){if(b.parentNode!==el.parentNode)el.parentNode.insertBefore(b,el);b.classList.toggle('on',live);b.setAttribute('aria-pressed',String(live));}
    el.style.color=live?'#8cf0cc':'#ffc97e';el.title='Actual local device time: '+actual+' · Sky time: '+sky+'. The star can be parked independently of the clock.';
    if(force||el.textContent!==shown)el.textContent=shown;
  }

  function moonState(W,H,i,hour,absolute,sun,day){
    const k='moon'+i+'.',p=moonSkyPosition(W,H,k,hour);
    const orbit=tau*(absolute/Math.max(.1,N(k+'orbitPeriod'))+N(k+'orbitPhase')/360)*(N(k+'orbitDirection')==='reverse'?-1:1);
    p.x+=W*N(k+'orbitRadius')*Math.cos(orbit);p.y+=W*N(k+'orbitRadius')*N(k+'orbitIncline')*Math.sin(orbit);
    const epoch=Date.UTC(2026,11,4)/3600000;
    const visibility=N(k+'on')&&intersectsSky(W,H,p,W*N(k+'size')*Math.max(.5,N(k+'glowReach')))?1:0;
    const weight=moonLightingWeight(k,hour,day,k);
    const spin=N(k+'rotation')*Math.PI/180+(noMotion&&!M.previewControl?0:N(k+'spinMode')==='real'?(M.moonSpin?.[i-1]||0):((absolute-epoch)*N(k+'spinSpeed')*(N(k+'spinDirection')==='reverse'?-1:1)*Math.PI/180)%tau);
    const pulse=1+N(k+'crackPulse')*.5*Math.sin((noMotion?0:((absolute-epoch)*N(k+'crackPulseSpeed')*tau)%tau));
    const crackLightPower=N(k+'crackOn')?N(k+'crackPower')*pulse:0,crackPower=M.crackPreview===i?10:crackLightPower;
    const m={...p,id:'moon'+i,k,i,size:W*N(k+'size'),visibility,spin,pulse,crackPower,crackLightPower,color:N(k+'lightColor'),reach:W*N(k+'reach'),shadow:N(k+'shadows')};
    updateStarLitMoon(m,W,H,sun,absolute);setMoonLight(m,weight);return m;
  }
  function celestialState(W,H,hour=clockHours(),absolute=clockPhaseHours()){
    const enabled=brightHome()&&isStar()&&(N('cycle.on')||!!M.previewControl);
    const rise=N('clock.sunrise'),set=Math.max(rise+.25,N('clock.sunset'));
    const travelling=N('clock.solarPath')||M.previewControl?.mode==='day';
    const daytime=timeWindow(hour,rise,set,N('cycle.twilight')),lunarDay=enabled?daytime.weight:1;
    // A parked star is a persistent light, independent of the real-time lunar clock.
    const day=travelling?lunarDay:1;
    const sun=travelling?virtualSun(W,H,hour):{x:W*N('light.x'),y:H*N('home.starY')};
    const projected={...sun,z:sun.z||0};
    const sunColor=mixColor(N('cycle.sunColor'),N('cycle.twilightColor'),(1-day)*.85);
    const moon1=moonState(W,H,1,hour,absolute,projected,lunarDay),moon2=moonState(W,H,2,hour,absolute,projected,lunarDay);
    const sunLight={...sun,id:'sun',visibility:intersectsSky(W,H,sun,sunMargin(W)-4)?1:0,power:enabled?day*N('cycle.sunPower'):1,color:sunColor,reach:W*N('light.reach'),shadow:1};
    const pair=enabled?pairMoons(W,H,moon1,moon2,absolute,hour,lunarDay,projected):null;
    const moons=enabled?[moon1,moon2]:[];if(enabled)applyMutualMoonShadows(W,moons,projected);
    const lights=[sunLight,...moons].filter(m=>m.power>.001||m.emission>.001);
    const strongest=lights.reduce((a,b)=>(b.power||0)>(a.power||0)?b:a,sunLight);
    const shadowSun={...starShadowState(W,H,projected,day,sunLight.power),color:sunColor,reach:sunLight.reach};
    const objectLights=[{...sunLight,power:shadowSun.power},...moons].filter(m=>m.power>.001||m.emission>.001);
    return {enabled,day,sun:sunLight,shadowSun,objectLights,starResidual:(1-day)*N('cycle.offscreenStarLight')*starDistanceFalloff(W,H,projected),moons,lights,strongest,hour,pair};
  }
  function lightAt(L,x,y){const dx=x-L.x,dy=y-L.y,r=Math.max(1,L.reach);return (L.power||0)*Math.exp(-1.7*(dx*dx+dy*dy)/(r*r));}
  // Direct image textures avoid canvas image readback, which can be blocked by
  // privacy settings in some browsers. This renderer and its canvas fallback
  // both keep the original surface mounted on the spinning sphere.
  const moonGL=[null,null],moonGLFailed=[false,false],moonGLCanvases=[makeCanvas(160,160),makeCanvas(160,160)];
  function moonSource(id){return moonTextures[id]||(moonTextures[id]=img('home/moons/'+id+'.webp'));}
  function lunarIncidence(X,Y,Z,sx,sy,sz,bend,roughness,terrain){
    const xy=Math.hypot(sx,sy);
    // The terminator follows a spherical surface, with a small non-planar
    // penumbra across the quarter phase and relief-driven variation.
    return X*sx+Y*sy+Z*sz+xy*(bend*Z*Z+.055*Z*Z*Z*Z+roughness*(terrain-.5)*Z);
  }
  function moonSurfaceInspection(){
    const section=sc?.ui?.section||'';
    return M.previewControl?.mode!=='day'&&!!M.inspectMoonSurfaces&&K.highlightsVisible?.()!==false;
  }
  function toggleMoonInspection(){
    M.inspectMoonSurfaces=!moonSurfaceInspection();
    if(M.inspectMoonSurfaces&&M.previewControl?.mode==='day'){M.previewControl.mode='orbit';M.previewControl.paused=true;}
    updateSkyReadout(true);
    K.status?.(M.inspectMoonSurfaces?'Surface inspection on: both lunar textures are lit for editing only. Press again or Preview to see the actual star-lit crescent.':'Surface inspection off: your actual lunar phases and moonlight are restored.');
  }
  function setupMoonGL(i){
    if(moonGL[i]||moonGLFailed[i])return moonGL[i];
    try{
      const canvas=moonGLCanvases[i],gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('No WebGL');
      const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
      const vs=shader(gl.VERTEX_SHADER,'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}');
      const fs=shader(gl.FRAGMENT_SHADER,`precision highp float;
        varying vec2 uv;uniform sampler2D photo;uniform vec3 lightDir,tint,crackColor;uniform vec4 axis,appearance,phaseControls,crackControls;uniform float spin,crackPower,crackKind,inspect,outputSize;
        float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
        float chroma(vec3 c){return crackKind>1.5?c.b-c.r:crackKind>.5?c.r-c.b:0.;}
        float score(vec2 p){vec3 c=texture2D(photo,p).rgb;float d=2./256.;
          vec3 a=texture2D(photo,p+vec2(d,0.)).rgb,b=texture2D(photo,p-vec2(d,0.)).rgb,
            e=texture2D(photo,p+vec2(0.,d)).rgb,f=texture2D(photo,p-vec2(0.,d)).rgb;
          vec3 mean=(a+b+e+f)*.25;
          return clamp(max(0.,lum(mean)-lum(c))*4.+max(0.,chroma(c)-chroma(mean))*1.2,0.,1.);
        }
        void main(){vec2 s=vec2(uv.x*2.-1.,1.-uv.y*2.);float rr=dot(s,s);if(rr>1.){gl_FragColor=vec4(0.);return;}
          float z=sqrt(max(0.,1.-rr)),east=axis.x*s.x+axis.y*s.y,north=axis.y*axis.z*s.x-axis.x*axis.z*s.y+axis.w*z,front=-axis.y*axis.w*s.x+axis.x*axis.w*s.y+axis.z*z;
          float lon=atan(east,front)-spin,lat=clamp(north,-1.,1.);
          vec2 p=vec2(.5+sin(lon)*sqrt(max(0.,1.-lat*lat))*.48,.5+lat*.48);
          vec3 c=texture2D(photo,p).rgb;
          float xy=length(lightDir.xy),inc=dot(vec3(s,z),lightDir)+xy*(phaseControls.z*z*z+.055*z*z*z*z+phaseControls.w*(lum(c)-.5)*z);
          float lit=smoothstep(-phaseControls.x,phaseControls.x,inc),illum=phaseControls.y+(1.-phaseControls.y)*lit*(.30+.70*sqrt(max(0.,inc)));
          illum=mix(illum,.72+.28*z,inspect);
          vec3 col=clamp((c-.5)*appearance.y+.5,0.,1.)*mix(vec3(1.),tint*1.4,appearance.z);
          float em=0.;
          if(crackPower>.001){float w=crackControls.x/256.,r=crackControls.y/256.,th=crackControls.z,core=score(p),halo=0.;
            if(w>.0001)core=max(core,max(max(score(p+vec2(w,0.)),score(p-vec2(w,0.))),max(score(p+vec2(0.,w)),score(p-vec2(0.,w)))));
            if(r>.0001)halo=(score(p+vec2(r,0.))+score(p-vec2(r,0.))+score(p+vec2(0.,r))+score(p-vec2(0.,r)))*.25;
            em=crackPower*(smoothstep(th,min(.999,th+.22),core)+.20*smoothstep(th*.85,min(.999,th+.22),halo));
          }
          gl_FragColor=vec4(clamp(col*appearance.x*illum+crackColor*em,0.,1.),clamp((1.-rr)*outputSize*.7,0.,1.));
        }`);
      const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(prog,'position');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);for(const v of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,v,gl.CLAMP_TO_EDGE);for(const v of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,v,gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      const u=Object.fromEntries(['photo','lightDir','tint','crackColor','axis','appearance','phaseControls','crackControls','spin','crackPower','crackKind','inspect','outputSize'].map(k=>[k,gl.getUniformLocation(prog,k)]));gl.uniform1i(u.photo,0);
      return moonGL[i]={gl,prog,tex,u,key:'',texture:null,canvas};
    }catch(e){moonGLFailed[i]=true;return null;}
  }
  function renderMoonGL(m,texture,image,key,inspect){
    const i=m.i-1,g=setupMoonGL(i);if(!g)return null;
    const {gl,prog,tex,u,canvas}=g,k=m.k;
    if(gl.isContextLost())return null;
    try{
      if(g.key===key)return canvas;
      gl.useProgram(prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
      if(g.texture!==texture){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);g.texture=texture;}
      const a=N(k+'axisTilt')*Math.PI/180,b=N(k+'axisLean')*Math.PI/180,z=2*m.phase-1,xy=Math.sqrt(Math.max(0,1-z*z));
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(u.axis,Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b));gl.uniform3f(u.lightDir,Math.cos(m.angle)*xy,Math.sin(m.angle)*xy,z);
      gl.uniform3fv(u.tint,rgbOf(N(k+'surfaceColor')));gl.uniform3fv(u.crackColor,rgbOf(N(k+'crackColor')));
      gl.uniform4f(u.appearance,Math.max(inspect?.4:0,N(k+'surfaceBrightness')),N(k+'detail'),N(k+'surfaceTint'),0);
      gl.uniform4f(u.phaseControls,Math.max(.10,N(k+'phaseSoftness')),N(k+'earthshine'),N(k+'phaseCurvature'),N(k+'phaseRelief'));
      gl.uniform4f(u.crackControls,N(k+'crackThickness'),N(k+'crackSpread'),N(k+'crackThreshold'),0);
      gl.uniform1f(u.spin,m.spin);gl.uniform1f(u.crackPower,m.crackPower);gl.uniform1f(u.crackKind,texture==='europa'?1:texture==='enceladus'?2:0);gl.uniform1f(u.inspect,inspect?1:0);gl.uniform1f(u.outputSize,canvas.width);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);g.key=key;return canvas;
    }catch(e){moonGLFailed[i]=true;return null;}
  }
  // If WebGL and image readback are both blocked, still display the real moon
  // photo with an animated spherical strip projection and a curved soft shade.
  // Shared spherical photo projection: the emissive atlas follows precisely
  // the same axis, spin and surface locations as the visible photo.
  function projectMoonPhoto(q,image,m,n,ox,oy,iw,ih){
    const r=n/2,lean=N(m.k+'axisLean')*Math.PI/180;
    for(let j=0;j<n;j+=2){const x=clamp((j+1-r)/r,-.999,.999),u=Math.sin(Math.asin(x)-m.spin),sw=Math.max(2,iw*.017),sx=clamp(iw*(.5+u*.46)-sw/2,0,iw-sw),srcH=ih*.94*Math.sqrt(1-u*u)*Math.max(.55,Math.cos(lean)),dstH=n*Math.sqrt(1-x*x);
      q.drawImage(image,ox+sx,oy+clamp((ih-srcH)/2+Math.sin(lean)*ih*.18,0,ih-srcH),sw,Math.max(1,srcH),j-r-1,-dstH/2,3,dstH);}
  }
  const moonFissures=[makeCanvas(160,160),makeCanvas(160,160)],fissureDarkMask=makeCanvas(160,160);
  function fissureLevels(threshold){
    const v=clamp(threshold,0,.95)/.95*2,lo=Math.floor(v);
    return [[lo,1-(v-lo)],[Math.min(2,lo+1),v-lo]].filter(p=>p[1]>.001);
  }
  function paintMoonDarkSide(q,m,n){
    const r=n/2,k=m.k,bend=N(k+'phaseCurvature')*.35,edge=(1-2*m.phase);
    const line=y=>r*(edge*Math.sqrt(Math.max(0,1-y*y))-bend*(1-y*y)-.055*Math.pow(1-y*y,2));
    q.filter='blur('+Math.max(1,n*N(k+'phaseSoftness')*.16)+'px)';q.beginPath();q.moveTo(-r*2,-r);q.lineTo(line(-1),-r);
    for(let p=0;p<=40;p++){const y=p/20-1;q.lineTo(line(y),y*r);}q.lineTo(-r*2,r);q.closePath();q.fill();
  }
  const lunarShadeBuffers=[makeCanvas(160,160),makeCanvas(160,160)],lunarDarkBuffers=[makeCanvas(160,160),makeCanvas(160,160)],lunarMaskKeys=['',''],litFissureBuffer=makeCanvas(160,160);
  function moonLightProfile(m){
    const k=m.k,sz=2*m.phase-1,xy=Math.sqrt(Math.max(0,1-sz*sz));
    return {sx:Math.cos(m.angle)*xy,sy:Math.sin(m.angle)*xy,sz,bend:N(k+'phaseCurvature'),relief:N(k+'phaseRelief'),soft:Math.max(.10,N(k+'phaseSoftness')),reflected:clamp(N(k+'earthshine'),0,1),exposure:m.dark?N(k+'darkFaceExposure'):1,reflection:m.reflection??1};
  }
  function moonLightSample(m,x,y,z,p=moonLightProfile(m)){
    const terrain=.5+.17*Math.sin(x*19+m.spin)*Math.cos(y*15-m.spin*.75);
    const incidence=lunarIncidence(x,y,z,p.sx,p.sy,p.sz,p.bend,p.relief,terrain);
    const lit=cycleSmooth(-p.soft,p.soft,incidence)*(1-eclipseAt(m.eclipse,x,y,z));
    const illum=clamp((p.reflected+(1-p.reflected)*lit*(.40+.60*Math.sqrt(Math.max(0,incidence)))*p.reflection)*p.exposure,0,1);
    return {lit,illum};
  }
  function moonLightMasks(m,n){
    const i=m.i-1,shade=lunarShadeBuffers[i],dark=lunarDarkBuffers[i],q=shade.getContext('2d'),b=dark.getContext('2d'),k=m.k;
    if(!q?.createImageData||!q?.putImageData||!b?.createImageData||!b?.putImageData)return null;
    const key=[Math.round(m.phase*140),Math.round(m.angle*160),Math.round((m.reflection??1)*80),Math.round(m.spin*20),m.dark,m.eclipse?Object.values(m.eclipse).map(v=>Math.round(v*500)).join(','):'',...['earthshine','phaseCurvature','phaseRelief','phaseSoftness','darkFaceExposure'].map(a=>N(k+a))].join('|');
    if(lunarMaskKeys[i]===key)return {shade,dark};lunarMaskKeys[i]=key;
    const a=q.createImageData(n,n),d=b.createImageData(n,n),half=n/2,profile=moonLightProfile(m);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){const X=(x+.5-half)/half,Y=(y+.5-half)/half,rr=X*X+Y*Y;if(rr>=1)continue;
      const Z=Math.sqrt(1-rr),sample=moonLightSample(m,X,Y,Z,profile),j=(y*n+x)*4,v=Math.round(sample.illum*255);a.data[j]=a.data[j+1]=a.data[j+2]=v;a.data[j+3]=255;
      d.data[j]=d.data[j+1]=d.data[j+2]=255;d.data[j+3]=Math.round((1-sample.lit)*255);}
    q.putImageData(a,0,0);b.putImageData(d,0,0);return {shade,dark};
  }
  function moonSurfaceFilter(k,inspect){
    const raw=Math.max(inspect?.4:0,N(k+'surfaceBrightness')),detail=Math.max(.62,N(k+'detail')),extra=Math.max(0,raw-1);
    const contrast=detail/(1+extra*.45),brightness=raw<=1?raw:1+extra*.10;
    return 'contrast('+contrast+') brightness('+brightness+')';
  }
  // Independent exposure of the two moving hemispheres. Apply AFTER the
  // original photographic illumination and BEFORE either fissure layer, so
  // changing the surface does not alter crack pigment, emission or the orbit.
  const moonExposureLit=makeCanvas(160,160),moonExposureDark=makeCanvas(160,160),moonExposureMask=makeCanvas(160,160);
  function moonSideExposure(m){
    return {bright:N(m.k+'litSurfaceGain')??1,dark:N(m.k+'shadowSurfaceGain')??1};
  }
  function applyMoonSideExposure(base,m){
    const {bright,dark}=moonSideExposure(m);
    if(bright===1&&dark===1)return;
    const n=base.width,r=n/2,q=base.getContext('2d');
    let mask=moonLightMasks(m,n)?.dark;
    if(!mask){mask=moonExposureMask;const p=mask.getContext('2d');p.clearRect(0,0,n,n);p.save();p.translate(r,r);p.rotate(m.angle);p.fillStyle='#fff';paintMoonDarkSide(p,m,n);p.restore();}
    const layer=(canvas,gain,shadow)=>{
      const p=canvas.getContext('2d');p.save();p.globalCompositeOperation='source-over';p.clearRect(0,0,n,n);
      p.filter='brightness('+gain+')';p.drawImage(base,0,0);p.filter='none';
      p.globalCompositeOperation=shadow?'destination-in':'destination-out';p.drawImage(mask,0,0);p.restore();
    };
    layer(moonExposureLit,bright,false);layer(moonExposureDark,dark,true);
    q.save();q.clearRect(0,0,n,n);q.globalCompositeOperation='source-over';q.drawImage(moonExposureLit,0,0);
    // Complementary alpha masks: add the premultiplied colors at the soft
    // terminator rather than fading to transparency or drawing a hard seam.
    q.globalCompositeOperation='lighter';q.drawImage(moonExposureDark,0,0);q.restore();
  }
  function drawMoonFissures(ctx,m,visibility){
    if((m.crackPower<=0&&N(m.k+'litCrackDetail')<=0)||!moonFissureAtlas.naturalWidth)return;
    const k=m.k,idx=moonSurfaces.findIndex(v=>v[0]===N(k+'surface'));if(idx<0)return;
    const c=moonFissures[m.i-1],q=c.getContext('2d'),n=c.width,r=n/2;
    const project=(target,threshold)=>{
      target.clearRect(0,0,n,n);target.save();target.translate(r,r);target.beginPath();target.arc(0,0,r-.4,0,tau);target.clip();target.rotate(N(k+'axisTilt')*Math.PI/180);
      for(const [level,weight] of fissureLevels(threshold)){const index=idx*3+level;target.globalAlpha=weight;projectMoonPhoto(target,moonFissureAtlas,m,n,index%6*128,Math.floor(index/6)*128,128,128);}target.restore();
    };
    if(m.crackPower>0)project(q,N(k+'crackThreshold'));
    let darkMask=null;
    if(!m.inspect){
      const masks=moonLightMasks(m,n);
      if(masks)darkMask=masks.dark;
      else{const mask=fissureDarkMask.getContext('2d');mask.clearRect(0,0,n,n);mask.save();mask.translate(r,r);mask.rotate(m.angle);mask.fillStyle='#fff';paintMoonDarkSide(mask,m,n);mask.restore();darkMask=fissureDarkMask;}
    }
    // The bright side retains the real colored fissure markings, as pigment,
    // independently of whether emission is enabled on the dark face.
    if(darkMask&&N(k+'litCrackDetail')>0){
      const l=litFissureBuffer.getContext('2d');project(l,N(k+'litCrackThreshold'));l.save();
      l.globalCompositeOperation='destination-out';l.drawImage(darkMask,0,0);
      l.globalCompositeOperation='source-in';l.fillStyle=N(k+'litCrackColor');l.fillRect(0,0,n,n);l.restore();
      ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=visibility*N(k+'litCrackDetail');ctx.drawImage(litFissureBuffer,m.x-m.size/2,m.y-m.size/2,m.size,m.size);ctx.restore();
    }
    if(m.crackPower<=0)return;
    if(N(k+'crackDarkOnly')&&darkMask){q.save();q.globalCompositeOperation='destination-in';q.drawImage(darkMask,0,0);q.restore();}
    q.save();q.globalCompositeOperation='source-in';q.fillStyle=N(k+'crackColor');q.fillRect(0,0,n,n);q.restore();
    const power=m.crackPower,alpha=clamp(1-Math.exp(-power*.95),0,1),size=m.size,x=m.x-size/2,y=m.y-size/2,thick=N(k+'crackThickness')*size/n,spread=N(k+'crackSpread')*size/n;
    ctx.save();ctx.beginPath();ctx.arc(m.x,m.y,size*.5,0,tau);ctx.clip();
    // Real emissive bloom, then colored core. Source-over core remains visible
    // on a bright white moon, unlike screen blending which becomes invisible.
    const spill=clamp(N(k+'crackSurfaceGlow')*.85,0,1);
    if(spill>0){
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=visibility*alpha*spill;
      ctx.shadowColor=N(k+'crackColor');
      ctx.shadowBlur=spread*(1.5+Math.sqrt(power))*1.5;
      for(let pass=0;pass<Math.max(1,Math.ceil(power/2));pass++)ctx.drawImage(c,x,y,size,size);
      ctx.restore();
    }
    ctx.shadowColor='transparent';ctx.shadowBlur=0;
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=visibility*alpha;
    if(thick>.05){for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){ctx.globalAlpha=visibility*alpha*.55;ctx.drawImage(c,x+dx*thick*.5,y+dy*thick*.5,size,size);}}
    ctx.globalAlpha=visibility*alpha;
    for(let pass=0;pass<Math.max(1,Math.ceil(power/2));pass++)ctx.drawImage(c,x,y,size,size);
    ctx.restore();
  }
  function moonFaceState(m,inspect=false){
    const dark=!inspect&&N(m.k+'darkFace');
    return {...m,dark,inspect,phase:dark?Math.min(m.phase,N(m.k+'maxLitFraction')):m.phase};
  }
  function renderMoonDirect(m,image,inspect){
    const c=moonDirectRenders[m.i-1],q=c.getContext('2d'),n=c.width,k=m.k,r=n/2;
    q.clearRect(0,0,n,n);q.save();q.translate(r,r);q.beginPath();q.arc(0,0,r-.2,0,tau);q.clip();
    q.save();q.rotate(N(k+'axisTilt')*Math.PI/180);q.filter=moonSurfaceFilter(k,inspect);
    projectMoonPhoto(q,image,m,n,0,0,image.naturalWidth,image.naturalHeight);
    q.restore();
    // Draw the dark-side as a curved silhouette, feathered edges across the
    // terminator; never use a straight wipe. Isolate the source image.
    q.globalCompositeOperation='source-atop';q.fillStyle=holoRGBA(N(k+'surfaceColor'),N(k+'surfaceTint')*.22);q.fillRect(-r,-r,n,n);
    if(!inspect){
      const masks=moonLightMasks(m,n);
      if(masks){q.globalCompositeOperation='multiply';q.drawImage(masks.shade,-r,-r,n,n);}
      else{q.save();q.rotate(m.angle);const shade=1-clamp(N(k+'earthshine'),0,1);q.fillStyle='rgba(0,0,0,'+shade+')';paintMoonDarkSide(q,m,n);q.restore();
        if(m.dark){q.fillStyle='rgba(0,0,0,'+(1-N(k+'darkFaceExposure'))+')';q.fillRect(-r,-r,n,n);}}
    }
    q.restore();q.globalCompositeOperation='source-over';return c;
  }

  function moonMap(id){
    if(moonMaps[id])return moonMaps[id];
    const image=moonSource(id);
    if(!image.naturalWidth)return null;
    const c=makeCanvas(256,256),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(image,0,0,256,256);
    let data;try{data=q.getImageData(0,0,256,256).data;}catch(e){return moonMaps[id]={unreadable:true};}
    // A valid central region is never a black transparent placeholder.
    let energy=0,count=0;for(let y=76;y<180;y+=4)for(let x=76;x<180;x+=4){const j=(y*256+x)*4;energy+=(data[j]+data[j+1]+data[j+2])/3;count++;}
    if(energy/count<3)return moonMaps[id]={unreadable:true};
    const luma=new Float32Array(65536),cracks=new Float32Array(65536);
    for(let j=0;j<luma.length;j++)luma[j]=(data[4*j]*.299+data[4*j+1]*.587+data[4*j+2]*.114)/255;
    // Detect the real fractures in the rendered artwork; the emissive map is
    // attached to the same spherical surface and rotates with it.
    for(let y=2;y<254;y++)for(let x=2;x<254;x++){
      const j=y*256+x,low=(luma[j-2]+luma[j+2]+luma[j-512]+luma[j+512]+luma[j-514]+luma[j+514]) / 6;
      const chromaAt=id==='europa'?(i)=>(data[i*4]-data[i*4+2])/255:id==='enceladus'?(i)=>(data[i*4+2]-data[i*4])/255:()=>0;
      const chroma=Math.max(0,chromaAt(j)-(chromaAt(j-2)+chromaAt(j+2)+chromaAt(j-512)+chromaAt(j+512))/4);
      cracks[j]=clamp(Math.max(0,low-luma[j])*4+chroma*1.2,0,1);
    }
    return moonMaps[id]={data,cracks};
  }
  function renderMoon(m,inspect=false){
    const k=m.k,texture=N(k+'surface'),image=moonSource(texture);if(!image.naturalWidth)return null;
    const c=moonRenders[m.i-1],n=c.width,q=c.getContext('2d'),axis=N(k+'axisTilt')*Math.PI/180,lean=N(k+'axisLean')*Math.PI/180;
    const key=[texture,Math.round(m.spin*160),Math.round(m.phase*100),Math.round(m.angle*160),Math.round(m.pulse*100),...['axisTilt','axisLean','surfaceColor','surfaceTint','detail','surfaceBrightness','phaseSoftness','phaseCurvature','phaseRelief','earthshine','crackOn','crackColor','crackPower','crackThickness','crackSpread','crackThreshold','crackPulse','crackPulseSpeed'].map(a=>N(k+a)) ,inspect].join('|');
    const gpu=renderMoonGL(m,texture,image,key,inspect);if(gpu)return gpu;
    const map=moonMap(texture);
    if(!map||map.unreadable)return renderMoonDirect(m,image,inspect);
    if(moonKeys[m.i-1]===key)return c;
    moonKeys[m.i-1]=key;
    const im=q.createImageData(n,n),out=im.data,{data,cracks}=map,co=Math.cos,si=Math.sin,ca=co(axis),sa=si(axis),cb=co(lean),sb=si(lean),tint=rgbOf(N(k+'surfaceColor')),tintAmount=N(k+'surfaceTint'),detail=N(k+'detail'),brightness=Math.max(inspect?.4:0,N(k+'surfaceBrightness')),earth=N(k+'earthshine'),soft=Math.max(.10,N(k+'phaseSoftness')),crackColor=rgbOf(N(k+'crackColor')),width=Math.round(N(k+'crackThickness')),spread=Math.round(N(k+'crackSpread')),threshold=N(k+'crackThreshold');
    const sz=2*m.phase-1,sxy=Math.sqrt(Math.max(0,1-sz*sz)),sx=co(m.angle)*sxy,sy=si(m.angle)*sxy;
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const X=(x+.5-n/2)/(n/2),Y=(y+.5-n/2)/(n/2),rr=X*X+Y*Y;if(rr>1)continue;
      const Z=Math.sqrt(1-rr),east=ca*X+sa*Y,north=sa*cb*X-ca*cb*Y+sb*Z,front=-sa*sb*X+ca*sb*Y+cb*Z;
      const lon=Math.atan2(east,front)-m.spin,lat=clamp(north,-1,1),u=si(lon)*Math.sqrt(Math.max(0,1-lat*lat));
      const ix=clamp(Math.round(127.5+u*123),0,255),iy=clamp(Math.round(127.5-lat*123),0,255),j=iy*256+ix,d=(y*n+x)*4;
      const terrain=(data[4*j]*.299+data[4*j+1]*.587+data[4*j+2]*.114)/255;
      const incidence=lunarIncidence(X,Y,Z,sx,sy,sz,N(k+'phaseCurvature'),N(k+'phaseRelief'),terrain),lit=cycleSmooth(-soft,soft,incidence),illum=inspect?.72+.28*Z:earth+(1-earth)*lit*(.30+.70*Math.sqrt(Math.max(0,incidence))),edge=clamp((1-rr)*n*.7,0,1);
      let emission=0;
      if(m.crackPower>0){
        const sample=(dx,dy)=>cracks[clamp(iy+dy,0,255)*256+clamp(ix+dx,0,255)];
        const core=Math.max(cracks[j],sample(width,0),sample(-width,0),sample(0,width),sample(0,-width));
        const halo=(sample(spread,0)+sample(-spread,0)+sample(0,spread)+sample(0,-spread))/4;
        emission=m.crackPower*(cycleSmooth(threshold,Math.min(1,threshold+.22),core)+.20*cycleSmooth(threshold*.85,Math.min(1,threshold+.22),halo));
      }
      for(let ch=0;ch<3;ch++){const value=clamp((data[4*j+ch]/255-.5)*detail+.5,0,1),colored=value*(1-tintAmount+tintAmount*tint[ch]*1.4);
        out[d+ch]=Math.round(255*clamp(colored*brightness*illum+crackColor[ch]*emission,0,1));}
      out[d+3]=Math.round(255*edge);
    }
    q.putImageData(im,0,0);return c;
  }
  function drawMoon(ctx,m,inspect=false){
    if(m.visibility<.002&&!inspect)return;
    const image=moonSource(N(m.k+'surface'));if(!image.naturalWidth||!image.naturalHeight)return;
    // Always paint the original photograph using drawImage, even when a GPU
    // silently returns an opaque black texture. A successful WebGL call is
    // not proof that a browser actually uploaded the image.
    const face=moonFaceState(m,inspect),base=renderMoonDirect(face,image,inspect),c=!inspect&&moonLightMasks(face,base.width)?null:renderMoon({...face,crackPower:0},inspect);
    const exposure=moonSideExposure(face),adjusted=!inspect&&(exposure.bright!==1||exposure.dark!==1);
    if(adjusted){
      // Keep the fallback's extra surface detail inside the same exposure
      // calculation; never draw an unadjusted layer over a black shadow.
      if(c&&c!==base){const q=base.getContext('2d');q.save();q.globalCompositeOperation='screen';q.globalAlpha=face.dark?.10:.60;q.drawImage(c,0,0);q.restore();}
      applyMoonSideExposure(base,face);
    }
    ctx.save();ctx.globalAlpha=inspect?1:m.visibility;ctx.globalCompositeOperation='screen';
    const glow=N(m.k+'glow')*(.15+.85*m.phase)*(inspect?1:1-.9*(m.eclipseCoverage||0)),r=m.size*N(m.k+'glowReach');
    fillRadial(ctx,m.x,m.y,r,[[0,holoRGBA(m.color,glow*.5)],[.44,holoRGBA(m.color,glow*.14)],[1,holoRGBA(m.color,0)]]);
    // Fissure light is now localized to the actual fracture mask, not a disc-wide glow.
    ctx.globalCompositeOperation='source-over';ctx.drawImage(base,m.x-m.size/2,m.y-m.size/2,m.size,m.size);
    // Screen blending lets the advanced projected surface and fissure
    // lighting add detail, but black pixels can never erase the photo.
    if(!adjusted&&c&&c!==base){ctx.globalCompositeOperation='screen';ctx.globalAlpha*=face.dark?.10:.60;ctx.drawImage(c,m.x-m.size/2,m.y-m.size/2,m.size,m.size);}
    ctx.restore();
    drawMoonFissures(ctx,face,inspect?1:m.visibility);
  }
  function shadeHomeIcon(ctx,im,p,size,L){
    const C=M.lighting;if(!C?.enabled){ctx.drawImage(im,-size/2,-size/2,size,size);return;}
    const q=litIcon.getContext('2d'),n=litIcon.width,dark=(1-C.day)*N('cycle.objectDarkness');
    q.clearRect(0,0,n,n);q.globalCompositeOperation='source-over';q.filter='brightness('+Math.max(.18,1-dark)+')';q.drawImage(im,0,0,n,n);q.filter='none';
    q.globalCompositeOperation='source-atop';
    for(const source of (C.objectLights||C.lights)){const strength=clamp(lightAt({...source,power:(source.power||0)+(source.emission||0)},p.x,p.y)*N('cycle.objectLight'),0,.8);if(strength<.002)continue;const a=Math.atan2(source.y-p.y,source.x-p.x)-(L||0),x=Math.cos(a)*n*.48,y=Math.sin(a)*n*.48;
      const g=q.createLinearGradient(n/2+x,n/2+y,n/2-x,n/2-y);g.addColorStop(0,holoRGBA(source.color,strength));g.addColorStop(.65,holoRGBA(source.color,0));g.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=g;q.fillRect(0,0,n,n);
    }
    q.globalCompositeOperation='source-over';ctx.drawImage(litIcon,-size/2,-size/2,size,size);
  }
  function dustLights(W,H,anchorX,center,w,h,roll){
    const C=M.lighting;if(!C?.enabled)return {day:1,ambient:[0,0,0],positions:new Array(12).fill(0),colors:new Array(9).fill(0)};
    const ambient=rgbOf(N('cycle.nightColor')).map(v=>v*(1-C.day)*N('cycle.nightAmbient')*.8*N('cycle.nightDustVisibility')),positions=[],colors=[],cs=Math.cos(roll),sn=Math.sin(roll);
    for(const L of [C.sun,...C.moons]){const dx=L.x-anchorX,dy=L.y-center,ux=.5+(dx*cs+dy*sn)/w,uy=.5+(-dx*sn+dy*cs)/h,reach=Math.max(1,L.reach);
      positions.push(ux,1-uy,reach/w,reach/h);
      const power=L.id==='sun'?L.power*((1-C.day)*.85+(N('cycle.sunColor')!=='#ffcf98'?.35:0)):L.power*N('cycle.dustLight')*N('cycle.nightDustVisibility');
      const col=rgbOf(L.color),crack=L.k?rgbOf(N(L.k+'crackColor')):[0,0,0];
      colors.push(...col.map((v,i)=>v*power+crack[i]*(L.emission||0)*N('cycle.dustLight')*N('cycle.nightDustVisibility')));
    }
    while(positions.length<12)positions.push(0);
    while(colors.length<9)colors.push(0);
    return {day:C.day*clamp(N('cycle.sunPower'),0,2),ambient,positions,colors};
  }

  // A real debris belt: orbit positions are continuous, individual chunks and trailing
  // particles share the same tilted plane, with perspective-dependent apparent sizes.
  const orbitRand=seeded(90210);
  const trailSeeds=Array.from({length:4},()=>Array.from({length:240},()=>({u:orbitRand(),r:orbitRand()*2-1,z:orbitRand()*2-1,size:.25+Math.pow(orbitRand(),2)*3.5,art:Math.floor(orbitRand()*6),rot:orbitRand()*tau})));
  const beltSeeds=Array.from({length:600},()=>({u:orbitRand(),r:orbitRand()*2-1,z:orbitRand()*2-1,size:.18+Math.pow(orbitRand(),2)*2.0,art:Math.floor(orbitRand()*6),rot:orbitRand()*tau}));
  function orbitBodies(L,W,H){
    if(!brightHome()||!isStar()||!N('clock.on'))return [];
    const hour=clockHours(),radius=W*N('home.starSize')*.5,out=[];
    function position(angle,rx,ry,tilt,radial=1,vertical=0){
      const u=Math.cos(angle)*rx*radial,v=Math.sin(angle)*ry*radial+vertical;
      return {x:L.x+u*Math.cos(tilt)-v*Math.sin(tilt),y:L.y+u*Math.sin(tilt)+v*Math.cos(tilt),s:1};
    }
    function body(id,angle,p,size,art,rot,alpha=1,trail=false){
      const depth=Math.sin(angle),inside=Math.hypot(p.x-L.x,p.y-L.y)<radius;
      return {id,p,size,depth,art,rot,alpha,trail,transit:depth>0&&inside};
    }
    if(N('orbit.outer.on')){
      const k='orbit.outer.',period=Math.max(.01,N('ring.periodHours')),dir=N('ring.direction')==='reverse'?-1:1;
      const angle=tau*(((clockPhaseHours()/period*dir)%1)+N(k+'phase')/360),tilt=N(k+'tilt')*Math.PI/180;
      const requestedRx=W*N(k+'radius'),clearance=radius+Math.max(N(k+'near'),N(k+'far'))*.62+7;
      const clear=N(k+'clearStar')&&!N('ring.transits');
      const rx=clear?Math.max(requestedRx,clearance):requestedRx;
      const ry=clear?Math.max(requestedRx*N(k+'incline'),clearance):requestedRx*N(k+'incline');
      const count=Math.max(1,Math.min(4,Math.round(N('ring.count'))));
      const perspective=theta=>Math.pow((Math.sin(theta)+1)/2,N('ring.depthCurve'));
      const apparent=theta=>N(k+'far')+(N(k+'near')-N(k+'far'))*perspective(theta);
      const spread=N('ring.trailSpread'),length=N('ring.trailLength')*Math.PI/180;
      function tiny(id,theta,seed,scale,alpha){
        const p=position(theta,rx,ry,tilt,Math.max(.08,1+seed.r*spread),seed.z*W*spread*.18);
        const size=Math.max(.12,seed.size*scale*(.22+.78*perspective(theta)));
        out.push(body(id,theta,p,size,seed.art,seed.rot+theta*.35,alpha,true));
      }
      for(let i=0;i<count;i++){
        const k2='ring.chunk'+(i+1)+'.';
        if(!N(k2+'on'))continue;
        const theta=angle+tau*i/count*N('ring.spacing')+N(k2+'phase')*Math.PI/180;
        const p=position(theta,rx,ry,tilt),size=apparent(theta)*N(k2+'scale');
        const art=i===0?N(k+'art'):N(k2+'art');
        out.push(body('outer-'+i,theta,p,size,art,theta*N(k+'spin')+i*.71));
        // Follow each large chunk, with the wake receding along the same orbital arc.
        if(N('ring.trailsOn'))for(const seed of trailSeeds[i].slice(0,Math.round(N('ring.trailDensity')))){
          const delta=(.015+Math.pow(seed.u,1.45)*length)*dir;
          tiny('tail-'+i,theta-delta,seed,N('ring.trailSize'),N('ring.trailOpacity')*(1-seed.u*.54));
        }
      }
      if(N('ring.beltOn'))for(const seed of beltSeeds.slice(0,Math.round(N('ring.beltDensity')))){
        tiny('belt',angle+seed.u*tau,seed,N('ring.beltSize'),N('ring.beltOpacity'));
      }
    }
    if(N('orbit.inner.on')){
      const k='orbit.inner.',period=Math.max(.01,N(k+'periodMinutes')),angle=tau*((innerClockHours()*60/period)%1+N(k+'phase')/360),tilt=N(k+'tilt')*Math.PI/180;
      const rx=radius*N(k+'radius'),p=position(angle,rx,rx*N(k+'incline'),tilt);
      const f=Math.pow((Math.sin(angle)+1)/2,3.2),size=(N(k+'far')+(N(k+'near')-N(k+'far'))*f)*N(k+'sizeMultiplier');
      out.push(body('inner',angle,p,size,N(k+'art'),angle*N(k+'spin')));
    }
    return out.sort((a,b)=>a.depth-b.depth);
  }
  // Small holographic callouts are a separate overlay: no changes to orbit geometry,
  // lighting, the sky clock, or the owner's other saved Home settings.
  const celestialMarkerObjects=[
    {id:'outer-0',key:'outer1',section:'Outer chunk 1',name:'ASGARD',serial:'4123142143'},
    {id:'outer-1',key:'outer2',section:'Outer chunk 2',name:'GLADSHEIM',serial:'4123142144'},
    {id:'outer-2',key:'outer3',section:'Outer chunk 3',name:'VALASKJÁLF',serial:'4123142145'},
    {id:'outer-3',key:'outer4',section:'Outer chunk 4',name:'HIMINBJÖRG',serial:'4123142146'},
    {id:'inner',key:'inner',section:'Inner chunk',name:'BIFRÖST',serial:'4123142101'},
    {id:'sun',key:'star',section:'Star · Nidavellir',name:'NIDAVELLIR',serial:'4123142000'},
    {id:'moon1',key:'moon1',section:'Moon 1 · Europa',name:'EUROPA',serial:'4123142001'},
    {id:'moon2',key:'moon2',section:'Moon 2 · Enceladus',name:'ENCELADUS',serial:'4123142002'}
  ];
  const markerGroup='Holographic markers';
  const markerById=new Map(celestialMarkerObjects.map((v,i)=>[v.id,{...v,index:i}]));
  function markerRandom(key){
    let h=2166136261;for(let i=0;i<key.length;i++){h^=key.charCodeAt(i);h=Math.imul(h,16777619);}
    h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h^=h>>>16;
    return (h>>>0)/4294967296;
  }
  function markerDuration(seed){
    const a=clamp(N('markers.minDuration'),.2,8),b=clamp(N('markers.maxDuration'),.2,8);
    return Math.min(a,b)+Math.abs(b-a)*markerRandom(seed+':length');
  }
  // Eight independent, staggered slots per real hour by default. The event
  // window stays wholly inside its slot. Reloading, switching screens or
  // changing the simulated sky speed cannot create additional appearances.
  function markerEvent(body,seconds,preview=false){
    const key='markers.'+body.key+'.';
    if(!N('markers.on')||!N(key+'on'))return null;
    const override=N(key+'rate'),count=Math.round(clamp(override<0?N('markers.rate'):override,0,60));
    if(!count&&!preview)return null;
    let start,seed;
    if(preview){
      const elapsed=(seconds-M.markerPreview.start)-body.index*.37;
      if(elapsed<0||elapsed>20)return null;
      const period=9,cycle=Math.floor(elapsed/period);
      seed='test:'+body.id+':'+cycle;
      start=M.markerPreview.start+body.index*.37+cycle*period;
    }else{
      const hour=Math.floor(seconds/3600),within=seconds-hour*3600,span=3600/count,slot=Math.min(count-1,Math.floor(within/span));
      // Keep a stable per-target schedule within each hour. Placement,
      // duration and line geometry vary per appearance, not per animation frame.
      const offsetSeed=body.id+':'+slot+':'+count;
      start=hour*3600+slot*span+Math.max(0,span-10)*(.12+.76*markerRandom(offsetSeed+':time'));
      seed=body.id+':'+hour+':'+slot;
    }
    const age=seconds-start,duration=markerDuration(seed);
    if(age<0||age>=duration)return null;
    return {seed,age,duration,start};
  }
  function markerEnvelope(e,reduced=noMotion){
    const steady=clamp(N('markers.maxSteady'),.2,2),fade=clamp(N('markers.fade'),.02,.8),gap=clamp(N('markers.dropout'),.1,.6);
    const phase=e.age%(steady+gap);
    if(phase>=steady)return 0; // Mandatory fully invisible break even if flicker strength is zero.
    const localFade=Math.min(fade,steady*.24,e.duration*.3);
    const alpha=clamp(Math.min(phase/localFade,(steady-phase)/localFade,(e.duration-e.age)/localFade),0,1);
    if(reduced)return alpha;
    const hz=clamp(N('markers.flickerRate'),.1,3),amount=clamp(N('markers.flicker'),0,1);
    const flickerPhase=e.age*hz+markerRandom(e.seed+':glitch');
    const wave=(1+Math.sin(flickerPhase*tau))/2;
    const dip=wave<.30?Math.pow(1-wave/.30,2):0;
    return alpha*(1-amount*dip);
  }
  function markerPreviewStart(){
    M.markerPreview={start:Date.now()/1000};
    K.status?.('Holographic marker preview · 20 seconds · real hourly timing and saved values unchanged.');
  }
  function markerPreviewStop(){M.markerPreview=null;K.status?.('Holographic marker preview ended; normal hourly timing is active.');}
  function giveMarkerControls(d){
    const g=markerGroup,t='marker',tim='Marker timing',look='Marker appearance',place='Marker placement',prev='Preview';
    d(g,tim,t,'markers.on','Enable holographic markers','bool',true);
    num(d,g,tim,t,'markers.rate','Appearances per hour · each object',8,0,60,1,'/h');
    num(d,g,tim,t,'markers.minDuration','Shortest appearance',.7,.2,8,.1,'s');
    num(d,g,tim,t,'markers.maxDuration','Longest appearance including flicker',2.4,.2,8,.1,'s');
    num(d,g,tim,t,'markers.maxSteady','Maximum continuous visible time',2,.2,2,.1,'s');
    num(d,g,tim,t,'markers.fade','Fade in / out time',.22,.02,.8,.01,'s');
    num(d,g,tim,t,'markers.dropout','Invisible break between steady periods',.20,.1,.6,.01,'s');
    num(d,g,tim,t,'markers.flicker','Hologram flicker strength',.75,0,1,.01);
    num(d,g,tim,t,'markers.flickerRate','Soft flicker speed',1.4,.1,3,.1,'Hz');
    num(d,g,look,t,'markers.scale','Whole indicator size',.8,.3,2,.05,'×');
    num(d,g,look,t,'markers.opacity','Overall visibility',.52,0,1,.01);
    d(g,look,t,'markers.color','Hologram color','color','#57a6b9');
    num(d,g,look,t,'markers.nameSize','Name lettering size',6.1,3,16,.2,'px');
    num(d,g,look,t,'markers.idSize','ID lettering size',4.8,3,14,.2,'px');
    d(g,look,t,'markers.showIds','Show identification numbers','bool',true);
    d(g,look,t,'markers.showBox','Show name outline','bool',true);
    num(d,g,look,t,'markers.lineWidth','Pointer / border thickness',.66,.15,3,.05,'px');
    num(d,g,look,t,'markers.boxFill','Hologram box fill opacity',.08,0,1,.01);
    num(d,g,look,t,'markers.glow','Subtle hologram glow',.45,0,5,.1,'px');
    num(d,g,look,t,'markers.padding','Text box padding',2.7,0,9,.1,'px');
    num(d,g,look,t,'markers.corner','Box corner roundness',1.5,0,8,.1,'px');
    num(d,g,place,t,'markers.near','Nearest marker distance from body',10,2,140,1,'px');
    num(d,g,place,t,'markers.far','Farthest marker distance from body',58,2,200,1,'px');
    num(d,g,place,t,'markers.arm','Horizontal pointer arm length',16,2,75,1,'px');
    num(d,g,place,t,'markers.angle','Angled pointer inclination',43,12,78,1,'°');
    num(d,g,place,t,'markers.gap','Space before pointer touches body',2,0,16,.5,'px');
    d(g,place,t,'markers.side','Placement side','select','mixed',{opts:[['mixed','Vary near / far and left / right'],['left','Left side'],['right','Right side']]});
    d(g,prev,t,'markers.test','Preview markers now · 20 seconds','action',null,{onclick:markerPreviewStart});
    d(g,prev,t,'markers.stopTest','End marker preview','action',null,{onclick:markerPreviewStop});
    for(const body of celestialMarkerObjects){
      const k='markers.'+body.key+'.',sec=body.section;
      d(g,sec,t,k+'on','Show this object’s marker','bool',true);
      d(g,sec,t,k+'name','Holographic name','text',body.name);
      d(g,sec,t,k+'serial','Identification number','text',body.serial);
      num(d,g,sec,t,k+'rate','Appearances/hour · −1 uses shared timing',-1,-1,60,1,'/h');
      num(d,g,sec,t,k+'size','Individual marker size',1,.25,2,.05,'×');
      num(d,g,sec,t,k+'distance','Individual distance multiplier',1,.15,3,.05,'×');
    }
  }
  function markerTargets(W,H,C,sun,orbits){
    const list=[], inside=o=>o.x>=0&&o.x<=W&&o.y>=0&&o.y<=H;
    const starRadius=W*N('home.starSize')*.5;
    for(const o of orbits){
      if(o.trail||!markerById.has(o.id)||o.alpha<=.035||!inside(o.p))continue;
      // Apply the same stellar occultation test as the actual orbit draw pass.
      if(o.depth<=0&&sun.day!==false&&Math.hypot(o.p.x-sun.x,o.p.y-sun.y)<=starRadius*.98)continue;
      list.push({id:o.id,x:o.p.x,y:o.p.y,r:o.size*.45,visibility:o.alpha});
    }
    if(isStar()&&M.g.hole&&inside(M.g.hole)&&(C.enabled?sun.visibility>0:sun.day!==false))list.push({id:'sun',x:M.g.hole.x,y:M.g.hole.y,r:M.g.hole.w*.5,visibility:1});
    for(const m of C.moons||[])if(m.visibility>.002&&inside(m))list.push({id:m.id,x:m.x,y:m.y,r:m.size*.5,visibility:m.visibility});
    return list;
  }
  // Connect to the projected body edge, never to a fixed canvas coordinate.
  // The desired offset is selected once for the whole hologram appearance.
  function markerGeometry(body,p,e,W,H,boxWidth,boxHeight,idHeight){
    const k='markers.'+body.key+'.',scale=N('markers.scale')*N(k+'size');
    const lo=Math.min(N('markers.near'),N('markers.far')),hi=Math.max(N('markers.near'),N('markers.far'));
    const distance=(lo+(hi-lo)*markerRandom(e.seed+':distance'))*N(k+'distance');
    const arm=N('markers.arm')*scale*(.75+.5*markerRandom(e.seed+':arm'));
    const angle=N('markers.angle')*Math.PI/180;
    const side=N('markers.side'),preferred=side==='left'?-1:side==='right'?1:markerRandom(e.seed+':side')<.5?-1:1;
    const rise=markerRandom(e.seed+':up')<.72?-1:1;
    const candidates=[];
    for(const sx of [preferred,-preferred])for(const sy of [rise,-rise]){
      const vx=sx*Math.cos(angle),vy=sy*Math.sin(angle),radius=Math.max(1,p.r)+N('markers.gap');
      const start={x:p.x+vx*radius,y:p.y+vy*radius};
      const elbow={x:start.x+vx*distance,y:start.y+vy*distance};
      const end={x:elbow.x+sx*arm,y:elbow.y};
      const box={x:sx<0?end.x-boxWidth:end.x,y:end.y-boxHeight*.5,w:boxWidth,h:boxHeight};
      const penalty=Math.max(0,3-box.x)+Math.max(0,box.x+box.w-W+3)+Math.max(0,3-box.y)+Math.max(0,box.y+box.h+idHeight-H+3);
      candidates.push({start,elbow,end,box,penalty});
    }
    // Use the requested side unless it would leave the screen. If all
    // candidates are clipped, constrain the label, keeping the body anchor.
    let g=candidates.find(v=>v.penalty===0)||candidates.reduce((a,b)=>a.penalty<=b.penalty?a:b);
    if(g.penalty){
      const x=clamp(g.box.x,3,Math.max(3,W-g.box.w-3)),y=clamp(g.box.y,3,Math.max(3,H-g.box.h-idHeight-3));
      g={...g,box:{...g.box,x,y}};
      const sx=(x+g.box.w*.5)<p.x?-1:1;
      g.end={x:sx<0?x+g.box.w:x,y:y+g.box.h*.5};
      g.elbow={x:g.end.x-sx*arm,y:g.end.y};
      const dx=g.elbow.x-p.x,dy=g.elbow.y-p.y,length=Math.hypot(dx,dy)||1,r=Math.max(1,p.r)+N('markers.gap');
      g.start={x:p.x+dx/length*r,y:p.y+dy/length*r};
    }
    return g;
  }
  function drawCelestialMarkers(ctx,W,H,C,sun,orbits,studio){
    M.g.markers=[];
    if(!brightHome()||!N('markers.on'))return;
    const seconds=Date.now()/1000,preview=!!(studio&&M.markerPreview&&seconds-M.markerPreview.start<20);
    if(M.markerPreview&&!preview&&seconds-M.markerPreview.start>=20)M.markerPreview=null;
    for(const p of markerTargets(W,H,C,sun,orbits)){
      const body=markerById.get(p.id),e=markerEvent(body,seconds,preview);if(!e)continue;
      const alpha=markerEnvelope(e)*N('markers.opacity')*clamp(p.visibility,0,1);if(alpha<=.008)continue;
      const k='markers.'+body.key+'.',scale=N('markers.scale')*N(k+'size'),name=String(N(k+'name')||body.name).slice(0,42),serial=String(N(k+'serial')||'').slice(0,32);
      const fs=N('markers.nameSize')*scale,ids=N('markers.idSize')*scale,pad=N('markers.padding')*scale,showId=N('markers.showIds')&&!!serial;
      ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='source-over';ctx.lineWidth=N('markers.lineWidth')*scale;ctx.strokeStyle=N('markers.color');ctx.fillStyle=N('markers.color');ctx.lineJoin='round';ctx.lineCap='round';
      ctx.font='600 '+fs+'px ui-monospace,monospace';const nw=ctx.measureText(name).width;
      ctx.font='400 '+ids+'px ui-monospace,monospace';const iw=showId?ctx.measureText(serial).width:0;
      const width=Math.min(W*.34,Math.max(12,nw+pad*2)),height=fs+pad*2,idHeight=showId?ids+scale*3:0;
      const g=markerGeometry(body,p,e,W,H,width,height,idHeight);const b=g.box;
      ctx.shadowColor=N('markers.color');ctx.shadowBlur=N('markers.glow')*scale;
      ctx.beginPath();ctx.moveTo(g.start.x,g.start.y);ctx.lineTo(g.elbow.x,g.elbow.y);ctx.lineTo(g.end.x,g.end.y);ctx.stroke();
      if(N('markers.showBox')){
        ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,Math.min(N('markers.corner')*scale,b.h*.45));
        if(N('markers.boxFill')>0){ctx.save();ctx.globalAlpha*=N('markers.boxFill');ctx.fill();ctx.restore();}
        ctx.stroke();
      }
      ctx.textBaseline='middle';ctx.textAlign='center';ctx.font='600 '+fs+'px ui-monospace,monospace';
      ctx.fillText(name,b.x+b.w*.5,b.y+b.h*.5,Math.max(3,b.w-pad*1.4));
      if(showId){ctx.font='400 '+ids+'px ui-monospace,monospace';ctx.fillText(serial,b.x+b.w*.5,b.y+b.h+ids*.55+scale*2,Math.min(W*.35,Math.max(b.w,iw)));}
      ctx.restore();
      M.g.markers.push({id:p.id,section:body.section,x:b.x+b.w*.5,y:b.y+(b.h+idHeight)*.5,w:Math.max(b.w,iw),h:b.h+idHeight});
    }
  }

  function drawOrbit(ctx,o,L){
    if(o.transit&&L.day!==false){
      // A real foreground occlusion, including larger fragments; warm rim light stays
      // on the textured silhouette rather than painting a dot onto the solar video.
      ctx.save();ctx.translate(o.p.x,o.p.y);ctx.rotate(o.rot);ctx.globalAlpha=o.alpha;
      ctx.filter=o.size<8?'brightness(.035)':'brightness(.30) saturate(.72)';
      actualRock(ctx,o.art,o.size);ctx.restore();
    } else drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha*.94);
  }
  // The foreground compositing pass refracts every visible object in the hot region:
  // rocks, small debris, logo, lettering, search and category artwork. No warping
  // the star video or distant dust. WebGL samples a transparent foreground texture
  // with an animated smooth 2-D turbulence field.
  let heatGL=null,heatFailed=false;
  function setupHeat(){
    if(heatGL||heatFailed)return heatGL;
    try{
      const gl=heatCanvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
      if(!gl)throw Error('WebGL unavailable');
      function shader(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh;}
      const vert=shader(gl.VERTEX_SHADER,`attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}`);
      const frag=shader(gl.FRAGMENT_SHADER,`precision mediump float;
        varying vec2 uv;uniform sampler2D layer;uniform vec2 dims,center;
        uniform float radius,reach,amount,time,detail,vertical,core;
        float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
        void main(){
          vec2 p=vec2(uv.x,1.-uv.y)*dims;
          float d=length(p-center),r=max(1.,radius*core),outer=max(r+.001,r+reach);
          float fall=1.-smoothstep(r*.23,outer,d);
          vec2 q=(p-center)*(.022*detail);
          float t=time;
          float n1=noise(q+vec2(t*.12,-t*.66))*.65+noise(q*2.6+vec2(-t*.24,-t*.93))*.35;
          float n2=noise(q+vec2(31.7,-t*.42))*.58+noise(q*2.1+vec2(4.91,t*.36))*.42;
          vec2 displaced=p+vec2((n1-.5)*2.,(n2-.5)*2.*vertical)*amount*fall;
          if(displaced.x<0.||displaced.y<0.||displaced.x>dims.x||displaced.y>dims.y){gl_FragColor=vec4(0.);return;}
          gl_FragColor=texture2D(layer,vec2(displaced.x/dims.x,1.-displaced.y/dims.y));
        }`);
      const prog=gl.createProgram();gl.attachShader(prog,vert);gl.attachShader(prog,frag);gl.linkProgram(prog);
      if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      const attr=gl.getAttribLocation(prog,'position');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
      const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      const uniforms={};for(const k of ['layer','dims','center','radius','reach','amount','time','detail','vertical','core'])uniforms[k]=gl.getUniformLocation(prog,k);
      gl.uniform1i(uniforms.layer,0);heatGL={gl,uniforms,texture,prog};return heatGL;
    }catch(e){heatFailed=true;console.warn('Ragnarok heat: using canvas refraction',e.message);return null;}
  }
  function refractForeground(ctx,W,H,L){
    const amount=N('heat.strength')*(M.lighting?.enabled?M.lighting.day:1),reach=N('heat.reach'),radius=W*N('home.starSize')*.5;
    if(!N('heat.on')||!isStar()||L.day===false||amount===0||noMotion){ctx.drawImage(foregroundBuffer,0,0,W,H);return;}
    const t=M.time*N('heat.speed'),detail=N('heat.detail'),vertical=N('heat.vertical'),core=N('heat.core');
    const gp=setupHeat();
    if(gp){
      try{
        const {gl,uniforms:u,texture}=gp;
        if(heatCanvas.width!==foregroundBuffer.width||heatCanvas.height!==foregroundBuffer.height){heatCanvas.width=foregroundBuffer.width;heatCanvas.height=foregroundBuffer.height;}
        if(gl.isContextLost())throw Error('context lost');
        gl.viewport(0,0,heatCanvas.width,heatCanvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(gp.prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,foregroundBuffer);
        gl.uniform2f(u.dims,W,H);gl.uniform2f(u.center,L.x,L.y);gl.uniform1f(u.radius,radius);gl.uniform1f(u.reach,reach);
        gl.uniform1f(u.amount,amount);gl.uniform1f(u.time,t);gl.uniform1f(u.detail,detail);gl.uniform1f(u.vertical,vertical);gl.uniform1f(u.core,core);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        ctx.drawImage(heatCanvas,0,0,W,H);return;
      }catch(e){heatFailed=true;heatGL=null;console.warn('Ragnarok heat fallback',e.message);}
    }
    // CPU fallback: sample a continuous displacement field per pixel, rather than
    // displaying displaced rectangular patches. This keeps high intensities fluid
    // on devices without WebGL. Work only in the region around the moving star.
    const rr=Math.max(1,radius*core+reach),left=Math.max(0,Math.floor(L.x-rr)),right=Math.min(W,Math.ceil(L.x+rr)),
      top=Math.max(0,Math.floor(L.y-rr)),bottom=Math.min(H,Math.ceil(L.y+rr));
    if(right<=left||bottom<=top){ctx.drawImage(foregroundBuffer,0,0,W,H);return;}
    const w=right-left,h=bottom-top,iw=Math.round(W),ih=Math.round(H);
    if(heatCpuInput.width!==iw||heatCpuInput.height!==ih){heatCpuInput.width=iw;heatCpuInput.height=ih;}
    const iq=heatCpuInput.getContext('2d',{willReadFrequently:true});
    iq.clearRect(0,0,iw,ih);iq.drawImage(foregroundBuffer,0,0,iw,ih);
    const src=iq.getImageData(0,0,iw,ih).data;
    if(heatCpuOutput.width!==w||heatCpuOutput.height!==h){heatCpuOutput.width=w;heatCpuOutput.height=h;}
    const oq=heatCpuOutput.getContext('2d'),im=oq.createImageData(w,h),dst=im.data;
    const stride=6,cols=Math.ceil(w/stride)+1,rows=Math.ceil(h/stride)+1;
    const dxs=new Float32Array(cols*rows),dys=new Float32Array(cols*rows),r=Math.max(1,radius*core);
    function hash(x,y){let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
    function noise(x,y){let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(ix,iy)*(1-u)+hash(ix+1,iy)*u)*(1-v)+(hash(ix,iy+1)*(1-u)+hash(ix+1,iy+1)*u)*v;}
    for(let gy=0;gy<rows;gy++)for(let gx=0;gx<cols;gx++){
      const px=left+gx*stride,py=top+gy*stride,d=Math.hypot(px-L.x,py-L.y);
      let f=clamp((d-r*.23)/Math.max(.001,rr-r*.23),0,1);f=1-f*f*(3-2*f);
      const qx=(px-L.x)*.022*detail,qy=(py-L.y)*.022*detail,index=gy*cols+gx;
      const n1=noise(qx+t*.12,qy-t*.66)*.65+noise(qx*2.6-t*.24,qy*2.6-t*.93)*.35;
      const n2=noise(qx+31.7,qy-t*.42)*.58+noise(qx*2.1+4.91,qy*2.1+t*.36)*.42;
      dxs[index]=(n1-.5)*2*amount*f;dys[index]=(n2-.5)*2*amount*f*vertical;
    }
    for(let y=0;y<h;y++){
      const gy=Math.floor(y/stride),v=y/stride-gy,row=gy*cols;
      for(let x=0;x<w;x++){
        const gx=Math.floor(x/stride),u=x/stride-gx,i=row+gx;
        const dx=(dxs[i]*(1-u)+dxs[i+1]*u)*(1-v)+(dxs[i+cols]*(1-u)+dxs[i+cols+1]*u)*v;
        const dy=(dys[i]*(1-u)+dys[i+1]*u)*(1-v)+(dys[i+cols]*(1-u)+dys[i+cols+1]*u)*v;
        const sx=left+x+dx,sy=top+y+dy,di=(y*w+x)*4;
        if(sx<0||sy<0||sx>=iw-1||sy>=ih-1)continue;
        const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,j=(iy*iw+ix)*4;
        const j1=j+4,j2=j+iw*4,j3=j2+4;
        const a0=(1-fx)*(1-fy)*src[j+3],a1=fx*(1-fy)*src[j1+3],a2=(1-fx)*fy*src[j2+3],a3=fx*fy*src[j3+3],alpha=a0+a1+a2+a3;
        if(alpha<.01)continue;
        dst[di]=(src[j]*a0+src[j1]*a1+src[j2]*a2+src[j3]*a3)/alpha;
        dst[di+1]=(src[j+1]*a0+src[j1+1]*a1+src[j2+1]*a2+src[j3+1]*a3)/alpha;
        dst[di+2]=(src[j+2]*a0+src[j1+2]*a1+src[j2+2]*a2+src[j3+2]*a3)/alpha;
        dst[di+3]=alpha;
      }
    }
    oq.putImageData(im,0,0);
    ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(left,top,w,h);ctx.clip('evenodd');
    ctx.drawImage(foregroundBuffer,0,0,W,H);ctx.restore();
    ctx.drawImage(heatCpuOutput,left,top,w,h);

  }
  // Photographic dust. All visible fine structure is measured Hubble image data.
  // Tone mapping and a broad feathered mask remove the galaxy nucleus and outer photo edge.
  function prepareArms(){
    if(!dustPhoto.naturalWidth)return false;
    const plain=brightHome()&&isStar(),key=[N('arms.detail'),N('dust.warmth'),plain].join('|');
    if(M.armsKey===key)return true;M.armsKey=key;
    const q=armsBuffer.getContext('2d',{willReadFrequently:true}),n=armsBuffer.width;
    q.clearRect(0,0,n,n);q.drawImage(dustPhoto,0,0,n,n);
    const im=q.getImageData(0,0,n,n),d=im.data;
    // Keep the photographed dust, but replace the galaxy nucleus with actual
    // neighboring gas texture. No radial hole or bright/dark disc on the home page.
    let low=null,mean=0;
    if(plain){
      const original=new Uint8ClampedArray(d);
      const mix=(a,b,t)=>a+(b-a)*t;
      let total=0,count=0;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=4*(y*n+x),r=Math.hypot(x-n/2,y-n/2)/(n/2);
        let a=clamp((r-.12)/.27,0,1);a=a*a*(3-2*a);
        if(a<1){
          const j=4*((y+Math.round(n*.12))*n+x+Math.round(n*.29));
          for(let c=0;c<3;c++)d[i+c]=mix(original[j+c],original[i+c],a);
        }
        if(r>.32&&r<.72){total+=(d[i]*.26+d[i+1]*.56+d[i+2]*.18)/255;count++;}
      }
      mean=total/Math.max(1,count);
      q.putImageData(im,0,0);
      const blur=makeCanvas(n,n),b=blur.getContext('2d',{willReadFrequently:true});
      b.filter='blur('+Math.round(n*.065)+'px)';b.drawImage(armsBuffer,0,0);b.filter='none';
      low=b.getImageData(0,0,n,n).data;
    }
    const smooth=(a,b,x)=>{let v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v);};
    const warm=N('dust.warmth'),detail=N('arms.detail');
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x),r=Math.hypot((x-n/2)/(n/2),(y-n/2)/(n/2));
      const lum=(d[i]*.26+d[i+1]*.56+d[i+2]*.18)/255;
      const a=plain?1-smooth(.67,1,r):(1-smooth(.58,1,r))*smooth(.035,.25,r);
      const local=low?(low[i]*.26+low[i+1]*.56+low[i+2]*.18)/255:lum;
      // Flatten broad exposure variations, retaining real wisps and fine dust.
      const neutral=plain?mean+(lum-local)*(.76+detail*.37)+(local-mean)*.16:lum;
      const tone=Math.pow(clamp((neutral-.055)/.945,0,1),1.05+detail*.75);
      const heat=plain?.72:1-.58*r;
      d[i]=Math.min(255,255*tone*(1.34+.37*heat));
      d[i+1]=Math.min(255,255*tone*(1.05+.22*heat-.13*warm));
      d[i+2]=Math.min(255,255*tone*(.90+.08*heat-.24*warm));
      d[i+3]=Math.round(255*a);
    }
    prepareGasTile(d,n);
    q.putImageData(im,0,0);
    // Sample the actual bright gas lanes to distribute physical debris among them.
    const rand=seeded(783),samples=[];
    for(let k=0;k<45000&&samples.length<1200;k++){
      const x=rand()*2-1,y=rand()*2-1,r=Math.hypot(x,y);
      if(r<.12||r>.96)continue;
      const i=4*(Math.floor((y+1)*.5*(n-1))*n+Math.floor((x+1)*.5*(n-1)));
      if(rand()<d[i]/255*d[i+3]/255*.75)samples.push({x,y});
    }
    M.photoPoints=samples;
    return true;
  }
  // Animate the photograph itself: rotate continuously and advect its real gas
  // texture through a smooth multi-scale displacement field. No added line art.
  const gasWarpCanvas=makeCanvas(640,640),gasCpu=makeCanvas(360,360),gasTile=makeCanvas(512,512);
  // Never rotate a pre-cut transparent image: its invisible black edge becomes
  // a bright/dark curved seam when sampled as RGB. Make an opaque photographic
  // tile, overlapping opposite edges with a broad smooth crossfade.
  function gasTileAxis(u,n){
    const overlap=.25,base=u*(1-overlap),k=clamp(base/overlap,0,1),w=k*k*(3-2*k);
    return [Math.min(n-1,Math.round(base*(n-1))),Math.min(n-1,Math.round((base+1-overlap)*(n-1))),w];
  }
  function prepareGasTile(src,n){
    const q=gasTile.getContext('2d',{willReadFrequently:true}),m=gasTile.width,im=q.createImageData(m,m),out=im.data;
    const axes=Array.from({length:m},(_,i)=>gasTileAxis(i/(m-1),n));
    for(let y=0;y<m;y++){const [ya,yb,wy]=axes[y];for(let x=0;x<m;x++){
      const [xa,xb,wx]=axes[x],a=(ya*n+xa)*4,b=(ya*n+xb)*4,c=(yb*n+xa)*4,d=(yb*n+xb)*4,j=(y*m+x)*4;
      for(let k=0;k<3;k++)out[j+k]=(src[a+k]*wx+src[b+k]*(1-wx))*wy+(src[c+k]*wx+src[d+k]*(1-wx))*(1-wy);
      out[j+3]=255;
    }}
    q.putImageData(im,0,0);
  }
  function gasEnvelope(u,v,plain){
    const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
    const r=Math.hypot(u-.5,v-.5)*2;
    return (1-smooth(plain?.67:.58,1,r))*(plain?1:smooth(.035,.25,r));
  }
  let gasGPU=null,gasGPUFailed=false,gasWarpKey='',gasCpuSource=null,gasCpuKey='';
  function setupGasGPU(){
    if(gasGPU||gasGPUFailed)return gasGPU;
    try{
      const gl=gasWarpCanvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)throw Error('WebGL unavailable');
      const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
      const vs=shader(gl.VERTEX_SHADER,'attribute vec2 position;varying vec2 uv;void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}');
      const fs=shader(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 uv;uniform sampler2D photo;uniform float time,amount,scale,density,shear,phase,plain;uniform vec2 pivot;uniform float dayMix;uniform vec3 ambient;uniform vec4 lightPos[3];uniform vec3 lightRGB[3];
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
      float eddy(vec2 p){return noise(p)*.7+noise(p*2.13+vec2(7.3,3.1))*.3-.5;}
      void main(){vec2 p=uv-pivot;float r=length(p);float t=time;float a=phase+shear*(1.-smoothstep(.02,.9,r))*sin(t*.15+.7);float cs=cos(a),sn=sin(a);p=vec2(p.x*cs-p.y*sn,p.x*sn+p.y*cs);
       vec2 q=p*scale*8.;
       vec2 d=vec2(eddy(q+vec2(t*.45,-t*.19)),eddy(q+vec2(17.-t*.23,31.+t*.37)));
       vec2 sampleUV=fract(p+pivot+d*amount*.16);
       vec4 c=texture2D(photo,sampleUV);vec3 rgb=1.-pow(max(vec3(.0001),1.-c.rgb),vec3(max(.001,density)));
       float radius=length(uv-.5)*2.;float envelope=(1.-smoothstep(mix(.58,.67,plain),1.,radius))*mix(smoothstep(.035,.25,radius),1.,plain);
       vec3 scatter=ambient;for(int i=0;i<3;i++){vec2 q=(uv-lightPos[i].xy)/max(lightPos[i].zw,vec2(.001));scatter+=lightRGB[i]*exp(-1.7*dot(q,q));}
       float lum=dot(rgb,vec3(.299,.587,.114));rgb=clamp(rgb*dayMix+lum*scatter,0.,1.);
       gl_FragColor=vec4(rgb,envelope*min(1.,density));}`);
      const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const attr=gl.getAttribLocation(prog,'position');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
      const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      const u=Object.fromEntries(['photo','time','amount','scale','density','shear','phase','plain','pivot','dayMix','ambient','lightPos[0]','lightRGB[0]'].map(k=>[k,gl.getUniformLocation(prog,k)]));gl.uniform1i(u.photo,0);gasGPU={gl,prog,tex,u,photoKey:null};return gasGPU;
    }catch(e){gasGPUFailed=true;return null;}
  }
  function gasFlowTexture(px,py,lighting={day:1,ambient:[0,0,0],positions:new Array(12).fill(0),colors:new Array(9).fill(0)}){
    const amount=N('gas.turbulence'),scale=N('gas.eddyScale'),density=N('gas.density'),shear=N('gas.shear'),time=M.gasTime||0,phase=armAngle();
    const plain=brightHome()&&isStar();
    const key=[M.armsKey,Math.floor(time*20),Math.round(phase*240),px.toFixed(3),py.toFixed(3),amount,scale,density,shear,...[lighting.day,...lighting.ambient,...lighting.positions,...lighting.colors].map(v=>Math.round(v*400))].join('|'),gp=setupGasGPU();
    if(gp&&!gp.gl.isContextLost())try{
      if(key!==gasWarpKey){const {gl,prog,tex,u}=gp;gl.useProgram(prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
        if(gp.photoKey!==M.armsKey){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,gasTile);gp.photoKey=M.armsKey;}
        gl.viewport(0,0,640,640);gl.uniform1f(u.time,time);gl.uniform1f(u.amount,amount);gl.uniform1f(u.scale,scale);gl.uniform1f(u.density,density);gl.uniform1f(u.shear,shear);gl.uniform1f(u.phase,phase);gl.uniform1f(u.plain,brightHome()&&isStar()?1:0);gl.uniform2f(u.pivot,px,1-py);gl.uniform1f(u.dayMix,lighting.day);gl.uniform3fv(u.ambient,lighting.ambient);gl.uniform4fv(u['lightPos[0]'],lighting.positions);gl.uniform3fv(u['lightRGB[0]'],lighting.colors);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gasWarpKey=key;}
      return gasWarpCanvas;
    }catch(e){gasGPU=null;gasGPUFailed=true;}
    // Low-resolution continuous canvas resampling for browsers without WebGL.
    const n=gasCpu.width,q=gasCpu.getContext('2d',{willReadFrequently:true});
    if(gasCpuKey!==M.armsKey){q.clearRect(0,0,n,n);q.drawImage(gasTile,0,0,n,n);gasCpuSource=q.getImageData(0,0,n,n).data;gasCpuKey=M.armsKey;gasWarpKey='';}
    if(key!==gasWarpKey){const im=q.createImageData(n,n),out=im.data,source=gasCpuSource,si=Math.sin,co=Math.cos,fade=clamp(density,0,1),lookup=Array.from({length:256},(_,i)=>Math.round(255*(1-Math.pow(1-i/255,Math.max(.001,density)))));
      const frac=v=>v-Math.floor(v),hash=(x,y)=>frac(si(x*127.1+y*311.7)*43758.5453),mix=(a,b,t)=>a+(b-a)*t;
      const noise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),u=frac(x),v=frac(y),a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(ix,iy),hash(ix+1,iy),a),mix(hash(ix,iy+1),hash(ix+1,iy+1),a),b);};
      const eddy=(x,y)=>noise(x,y)*.7+noise(x*2.13+7.3,y*2.13+3.1)*.3-.5;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){let u=x/(n-1)-px,v=y/(n-1)-py,r=Math.hypot(u,v),a=-phase-shear*(1-clamp(r/.9,0,1))*si(time*.15+.7),cs=co(a),sn=si(a);[u,v]=[u*cs-v*sn,u*sn+v*cs];
        const qx=u*scale*8,qy=v*scale*8,dx=eddy(qx+time*.45,qy+time*.19),dy=eddy(qx+17-time*.23,qy-31-time*.37);
        const sx=frac(u+px+dx*amount*.16)*(n-1),sy=frac(v+py+dy*amount*.16)*(n-1),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,src=(iy*n+ix)*4,dst=(y*n+x)*4;
        const right=src+4,down=src+4*n;
        for(let k=0;k<3;k++)out[dst+k]=lookup[Math.round(mix(mix(source[src+k],source[right+k],fx),mix(source[down+k],source[down+4+k],fx),fy))];
        if(lighting.day!==1||lighting.colors.some(v=>v>0)||lighting.ambient.some(v=>v>0)){
          const lum=(out[dst]*.299+out[dst+1]*.587+out[dst+2]*.114),scat=lighting.ambient.slice();
          for(let i=0;i<3;i++){const j=i*4,dx=(x/(n-1)-lighting.positions[j])/Math.max(.001,lighting.positions[j+2]),dy=(1-y/(n-1)-lighting.positions[j+1])/Math.max(.001,lighting.positions[j+3]),f=Math.exp(-1.7*(dx*dx+dy*dy));for(let k=0;k<3;k++)scat[k]+=lighting.colors[i*3+k]*f;}
          for(let k=0;k<3;k++)out[dst+k]=clamp(out[dst+k]*lighting.day+lum*scat[k],0,255);
        }
        out[dst+3]=Math.round(255*gasEnvelope(x/(n-1),y/(n-1),plain)*fade);}
      q.putImageData(im,0,0);gasWarpKey=key;}
    return gasCpu;
  }
  function armAngle(){return noMotion&&!M.previewControl?.sceneRate?0:(M.gasAngle||0);}
  function advanceGas(dt){if(noMotion&&!M.previewControl?.sceneRate)return;if(N('gas.spinOn'))M.gasAngle=((M.gasAngle||0)+dt*(N('gas.spinRate')*Math.PI/180*(1+N('arms.speed')*.01))*(N('gas.direction')==='reverse'?-1:1))%tau;M.gasTime=(M.gasTime||0)+dt*N('gas.turbulenceSpeed');}
  function dustDimensions(W,H){return {w:W*N('dust.width')*1.23*N('arms.stretchX'),h:H*.81*N('camera.tilt')*N('dust.depth')*.62*N('arms.stretchY')*(brightHome()?N('home.dustHeight'):1)};}
  function dustCenter(L,H){return brightHome()?H*N('home.dustCenter'):L.y+H*.025;}
  const gasDirectCanvas=makeCanvas(640,640),gasDirectLight=makeCanvas(640,640);
  function lunarGasLighting(lighting){
    const day=clamp(lighting.day,0,2),night=1-clamp(day,0,1),visibility=N('cycle.nightDustVisibility'),warm=N('dust.warmth');
    const sun=[1,.90-.15*warm,.77-.20*warm],ambient=rgbOf(N('cycle.nightColor'));
    return {day,night,base:sun.map((v,i)=>clamp(v*day+ambient[i]*night*(.08+N('cycle.nightAmbient')*.65)*visibility,0,1)),
      colors:lighting.colors.map((v,i)=>v*(i<3?1:.90))};
  }
  function directGasTexture(lighting,px,py){
    if(!gasPhoto.naturalWidth)return null;
    const n=gasDirectCanvas.width,q=gasDirectCanvas.getContext('2d'),l=gasDirectLight.getContext('2d'),r=n/2,phase=armAngle(),time=M.gasTime||0,amount=N('gas.turbulence'),eddy=N('gas.eddyScale'),shear=N('gas.shear'),density=N('gas.density'),L=lunarGasLighting(lighting);
    q.clearRect(0,0,n,n);
    // Rotate the original photographic gas, with a continuous secondary eddy
    // displacement under the existing speed, density and turbulence controls.
    q.save();q.translate(r,r);q.rotate(phase);const size=n*1.65,iw=gasPhoto.naturalWidth,ih=gasPhoto.naturalHeight;
    q.filter='grayscale(1) contrast('+(.78+N('arms.detail')*.35)+') brightness('+Math.min(2,.55+density*.48)+')';q.drawImage(gasPhoto,iw*.05,ih*.02,iw*.9,ih*.38,-size/2,-size/2,size,size);q.restore();
    if(amount>.001){q.save();q.globalAlpha=clamp(amount*.48,0,.75);q.translate(r+Math.sin(time*.34)*n*.06*amount,r+Math.cos(time*.27)*n*.06*amount);q.rotate(phase+Math.sin(time*.21)*shear*.18);const z=size*(1+.12*eddy);q.filter='grayscale(1)';q.drawImage(gasPhoto,iw*.05,ih*.02,iw*.9,ih*.38,-z/2,-z/2,z,z);q.restore();}
    // Compose the original displacement material into the SAME gas field at
    // all hours, using neutral illumination. A light-source change cannot
    // change the material, pivot, geometry, photo opacity or turbulence.
    if(!M.gasDetailFailed)try{if(prepareArms()){
      q.save();q.globalAlpha=.45;q.globalCompositeOperation='screen';q.filter='grayscale(1)';
      q.drawImage(gasFlowTexture(px,py),0,0,n,n);q.restore();
    }}catch(e){M.gasDetailFailed=true;}
    // Light field multiplies the actual cloud texture rather than painting an
    // opaque blue sheet. Both moons cast their own moving color and reach.
    l.globalCompositeOperation='source-over';l.fillStyle='rgb('+L.base.map(v=>Math.round(v*255)).join(',')+')';l.fillRect(0,0,n,n);l.globalCompositeOperation='lighter';
    for(let i=0;i<3;i++){const col=L.colors.slice(i*3,i*3+3),power=Math.max(...col);if(power<.001)continue;const j=i*4,x=lighting.positions[j]*n,y=(1-lighting.positions[j+1])*n,rx=Math.max(1,lighting.positions[j+2]*n),ry=Math.max(1,lighting.positions[j+3]*n),color='#'+col.map(v=>Math.round(clamp(v/power,0,1)*255).toString(16).padStart(2,'0')).join('');
      l.save();l.translate(x,y);l.scale(rx,ry);const g=l.createRadialGradient(0,0,0,0,0,1.8);g.addColorStop(0,holoRGBA(color,clamp(power,0,1)));g.addColorStop(.45,holoRGBA(color,clamp(power*.65,0,1)));g.addColorStop(1,holoRGBA(color,0));l.fillStyle=g;l.fillRect(-1.8,-1.8,3.6,3.6);l.restore();}
    l.globalCompositeOperation='source-over';
    q.globalCompositeOperation='multiply';q.drawImage(gasDirectLight,0,0);q.globalCompositeOperation='destination-in';const g=q.createRadialGradient(r,r,r*.67,r,r,r);g.addColorStop(0,'#fff');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(0,0,n,n);q.globalCompositeOperation='source-over';return gasDirectCanvas;
  }
  function gasPlacement(W,H,L){
    const {w,h}=dustDimensions(W,H),roll=N('camera.roll')*Math.PI/180,center=dustCenter(L,H),starPivot=brightHome()&&isStar();
    // The material is anchored to the authored scene, not whichever
    // celestial source happens to be brightest.
    const anchorX=M.lighting?.enabled?W*N('light.x'):L.x,dx=starPivot?0:L.x-anchorX,dy=starPivot?H*N('home.starY')-center:L.y-center,cs=Math.cos(roll),sn=Math.sin(roll);
    return {w,h,roll,center,anchorX,px:.5+(starPivot?(dx*cs+dy*sn)/w:0),py:.5+(starPivot?(-dx*sn+dy*cs)/h:0)};
  }
  function drawArms(ctx,W,H,L,materialLighting=null){
    if(!N('arms.on')||N('gas.density')<=.001)return;
    const {w,h,roll,center,anchorX,px,py}=gasPlacement(W,H,L),n=armsBuffer.width;
    ctx.save();ctx.translate(anchorX,center);ctx.rotate(roll);ctx.scale(w/n,h/n);
    ctx.globalAlpha=clamp(N('arms.strength')*N('dust.strength')*N('dust.texture')*(brightHome()?1.35:1),0,1);ctx.globalCompositeOperation='screen';
    const lighting=materialLighting||dustLights(W,H,anchorX,center,w,h,roll),direct=directGasTexture(lighting,px,py),opacity=ctx.globalAlpha;
    if(direct){ctx.globalAlpha=opacity*Math.min(1,N('gas.density'));ctx.drawImage(direct,-n/2,-n/2,n,n);}
    ctx.globalAlpha=opacity;
    ctx.restore();
  }
  function drawPlane(ctx,W,H,L){
    if(!N('dust.on'))return;
    drawArms(ctx,W,H,L);
    const C=M.lighting,lights=C?.enabled?C.lights:[{...L,color:'#ffc17a',power:1,reach:W*N('light.reach')}];
    for(const S of lights){ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(S.x,S.y+H*.025);ctx.rotate(N('camera.roll')*Math.PI/180);ctx.scale(1,N('camera.tilt')*.49);
      const haze=N('light.haze')*N('dust.strength')*(S.power||0);
      fillRadial(ctx,0,0,S.reach,[[0,holoRGBA(S.color,clamp(haze*.55,0,1))],[.3,holoRGBA(S.color,clamp(haze*.25,0,1))],[1,holoRGBA(S.color,0)]]);ctx.restore();}
  }
  const cloudMaterial=makeCanvas(402,874);
  function atmosphereLight(C){
    const day=clamp(C.day,0,1),night=1-day,visibility=N('cycle.nightDustVisibility');
    const ambient=clamp(N('cycle.nightAmbient')*.60*visibility*night,0,1);
    const tint=N('cycle.moonTint'),neutralize=(col,amount)=>{const peak=Math.max(...col,.0001);return col.map(v=>1+(v/peak-1)*amount);};
    const hue=neutralize(rgbOf(N('cycle.nightGasColor')),N('cycle.nightGasHue'));
    const mixHue=col=>col.map((v,i)=>v*(day+night*hue[i]));
    const residual=clamp((C.starResidual||0)*visibility,0,1);
    return {base:[1,1,1],nightHue:N('cycle.nightGasColor'),nightHueAmount:night*N('cycle.nightGasHue'),dayHue:N('cycle.dayGasColor'),dayHueAmount:day*N('cycle.dayGasHue'),ambientColor:N('cycle.nightColor'),ambientAmount:ambient*tint,
      moon:C.moons.map(m=>({x:m.x,y:m.y,reach:m.reach,power:clamp((m.power+(m.emission||0))*N('cycle.dustLight')*visibility*.58,0,2),color:mixHue(neutralize(rgbOf(m.color),tint))})),
      star:{x:C.shadowSun.x,y:C.shadowSun.y,reach:C.sun.reach,power:residual*.35,color:hue}};
  }
  function applyAtmosphereHue(q,W,H,light){
    q.save();q.globalCompositeOperation='color';
    for(const [color,amount] of [[light.dayHue,light.dayHueAmount],[light.nightHue,light.nightHueAmount],[light.ambientColor,light.ambientAmount]]){
      if(amount<=0)continue;q.globalAlpha=clamp(amount,0,1);q.fillStyle=color;q.fillRect(0,0,W,H);
    }
    // Local moonlight and the residual star affect hue only, not the
    // underlying cloud density or luminance. Their strengths remain editable.
    for(const m of [...light.moon,light.star]){
      if(m.power<.001)continue;
      const hex='#'+m.color.map(v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0')).join(''),reach=Math.max(m.reach,1);
      q.globalAlpha=1;const a=clamp(m.power*N('cycle.moonTint')*.35,0,1);
      if(a>.001)fillRadial(q,m.x,m.y,reach*1.65,[[0,holoRGBA(hex,a)],[.45,holoRGBA(hex,a*.66)],[1,holoRGBA(hex,0)]]);
    }
    q.restore();
  }
  // Keep the existing color and density controls independent. This scales
  // only the finished atmospheric light contribution, not the sky, icons,
  // moons, star, geometry, texture or shadow settings.
  function nightGasBrightnessFactor(C,W,H){
    if(!C?.enabled)return 1;
    const night=clamp(N('cycle.nightGasBrightness'),0,1);
    const radius=Math.max(1,W*N('home.starSize')*.5);
    const x=C.sun.x,y=C.sun.y;
    const edge=Math.min(x+radius,W-x+radius,y+radius,H-y+radius);
    // Ease out as the solar disc leaves the visible frame, instead of
    // keeping a daytime-bright cloud layer after the star has gone.
    const direct=cycleSmooth(0,radius,edge);
    const daylight=clamp(C.day,0,1)*direct;
    return night+(1-night)*daylight;
  }
  function drawUnifiedAtmosphere(ctx,W,H,C,now){
    // Distant sky is unchanged; generate the precise daytime haze and gas
    // together on one material plane, then illuminate that SAME plane.
    drawSky(ctx,W,H,true,now);
    if(cloudMaterial.width!==W||cloudMaterial.height!==H){cloudMaterial.width=W;cloudMaterial.height=H;}
    const q=cloudMaterial.getContext('2d'),strength=N('home.illumination')*clamp(N('cycle.sunPower'),0,1);
    q.globalCompositeOperation='source-over';q.globalAlpha=1;q.fillStyle='#000';q.fillRect(0,0,W,H);
    const g=q.createLinearGradient(0,0,W*.65,H);
    g.addColorStop(0,'rgba(247,222,183,'+strength*.88+')');g.addColorStop(.38,'rgba(230,203,165,'+strength*.88+')');g.addColorStop(.73,'rgba(205,177,140,'+strength*.82+')');g.addColorStop(1,'rgba(190,164,132,'+strength*.78+')');
    q.globalCompositeOperation='screen';q.fillStyle=g;q.fillRect(0,0,W,H);
    if(N('dust.on')){
      const p=gasPlacement(W,H,C.sun),actual=dustLights(W,H,p.anchorX,p.center,p.w,p.h,p.roll);
      const dayMaterial={day:clamp(N('cycle.sunPower'),0,2),ambient:[0,0,0],positions:actual.positions,colors:new Array(9).fill(0)};
      if(N('cycle.sunColor')!=='#ffcf98')for(let i=0;i<3;i++)dayMaterial.colors[i]=rgbOf(N('cycle.sunColor'))[i]*N('cycle.sunPower')*.35;
      drawArms(q,W,H,C.sun,dayMaterial);
      // Keep the original daytime light haze and position, independently of the gas material.
      if(C.sun.power>.001){q.save();q.globalCompositeOperation='screen';q.translate(C.sun.x,C.sun.y+H*.025);q.rotate(N('camera.roll')*Math.PI/180);q.scale(1,N('camera.tilt')*.49);
        const haze=N('light.haze')*N('dust.strength')*C.sun.power;
        fillRadial(q,0,0,C.sun.reach,[[0,holoRGBA(C.sun.color,clamp(haze*.55,0,1))],[.3,holoRGBA(C.sun.color,clamp(haze*.25,0,1))],[1,holoRGBA(C.sun.color,0)]]);q.restore();}
    }
    // Hue and illumination are separate controls: hue never erases the
    // cloud structure. At night, fade the finished material's light energy.
    applyAtmosphereHue(q,W,H,atmosphereLight(C));
    ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=nightGasBrightnessFactor(C,W,H);ctx.drawImage(cloudMaterial,0,0,W,H);ctx.restore();
  }
  function drawStar(ctx,L,W,H){
    const id='ragnarok-solar',m=media[id];goClip(id);
    const v=m.video,i=N('light.motion')&&!noMotion&&v&&v.readyState>=2?v:m.still;
    const iw=i.videoWidth||i.naturalWidth,ih=i.videoHeight||i.naturalHeight;
    const dia=W*(brightHome()?N('home.starSize'):N('star.diameter')),size=dia*1.17,glow=N('star.glow')*(M.lighting?.enabled?M.lighting.day:1);
    M.g.hole={x:L.x,y:L.y,w:dia,h:dia};
    ctx.save();ctx.globalCompositeOperation='screen';
    fillRadial(ctx,L.x,L.y,dia*2.5,[[0,'rgba(255,229,181,'+glow*.82+')'],[.2,'rgba(255,171,75,'+glow*.46+')'],[.42,'rgba(249,119,30,'+glow*.16+')'],[1,'rgba(255,93,12,0)']]);
    if(iw&&ih){
      const q=starBuffer.getContext('2d'),n=starBuffer.width;
      q.clearRect(0,0,n,n);
      q.save();q.filter='brightness('+Math.max(.35,N('light.exposure')*1.34)+') saturate('+N('light.saturation')*.85+')';
      q.drawImage(i,0,0,iw,ih,0,0,n,n);q.restore();
      q.globalCompositeOperation='destination-in';
      const g=q.createRadialGradient(n/2,n/2,n*.41,n/2,n/2,n*.5);
      g.addColorStop(0,'#fff');g.addColorStop(1,'transparent');q.fillStyle=g;q.fillRect(0,0,n,n);
      q.globalCompositeOperation='source-over';
      ctx.drawImage(starBuffer,L.x-size/2,L.y-size/2,size,size);
    }
    ctx.restore();
  }
  function drawHole(ctx,L,W,H){
    if(isStar()){drawStar(ctx,L,W,H);return;}
    const id=activeSource(),m=media[id],config=clips.find(v=>v[0]===id)||clips[0];if(!m)return;
    goClip(id);
    let i=m.video;
    if(!N('light.motion')||noMotion||!i||i.readyState<2)i=m.still;
    const iw=i.videoWidth||i.naturalWidth,ih=i.videoHeight||i.naturalHeight;
    const baseSize=W*N('light.size'),hh=baseSize*.61*N('light.gasY');
    const size=baseSize*N('light.gasX')*(N('search.mode')==='integrated'?N('search.stretch'):1);
    M.g.hole={x:L.x,y:L.y,w:size*.62,h:hh};
    if(!iw||!ih)return;
    const q=lightBuffer.getContext('2d'),bw=lightBuffer.width,bh=lightBuffer.height;
    q.clearRect(0,0,bw,bh);
    // Lens center recentered from actual clip; avoid the letterbox.
    const crop=config[4],top=ih*crop,sourceH=ih*(1-2*crop);
    q.save();q.filter='brightness('+N('light.exposure')+') saturate('+N('light.saturation')+')';
    q.drawImage(i,0,top,iw,sourceH,bw*(.5-config[2]),bh*(.5-config[3]),bw,bh);
    q.restore();
    q.globalCompositeOperation='destination-in';
    q.save();q.translate(bw*.5,bh*.5);q.scale(bw*.5,bh*.5);
    const g=q.createRadialGradient(0,0,.05,0,0,1);
    g.addColorStop(0,'#fff');g.addColorStop(.52,'#fff');g.addColorStop(.78,'rgba(255,255,255,.65)');g.addColorStop(1,'rgba(255,255,255,0)');
    q.fillStyle=g;q.fillRect(-1,-1,2,2);q.restore();q.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(L.x,L.y);ctx.rotate(N('light.roll')*Math.PI/180);
    ctx.drawImage(lightBuffer,-size/2,-hh/2,size,hh);ctx.restore();
  }
  function actualRock(q,art,size){
    const a=ART.debris;
    if(art<6&&a){const c=crops[art];const ratio=c[2]/c[3],w=ratio>=1?size:size*ratio,h=ratio>=1?size/ratio:size;q.drawImage(a,...c,-w/2,-h/2,w,h);return true;}
    const i=ART[art===6?'home':'share'];if(i){q.drawImage(i,-size/2,-size/2,size,size);return true;}
    return false;
  }
  function solarCastRay(x,y,L){
    const dx=x-L.x,dy=y-L.y,d=Math.max(.001,Math.hypot(dx,dy));return {x:dx/d,y:dy/d};
  }
  function shadow(ctx,P,L,size,alpha=1){
    if(!N('shadow.on')||size<9)return;
    const dx=P.x-L.x,dy=P.y-L.y,dist=Math.hypot(dx,dy);if(dist<6)return;
    const a=Math.atan2(dy,dx),l=size*N('shadow.length')*(.72+Math.min(dist/(K.W*1.5),1.8))*(L.shadowLengthScale??1),w=size*.42;
    ctx.save();ctx.translate(P.x,P.y);ctx.rotate(a);
    const g=ctx.createLinearGradient(0,0,l,0);const op=N('shadow.strength')*alpha*(L.iconStrength??clamp((L.power??1)*(L.shadow??1),0,1));
    g.addColorStop(0,'rgba(0,0,0,'+op+')');g.addColorStop(.58,'rgba(0,0,0,'+op*.66+')');g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.filter='blur('+N('shadow.softness')*(L.shadowSoftnessScale??1)+'px)';
    ctx.beginPath();ctx.moveTo(-size*.07,-w/2);ctx.lineTo(l,-w*.12);ctx.lineTo(l,w*.12);ctx.lineTo(-size*.07,w/2);ctx.quadraticCurveTo(-size*.15,0,-size*.07,-w/2);ctx.fill();
    ctx.restore();
  }
  function drawRock(ctx,P,L,size,art,angle,dim=1,orb=false){
    art=Number(art);
    if(size<14) {
      ctx.save();ctx.globalAlpha=dim*.8;const C=M.lighting;if(C?.enabled&&C.day<1)ctx.filter='brightness('+Math.max(.25,C.day+(1-C.day)*(.35+lightAt(L,P.x,P.y)*.5))+')';ctx.translate(P.x,P.y);ctx.rotate(angle);
      actualRock(ctx,art,size);ctx.restore();return;
    }
    const q=rockBuffer.getContext('2d'),s=256;
    q.clearRect(0,0,s,s);q.save();q.translate(s/2,s/2);q.rotate(angle);
    if(orb){q.beginPath();q.arc(0,0,s*.37,0,tau);q.clip();}
    const ok=actualRock(q,art,orb?s*1.08:s*.83);q.restore();if(!ok)return;
    // Re-light the real silhouette from the same source point.
    const source=M.lighting?.enabled&&N('cycle.allObjectShadows')?M.lighting.shadowSun:L;
    const a=Math.atan2(source.y-P.y,source.x-P.x),vx=Math.cos(a),vy=Math.sin(a);
    q.globalCompositeOperation='source-atop';
    const g=q.createLinearGradient(s/2+vx*s*.48,s/2+vy*s*.48,s/2-vx*s*.48,s/2-vy*s*.48);
    const d=N('light.rockShade'),warm=N('light.rockGlow')*clamp(source.power??1,0,1)*Math.max(.28,1-Math.hypot(P.x-source.x,P.y-source.y)/K.H);
    g.addColorStop(0,holoRGBA(source.color||'#ffcc92',warm));g.addColorStop(.26,holoRGBA(source.color||'#e8b170',warm*.24));
    g.addColorStop(.49,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(2,4,10,'+d+')');
    q.fillStyle=g;q.fillRect(0,0,s,s);q.globalCompositeOperation='source-over';
    ctx.save();ctx.globalAlpha=dim;ctx.drawImage(rockBuffer,P.x-size*.6,P.y-size*.6,size*1.2,size*1.2);ctx.restore();
  }
  function makeObjects(t){
    const moving=N('fragments.motion')&&!noMotion,phase=moving?t*N('fragments.speed'):0, out=[];
    const count=Math.min(fragments.length,Math.round(N('fragments.density')));
    for(let idx=0;idx<count;idx++){
      const a=fragments[idx];
      let x=a.x+Math.sin(phase*.16*a.rate+a.phase)*.055,z=a.z+Math.cos(phase*.1+a.phase)*.016;
      let p=project(x,z);
      if(N('arms.on')&&N('fragments.followArms')&&(!brightHome()||idx%100<N('fragments.armMix')*100)){
        const point=M.photoPoints?.[idx]||{x:a.x*.62,y:a.z*.7};
        const u0=point.x+a.scatter*.08*N('fragments.spread'),v0=point.y+a.scatter*.035*N('fragments.spread');
        const theta=armAngle()+phase*.001*a.rate,roll=N('camera.roll')*Math.PI/180;
        const {w,h}=dustDimensions(K.W,K.H),L=starPosition(K.W,K.H),center=dustCenter(L,K.H),starPivot=brightHome()&&isStar();
        const u=u0+(starPivot?(center-L.y)*Math.sin(roll)*2/w:0),v=v0+(starPivot?(center-L.y)*Math.cos(roll)*2/h:0);
        const px=(u*Math.cos(theta)-v*Math.sin(theta))*w/2,py=(u*Math.sin(theta)+v*Math.cos(theta))*h/2;
        p={x:L.x+px*Math.cos(roll)-py*Math.sin(roll),y:(starPivot?L.y:center)+px*Math.sin(roll)+py*Math.cos(roll),s:Math.max(.38,1+v0*N('camera.depth'))};
        z=v0;
      }
      if(brightHome()&&(!N('fragments.followArms')||idx%100>=N('fragments.armMix')*100)){
        p={x:(a.x/2.66+.5)*K.W+Math.sin(phase*.16*a.rate+a.phase)*7,y:((a.z+.82)/2)*K.H+Math.cos(phase*.1+a.phase)*5,s:Math.max(.22,1+a.z*N('fragments.depth'))};z=a.z;
      }
      let size=Math.max(N('fragments.minSize'),Math.min(N('fragments.maxSize'),a.s*N('fragments.size')*p.s));
      out.push({p,size,art:a.art,rot:a.rot+phase*.035*a.rate,kind:'dust',z,alpha:N('fragments.opacity')});
    }
    if((!brightHome()||N('large.homeOn'))&&N('large.on'))for(const a of large.slice(0,N('large.count'))){
      const x=((a.x-phase*.022*a.rate+3.4*500)%3.4+3.4)%3.4-1.7;
      const p=project(x,a.z),size=a.s*N('large.size')*p.s;
      out.push({p,size,art:a.art,rot:a.rot+(N('large.rotate')?phase*.06*a.rate:0),kind:'large',z:a.z,alpha:.55});
    }
    if(brightHome())return out.sort((a,b)=>a.z-b.z);
    for(const a of categories){
      if(!N('node.'+a.id+'.on'))continue;
      const z=N('node.'+a.id+'.z'),x=N('node.'+a.id+'.x'),p=project(x,z);
      const size=N('node.'+a.id+'.size')*N('nodes.scale')*p.s;
      out.push({p,size,art:N('node.'+a.id+'.art'),rot:N('node.'+a.id+'.rot')*Math.PI/180,orb:N('node.'+a.id+'.orb'),kind:'node',z,alpha:1,a});
    }
    return out.sort((a,b)=>a.z-b.z);
  }
  function drawLabels(ctx,objects){
    if(!N('nodes.labels'))return;
    ctx.save();ctx.textAlign='center';ctx.textBaseline='top';
    for(const o of objects.filter(o=>o.kind==='node')){
      const sz=N('nodes.font')*Math.max(.9,Math.min(1.12,o.p.s)),y=o.p.y+o.size*.5+3;
      ctx.font='600 '+sz+'px Inter, system-ui, sans-serif';ctx.fillStyle=N('nodes.labelColor');ctx.shadowColor='#000';ctx.shadowBlur=4;ctx.fillText(o.a.label,o.p.x,y);
    }
    ctx.restore();
  }
  function drawHomeHeader(ctx,W,H,L){
    const y=H*N('home.brandY'),x=W*N('home.brandX'),fs=N('home.brandFont'),txt=N('home.brandText');
    ctx.save();ctx.font='700 '+fs+'px Georgia,serif';
    const tw=ctx.measureText(txt).width,bw=N('home.logoSize'),bx=W*N('home.logoX'),by=H*N('home.logoY');
    M.g.brand=N('home.brand')?{x,y,w:tw+6,h:fs*1.35}:null;M.g.logo=N('home.logoOn')?{x:bx,y:by,w:bw,h:bw}:null;
    if(N('home.logoOn')&&brand.naturalWidth){
      ctx.save();ctx.translate(bx,by);ctx.rotate(N('home.logoRot')*Math.PI/180);ctx.globalAlpha=N('home.logoOpacity');
      if(M.lighting?.enabled&&N('shadow.on')&&N('cycle.allObjectShadows')){const S=M.lighting.shadowSun,r=solarCastRay(bx,by,S);ctx.shadowColor=holoRGBA('#18110b',S.iconStrength*.65);ctx.shadowBlur=N('shadow.softness')*(S.shadowSoftnessScale??1);ctx.shadowOffsetX=r.x*bw*.11;ctx.shadowOffsetY=r.y*bw*.11;}
      ctx.drawImage(brand,-bw/2,-bw/2,bw,bw);ctx.restore();
    }
    if(!N('home.brand')){ctx.restore();return;}
    const q=letterBuffer.getContext('2d'),cw=letterBuffer.width,ch=letterBuffer.height;
    q.clearRect(0,0,cw,ch);q.save();q.font='700 '+fs*2+'px Georgia,serif';q.textAlign='center';q.textBaseline='middle';
    q.shadowColor='rgba(16,9,4,.75)';q.shadowBlur=N('home.brandShadow')*2;
    if(M.lighting?.enabled&&N('shadow.on')&&N('cycle.allObjectShadows')){const S=M.lighting.shadowSun,r=solarCastRay(x,y,S),a=-N('home.brandRot')*Math.PI/180,amount=N('home.brandShadow')*.70;
      q.shadowOffsetX=(r.x*Math.cos(a)-r.y*Math.sin(a))*amount;q.shadowOffsetY=(r.x*Math.sin(a)+r.y*Math.cos(a))*amount;q.shadowColor=holoRGBA('#100904',S.iconStrength*.75);}
    q.fillStyle=N('home.brandColor');q.fillText(txt,cw/2,ch/2);q.restore();
    ctx.translate(x,y);ctx.rotate(N('home.brandRot')*Math.PI/180);ctx.globalAlpha=N('home.brandOpacity');
    ctx.drawImage(letterBuffer,-cw/4,-ch/4,cw/2,ch/2);
    ctx.restore();
  }
  function drawHomeObjects(ctx,W,H,L){
    const nodes=[];
    for(const a of activeCategories()){
      const k='object.'+a.id+'.',p={x:W*N(k+'x'),y:H*N(k+'y'),s:1};
      const size=N(k+'size')*N('home.objectScale'),angle=N(k+'rot')*Math.PI/180;
      const o={p,size,a,kind:'node',z:N(k+'y')};nodes.push(o);
      const im=cleanObject(a.id);
      // Real photo cutout, with an independently projected soft shadow.
      if(im){
        ctx.save();ctx.translate(p.x,p.y);
        ctx.rotate(angle);
        const w=size,h=size;
        const shadowSource=M.lighting?.enabled?M.lighting.shadowSun:L,dx=p.x-shadowSource.x,dy=p.y-shadowSource.y,dist=Math.max(1,Math.hypot(dx,dy));
        const contactPower=shadowSource.iconStrength??clamp(shadowSource.power??1,0,1);
        const casts=N('shadow.on')&&N('home.remnantShadows')&&N(k+'castOn');
        ctx.shadowColor=holoRGBA('#23160e',casts?N('home.objectShadow')*contactPower:0);
        // The shadow stays attached to the cutout even when the far end of
        // the projection is soft. Contact and projection follow the same ray.
        ctx.shadowBlur=7;
        ctx.shadowOffsetX=6*dx/dist;
        ctx.shadowOffsetY=6*dy/dist;
        shadeHomeIcon(ctx,im,p,w,angle);ctx.restore();
      }
      if(N('nodes.labels')&&N(k+'labelOn')){
        const text=N(k+'labelText'),fontSize=N('home.labelSize')*N(k+'labelScale'),family=N(k+'labelFamily')==='shared'?N('home.labelFamily'):N(k+'labelFamily'),weight=N(k+'labelWeight')==='shared'?N('home.labelWeight'):N(k+'labelWeight');
        const lx=p.x+N(k+'labelX'),ly=p.y+size*.49+N(k+'labelGap');
        ctx.save();ctx.textAlign='center';ctx.textBaseline='top';ctx.font=weight+' '+fontSize+'px '+(family==='serif'?'Georgia,serif':family==='mono'?'ui-monospace,monospace':'system-ui,sans-serif');
        ctx.globalAlpha=N('home.labelOpacity')*N(k+'labelOpacity');ctx.fillStyle=N(k+'labelColorSource')==='custom'?N(k+'labelColor'):N('home.labelColor');
        ctx.shadowBlur=N('home.labelShadowBlur')*N(k+'labelShadowScale');ctx.shadowColor=holoRGBA(N('home.labelShadowColor'),N('home.labelShadowOpacity')*Math.min(1,N(k+'labelShadowScale')));
        ctx.shadowOffsetX=N('home.labelShadowX');ctx.shadowOffsetY=N('home.labelShadowY');
        if(M.lighting?.enabled&&N('cycle.allObjectShadows')){const S=M.lighting.shadowSun,r=solarCastRay(lx,ly,S),amount=Math.hypot(N('home.labelShadowX'),N('home.labelShadowY'));ctx.shadowOffsetX=r.x*amount;ctx.shadowOffsetY=r.y*amount;}
        const lines=[];if(N('home.labelWrap')){
          const maxWidth=N(k+'labelWidth')*N('home.labelWidth'),words=text.trim().split(/\s+/),fit=word=>{if(ctx.measureText(word).width<=maxWidth)return [word];const pieces=[];let part='';for(const char of word){if(part&&ctx.measureText(part+char).width>maxWidth){pieces.push(part);part='';}part+=char;}if(part)pieces.push(part);return pieces;};
          let line='';for(const word of words.flatMap(fit)){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>maxWidth){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);
        }else lines.push(text);
        const stride=fontSize*1.12;lines.forEach((line,i)=>ctx.fillText(line,lx,ly+i*stride));
        const lw=Math.max(0,...lines.map(line=>ctx.measureText(line).width)),lh=fontSize+(lines.length-1)*stride;
        if(text&&lines.length)o.labelBox={x:lx,y:ly+lh/2,w:lw+8,h:lh+8};ctx.restore();
      }
    }
    M.g.nodes=nodes;
  }
  const gazeMode=()=>brightHome()&&N('search.look')!=='capsule';
  const runeMode=()=>gazeMode()&&N('gaze.touchStyle')!=='void';
  const runeLayout=()=>{const t=M.gazeTime||0,bob=Math.sin(t*N('gaze.runeDriftSpeed'))*N('gaze.runeDrift');return {x:N('gaze.runeX'),y:N('gaze.runeY')+bob,size:N('gaze.runeRockSize')*N('gaze.runeScale'),labelY:N('gaze.runeY')+bob+N('gaze.runeRockSize')*N('gaze.runeScale')*.46+N('gaze.runeLabelGap')+N('gaze.titleFont')/2+N('gaze.titleY')-9};};
  function gazeStoneState(){
      const S=runeNav.defaults().rocks.home;
      Object.assign(S,{rotation:N('gaze.runeRotation'),lean:N('gaze.runeLean'),brightness:N('gaze.runeBrightness'),turn:N('gaze.runeTurn'),driftSpeed:N('gaze.runeDriftSpeed')});
      Object.assign(S.rune,{x:N('gaze.runeFaceX'),y:N('gaze.runeFaceY'),size:N('gaze.runeGlyphSize'),angle:N('gaze.runeAngle'),width:N('gaze.runeWidth'),depth:N('gaze.runeDepth'),slant:N('gaze.runeSlant'),height:N('gaze.runeHeight'),intensity:N('gaze.runeIntensity'),color:N('gaze.runeColor'),spread:N('gaze.runeGlow'),roughness:N('gaze.runeRoughness'),follow:N('gaze.runeFollow'),softness:N('gaze.runeSoftness'),pulse:N('gaze.runePulse'),pulseSpeed:N('gaze.runePulseSpeed')});
      Object.assign(S.cracks,{intensity:N('gaze.runeCracks'),spread:N('gaze.crackSpread'),recolor:N('gaze.runeRecolor'),color:N('gaze.crackColor')});
    return S;
  }
  function drawEyeStone(ctx){
    const p=runeLayout(),t=M.gazeTime||0;
    localDebris(ctx,'gaze.debris.',[p],p.x,p.y,N('gaze.debris.span'),t,false);
    if(treeReady()){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate((N('gaze.runeRotation')+Math.sin(t*.48)*N('gaze.runeTurn'))*Math.PI/180);
      ctx.globalAlpha=N('search.opacity')*N('gaze.runeOpacity');ctx.drawImage(treePreviewArt,-p.size*.5,-p.size*.5,p.size,p.size);ctx.restore();
    }else if(runeNav){
      const S=gazeStoneState();
      paintCarved(ctx,carvedAsset(N('gaze.runeSymbol')==='sketch'?'gazeSketch':'gaze',N('gaze.runeAsset')),S,p.x,p.y,p.size,t,N('search.opacity')*N('gaze.runeOpacity'),N('gaze.runeLayer'));
    }
    localDebris(ctx,'gaze.debris.',[p],p.x,p.y,N('gaze.debris.span'),t,true);
  }
  // Project the actual moving rock silhouette through the illuminated dust plane.
  // This shadow lives on the background, not the foreground or the text layer.
  const gazeShadowMask=makeCanvas(256,256),gazeShadowBeam=makeCanvas(160,352);
  function drawGazeShadow(ctx,L,W,H){
    if(!brightHome()||!isStar()||!N('dust.on')||!N('shadow.on')||!N('gaze.shadowOn')||!runeMode()||!N('gaze.runeOn')||!runeNav)return;
    const g=searchGeometry(L,W,H),p=runeLayout();if(!g)return;
    const asset=carvedAsset(N('gaze.runeSymbol')==='sketch'?'gazeSketch':'gaze',N('gaze.runeAsset'));
    if(!treeReady()&&!asset?.ready)return;
    const ux=p.x*Math.cos(g.angle)-p.y*Math.sin(g.angle),uy=p.x*Math.sin(g.angle)+p.y*Math.cos(g.angle);
    const P={x:g.x+ux,y:g.y+uy},dx=P.x-L.x,dy=P.y-L.y,dist=Math.hypot(dx,dy);if(dist<4)return;
    const angle=Math.atan2(dy,dx)+N('gaze.shadowAngle')*Math.PI/180,ax=Math.cos(angle),ay=Math.sin(angle);
    const len=p.size*N('gaze.shadowLength')*(.8+Math.min(dist/W,3)*.45)*(L.shadowLengthScale??1),width=p.size*N('gaze.shadowWidth');
    if(len<1||width<1)return;
    const m=gazeShadowMask.getContext('2d'),b=gazeShadowBeam.getContext('2d'),bw=gazeShadowBeam.width,bh=gazeShadowBeam.height;
    m.clearRect(0,0,256,256);m.save();m.translate(128,128);m.rotate(g.angle-angle+Math.PI/2);
    if(treeReady())m.drawImage(treePreviewArt,-110,-110,220,220);else asset.draw(m,gazeStoneState(),0,0,220,M.gazeTime||0,1,'rock');m.restore();
    paintDustShadow(ctx,P,angle,len,width,N('gaze.shadowDarkness')*N('search.opacity')*N('gaze.runeOpacity')*(L.iconStrength??clamp((L.power??1)*(L.shadow??1),0,1)),N('gaze.shadowSoftness')*(L.shadowSoftnessScale??1),N('gaze.shadowOffset'));
  }
  // The category remnants use exactly the same star-relative projection as
  // the Gaze stone. Each actual alpha silhouette creates its own dust shadow.
  function paintDustShadow(ctx,P,angle,len,width,opacity,softness,offset){
    if(len<1||width<1||opacity<=0)return;
    const b=gazeShadowBeam.getContext('2d'),bw=gazeShadowBeam.width,bh=gazeShadowBeam.height,
      ax=Math.cos(angle),ay=Math.sin(angle);
    b.clearRect(0,0,bw,bh);b.globalCompositeOperation='source-over';
    for(let i=0;i<=22;i++){
      const t=i/22,w=bw*(1-.20*t);
      b.drawImage(gazeShadowMask,(bw-w)/2,t*(bh-48)-5,w,52);
    }
    b.globalCompositeOperation='source-in';
    const fade=b.createLinearGradient(0,0,0,bh);
    fade.addColorStop(0,'rgba(24,16,11,.98)');fade.addColorStop(.36,'rgba(25,17,12,.80)');fade.addColorStop(.72,'rgba(30,21,16,.39)');fade.addColorStop(1,'rgba(35,25,19,0)');
    b.fillStyle=fade;b.fillRect(0,0,bw,bh);b.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(P.x+ax*offset,P.y+ay*offset);ctx.rotate(angle-Math.PI/2);
    ctx.globalAlpha=clamp(opacity,0,1);ctx.globalCompositeOperation='multiply';ctx.filter='blur('+softness+'px)';
    ctx.drawImage(gazeShadowBeam,-width/2,0,width,len);ctx.restore();
  }
  function categoryShadowProjection(a,L,W,H){
    const k='object.'+a.id+'.',P={x:W*N(k+'x'),y:H*N(k+'y')},size=N(k+'size')*N('home.objectScale'),dx=P.x-L.x,dy=P.y-L.y,dist=Math.hypot(dx,dy);
    if(dist<4||!N(k+'castOn'))return null;
    // In low light retain perceptible projected silhouettes; zero solar
    // shadow power is still zero, and noon retains the authored strength.
    const strength=L.iconStrength??Math.sqrt(clamp((L.power??1)*(L.shadow??1),0,1));
    return {P,angle:Math.atan2(dy,dx)+N('gaze.shadowAngle')*Math.PI/180+N(k+'castAngle')*Math.PI/180,
      len:size*N('gaze.shadowLength')*(.8+Math.min(dist/W,3)*.45)*N(k+'castLength')*(L.shadowLengthScale??1),
      width:size*N('gaze.shadowWidth')*N(k+'castWidth'),
      opacity:N('gaze.shadowDarkness')*N(k+'castDarkness')*strength,
      softness:N('gaze.shadowSoftness')*N(k+'castSoftness')*(L.shadowSoftnessScale??1),offset:N(k+'castOffset')};
  }
  function drawRemnantShadows(ctx,L,W,H){
    // Every actual icon cutout casts a shadow, independent of artwork style.
    if(!brightHome()||!isStar()||!N('shadow.on')||!N('home.remnantShadows'))return;
    for(const a of activeCategories()){
      const k='object.'+a.id+'.',projection=categoryShadowProjection(a,L,W,H);if(!projection||projection.opacity<=0)continue;
      const im=cleanObject(a.id);if(!im)continue;
      const {P,angle,len,width,opacity,softness,offset}=projection;
      const m=gazeShadowMask.getContext('2d');m.clearRect(0,0,256,256);m.save();m.translate(128,128);
      m.rotate(N(k+'rot')*Math.PI/180-angle+Math.PI/2);m.drawImage(im,-110,-110,220,220);m.restore();
      paintDustShadow(ctx,P,angle,len,width,opacity,softness,offset);
    }
  }
  const clamp01=v=>clamp(v,0,1);
  function gazeSmooth(a,b,x){const z=clamp01((x-a)/Math.max(.0001,b-a));return z*z*(3-2*z);}
  function gazeHash(x,y){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}
  function gazeNoise(x,y){
    const ix=Math.floor(x),iy=Math.floor(y),u=gazeSmooth(0,1,x-ix),v=gazeSmooth(0,1,y-iy);
    return (gazeHash(ix,iy)*(1-u)+gazeHash(ix+1,iy)*u)*(1-v)+(gazeHash(ix,iy+1)*(1-u)+gazeHash(ix+1,iy+1)*u)*v;
  }
  function maskGaze(){
    const tick=N('gaze.motion')&&!noMotion?Math.floor(M.time*12):0;
    const key=[tick,N('gaze.curve'),N('gaze.feather'),N('gaze.irregularity'),N('gaze.wisps'),N('gaze.rollSpeed'),N('gaze.roll'),N('gaze.leftTaper'),N('gaze.rightTaper'),N('gaze.rimColor'),N('gaze.rimStrength'),N('gaze.rimWidth'),!!dustPhoto.naturalWidth].join('|');
    if(M.gazeKey===key)return;M.gazeKey=key;
    const q=gazeMask.getContext('2d'),r=gazeRim.getContext('2d'),w=gazeMask.width,h=gazeMask.height;
    if(!M.gazePhoto&&dustPhoto.naturalWidth){
      const z=gazeTexture.getContext('2d',{willReadFrequently:true});
      z.drawImage(dustPhoto,0,0,gazeTexture.width,gazeTexture.height);M.gazePhoto=z.getImageData(0,0,gazeTexture.width,gazeTexture.height).data;
    }
    const m=q.createImageData(w,h),rim=r.createImageData(w,h),alpha=m.data,gas=rim.data;
    const phase=tick/12*N('gaze.rollSpeed'),roll=N('gaze.roll'),rough=N('gaze.irregularity'),feather=Math.max(.015,N('gaze.feather')),curve=N('gaze.curve'),wisps=N('gaze.wisps');
    const c=N('gaze.rimColor').replace('#',''),pr=parseInt(c.slice(0,2),16),pg=parseInt(c.slice(2,4),16),pb=parseInt(c.slice(4,6),16),rw=N('gaze.rimWidth');
    const photo=M.gazePhoto,tw=gazeTexture.width,th=gazeTexture.height;
    for(let py=0;py<h;py++)for(let px=0;px<w;px++){
      const x=(px/(w-1)-.5)*2.55,y=(py/(h-1)-.5)*3.35,ax=Math.abs(x);
      // Curl the sampling coordinate around the tips and advect actual photo detail.
      const tip=gazeSmooth(.55,1.2,ax),bend=roll*tip*.21*(x<0?-1:1);
      const nx=x+.13*Math.sin(y*2.5+phase*.24)*bend,ny=y+bend*(x<0?-1:1)*.7;
      const n1=gazeNoise(nx*5.2-phase*.17,ny*2.8+phase*.12),n2=gazeNoise(nx*13+phase*.28,ny*7-phase*.17);
      const tx=((Math.floor((nx*.34+.52+phase*.009)*tw)%tw)+tw)%tw,ty=((Math.floor((ny*.20+.5+phase*.005)*th)%th)+th)%th;
      const j=(ty*tw+tx)*4,lum=photo?(photo[j]*.26+photo[j+1]*.56+photo[j+2]*.18)/255:n2;
      const taper=x<0?N('gaze.leftTaper'):N('gaze.rightTaper'),stretch=1+tip*(taper-1)*.38;
      const cy=y-.07*(n1-.5)*rough-.09*tip*bend;
      const d=Math.pow(Math.pow(ax/stretch,curve)+Math.pow(Math.abs(cy),curve),1/curve)-1+((n1-.5)*.19+(n2-.5)*.10+(lum-.5)*.12)*rough;
      // Soft, uneven optical depth. No outline, no straight edges or rounded-rect UI.
      const f=feather*(1+.7*tip*wisps),hole=1-gazeSmooth(-f*.72,f*.64,d);
      const edge=Math.exp(-Math.pow(d/Math.max(.015,rw),2))*gazeSmooth(.17,.82,lum*.68+n2*.32);
      const wisp=gazeSmooth(.45,.92,n1)*gazeSmooth(.6,1,tip)*wisps*.22*Math.exp(-Math.pow((d-.05)/Math.max(.05,rw*1.8),2));
      const edgeFade=(1-gazeSmooth(.75,1,Math.abs(px/(w-1)-.5)*2))*(1-gazeSmooth(.76,1,Math.abs(py/(h-1)-.5)*2));
      const i=(py*w+px)*4;alpha[i]=alpha[i+1]=alpha[i+2]=255;alpha[i+3]=Math.round(255*clamp01(hole*(1-wisp*.36))*edgeFade);
      const tone=.68+.52*lum;gas[i]=Math.min(255,pr*tone);gas[i+1]=Math.min(255,pg*tone);gas[i+2]=Math.min(255,pb*tone);
      gas[i+3]=Math.round(255*clamp01((edge*.44+wisp)*N('gaze.rimStrength'))*edgeFade);
    }
    q.putImageData(m,0,0);r.putImageData(rim,0,0);
  }
  function drawEye(q,i,x,y,w,h){
    const im=guardianEyes[i];if(!im.naturalWidth)return;
    const e=eyeBuffer.getContext('2d');e.clearRect(0,0,eyeBuffer.width,eyeBuffer.height);
    e.save();e.filter='brightness('+N('gaze.eyeBrightness')+')';e.drawImage(im,0,0,eyeBuffer.width,eyeBuffer.height);e.restore();
    const tint=N('gaze.eyeTintStrength');if(tint>0){e.save();e.globalCompositeOperation='source-atop';e.globalAlpha=tint*.55;e.fillStyle=N('gaze.eyeTint');e.fillRect(0,0,eyeBuffer.width,eyeBuffer.height);e.restore();}
    q.save();q.translate(x,y);q.rotate((N('gaze.eyeTilt')+(i===0?N('gaze.leftEyeTilt'):N('gaze.rightEyeTilt')))*Math.PI/180);q.drawImage(eyeBuffer,-w/2,-h/2,w,h);q.restore();
  }
  function drawGazeVoid(ctx,L,W,H){
    if(!gazeMode()||(runeMode()&&N('gaze.touchStyle')==='rune'))return;const g=searchGeometry(L,W,H);if(!g)return;
    maskGaze();const q=gazeLayer.getContext('2d'),w=gazeLayer.width,h=gazeLayer.height;
    q.clearRect(0,0,w,h);q.fillStyle=N('gaze.voidColor');q.fillRect(0,0,w,h);
    // The opening exposes the dark deep-space photograph behind the warm foreground.
    const bg=ART[N('sky.photo')];if(bg){q.save();q.globalAlpha=N('gaze.skyReveal');q.filter='brightness(.65)';cover(q,bg,0,0,w,h);q.restore();}
    const dark=q.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.65);
    dark.addColorStop(0,'rgba(0,0,0,0)');dark.addColorStop(.7,'rgba(0,0,0,.22)');dark.addColorStop(1,'rgba(0,0,0,.8)');q.fillStyle=dark;q.fillRect(0,0,w,h);
    const gw=g.w*1.275,gh=g.h*1.675;
    if(N('gaze.eyesOn')){
      const depth=N('gaze.eyeDepth'),sx=w/gw,sy=h/gh,scale=1-depth*.5,ew=N('gaze.eyeSize')*scale*sx,eh=N('gaze.eyeSize')*N('gaze.eyeAspect')*scale*sy;
      const cx=w*.5+N('gaze.eyeX')*sx,cy=h*.5+N('gaze.eyeY')*sy,space=N('gaze.eyeSpacing')*sx*scale;
      q.save();q.globalAlpha=N('gaze.eyeOpacity')*(1-depth*.48);
      q.filter='blur('+N('gaze.eyeBlur')+'px)';
      drawEye(q,0,cx-space/2,cy+N('gaze.leftEyeY')*sy,ew,eh);
      drawEye(q,1,cx+space/2,cy+N('gaze.rightEyeY')*sy,ew,eh);
      q.restore();
    }
    q.globalCompositeOperation='destination-in';q.drawImage(gazeMask,0,0,w,h);q.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);ctx.globalAlpha=N('search.opacity');ctx.drawImage(gazeLayer,-gw/2,-gh/2,gw,gh);
    // Photographically textured, wispy rim: not a solid stroke, fades in both directions.
    ctx.drawImage(gazeRim,-gw/2,-gh/2,gw,gh);ctx.restore();
  }
  function searchGeometry(L,W,H){
    const mode=isStar()&&N('search.mode')==='integrated'?'separate':N('search.mode');
    if(mode==='off')return null;
    return {mode,x:mode==='integrated'?L.x:W*N('search.x'),
      y:brightHome()?H*N('home.searchY'):mode==='integrated'?L.y+H*N('search.offset'):H*N('search.y'),
      w:W*(brightHome()?N('home.searchWidth'):N('search.width'))*(gazeMode()?N('gaze.triggerWidthScale'):1),h:N('search.height')*(gazeMode()?N('gaze.heightScale'):1),angle:gazeMode()?N('gaze.rotation')*Math.PI/180:0};
  }
  function drawSearch(ctx,L,W,H){
    const g=searchGeometry(L,W,H); M.g.search=g;if(!g)return;
    if(gazeMode()){
      ctx.save();ctx.translate(g.x,g.y);ctx.rotate(g.angle);
      if(runeMode()){if(!N('gaze.runeOn')&&N('gaze.touchStyle')==='rune'){ctx.restore();return;}if(N('gaze.runeOn'))drawEyeStone(ctx);}
      if(!N('gaze.titleOn')){ctx.restore();return;}
      ctx.globalAlpha=N('gaze.titleOpacity')*N('search.opacity');
      const font=N('gaze.titleFont'),family=N('gaze.titleFamily')==='serif'?'Georgia,serif':'system-ui,sans-serif';
      ctx.font=N('gaze.titleWeight')+' '+font+'px '+family;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=M.lighting?.enabled?mixColor(N('gaze.titleColor'),'#e4edff',1-M.lighting.day):N('gaze.titleColor');ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=N('gaze.titleShadow');
      const p=runeLayout();
      const tx=N('gaze.titleX')+(runeMode()?p.x:0),ty=runeMode()?p.labelY:N('gaze.titleY');
      if(M.lighting?.enabled&&N('cycle.allObjectShadows')){const r=solarCastRay(g.x+tx*Math.cos(g.angle)-ty*Math.sin(g.angle),g.y+tx*Math.sin(g.angle)+ty*Math.cos(g.angle),M.lighting.shadowSun);ctx.shadowOffsetX=r.x*N('gaze.titleShadow')*.6;ctx.shadowOffsetY=r.y*N('gaze.titleShadow')*.6;}
      ctx.fillText(N('gaze.title'),tx,ty);
      M.g.gazeLabel={x:tx,y:ty,w:ctx.measureText(N('gaze.title')).width,h:font*1.2};
      ctx.restore();return;
    }
    const q=searchBuffer.getContext('2d'),bw=searchBuffer.width,bh=searchBuffer.height;
    q.clearRect(0,0,bw,bh);
    const f=media['ragnarok-interaction'];
    const v=f.video;
    let source=(N('search.motion')&&!noMotion&&v&&v.readyState>=2)?v:f.still;
    const sw=source.videoWidth||source.naturalWidth,sh=source.videoHeight||source.naturalHeight;
    if(!isStar()&&sw&&sh){
      // The actual flowing gas band, not a flat painted glow or frozen background.
      q.save();q.filter='brightness('+N('search.glow')+') saturate(.55)';
      q.drawImage(source,sw*.035,sh*.37,sw*.93,sh*.32,0,0,bw,bh);
      q.restore();
      q.globalCompositeOperation='destination-in';
      q.save();q.translate(bw/2,bh/2);q.scale(bw/2,bh/2);
      const a=q.createRadialGradient(0,0,.18,0,0,1);
      a.addColorStop(0,'#fff');a.addColorStop(.65,'rgba(255,255,255,.95)');a.addColorStop(1,'rgba(255,255,255,0)');
      q.fillStyle=a;q.fillRect(-1,-1,2,2);q.restore();q.globalCompositeOperation='source-over';
      ctx.save();ctx.globalAlpha=N('search.rim');ctx.globalCompositeOperation='screen';
      ctx.drawImage(searchBuffer,g.x-g.w*.65,g.y-g.h*.94,g.w*1.30,g.h*1.88);
      ctx.restore();
    }
    // A dark aperture rather than an opaque rectangular app control.
    ctx.save();ctx.translate(g.x,g.y);ctx.globalAlpha=N('search.opacity');
    const bg=ctx.createLinearGradient(0,-g.h/2,0,g.h/2);
    bg.addColorStop(0,'rgba(2,3,6,.55)');bg.addColorStop(.26,'rgba(1,2,4,.96)');
    bg.addColorStop(.7,'rgba(1,2,4,.96)');bg.addColorStop(1,'rgba(3,4,7,.66)');
    ctx.fillStyle=N('search.customFill')?N('search.fillColor'):bg;ctx.beginPath();ctx.roundRect(-g.w/2,-g.h/2,g.w,g.h,Math.min(N('search.round'),g.h/2));ctx.fill();
    ctx.strokeStyle=N('search.edgeColor');ctx.lineWidth=N('search.edgeWidth');if(ctx.lineWidth>0)ctx.stroke();
    const text=N('search.hint'),font=N('search.font');
    ctx.font='500 '+font+'px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
    const tw=ctx.measureText(text).width, x=-(tw+23)/2;
    ctx.strokeStyle='rgba(230,220,204,.88)';ctx.lineWidth=1.35;ctx.beginPath();ctx.arc(x+6,-2,5.3,0,Math.PI*2);ctx.moveTo(x+10,2);ctx.lineTo(x+14,6);ctx.stroke();
    ctx.fillStyle=N('search.textColor');ctx.fillText(text,x+21,0);
    ctx.restore();
  }
  function hitSearch(p){
    const g=M.g.search;if(!g)return false;const x=p.x-g.x,y=p.y-g.y,a=-(g.angle||0),u=x*Math.cos(a)-y*Math.sin(a),v=x*Math.sin(a)+y*Math.cos(a);if(runeMode()){
      if(!N('gaze.runeOn'))return N('gaze.touchStyle')==='runeVoid'&&Math.abs(u)<g.w/2+5&&Math.abs(v)<Math.max(24,g.h/2+4);
      const r=runeLayout(),half=Math.max(22,r.size*.5);
      if(Math.abs(u-r.x)<half&&Math.abs(v-r.y)<half)return true;
      if(N('gaze.titleOn')&&Math.abs(v-r.labelY)<Math.max(12,N('gaze.titleFont')*.7)&&Math.abs(u-r.x-N('gaze.titleX'))<Math.max(24,N('gaze.title').length*N('gaze.titleFont')*.30))return true;
      if(N('gaze.touchStyle')==='rune')return false;
    }
    return Math.abs(u)<g.w/2+5&&Math.abs(v)<Math.max(24,g.h/2+4);
  }
  // The eye opening is a portal into search, not a text field. All typed words
  // and tools float on the full phone glass; the environment remains visible behind it.
  function holoRGBA(hex,a){const c=hex.replace('#','');return 'rgba('+parseInt(c.slice(0,2),16)+','+parseInt(c.slice(2,4),16)+','+parseInt(c.slice(4,6),16)+','+a+')';}
  function openSearch(){
    if(M.searchDialog?.open)return;
    if(!M.searchDialog){
      const d=document.createElement('dialog');d.id='ragnarok-gaze-hologram';d.setAttribute('aria-label','Hamdils Gaze search');
      const style=document.createElement('style');style.textContent=`
        #ragnarok-gaze-hologram{position:fixed;z-index:10000;margin:0;inset:auto;padding:0;max-width:none;max-height:none;box-sizing:border-box;border:0;outline:0;overflow:hidden;background:linear-gradient(rgba(0,0,0,var(--holo-veil)),rgba(0,0,0,var(--holo-veil))),var(--holo-glass);color:var(--holo-text);border-radius:var(--holo-corner);backdrop-filter:blur(var(--holo-blur)) saturate(.62);-webkit-backdrop-filter:blur(var(--holo-blur)) saturate(.62);box-shadow:none;font-family:Inter,system-ui,sans-serif;}
        #ragnarok-gaze-hologram::backdrop{background:transparent}
        #ragnarok-gaze-hologram[open]{animation:gazeMaterialize var(--holo-arrival) ease-out both}
        @keyframes gazeMaterialize{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:scale(1)}}
        @keyframes gazeWords{from{opacity:0;transform:translateY(5px);filter:blur(3px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}
        @media(prefers-reduced-motion:reduce){#ragnarok-gaze-hologram[open],#ragnarok-gaze-hologram .holo-result,#ragnarok-gaze-hologram .holo-empty{animation:none!important}}
        #ragnarok-gaze-hologram .holo-inner{height:100%;box-sizing:border-box;display:flex;flex-direction:column;padding:var(--holo-top) 24px 20px;overflow-y:auto;scrollbar-width:none;}
        #ragnarok-gaze-hologram .holo-inner::-webkit-scrollbar{display:none}
        #ragnarok-gaze-hologram button{font:inherit;border:0;background:transparent;color:var(--holo-tools);cursor:pointer;text-shadow:0 0 var(--holo-glow) var(--holo-glow-color);box-shadow:none;border-radius:0}
        #ragnarok-gaze-hologram button:focus-visible{outline:1px solid var(--holo-tools);outline-offset:3px}
        #ragnarok-gaze-hologram .holo-close{position:absolute;z-index:2;top:var(--holo-exit-y);right:var(--holo-exit-x);width:max(44px,2em);height:max(44px,2em);padding:0;font-size:var(--holo-exit-size);font-weight:300;line-height:1;text-align:center}
        #ragnarok-gaze-hologram .holo-query{width:100%;flex:none;box-sizing:border-box;background:transparent;color:var(--holo-text);font-family:Georgia,serif;font-size:var(--holo-query-size);font-weight:500;line-height:1.3;text-align:center;border:0;outline:0;appearance:none;box-shadow:none;padding:8px 0;min-height:44px;margin:var(--holo-query-gap) 0 0;caret-color:var(--holo-tools);text-shadow:0 0 var(--holo-glow) var(--holo-glow-color),0 2px 12px rgba(0,0,0,.6);}
        #ragnarok-gaze-hologram .holo-query::placeholder{color:var(--holo-text);opacity:var(--holo-prompt-opacity)}
        #ragnarok-gaze-hologram .holo-results{display:flex;flex-direction:column;align-items:center;gap:var(--holo-result-gap);margin-top:var(--holo-results-offset);min-height:0}
        #ragnarok-gaze-hologram .holo-result{width:100%;min-height:44px;padding:8px 0;text-align:center;color:var(--holo-text);font-family:Georgia,serif;font-size:var(--holo-result-size);line-height:1.4;letter-spacing:.035em;text-shadow:0 0 var(--holo-glow) var(--holo-glow-color),0 2px 12px rgba(0,0,0,.65);animation:gazeWords var(--holo-arrival) ease-out both;animation-delay:calc(var(--i,0)*var(--holo-stagger))}
        #ragnarok-gaze-hologram .holo-result:hover{color:var(--holo-tools)}
        #ragnarok-gaze-hologram .holo-empty{opacity:.68;text-align:center;font-size:var(--holo-result-size);animation:gazeWords var(--holo-arrival) ease-out both}
        #ragnarok-gaze-hologram .holo-preview-note{font-size:10px;opacity:.55;line-height:1.4;text-align:center;margin-top:auto;padding-top:18px}
        #ragnarok-gaze-hologram [hidden]{display:none!important}
      `;document.head.appendChild(style);
      d.innerHTML='<div class="holo-inner"><button type="button" class="holo-close" data-close aria-label="Close search">×</button><input type="text" class="holo-query" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search the universe" placeholder="What do you seek?"><div class="holo-results" data-results aria-live="polite"></div><div class="holo-preview-note" data-note hidden>Studio preview · category navigation only. Live product search is not connected here.</div></div>';
      const input=d.querySelector('input'),results=d.querySelector('[data-results]');
      let previous='';
      function update(){
        const q=input.value.trim().toLowerCase();
        if(q===previous)return;previous=q;
        results.replaceChildren();
        // Until the user types, there is nothing but their floating prompt and the exit.
        if(!q)return;
        const terms=q.split(/\s+/).filter(Boolean);
        const matches=activeCategories().filter(a=>terms.every(t=>a.label.toLowerCase().includes(t)));
        for(const [i,a] of matches.entries()){
          const b=document.createElement('button');b.type='button';b.className='holo-result';b.textContent=a.label;b.style.setProperty('--i',String(i));
          b.onclick=()=>{d.close();K.openSectionOf(sc,'Commerce',a.label+(brightHome()?' · 3D object':''));};results.append(b);
        }
        if(!matches.length){const e=document.createElement('div');e.className='holo-empty';e.textContent='No matching realms';results.append(e);}
      }
      function position(){
        const stage=document.getElementById('stage');if(!stage)return;
        const r=stage.getBoundingClientRect(),vv=window.visualViewport,screenBottom=vv?vv.offsetTop+vv.height:window.innerHeight;
        const top=Math.max(0,r.top,vv?.offsetTop||0),height=Math.max(120,Math.min(r.bottom,screenBottom)-top);
        d.style.left=r.left+'px';d.style.top=top+'px';d.style.width=r.width+'px';d.style.height=height+'px';
        d.style.setProperty('--holo-corner',Math.min(55,r.width*.14)+'px');
      }
      input.addEventListener('input',update);
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();update();input.blur();}});
      d.querySelector('[data-close]').onclick=()=>d.close();
      function escape(e){if(e.key==='Escape'&&d.open){e.preventDefault();d.close();}}
      function close(){K.previewCovered=false;window.removeEventListener('keydown',escape);window.removeEventListener('resize',position);window.visualViewport?.removeEventListener('resize',position);window.visualViewport?.removeEventListener('scroll',position);syncVideos();}
      d.addEventListener('close',close);
      d.addEventListener('cancel',close);
      document.body.appendChild(d);M.searchDialog=d;M.updateSearch=update;M.positionHolo=position;M.escapeHolo=escape;
      M.resetHolo=()=>{input.value='';previous='';results.replaceChildren();};
    }
    const d=M.searchDialog;
    M.applyHolo=()=>{
      d.querySelector('input').placeholder=N('holo.prompt');d.querySelector('[data-note]').hidden=!N('holo.previewNote');
      const props={'--holo-glass':holoRGBA(N('holo.glassColor'),N('holo.opacity')),'--holo-veil':String(N('holo.veil')),'--holo-blur':N('holo.blur')+'px','--holo-text':N('holo.textColor'),'--holo-tools':N('holo.toolColor'),'--holo-glow-color':N('holo.glowColor'),'--holo-glow':N('holo.glow')+'px','--holo-top':N('holo.top')+'px','--holo-query-size':N('holo.querySize')+'px','--holo-query-gap':N('holo.queryGap')+'px','--holo-result-size':N('holo.resultSize')+'px','--holo-result-gap':N('holo.resultGap')+'px','--holo-results-offset':N('holo.resultsOffset')+'px','--holo-prompt-opacity':String(N('holo.promptOpacity')),'--holo-exit-size':N('holo.exitSize')+'px','--holo-exit-x':N('holo.exitX')+'px','--holo-exit-y':N('holo.exitY')+'px','--holo-arrival':N('holo.arrival')+'ms','--holo-stagger':N('holo.stagger')+'ms'};
      for(const [key,v] of Object.entries(props))d.style.setProperty(key,v);
    };M.applyHolo();
    M.resetHolo();M.positionHolo();
    window.addEventListener('keydown',M.escapeHolo);window.addEventListener('resize',M.positionHolo);window.visualViewport?.addEventListener('resize',M.positionHolo);window.visualViewport?.addEventListener('scroll',M.positionHolo);
    K.previewCovered=false;d.show();d.querySelector('input').focus({preventScroll:true});
  }
  function drawDock(ctx,W,H,L){
    M.g.dock=[];
    if(!N('dock.on'))return;
    const y=H-N('dock.y'),size=N('dock.size'),labels=N('dock.labels'),t=M.rockTime||0;
    ctx.save();
    const g=ctx.createLinearGradient(0,y-size,0,H);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,brightHome()?'rgba(36,23,13,.22)':'rgba(0,0,0,.74)');ctx.fillStyle=g;ctx.fillRect(0,y-size,W,H-y+size);
    for(let i=0;i<dock.length;i++){
      const [key,label]=dock[i],k='dock.'+key+'.';if(!N(k+'on'))continue;
      const x=W*N(k+'x'),baseY=y+N(k+'offsetY'),yy=baseY+Math.sin(t*N(k+'driftSpeed')+i*1.7)*N(k+'drift'),sz=size*N(k+'scale');
      M.g.dock.push({x,y:yy,baseY,label,size:sz,key,k});
    }
    localDebris(ctx,'dock.debris.',M.g.dock,W/2,y,W+60,t,false);
    if(M.lighting?.enabled&&N('cycle.allObjectShadows'))for(const p of M.g.dock)shadow(ctx,p,M.lighting.shadowSun,p.size,N(p.k+'opacity')*.65);
    for(const p of M.g.dock){
      const {key,k,label,x,y:yy,size:sz}=p;
      if(runeNav){
        const S=runeNav.defaults().rocks[key];
        Object.assign(S,{rotation:N(k+'rotation'),lean:N(k+'lean'),brightness:N(k+'brightness'),driftSpeed:N(k+'driftSpeed'),turn:N(k+'turn')});
        for(const field of ['x','y','size','angle','slant','height','width','depth','roughness','follow','intensity','color','spread','softness','pulse','pulseSpeed'])S.rune[field]=N(k+'rune.'+field);
        if(key==='messages')S.rune.symbol=N(k+'rune.symbol');
        for(const field of ['intensity','spread','recolor','color'])S.cracks[field]=N(k+'cracks.'+field);
        paintCarved(ctx,carvedAsset(key,N(k+'asset')),S,x,yy,sz,t,N(k+'opacity'),N(k+'layer'));
      }
      if(labels){ctx.save();ctx.font='600 '+N('dock.font')+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle=N(k+'labelColor');ctx.shadowColor='#000';ctx.shadowBlur=3;const labelX=x+N(k+'labelX'),labelY=yy+sz*.45+N(k+'labelGap');
        if(M.lighting?.enabled&&N('cycle.allObjectShadows')){const r=solarCastRay(labelX,labelY,M.lighting.shadowSun);ctx.shadowOffsetX=r.x*1.6;ctx.shadowOffsetY=r.y*1.6;}
        ctx.fillText(N(k+'label'),labelX,labelY);
        p.labelBox={x:labelX,y:labelY+N('dock.font')*.55,w:ctx.measureText(N(k+'label')).width,h:N('dock.font')*1.1};ctx.restore();}
    }
    localDebris(ctx,'dock.debris.',M.g.dock,W/2,y,W+60,t,true);
    ctx.restore();
  }
  function draw(ctx,now,studio){
    const W=K.W,H=K.H,C=celestialState(W,H);M.lighting=C;
    const sun=C.enabled?C.sun:starPosition(W,H),L=C.enabled?C.strongest:sun,sources=C.enabled?[C.shadowSun]:[L];M.g={hole:null,nodes:[],dock:[],moons:C.moons,localDebris:studio?[]:null};
    if(C.enabled&&brightHome())drawUnifiedAtmosphere(ctx,W,H,C,now);else{drawSky(ctx,W,H,false,now);drawPlane(ctx,W,H,L);}
    drawSpaceFade(ctx,W,H,now);
    // Project onto the final atmospheric background. The taper must not
    // paint over the moving shadows from the lower rows of commerce icons.
    for(const S of sources){drawGazeShadow(ctx,S,W,H);drawRemnantShadows(ctx,S,W,H);}
    const orbits=(!C.enabled||C.day>.002)?orbitBodies(sun,W,H):[];if(C.enabled)for(const o of orbits)o.alpha*=C.day;M.g.orbits=orbits;
    const objects=makeObjects(M.time);M.g.fragments=objects;
    ctx.save();if(brightHome()&&N('pageDebris.protectHeader')){ctx.beginPath();ctx.rect(0,debrisTop(H),W,H-debrisTop(H));ctx.clip();}
    for(const o of objects)if(o.z<0)for(const S of sources)shadow(ctx,o.p,S,o.size,o.alpha*.72);
    for(const o of objects)if(o.z<0)drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);ctx.restore();
    for(const o of orbits)if(o.depth<=0&&(sun.day===false||Math.hypot(o.p.x-sun.x,o.p.y-sun.y)>W*N('home.starSize')*.49))drawOrbit(ctx,o,sun);
    if(C.enabled){if(sun.visibility||(C.day>.002&&intersectsSky(W,H,sun,W*N('home.starSize')*2.5))){ctx.save();ctx.globalAlpha=1;drawHole(ctx,sun,W,H);ctx.restore();}for(const m of [...C.moons].sort((a,b)=>(a.depth||0)-(b.depth||0)))drawMoon(ctx,m,!!studio&&moonSurfaceInspection());}else if(sun.day!==false)drawHole(ctx,sun,W,H);
    drawGazeVoid(ctx,L,W,H);
    const useForeground=brightHome();
    const ratio=Math.min(2,window.devicePixelRatio||1),fw=Math.round(W*ratio),fh=Math.round(H*ratio);
    if(useForeground&&(foregroundBuffer.width!==fw||foregroundBuffer.height!==fh)){foregroundBuffer.width=fw;foregroundBuffer.height=fh;}
    const fg=useForeground?foregroundBuffer.getContext('2d'):ctx;
    if(useForeground){fg.setTransform(ratio,0,0,ratio,0,0);fg.clearRect(0,0,W,H);}
    for(const o of orbits)if(o.depth>0)drawOrbit(fg,o,sun);
    fg.save();if(brightHome()&&N('pageDebris.protectHeader')){fg.beginPath();fg.rect(0,debrisTop(H),W,H-debrisTop(H));fg.clip();}
    for(const o of objects)if(o.z>=0)for(const S of sources)shadow(fg,o.p,S,o.size,o.alpha*(o.kind==='node'?1:.65));
    for(const o of objects)if(o.z>=0)drawRock(fg,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);fg.restore();
    drawPageDebris(fg,W,H,false);
    if(brightHome()){drawHomeHeader(fg,W,H,L);drawHomeObjects(fg,W,H,L);}else{drawLabels(ctx,objects);M.g.nodes=objects.filter(o=>o.kind==='node');}
    const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,brightHome()?'rgba(0,0,0,.04)':'rgba(0,0,0,.22)');v.addColorStop(.13,'rgba(0,0,0,0)');v.addColorStop(.82,'rgba(0,0,0,0)');v.addColorStop(1,brightHome()?'rgba(0,0,0,.04)':'rgba(0,0,0,.25)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(!brightHome()&&N('title.on')){ctx.save();ctx.font='500 '+N('title.size')+'px Georgia,serif';ctx.fillStyle='#e1d1b6';ctx.textAlign='center';ctx.textBaseline='top';ctx.letterSpacing='5px';ctx.fillText(N('title.text'),W/2,34);ctx.restore();}
    if(!brightHome()&&N('light.searchLabel')){ctx.save();ctx.fillStyle='rgba(235,222,202,.85)';ctx.font='500 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('SEARCH',L.x,L.y+W*N('light.size')*.30+12);ctx.restore();}
    drawSearch(fg,L,W,H);
    drawDock(fg,W,H,L);
    drawPageDebris(fg,W,H,true);
    if(useForeground)refractForeground(ctx,W,H,sun);
    drawCelestialMarkers(ctx,W,H,C,sun,orbits,studio);
    if(studio)K.hl(ctx,now);
  }
  function hitBox(p,b){return !!b&&Math.abs(p.x-b.x)<b.w/2+5&&Math.abs(p.y-b.y)<b.h/2+5;}
  function findLabel(p){return brightHome()?(M.g.nodes||[]).find(o=>hitBox(p,o.labelBox)):null;}
  function findDock(p){return (M.g.dock||[]).find(o=>Math.hypot(p.x-o.x,p.y-o.y)<o.size*.68);}
  function findNode(p){return [...(M.g.nodes||[])].reverse().find(o=>Math.hypot(o.p.x-p.x,o.p.y-p.y)<Math.max(25,o.size*.62));}
  const sc=K.screen({
    id:ID,area:'Home',title:'Ragnarök · homepage draft',docId:'sleipnir_ragnarok_home_draft_v1',
    crumb:'Sleipnir › Home · Remains of Asgard <small>· visual draft only</small>',
    docMeta:{widget:'HomePage',part:'Ragnarök independent visual draft',source:'Studio first, no app deployment'},
    startGroup:'Light source',startSection:'Day & night preview',
    toolbar:[
      {label:'Speed up day',title:'Start a fast 24-hour preview before sunrise; no saved clock changes',pin:true,onclick:previewDayStart},
      {label:'Speed up everything',title:'Accelerate the day, orbit, spin, moving gas, debris and other enabled motion without changing the saved speeds',pin:true,onclick:previewEverythingStart},
      {label:'Moon 1 cracks',title:'Open Moon 1 crack brightness directly',pin:true,onclick:()=>openCrackControls(1)},
      {label:'Moon 2 cracks',title:'Open Moon 2 crack brightness directly',pin:true,onclick:()=>openCrackControls(2)},
      {label:'Inspect moon surfaces',title:'Temporary editing illumination; see the real texture without changing saved moonlight',pin:true,onclick:toggleMoonInspection},
      {label:'Test moon orbits',title:'Hold the sky at night and watch real-time mutual orbits and axial rotation',pin:true,onclick:previewOrbitsStart},
      {label:'Pause / resume day',title:'Pause only sky travel, or resume accelerated day',pin:true,onclick:previewPause},
      {label:'Return to saved time',title:'End the temporary test without changing saved clock settings',pin:true,onclick:previewReturn},
      {readout:true,id:'celestial-clock-readout',label:'Sky time',pin:true}
    ],
    spec(d){
      giveMarkerControls(d);
      d('Camera','Homepage layout','camera','home.style','Homepage appearance','select','objects',{opts:[['objects','Original home · realistic objects'],['rocks','Previous space-rock draft']]});
      num(d,'Camera','Homepage layout','camera','home.illumination','Whole-page illumination',.86,0,1);
      num(d,'Camera','Homepage layout','camera','home.dustHeight','Full-page dust extension',2.75,.6,4.5);
      num(d,'Camera','Homepage layout','camera','home.dustCenter','Dust vertical center',.50,.15,.85);
      d('Camera','Homepage layout','title','home.brand','Show Sleipnir title','bool',true);
      num(d,'Camera','Homepage layout','camera','home.brandX','Name center X',.55,.03,.97);
      d('Camera','Homepage layout','title','home.brandText','Name text','text','SLEIPNIR');
      num(d,'Camera','Homepage layout','title','home.brandOpacity','Name opacity',1,0,1);
      num(d,'Camera','Homepage layout','title','home.brandRot','Name rotation',0,-180,180,1,'°');
      num(d,'Camera','Homepage layout','title','home.brandShadow','Name shadow',6,0,20,.5);
      d('Camera','Brand logo','logo','home.logoOn','Show logo','bool',true);
      num(d,'Camera','Brand logo','logo','home.logoX','Logo center X',.345,.03,.97);
      num(d,'Camera','Brand logo','logo','home.logoY','Logo center Y',.23,.03,.97);
      num(d,'Camera','Brand logo','logo','home.logoSize','Logo size',34,8,180,1,'px');
      num(d,'Camera','Brand logo','logo','home.logoRot','Logo rotation',0,-180,180,1,'°');
      num(d,'Camera','Brand logo','logo','home.logoOpacity','Logo opacity',1,0,1);
      num(d,'Camera','Homepage layout','title','home.brandY','Title vertical position',.23,.02,.98);
      num(d,'Camera','Homepage layout','title','home.brandFont','Title size',23,12,42,1,'px');
      d('Camera','Homepage layout','title','home.brandColor','Title color','color','#fff3cf');
      num(d,'Camera','Perspective','camera','camera.tilt','Camera pitch / plane depth',.80,.25,1.25);
      num(d,'Camera','Perspective','camera','camera.depth','Near / far size difference',.24,0,.65);
      num(d,'Camera','Perspective','camera','camera.roll','Dust plane roll',-3,-30,30,1,'°');
      d('Camera','Title','title','title.on','Show homepage title','bool',false);
      d('Camera','Title','title','title.text','Title','text','SLEIPNIR');
      num(d,'Camera','Title','title','title.size','Title size',15,10,30,1,'px');
      d('Light source','Source','hole','light.kind','Central light','select','star',{opts:[['star','Star · NASA solar footage'],['blackhole','Black hole (previous draft)']]});
      num(d,'Light source','Source','hole','home.starY','Home star vertical position',.135,.02,.98);
      num(d,'Light source','Source','hole','home.starSize','Home star diameter',.185,.06,.5);
      num(d,'Light source','Source','hole','star.diameter','Star diameter',.27,.08,.70);
      num(d,'Light source','Source','hole','star.glow','Star light bloom',.86,0,1);
      d('Light source','Day & night preview','clock','clock.mode','Clock mode · choose explicitly','select','live',{opts:[['live','LIVE · actual local time (1×)'],['fixed','FIXED · test/frozen hour'],['preview','ACCELERATED · test clock']]});
      d('Light source','Celestial clock','clock','clock.on','Orbiting ring and inner remnant','bool',true);
      num(d,'Light source','Day & night preview','clock','clock.hour','Test/fixed hour (does not change LIVE)',10,0,23.99,.01,'h');
      num(d,'Light source','Day & night preview','clock','clock.speed','Preview speed only · 3600× = 24 seconds/day',3600,0,14400,1,'×');
      d('Light source','Day & night preview','clock','preview.play','Speed up day','action',null,{onclick:previewDayStart,info:'Temporary preview: begins before sunrise and keeps cycling while you edit.'});
      d('Light source','Day & night preview','clock','preview.everything','Speed up everything','action',null,{onclick:previewEverythingStart});
      num(d,'Light source','Day & night preview','clock','preview.sceneRate','Full-scene motion acceleration (preview only)',5,1,30,.5,'×');
      d('Light source','Day & night preview','clock','preview.pause','Pause / resume day','action',null,{onclick:previewPause});
      d('Light source','Day & night preview','clock','preview.return','End preview · return to saved mode','action',null,{onclick:previewReturn});
      d('Light source','Day & night preview','clock','preview.live','Use real time now (1×)','action',null,{onclick:useRealTime,info:'End every time preview and switch explicitly to the actual device clock.'});
      d('Light source','Solar path','solarPath','clock.solarPath','Travel on local-time solar arc · off keeps star lit in place','bool',false);
      num(d,'Light source','Solar path','solarPath','clock.sunrise','Sunrise (local hour)',6,0,12,.05,'h');
      num(d,'Light source','Solar path','solarPath','clock.sunset','Sunset (local hour)',18,12,24,.05,'h');
      num(d,'Light source','Solar path','solarPath','clock.solarWidth','Solar arc width',.85,.1,1.8);
      num(d,'Light source','Solar path','solarPath','clock.solarHeight','Solar arc height',.18,0,.7);
      num(d,'Light source','Solar path','solarPath','clock.returnLateral','Night return east / west extension',2.2,.25,4,.05,'× page width');
      num(d,'Light source','Solar path','solarPath','clock.returnLow','Night return depth below screen',.05,0,.8,.01,'× page height');
      d('Light source','Solar path','solarPath','cycle.sunGuide','Show Sun path editing guide','bool',true);
      d('Light source','Day & night preview','clock','cycle.on','Day / night cycle with two moons','bool',true);
      num(d,'Light source','Day & night preview','clock','cycle.twilight','Sunrise / sunset transition duration',1.5,.05,6,.05,'h');
      // Show real solar schedule beside the live clock, not in a hidden second subject.
      d('Light source','Day & night preview','solarPath','clock.solarPath','Star follows real-time solar arc · Off = parked and lit','bool',false);
      num(d,'Light source','Day & night preview','solarPath','clock.sunrise','Sunrise (local hour)',6,0,12,.05,'h');
      num(d,'Light source','Day & night preview','solarPath','clock.sunset','Sunset (local hour)',18,12,24,.05,'h');
      const lt='Celestial illumination';
      d('Light source',lt,'clock','cycle.sunColor','Sunlight color','color','#ffcf98');
      d('Light source',lt,'clock','cycle.twilightColor','Sunset / sunrise color','color','#ff995e');
      num(d,'Light source',lt,'clock','cycle.sunPower','Sunlight power on page',1,0,2,.01,'×');
      d('Light source',lt,'clock','cycle.nightColor','Night ambient color','color','#678dc9');
      num(d,'Light source',lt,'clock','cycle.nightAmbient','Night ambient illumination',.15,0,1,.01);
      num(d,'Light source',lt,'clock','cycle.dustLight','Moonlight scattering through actual gas & dust',.82,0,4,.02,'×');
      num(d,'Light source',lt,'clock','cycle.nightDustVisibility','Moonlit gas & dust color influence',1.25,0,3,.02,'×');
      num(d,'Light source',lt,'clock','cycle.moonTint','Moonlight color influence on the same clouds',.10,0,1,.01);
      d('Light source',lt,'clock','cycle.dayGasColor','Day gas & dust hue','color','#e6cba5');
      num(d,'Light source',lt,'clock','cycle.dayGasHue','Day hue strength',0,0,1,.01);
      d('Light source',lt,'clock','cycle.nightGasColor','Night gas & dust hue','color','#637fc2');
      num(d,'Light source',lt,'clock','cycle.nightGasHue','Night hue strength',.92,0,1,.01);
      num(d,'Light source',lt,'clock','cycle.nightGasBrightness','Night gas & dust brightness',.22,0,1,.01,'×');
      num(d,'Light source',lt,'clock','cycle.offscreenStarLight','Faint star illumination offscreen',.16,0,1,.01);
      for(const section of [lt,'Icon shadows']){
        num(d,'Light source',section,'clock','cycle.offscreenShadows','Offscreen star shadow strength',defaultOffscreenShadowStrength,0,1,.01);
        num(d,'Light source',section,'clock','cycle.shadowFalloff','Distance fade of star shadows',.85,0,4,.02);
        num(d,'Light source',section,'clock','cycle.offscreenShadowSoftness','Offscreen shadow softness',2.4,1,6,.05,'×');
        num(d,'Light source',section,'clock','cycle.offscreenShadowLength','Offscreen shadow length',1.35,.25,3,.02,'×');
        num(d,'Light source',section,'clock','cycle.solarDepth','Star orbital depth behind screen',.9,0,3,.02,'× page width');
      }
      const iconShadows='Icon shadows';
      d('Light source',iconShadows,'clock','home.remnantShadows','Category objects cast star-lit shadows','bool',true);
      d('Light source',iconShadows,'clock','shadow.on','Projected shadows','bool',true);
      num(d,'Light source',iconShadows,'clock','cycle.iconShadowFloor','Minimum overnight icon shadow',.57,0,1,.01,'× daylight');
      d('Light source',iconShadows,'clock','cycle.allObjectShadows','All page objects follow the star’s shadow direction','bool',true);
      d('Light source',iconShadows,'clock','preview.shadowSet','After sunset','action',null,{onclick:()=>previewOffscreenShadows(N('clock.sunset')+1)});
      d('Light source',iconShadows,'clock','preview.shadowMid','Middle of the night','action',null,{onclick:()=>previewOffscreenShadows(N('clock.sunset')+wrap(N('clock.sunrise')-N('clock.sunset'))/2)});
      d('Light source',iconShadows,'clock','preview.shadowRise','Before sunrise','action',null,{onclick:()=>previewOffscreenShadows(N('clock.sunrise')-2)});
      d('Light source',iconShadows,'clock','preview.shadowResume','Resume shadow travel','action',null,{onclick:()=>{if(M.previewControl?.paused)previewPause();else if(!M.previewControl)previewDayStart();}});
      d('Light source',iconShadows,'clock','preview.shadowReturn','Return to saved time','action',null,{onclick:previewReturn});
      num(d,'Light source',lt,'clock','cycle.objectLight','Directional illumination on icons and rocks',.58,0,2,.02,'×');
      num(d,'Light source',lt,'clock','cycle.objectDarkness','Night-side object darkness',.25,0,.85,.01);
      const binary='Two-moon orbit presets';
      d('Light source',binary,'binaryOrbit','binary.preset','Choose mutual orbit preset','select','auto',{opts:[['auto','Automatic · use saved orbit settings'],['custom','Custom · keep my exact geometry'],...Object.entries(orbitPresets).map(([id,p])=>[id,p.label])],info:'Automatic restores saved custom geometry. Custom keeps every adjustment. Independent disables mutual orbit. Named presets load their geometry.'});
      d('Light source',binary,'binaryOrbit','binary.test','Test moon orbits now','action',null,{onclick:previewOrbitsStart});
      d('Light source',binary,'binaryOrbit','binary.guide','Show both orbital paths','bool',true);
      d('Light source',binary,'binaryOrbit','binary.mutualShadows','Moons cast real shadows on each other','bool',true);
      d('Light source',binary,'binaryOrbit','binary.skyTravel','Carry the pair across the night sky','bool',true);
      d('Light source',binary,'binaryOrbit','binary.pathSource','Shared sky path','select','midpoint',{opts:[['midpoint','Between both moon paths'],['moon1','Moon 1 path'],['moon2','Moon 2 path']]});
      d('Light source',binary,'binaryOrbit','binary.syncVisibility','Keep both moons together at moonrise / moonset','bool',true);
      num(d,'Light source',binary,'binaryOrbit','binary.centerX','Barycenter horizontal offset',0,-.5,.5,.005,'× page width');
      num(d,'Light source',binary,'binaryOrbit','binary.centerY','Barycenter vertical offset',0,-.3,.3,.005,'× page height');
      num(d,'Light source',binary,'binaryOrbit','binary.distance','Orbital separation / distance',.31,.04,1.2,.005,'× page width');
      num(d,'Light source',binary,'binaryOrbit','binary.balance','Barycenter balance · 0 = Moon 1 anchor',.5,0,1,.01);
      num(d,'Light source',binary,'binaryOrbit','binary.eccentricity','Elliptical eccentricity',0,0,.75,.01);
      num(d,'Light source',binary,'binaryOrbit','binary.inclination','Orbital inclination · edge-on at 90°',0,0,90,.5,'°');
      num(d,'Light source',binary,'binaryOrbit','binary.axis','Orbital plane angle',0,-180,180,1,'°');
      num(d,'Light source',binary,'binaryOrbit','binary.phase','Starting orbital phase',0,-360,360,1,'°');
      d('Light source',binary,'binaryOrbit','binary.direction','Mutual orbit direction','select','forward',{opts:[['forward','Clockwise'],['reverse','Counterclockwise']]});
      d('Light source',binary,'binaryOrbit','binary.clock','Orbit time source','select','real',{opts:[['real','Real-time seconds · watch immediately'],['day','Follow accelerated simulated day']]});
      num(d,'Light source',binary,'binaryOrbit','binary.period','Real-time revolution duration',10,.25,120,.25,'seconds');
      num(d,'Light source',binary,'binaryOrbit','binary.periodHours','Simulated revolution duration',4,.1,48,.1,'h');
      for(let i=1;i<=2;i++){
        const k='moon'+i+'.',tar='moon'+i,path='Moon '+i+' · Path & orbit',surf='Moon '+i+' · Surface & axis',phase='Moon '+i+' · Star-lit crescent',light='Moon '+i+' · Light & glow',crack='Moon '+i+' · Crack glow';
        d('Light source',path,tar,k+'on','Show Moon '+i,'bool',true);
        d('Light source',path,tar,k+'guide','Show orbit editing guide','bool',true);
        num(d,'Light source',path,tar,k+'rise','Moonrise (local hour)',i===1?17.6:18.1,0,23.99,.05,'h');
        num(d,'Light source',path,tar,k+'set','Moonset (local hour)',i===1?6.4:6.8,0,23.99,.05,'h');
        num(d,'Light source',path,tar,k+'x','Arc horizontal center',i===1?.42:.68,-.2,1.2,.005);
        num(d,'Light source',path,tar,k+'y','Arc highest point',i===1?.105:.16,-.2,.9,.005);
        num(d,'Light source',path,tar,k+'pathWidth','Sky path width',i===1?.64:.48,0,1.8,.01);
        num(d,'Light source',path,tar,k+'pathHeight','Sky arc height',i===1?.085:.065,0,.7,.01);
        d('Light source',path,tar,k+'direction','Sky travel direction','select',i===1?'forward':'reverse',{opts:[['forward','Left to right'],['reverse','Right to left']]});
        num(d,'Light source',path,tar,k+'orbitRadius','Extra orbit radius',0,0,.45,.005);
        num(d,'Light source',path,tar,k+'orbitIncline','Orbit ellipse / inclination',.45,0,1,.01);
        num(d,'Light source',path,tar,k+'orbitPeriod','Extra orbit time',12,.1,96,.1,'h');
        num(d,'Light source',path,tar,k+'orbitPhase','Orbit phase',i===1?0:180,-360,360,1,'°');
        d('Light source',path,tar,k+'orbitDirection','Extra orbit direction','select','forward',{opts:[['forward','Clockwise'],['reverse','Counterclockwise']]});
        num(d,'Light source',path,tar,k+'dayVisible','Daytime visibility / reflected light',0,0,1,.01);
        d('Light source',surf,tar,k+'inspect','Inspect both surfaces / actual shading','action',null,{onclick:toggleMoonInspection});
        d('Light source',surf,tar,k+'openCracks','Open crack brightness controls','action',null,{onclick:()=>openCrackControls(i)});
        d('Light source',surf,tar,k+'surface','Moon surface texture','select',i===1?'europa':'enceladus',{opts:moonSurfaces});
        num(d,'Light source',surf,tar,k+'size','Moon diameter',i===1?.235:.165,.025,.65,.005,'× page width');
        num(d,'Light source',surf,tar,k+'surfaceBrightness','Surface brightness',i===1?1.05:1.0,0,3,.01,'×');
        num(d,'Light source',surf,tar,k+'litSurfaceGain','Bright-side surface brightness',1,0,5,.01,'×');
        num(d,'Light source',surf,tar,k+'shadowSurfaceGain','Dark-side surface brightness · 0 = black',1,0,3,.01,'×');
        num(d,'Light source',surf,tar,k+'detail','Crater / fracture contrast',1.15,0,3,.01,'×');
        num(d,'Light source',surf,tar,k+'litCrackDetail','Bright-side fracture detail',.78,0,1,.01,'×');
        num(d,'Light source',surf,tar,k+'litCrackThreshold','Bright-side fracture coverage',.15,0,.95,.01);
        d('Light source',surf,tar,k+'litCrackColor','Bright-side fracture color','color',i===1?'#875537':'#456f7a');
        d('Light source',surf,tar,k+'surfaceColor','Surface tint color','color',i===1?'#f4e0ca':'#bedfff');
        num(d,'Light source',surf,tar,k+'surfaceTint','Surface tint amount',.15,0,1,.01);
        num(d,'Light source',surf,tar,k+'rotation','Initial axial rotation',0,-360,360,1,'°');
        num(d,'Light source',surf,tar,k+'axisTilt','Spin axis tilt on screen',i===1?18:-20,-180,180,1,'°');
        num(d,'Light source',surf,tar,k+'axisLean','Spin axis lean toward viewer',i===1?8:20,-90,90,1,'°');
        d('Light source',surf,tar,k+'axisGuide','Show axial spin guide in editor','bool',true);
        d('Light source',surf,tar,k+'spinMode','Spin clock','select','real',{opts:[['real','Real-time spin · visible while editing'],['day','Simulated day / orbit clock']]});
        num(d,'Light source',surf,tar,k+'spinRate','Real-time axial spin speed',i===1?24:18,0,360,.5,'° / second');
        num(d,'Light source',surf,tar,k+'spinSpeed','Simulated-time axial spin speed',i===1?8:12,0,360,.5,'° / simulated hour');
        d('Light source',surf,tar,k+'spinDirection','Surface spin direction','select',i===1?'forward':'reverse',{opts:[['forward','Forward'],['reverse','Reverse']]});
        d('Light source',phase,tar,k+'darkFace','Always show the dark face','bool',false);
        num(d,'Light source',phase,tar,k+'maxLitFraction','Maximum visible illuminated crescent',.18,0,1,.01);
        num(d,'Light source',phase,tar,k+'darkFaceExposure','Dark-face surface exposure',.52,0,1,.01,'×');
        d('Light source',phase,tar,k+'phaseMode','Crescent lighting','select','star',{opts:[['star','Star-driven phase and lit side'],['manual','Manual illuminated phase & angle']]});
        num(d,'Light source',phase,tar,k+'phasePeriod','Phase cycle period',i===1?29.5:18,.2,100,.1,'days');
        num(d,'Light source',phase,tar,k+'phaseOffset','Phase offset / orbital elongation',i===1?130:94,-360,360,1,'°');
        num(d,'Light source',phase,tar,k+'phaseDepth','Lunar orbital depth influence',.75,0,3,.02,'× page width');
        num(d,'Light source',phase,tar,k+'phaseLightPower','Star reflection on lit surface',1,0,2,.02,'×');
        num(d,'Light source',phase,tar,k+'phase','Manual illuminated fraction',.7,0,1,.01);
        num(d,'Light source',phase,tar,k+'phaseAngle','Manual lit-side angle',-45,-180,180,1,'°');
        num(d,'Light source',phase,tar,k+'phaseSoftness','Crescent terminator softness',.18,.10,.45,.005);
        num(d,'Light source',phase,tar,k+'phaseCurvature','Curved crescent contour',.19,.08,.42,.005);
        num(d,'Light source',phase,tar,k+'phaseRelief','Terrain-driven terminator detail',.10,0,.25,.005);
        num(d,'Light source',phase,tar,k+'earthshine','Dark-side reflected light · 0 = black',.28,0,1,.01);
        d('Light source',light,tar,k+'lightColor','Light color on gas and objects','color',i===1?'#b9d9ff':'#a3c9ff');
        num(d,'Light source',light,tar,k+'lightPower','Moonlight power',i===1?.64:.46,0,3,.02,'×');
        num(d,'Light source',light,tar,k+'reach','Light scattering reach',i===1?1.45:1.25,.2,4,.02,'× page width');
        num(d,'Light source',light,tar,k+'shadows','Directional shadow strength',.65,0,1,.01);
        num(d,'Light source',light,tar,k+'glow','Halo glow intensity',.24,0,2,.01);
        num(d,'Light source',light,tar,k+'glowReach','Halo spread',1.1,.5,4,.01,'× diameter');
        num(d,'Light source',crack,tar,k+'crackPower','Crack brightness · fissure emission intensity',.70,0,10,.02,'×');
        d('Light source',crack,tar,k+'crackOn','Illuminate actual surface fissures','bool',true);
        d('Light source',crack,tar,k+'crackTest','Preview max glow','action',null,{onclick:()=>previewCracks(i)});
        d('Light source',crack,tar,k+'crackColor','Fissure emission color','color',i===1?'#f2b36d':'#8bdcff');
        num(d,'Light source',crack,tar,k+'crackThreshold','Crack coverage · mask threshold',i===1?.32:.25,0,.95,.01);
        num(d,'Light source',crack,tar,k+'crackThickness','Crack core thickness',0,0,8,1,'px');
        num(d,'Light source',crack,tar,k+'crackSpread','Crack glow spread',2,1,14,1,'px');
        d('Light source',crack,tar,k+'crackDarkOnly','Glow only on the dark side','bool',true);
        num(d,'Light source',crack,tar,k+'crackSurfaceGlow','Light the rock around each crack',.65,0,2,.02,'×');
        num(d,'Light source',crack,tar,k+'crackLight','Fissure light cast into gas',.75,0,3,.02,'×');
        num(d,'Light source',crack,tar,k+'crackPulse','Fissure pulsing amount',.12,0,1,.01);
        num(d,'Light source',crack,tar,k+'crackPulseSpeed','Fissure pulse speed',.8,0,20,.05,'cycles / simulated hour');
      }
      d('Light source','Outer · hour remnant','orbitOuter','orbit.outer.clearStar','Keep outer ring clear when transits disabled','bool',true);
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.count','Large chunks in ring',4,1,4,1);
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.periodHours','Outer ring revolution time',1,.01,48,.01,'h');
      d('Light source','Outer · hour remnant','orbitOuter','ring.direction','Orbital direction','select','forward',{opts:[['forward','Forward'],['reverse','Reverse']]});
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.spacing','Spacing multiplier',1,.03,3,.01,'×');
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.depthCurve','Near/far perspective curve',1.65,.1,8,.05);
      d('Light source','Outer · hour remnant','orbitOuter','ring.transits','Allow large chunks to pass in front of star','bool',true);
      for(let i=1;i<=4;i++){
        const key='ring.chunk'+i+'.',sec='Ring chunk '+i;
        d('Light source',sec,'orbitOuter',key+'on','Visible','bool',true);
        num(d,'Light source',sec,'orbitOuter',key+'phase','Individual spacing / orbital phase',0,-360,360,1,'°');
        num(d,'Light source',sec,'orbitOuter',key+'scale','Individual size',1,.03,8,.01,'×');
        if(i>1)d('Light source',sec,'orbitOuter',key+'art','Rock shape','select',(i+1)%6,{opts:Array.from({length:6},(_,j)=>[j,'Rock '+(j+1)])});
      }
      d('Light source','Orbital debris','orbitOuter','ring.trailsOn','Trailing debris clouds','bool',true);
      num(d,'Light source','Orbital debris','orbitOuter','ring.trailDensity','Trailing fragments per chunk',55,0,240,1);
      num(d,'Light source','Orbital debris','orbitOuter','ring.trailLength','Trail length',46,0,360,1,'°');
      num(d,'Light source','Orbital debris','orbitOuter','ring.trailSpread','Trail radial/depth spread',.13,0,.9,.005);
      num(d,'Light source','Orbital debris','orbitOuter','ring.trailSize','Trailing debris size',.85,.03,12,.01,'×');
      num(d,'Light source','Orbital debris','orbitOuter','ring.trailOpacity','Trailing debris opacity',.85,0,1);
      d('Light source','Orbital debris','orbitOuter','ring.beltOn','Continuous fine debris belt','bool',true);
      num(d,'Light source','Orbital debris','orbitOuter','ring.beltDensity','Belt debris count',80,0,600,1);
      num(d,'Light source','Orbital debris','orbitOuter','ring.beltSize','Belt debris size',.72,.03,12,.01,'×');
      num(d,'Light source','Orbital debris','orbitOuter','ring.beltOpacity','Belt debris opacity',.60,0,1);
      for(const id of ['outer','inner']){
        const k='orbit.'+id+'.',sec=id==='outer'?'Outer · hour remnant':'Inner · minute remnant',target=id==='outer'?'orbitOuter':'orbitInner';
        d('Light source',sec,target,k+'on','Show remnant','bool',true);
        num(d,'Light source',sec,target,k+'radius','Orbit radius',id==='outer'?.43:1.32,.06,id==='outer'?1.8:4);
        num(d,'Light source',sec,target,k+'incline','Orbit vertical inclination',id==='outer'?.38:.12,0,1.4);
        num(d,'Light source',sec,target,k+'tilt','Orbit tilt',id==='outer'?-9:3,-180,180,1,'°');
        num(d,'Light source',sec,target,k+'phase','Clock phase alignment',0,-180,180,1,'°');
        num(d,'Light source',sec,target,k+'near','Closest apparent size',id==='outer'?42:4,.3,180,.1,'px');
        num(d,'Light source',sec,target,k+'far','Distant apparent size',id==='outer'?6:1,.2,25,.1,'px');
        num(d,'Light source',sec,target,k+'spin','Rotation per orbit',1,0,30,.1,'×');
        d('Light source',sec,target,k+'art','Rock shape','select',id==='outer'?3:1,{opts:Array.from({length:6},(_,i)=>[i,'Rock '+(i+1)])});
      }
      num(d,'Light source','Inner · minute remnant','orbitInner','orbit.inner.periodMinutes','Inner revolution time',1,.01,720,.01,'min');
      num(d,'Light source','Inner · minute remnant','orbitInner','orbit.inner.previewRate','Inner preview acceleration (1× = real time)',1,0,7200,1,'×');
      num(d,'Light source','Inner · minute remnant','orbitInner','orbit.inner.sizeMultiplier','Full inner fragment size multiplier',1,.02,25,.01,'×');
      d('Light source','Heat refraction','heat','heat.on','Refract all foreground objects near star','bool',true);
      num(d,'Light source','Heat refraction','heat','heat.strength','Heat distortion intensity',2,0,250,.1,'px');
      num(d,'Light source','Heat refraction','heat','heat.reach','Heat reach beyond star',42,0,1000,1,'px');
      num(d,'Light source','Heat refraction','heat','heat.speed','Shimmer speed',.75,0,30,.05,'×');
      num(d,'Light source','Heat refraction','heat','heat.detail','Turbulence detail',1,.1,12,.05,'×');
      num(d,'Light source','Heat refraction','heat','heat.vertical','Vertical distortion scale',.55,0,4,.05,'×');
      num(d,'Light source','Heat refraction','heat','heat.core','Heat field radius multiplier',1,.1,5,.05,'×');
      d('Light source','Black hole','hole','light.source','Optional black hole footage','select','v1-garg-edge',{opts:clips.filter(c=>c[0]!=='ragnarok-solar').map(c=>[c[0],c[1]])});
      d('Light source','Source','hole','light.motion','Play footage','bool',true);
      num(d,'Light source','Source','hole','light.x','Horizontal position',.50,.02,.98);
      num(d,'Light source','Source','hole','light.y','Vertical position',.36,.17,.65);
      num(d,'Light source','Black hole','hole','light.size','Disk width (screen ratio)',.78,.28,1.65);
      num(d,'Light source','Black hole','hole','light.roll','Tilt disk',0,-50,50,1,'°');
      num(d,'Light source','Gas stretch','hole','light.gasX','Gas horizontal stretch',1,.45,2.8);
      num(d,'Light source','Gas stretch','hole','light.gasY','Gas vertical stretch',1,.38,2.8);
      num(d,'Light source','Lighting','hole','light.exposure','Light exposure',1.15,.4,2.3);
      num(d,'Light source','Lighting','hole','light.saturation','Saturation',.76,0,1.7);
      num(d,'Light source','Lighting','camera','light.reach','Illumination reach',.90,.25,2.5);
      num(d,'Light source','Lighting','camera','light.haze','Scattered gold light',.30,0,1);
      num(d,'Light source','Lighting','camera','light.rockGlow','Warm illuminated rock edges',.42,0,1);
      num(d,'Light source','Lighting','camera','light.rockShade','Dark side of rock',.82,0,1);
      d('Light source','Search','search','search.look','Search appearance','select','gaze',{opts:[['gaze','Hamdils Gaze · optical void'],['capsule','Previous search aperture']]});
      d('Light source','Search','search','gaze.touchStyle','Search touch target','select','rune',{opts:[['rune','Eye rune stone'],['runeVoid','Eye rune + gas opening'],['void','Guardian eyes / gas opening']]});

      num(d,'Light source','Search','search','gaze.triggerWidthScale','Gaze opening width multiplier',.58,.05,2.5,.01,'×');
      num(d,'Light source','Search','search','gaze.heightScale','Void height multiplier',1.42,.25,5,.01,'×');
      num(d,'Light source','Search','search','gaze.rotation','Void rotation',0,-180,180,1,'°');
      d('Light source','Gaze gas edges','search','gaze.motion','Moving gas edges','bool',true);
      num(d,'Light source','Gaze gas edges','search','gaze.curve','Void curvature',2.2,.6,6,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.feather','Edge feather / dissolve',.27,.015,1.6,.005);
      num(d,'Light source','Gaze gas edges','search','gaze.irregularity','Irregular edge detail',1.15,0,5,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.wisps','Wispy taper at ends',1.2,0,5,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.leftTaper','Left tip extension',1.2,0,3,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.rightTaper','Right tip extension',1.2,0,3,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.roll','Gas curling back at tips',1.1,-5,5,.05);
      num(d,'Light source','Gaze gas edges','search','gaze.rollSpeed','Gas roll speed',.8,0,25,.05,'×');
      d('Light source','Gaze gas edges','search','gaze.voidColor','Void color','color','#06070b');
      num(d,'Light source','Gaze gas edges','search','gaze.skyReveal','Dark space visibility',.13,0,1);
      d('Light source','Gaze gas edges','search','gaze.rimColor','Gas edge color','color','#e8c9a1');
      num(d,'Light source','Gaze gas edges','search','gaze.rimStrength','Gas edge visibility',.72,0,3,.02);
      num(d,'Light source','Gaze gas edges','search','gaze.rimWidth','Gas edge width',.23,.015,1.2,.005);
      d('Light source','Guardian eyes','search','gaze.eyesOn','Show guardian eyes','bool',true);
      num(d,'Light source','Guardian eyes','search','gaze.eyeX','Eyes group horizontal offset',0,-220,220,1,'px');
      num(d,'Light source','Guardian eyes','search','gaze.eyeY','Eyes group vertical offset',-9,-100,100,1,'px');
      num(d,'Light source','Guardian eyes','search','gaze.eyeSize','Eye width',32,2,200,1,'px');
      num(d,'Light source','Guardian eyes','search','gaze.eyeAspect','Eye height relative to width',.56,.12,2,.01);
      num(d,'Light source','Guardian eyes','search','gaze.eyeSpacing','Eye separation',61,0,350,1,'px');
      num(d,'Light source','Guardian eyes','search','gaze.eyeDepth','Eye recession / depth',.32,0,1);
      num(d,'Light source','Guardian eyes','search','gaze.eyeOpacity','Eye visibility',.76,0,1);
      num(d,'Light source','Guardian eyes','search','gaze.eyeBrightness','Eye exposure',2.35,.02,8,.05);
      num(d,'Light source','Guardian eyes','search','gaze.eyeBlur','Eye focus softness',.20,0,10,.05,'px');
      d('Light source','Guardian eyes','search','gaze.eyeTint','Eye color tint','color','#b99b63');
      num(d,'Light source','Guardian eyes','search','gaze.eyeTintStrength','Eye color tint intensity',.12,0,1);
      num(d,'Light source','Guardian eyes','search','gaze.eyeTilt','Both eyes rotation',0,-180,180,1,'°');
      num(d,'Light source','Guardian eyes','search','gaze.leftEyeTilt','Left eye rotation',0,-180,180,1,'°');
      num(d,'Light source','Guardian eyes','search','gaze.rightEyeTilt','Right eye rotation',0,-180,180,1,'°');
      num(d,'Light source','Guardian eyes','search','gaze.leftEyeY','Left eye vertical offset',0,-100,100,1,'px');
      num(d,'Light source','Guardian eyes','search','gaze.rightEyeY','Right eye vertical offset',0,-100,100,1,'px');

      d('Light source','Holographic search','search','holo.prompt','Floating text prompt','text','What do you seek?');
      d('Light source','Holographic search','search','holo.glassColor','Glass tint','color','#071018');
      num(d,'Light source','Holographic search','search','holo.opacity','Background obscuration',.78,0,1);
      num(d,'Light source','Holographic search','search','holo.blur','Glass blur',14,0,80,1,'px');
      d('Light source','Holographic search','search','holo.textColor','Floating text color','color','#e4faff');
      d('Light source','Holographic search','search','holo.toolColor','Exit / typing caret color','color','#83d9e3');
      num(d,'Light source','Holographic search','search','holo.veil','Extra dark veil over background',.38,0,1,.01);
      num(d,'Light source','Holographic search','search','holo.promptOpacity','Prompt opacity',.45,0,1,.01);
      d('Light source','Holographic search','search','holo.glowColor','Hologram glow color','color','#5dbbc9');
      num(d,'Light source','Holographic search','search','holo.glow','Hologram glow intensity',12,0,60,1,'px');
      num(d,'Light source','Holographic search','search','holo.top','Search layer top inset',58,10,220,1,'px');
      num(d,'Light source','Holographic search','search','holo.queryGap','Floating text vertical offset',35,-40,300,1,'px');
      num(d,'Light source','Holographic search','search','holo.querySize','Floating typed text size',30,12,70,.5,'px');
      num(d,'Light source','Exit symbol','search','holo.exitSize','Exit symbol size',24,10,70,1,'px');
      num(d,'Light source','Exit symbol','search','holo.exitX','Distance from right',12,0,280,1,'px');
      num(d,'Light source','Exit symbol','search','holo.exitY','Distance from top',48,0,320,1,'px');
      num(d,'Light source','Holographic search','search','holo.resultSize','Result size',17,8,38,.5,'px');
      num(d,'Light source','Holographic search','search','holo.resultsOffset','Distance from text to results',24,-10,220,1,'px');
      num(d,'Light source','Holographic search','search','holo.resultGap','Spacing between results',6,0,100,1,'px');
      num(d,'Light source','Holographic search','search','holo.arrival','Materialization duration',280,0,3000,10,'ms');
      num(d,'Light source','Holographic search','search','holo.stagger','Result arrival delay',65,0,2000,10,'ms');
      d('Light source','Holographic search','search','holo.previewNote','Show Studio-only preview note','bool',false);
      d('Light source','Search','search','search.mode','Search design','select','separate',{opts:[['integrated','Elongated black hole'],['separate','Separate flowing aperture'],['off','Hidden']]});
      num(d,'Light source','Search','search','search.opacity','Search opacity',1,0,1);
      num(d,'Light source','Search','search','search.round','Search corner radius',40,0,80,1,'px');
      d('Light source','Search','search','search.customFill','Custom fill color','bool',false);
      d('Light source','Search','search','search.fillColor','Search fill','color','#090a0b');
      d('Light source','Search','search','search.edgeColor','Search border','color','#9b866c');
      num(d,'Light source','Search','search','search.edgeWidth','Border width',.7,0,5,.1,'px');
      d('Light source','Search','search','search.textColor','Search text','color','#ede5d7');
      d('Light source','Search','search','search.motion','Animate actual gas footage','bool',true);
      d('Light source','Search','search','search.hint','Search hint','text','Search Sleipnir');
      num(d,'Light source','Search','search','search.stretch','Elongate main black hole',1.26,1,1.9);
      num(d,'Light source','Search','search','home.searchY','Home search vertical position',.31,.02,.98);
      num(d,'Light source','Search','search','home.searchWidth','Home search width',.86,.25,.95);
      num(d,'Light source','Search','search','search.width','Aperture width (screen ratio)',.59,.25,.91);
      num(d,'Light source','Search','search','search.height','Aperture height',32,20,66,1,'px');
      num(d,'Light source','Search','search','search.offset','Integrated vertical offset',.016,-.13,.13);
      num(d,'Light source','Search','search','search.x','Separate horizontal position',.50,.02,.98);
      num(d,'Light source','Search','search','search.y','Separate vertical position',.11,.07,.85);
      num(d,'Light source','Search','search','search.glow','Flowing light intensity',1.10,.25,2.3);
      num(d,'Light source','Search','search','search.rim','Animated gas visibility',.70,0,1);
      num(d,'Light source','Search','search','search.font','Search text size',13,10,21,1,'px');
      d('Light source','Search','hole','light.searchLabel','Extra search caption (optional)','bool',false);
      d('Environment','Deep space','camera','sky.photo','Existing starfield','select','space_08',{opts:[['space_08','Dark deep space'],['space_01','Deep galaxy field'],['space2_08','Dark field II'],['space_04','Amber nebula'],['space2_07','Shattered cloud']]});
      num(d,'Environment','Deep space','camera','sky.strength','Background photograph opacity',.48,0,1);
      d('Environment','Taper into space','camera','home.fadeOn','Fade dust into black space','bool',true);
      num(d,'Environment','Taper into space','camera','home.fadeStart','Dust taper begins',.62,.10,.96);
      num(d,'Environment','Taper into space','camera','home.fadeEnd','Black space begins',.92,.2,1.0);
      num(d,'Environment','Taper into space','camera','home.fadeDark','Space darkness',1,0,1);
      num(d,'Environment','Taper into space','camera','home.fadeRough','Photographic wisps',.8,0,2);
      d('Environment','Cosmic dust','camera','dust.on','Show dusty plane','bool',true);
      num(d,'Environment','Cosmic dust','camera','dust.width','Dust horizontal stretch',1.7,.8,3);
      num(d,'Environment','Cosmic dust','camera','dust.depth','Dust vertical stretch',.95,.45,1.8);
      num(d,'Environment','Cosmic dust','camera','dust.strength','Dust visibility',.83,0,1);
      num(d,'Environment','Cosmic dust','camera','dust.texture','Photographic dust opacity',.76,0,1);
      num(d,'Environment','Cosmic dust','camera','dust.warmth','Dust warmth',.62,0,1.6);
      d('Environment','Spiral arms','camera','arms.on','Photographic dust arms','bool',true);
      num(d,'Environment','Spiral arms','camera','arms.stretchX','Arms horizontal stretch',1,.35,2.6);
      num(d,'Environment','Spiral arms','camera','arms.stretchY','Arms vertical stretch',1,.35,2.6);
      num(d,'Environment','Spiral arms','camera','arms.detail','Photo contrast',.88,.1,1);
      num(d,'Environment','Spiral arms','camera','arms.strength','Arm visibility',.97,0,1);
      num(d,'Environment','Spiral arms','camera','arms.speed','Fine rotation trim',.45,0,3);
      const gas='Gas & dust motion';
      d('Environment',gas,'camera','gas.spinOn','Continuously spin gas and dust','bool',true);
      d('Environment',gas,'camera','gas.direction','Spin direction','select','clockwise',{opts:[['clockwise','Clockwise'],['reverse','Counterclockwise']]});
      num(d,'Environment',gas,'camera','gas.spinRate','Gas rotation speed',5,0,180,.1,'°/s');
      num(d,'Environment',gas,'camera','gas.density','Gas and dust density',1.2,0,3,.02,'×');
      num(d,'Environment',gas,'camera','gas.turbulence','Turbulence strength',.45,0,2,.01,'×');
      num(d,'Environment',gas,'camera','gas.eddyScale','Turbulence detail / eddy scale',1.2,.25,4,.05,'×');
      num(d,'Environment',gas,'camera','gas.turbulenceSpeed','Cloud turbulence speed',1.1,0,12,.05,'×');
      num(d,'Environment',gas,'camera','gas.shear','Differential swirl and shear',.55,0,3,.02,'×');
      d('Environment','Shadows','camera','shadow.on','Projected shadows','bool',true);
      num(d,'Environment','Shadows','camera','shadow.length','Shadow length multiplier',3.1,.2,7,.1,'×');
      num(d,'Environment','Shadows','camera','shadow.strength','Shadow darkness',.70,0,1);
      num(d,'Environment','Shadows','camera','shadow.softness','Penumbra softness',4.1,0,12,.2,'px');
      d('Fragments','Small debris','camera','fragments.motion','Slow drift','bool',true);
      num(d,'Fragments','Small debris','camera','fragments.density','Tiny debris count',190,0,1200,1);
      num(d,'Fragments','Small debris','camera','fragments.minSize','Minimum debris size',.35,.2,10,.05,'px');
      num(d,'Fragments','Small debris','camera','fragments.maxSize','Maximum debris size',6,.3,35,.1,'px');
      num(d,'Fragments','Small debris','camera','fragments.depth','Depth perspective',.65,0,1.4);
      num(d,'Fragments','Small debris','camera','fragments.opacity','Debris visibility',.78,0,1);
      num(d,'Fragments','Small debris','camera','fragments.armMix','Fraction within dust arms',.55,0,1);
      d('Fragments','Small debris','camera','fragments.followArms','Travel along dust arms','bool',true);
      num(d,'Fragments','Small debris','camera','fragments.spread','Debris scatter across arms',.9,.12,2.8);
      num(d,'Fragments','Small debris','camera','fragments.size','Tiny debris size',.48,.15,2);
      num(d,'Fragments','Small debris','camera','fragments.speed','Motion speed',.35,0,3);
      const pageDebris='Page debris flow';
      d('Fragments',pageDebris,'camera','pageDebris.on','Show page-wide debris','bool',true);
      d('Fragments',pageDebris,'camera','pageDebris.move','Continuously flow across the page','bool',true);
      num(d,'Fragments',pageDebris,'camera','pageDebris.count','Debris density / count',145,0,600,1);
      num(d,'Fragments',pageDebris,'camera','pageDebris.minSize','Smallest fragment',1.2,.3,30,.1,'px');
      num(d,'Fragments',pageDebris,'camera','pageDebris.maxSize','Largest fragment',5.5,.5,55,.1,'px');
      num(d,'Fragments',pageDebris,'camera','pageDebris.opacity','Debris opacity',.8,0,1);
      num(d,'Fragments',pageDebris,'camera','pageDebris.speed','Flow speed',18,0,220,.5,'px/s');
      num(d,'Fragments',pageDebris,'camera','pageDebris.direction','Flow direction (0 right, 90 down, 180 left, 270 up)',180,0,360,1,'°');
      num(d,'Fragments',pageDebris,'camera','pageDebris.speedVariation','Speed variation',.6,0,1);
      num(d,'Fragments',pageDebris,'camera','pageDebris.wander','Turbulent wandering',9,0,60,.5,'px');
      num(d,'Fragments',pageDebris,'camera','pageDebris.spinSpeed','Individual rotation speed',40,0,360,1,'°/s');
      d('Fragments',pageDebris,'camera','pageDebris.spinDirection','Fragment rotation direction','select','mixed',{opts:[['mixed','Mixed directions'],['clockwise','Clockwise'],['reverse','Counterclockwise']]});
      num(d,'Fragments',pageDebris,'camera','pageDebris.depth','Near / far depth strength',.5,0,1);
      num(d,'Fragments',pageDebris,'camera','pageDebris.front','Fraction in front of icons',.18,0,1);
      num(d,'Fragments',pageDebris,'camera','pageDebris.edgeFade','Edge fade at re-entry',8,0,60,1,'px');
      num(d,'Fragments',pageDebris,'camera','pageDebris.titleGap','Clear space below SLEIPNIR name',5,0,100,1,'px');
      num(d,'Fragments',pageDebris,'camera','pageDebris.bottomGap','Clear space above bottom edge',0,0,180,1,'px');
      d('Fragments',pageDebris,'camera','pageDebris.protectHeader','Keep existing drifting debris below name too','bool',true);
      d('Fragments','Giant ruins','camera','large.homeOn','Show additional large home fragments','bool',false);
      d('Fragments','Giant ruins','camera','large.on','Drifting Asgard ruins','bool',true);
      num(d,'Fragments','Giant ruins','camera','large.count','Large fragments',3,0,12,1);
      num(d,'Fragments','Giant ruins','camera','large.size','Ruins scale',.70,.2,2.4);
      d('Fragments','Giant ruins','camera','large.rotate','Gradual rotation','bool',true);
      num(d,'Commerce','General','nodes','nodes.scale','All commerce objects scale',.92,.45,2);
      const allLabels='All category lettering';
      d('Commerce',allLabels,'nodes','nodes.labels','Show category labels','bool',true);
      num(d,'Commerce','General','nodes','nodes.font','Label font size',12,8,22,.5,'px');
      d('Commerce','General','nodes','nodes.labelColor','Label color','color','#dfdfd8');
      d('Commerce','General','nodes','home.objectMaterial','Category artwork','select','debrisTiles',{opts:[['debrisTiles','Original tile artwork on space debris'],['originalTiles','Original tiles · no rock backing'],['glassTiles','iPhone-style glass tiles'],['remnants','Asgard · fractured planetary remnants'],['norse','Norse carved stone (original)'],['modern','Modern photo objects']]});
      const glass='Glass tiles';
      d('Commerce',glass,'nodes','home.glassTint','Tile tint','color','#9daba9');
      num(d,'Commerce',glass,'nodes','home.glassOpacity','Glass opacity',.7,0,1);
      num(d,'Commerce',glass,'nodes','home.glassRadius','Corner roundness',.23,.05,.49,.005);
      num(d,'Commerce',glass,'nodes','home.glassBorder','Edge highlight',.65,0,1);
      num(d,'Commerce',glass,'nodes','home.glassArtScale','Artwork size inside tile',.70,.15,.93,.01,'×');
      num(d,'Commerce',glass,'nodes','home.glassGloss','Glass gloss',.55,0,1);
      d('Commerce','General','nodes','home.remnantShadows','Category objects cast star-lit shadows','bool',true);
      num(d,'Commerce','General','nodes','home.objectScale','Photo object scale',1,.5,1.65);
      num(d,'Commerce',allLabels,'nodes','home.labelSize','Shared label font size',14,6,40,.5,'px');
      d('Commerce',allLabels,'nodes','home.labelColor','Shared label color','color','#fff8e9');
      d('Commerce',allLabels,'nodes','home.labelFamily','Shared font','select','sans',{opts:[['sans','Clean sans-serif'],['serif','Norse serif'],['mono','Monospace']]});
      d('Commerce',allLabels,'nodes','home.labelWeight','Shared font weight','select','700',{opts:[['300','Light'],['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold'],['900','Heavy']]});
      num(d,'Commerce',allLabels,'nodes','home.labelOpacity','Shared label opacity',1,0,1);
      d('Commerce',allLabels,'nodes','home.labelWrap','Wrap long labels to multiple lines','bool',true);
      num(d,'Commerce',allLabels,'nodes','home.labelWidth','Shared label wrap width',90,35,220,1,'px');
      d('Commerce',allLabels,'nodes','home.labelShadowColor','Text shadow color','color','#0a0502');
      num(d,'Commerce',allLabels,'nodes','home.labelShadowOpacity','Text shadow darkness',.88,0,1);
      num(d,'Commerce',allLabels,'nodes','home.labelShadowBlur','Text shadow softness',4,0,20,.25,'px');
      num(d,'Commerce',allLabels,'nodes','home.labelShadowX','Text shadow horizontal offset',0,-20,20,.5,'px');
      num(d,'Commerce',allLabels,'nodes','home.labelShadowY','Text shadow vertical offset',0,-20,20,.5,'px');
      num(d,'Commerce','General','nodes','home.objectShadow','Photo object shadow',.52,0,1);
      for(const a of homeObjects){
        const k='object.'+a.id+'.',sec=a.label+' · 3D object',tar='node:'+a.id;
        d('Commerce',sec,tar,k+'on','Show object','bool',true);
        num(d,'Commerce',sec,tar,k+'x','Horizontal position',a.x,.02,.98);
        num(d,'Commerce',sec,tar,k+'y','Vertical position',a.y,.02,.98);
        num(d,'Commerce',sec,tar,k+'size','Object size',a.size,38,200,1,'px');
        num(d,'Commerce',sec,tar,k+'rot','Object rotation',0,-180,180,1,'°');
        const surface=a.label+' · Icon surface',symbol=a.label+' · Symbol & carving';
        num(d,'Commerce',surface,tar,k+'surfaceBrightness','Icon brightness',1,0,3,.01,'×');
        num(d,'Commerce',surface,tar,k+'surfaceContrast','Icon contrast',1,0,3,.01,'×');
        num(d,'Commerce',surface,tar,k+'surfaceSaturation','Icon saturation',1,0,3,.01,'×');
        d('Commerce',surface,tar,k+'surfaceTint','Icon tint color','color','#ffffff');
        num(d,'Commerce',surface,tar,k+'surfaceTintAmount','Icon tint strength',0,0,1,.01);
        num(d,'Commerce',surface,tar,k+'surfaceOpacity','Icon opacity',1,0,1,.01);
        d('Commerce',symbol,tar,k+'symbolMode','Surface symbol','select','off',{opts:[['off','Off'],['text','Text or rune'],['image','Gallery image']]});
        d('Commerce',symbol,tar,k+'symbolText','Text or rune','text','ᚱ');
        d('Commerce',symbol,tar,k+'symbolPick','Choose symbol from gallery','action',null,{onclick:()=>chooseIconSymbol(a.id)});
        d('Commerce',symbol,tar,k+'symbolImage','Symbol image URL','text','');
        num(d,'Commerce',symbol,tar,k+'symbolX','Symbol horizontal position',50,0,100,.5,'%');
        num(d,'Commerce',symbol,tar,k+'symbolY','Symbol vertical position',50,0,100,.5,'%');
        num(d,'Commerce',symbol,tar,k+'symbolSize','Symbol size',30,1,150,1,'%');
        num(d,'Commerce',symbol,tar,k+'symbolAngle','Symbol rotation',0,-180,180,1,'°');
        d('Commerce',symbol,tar,k+'symbolLook','Symbol finish','select','carved',{opts:[['flat','Flat'],['carved','Carved'],['raised','Raised']]});
        num(d,'Commerce',symbol,tar,k+'symbolDepth','Carving or relief strength',.50,0,1,.01);
        d('Commerce',symbol,tar,k+'symbolColor','Text or rune color','color','#ead6ac');
        num(d,'Commerce',symbol,tar,k+'symbolOpacity','Symbol opacity',1,0,1,.01);
        const lettering=a.label+' · Lettering';
        d('Commerce',lettering,tar,k+'labelText','Text under icon','text',a.label);
        d('Commerce',lettering,tar,k+'labelOn','Show this label','bool',true);
        num(d,'Commerce',lettering,tar,k+'labelX','Name horizontal offset',0,-180,180,1,'px');
        num(d,'Commerce',lettering,tar,k+'labelGap','Name distance from object',3,-160,160,1,'px');
        num(d,'Commerce',lettering,tar,k+'labelScale','Label size multiplier',1,.25,3,.05,'×');
        num(d,'Commerce',lettering,tar,k+'labelWidth','Label wrap width multiplier',1,.5,2,.05,'×');
        d('Commerce',lettering,tar,k+'labelColorSource','Label color source','select','shared',{opts:[['shared','Use shared color'],['custom','Individual color']]});
        d('Commerce',lettering,tar,k+'labelColor','Individual label color','color','#fff8e9');
        d('Commerce',lettering,tar,k+'labelFamily','Label font','select','shared',{opts:[['shared','Use shared font'],['sans','Clean sans-serif'],['serif','Norse serif'],['mono','Monospace']]});
        d('Commerce',lettering,tar,k+'labelWeight','Label weight','select','shared',{opts:[['shared','Use shared weight'],['300','Light'],['400','Regular'],['500','Medium'],['600','Semibold'],['700','Bold'],['900','Heavy']]});
        num(d,'Commerce',lettering,tar,k+'labelOpacity','Label opacity',1,0,1);
        num(d,'Commerce',lettering,tar,k+'labelShadowScale','Text shadow strength and softness',1,0,2,.05,'×');
        const ri=homeObjects.indexOf(a),faces=[[.48,.46,.61,-7,.89,.06],[.51,.50,.65,11,.88,-.10],[.53,.48,.59,-15,.91,.08],[.49,.48,.58,-12,.91,-.04],[.51,.48,.64,-12,.83,.12]];
        const face=faces[ri%faces.length],defaults=['home','swap','track','messages','share'];
        d('Commerce',sec,tar,k+'rockAsset','Debris rock shape','select',defaults[ri%defaults.length],{opts:tileRockIds.map((id,i)=>[id,'Debris rock '+(i+1)])});
        num(d,'Commerce',sec,tar,k+'rockBrightness','Rock brightness',1.1,.25,3,.05,'×');
        num(d,'Commerce',sec,tar,k+'rockCyan','Blue mineral glow',.25,0,1,.02);
        num(d,'Commerce',sec,tar,k+'tileX','Original artwork horizontal position',face[0],.05,.95,.005);
        num(d,'Commerce',sec,tar,k+'tileY','Original artwork vertical position',face[1],.05,.95,.005);
        num(d,'Commerce',sec,tar,k+'tileScale','Original artwork size',face[2],.12,1.3,.01,'×');
        num(d,'Commerce',sec,tar,k+'tileRotation','Artwork rotation on rock',face[3],-180,180,1,'°');
        num(d,'Commerce',sec,tar,k+'tileSquash','Artwork vertical tilt',face[4],.25,1.5,.01,'×');
        num(d,'Commerce',sec,tar,k+'tileSlant','Artwork face slant',face[5],-1,1,.01);
        num(d,'Commerce',sec,tar,k+'tileOpacity','Artwork opacity',.96,0,1,.01);
        num(d,'Commerce',sec,tar,k+'tileSaturation','Original artwork color',.85,0,1.6,.02);
        num(d,'Commerce',sec,tar,k+'tileRelief','Rock grain / relief depth',.62,0,1,.02);
        num(d,'Commerce',sec,tar,k+'tileFollow','Artwork follows stone facets',.65,0,2,.02);
        num(d,'Commerce',sec,tar,k+'tileBrightness','Artwork brightness',1.12,.2,3,.05,'×');
        d('Commerce',sec,tar,k+'castOn','Cast shadow on the dust plane','bool',true);
        num(d,'Commerce',sec,tar,k+'castLength','Shadow length relative to Gaze',.72,.05,3,.05,'×');
        num(d,'Commerce',sec,tar,k+'castDarkness','Shadow darkness relative to Gaze',.8,0,2,.05,'×');
        num(d,'Commerce',sec,tar,k+'castWidth','Shadow width relative to Gaze',1,.1,3,.05,'×');
        num(d,'Commerce',sec,tar,k+'castSoftness','Shadow softness relative to Gaze',1,0,4,.05,'×');
        num(d,'Commerce',sec,tar,k+'castAngle','Shadow angle adjustment',0,-180,180,1,'°');
        num(d,'Commerce',sec,tar,k+'castOffset','Shadow start offset',0,-100,150,1,'px');
      }
      for(const a of categories){
        const k='node.'+a.id+'.',sec=a.label,tar='node:'+a.id;
        d('Commerce',sec,tar,k+'on','Visible','bool',true);
        num(d,'Commerce',sec,tar,k+'x','Horizontal position',a.x,-1.15,1.15);
        num(d,'Commerce',sec,tar,k+'z','Depth / position on plane',a.z,-.95,1.25);
        num(d,'Commerce',sec,tar,k+'size','Object size',a.size,16,125,1,'px');
        num(d,'Commerce',sec,tar,k+'rot','Rotation',a.rot,-180,180,1,'°');
        d('Commerce',sec,tar,k+'art','Real rock asset','select',a.art,{opts:Array.from({length:8},(_,i)=>[i,'Rock '+(i+1)])});
        d('Commerce',sec,tar,k+'orb','Spherical silhouette','bool',false);
      }
      d('Bottom navigation','Dock','dock','dock.on','Show separate navigation rocks','bool',true);
      num(d,'Bottom navigation','Dock','dock','dock.size','Rock size',68,16,140,1,'px');
      num(d,'Bottom navigation','Dock','dock','dock.y','Height from bottom',53,30,125,1,'px');
      d('Bottom navigation','Dock','dock','dock.labels','Show labels','bool',true);
      num(d,'Bottom navigation','Dock','dock','dock.font','Text size',12,5,30,.5,'px');
      num(d,'Bottom navigation','Dock','dock','dock.motionSpeed','Rock motion speed',1,0,20,.05,'×');
      d('Bottom navigation','Dock','dock','dock.motionPaused','Pause rock motion','bool',false);
      function debrisControls(group,section,target,k,def,span){
        d(group,section,target,k+'on','Show nearby debris','bool',true);
        for(const [field,label,min,max,step,unit] of [
          ['count','Passing fragments',0,120,1,''],['min','Smallest fragment',.5,18,.5,'px'],['max','Largest fragment',1,40,.5,'px'],
          ['speed','Passing speed',0,180,.5,'px/s'],['spread','Debris field height',5,300,1,'px'],['y','Field vertical offset',-200,200,1,'px'],
          ['opacity','Debris visibility',0,1,.01,''],['depth','Near / far speed difference',0,1,.01,''],['spin','Fragment spin',0,12,.05,''],
          ['orbit','Orbiting fragments per rock',0,30,1,''],['orbitRadius','Orbit distance',10,240,1,'px'],['orbitSpeed','Orbit speed',0,10,.01,''],
          ['orbitTilt','Orbit vertical spread',.02,1.5,.01,'×']
        ])num(d,group,section,target,k+field,label,def[field],min,max,step,unit);
        d(group,section,target,k+'direction','Travel direction','select',String(def.direction),{opts:[['-1','Right to left'],['1','Left to right']]});
        if(span)num(d,group,section,target,k+'span','Debris travel width',span,20,600,1,'px');
      }
      debrisControls('Bottom navigation','Passing & orbiting debris','dock','dock.debris.',{count:30,min:2,max:10,speed:10,spread:83,y:1,opacity:.79,depth:.75,spin:1.21,orbit:4,orbitRadius:51,orbitSpeed:.11,orbitTilt:.33,direction:-1});
      // One actual shared control specification: every stone, including Gaze,
      // receives the same rock/carving/light options and numeric ranges.
      function rockControls(group,label,carving,light,target,keys,D,R,C,source,name,position){
        const key=f=>keys[f];
        d(group,label,target,key('on'),'Show rock','bool',true);
        d(group,label,target,key('asset'),'Original stone texture','select',source,{opts:rockAssetOptions});
        d(group,label,target,key('label'),'Name under rock','text',name);
        num(d,group,label,target,key('x'),'Rock horizontal position',position.x,position.minX,position.maxX,position.stepX,position.unitX);
        num(d,group,label,target,key('offsetY'),'Rock Y offset',position.y,-500,320,1,'px');
        num(d,group,label,target,key('scale'),'Rock scale',1,.2,4,.01,'×');
        num(d,group,label,target,key('rotation'),'Rock rotation',D.rotation,-180,180,1,'°');
        num(d,group,label,target,key('lean'),'Rock tilt',D.lean,-85,85,1,'°');
        num(d,group,label,target,key('brightness'),'Surface brightness',D.brightness,0,5,.01,'×');
        num(d,group,label,target,key('opacity'),'Rock opacity',1,0,1,.01);
        num(d,group,label,target,key('drift'),'Floating distance',D.drift,0,60,.1,'px');
        num(d,group,label,target,key('driftSpeed'),'Floating speed',D.driftSpeed,0,5,.01);
        num(d,group,label,target,key('turn'),'Gentle turning',D.turn,0,90,.1,'°');
        num(d,group,label,target,key('labelX'),'Name horizontal offset',0,-220,220,1,'px');
        num(d,group,label,target,key('labelGap'),'Name distance from rock',2,-120,160,1,'px');
        d(group,label,target,key('labelColor'),'Name color','color',position.labelColor);
        const gaze=group==='Hamdils Gaze';
        if(gaze){
          // Practical controls for the actual cyan engraving, all on one page.
          // These use the SAME saved renderer fields, not look-alike proxies.
          num(d,group,carving,target,key('rune.intensity'),'Cyan lines & circle — brightness',R.intensity,0,10,.01);
          num(d,group,carving,target,key('rune.width'),'Cyan lines & circle — thickness / boldness',R.width,.003,.16,.001);
          num(d,group,carving,target,key('rune.size'),'Cyan lines & circle — size',R.size,.08,.95,.005,'×');
          num(d,group,carving,target,key('rune.depth'),'Cyan engraving — depth',R.depth,0,1,.01);
          d(group,carving,target,key('rune.color'),'Cyan engraving color','color',R.color);
        }
        d(group,carving,target,key('layer'),'Inspect original / carving / light','select','all',{opts:layerOptions});
        if(position.symbol)d(group,carving,target,key('rune.symbol'),'Carved symbol','select',position.symbol.def,{opts:position.symbol.opts});
        for(const [field,name,min,max,step,unit] of [
          ['x','Carving left / right',.05,.95,.005,''],['y','Carving up / down',.05,.95,.005,''],['size','Rune size',.08,.95,.005,'×'],
          ['angle','Rune angle',-180,180,1,'°'],['slant','Follow face angle',-1.5,1.5,.01,''],['height','Rune height',.25,3,.01,'×'],
          ['width','Carved line thickness',.003,.16,.001,''],['depth','Carving depth',0,1,.01,''],['roughness','Chipped uneven edges',0,2,.01,''],['follow','Follow rock ridges',0,2.5,.01,'']
        ])if(!gaze||!['size','width','depth'].includes(field))num(d,group,carving,target,key('rune.'+field),name,R[field],min,max,step,unit);
        if(!gaze)d(group,light,target,key('rune.color'),'Rune light color','color',R.color);
        for(const [field,name,min,max,step] of [['intensity','Glow intensity',0,10,.01],['spread','Glow spread',0,8,.05],['softness','Glow softness',0,8,.05],['pulse','Breathing glow',0,1,.01],['pulseSpeed','Breathing speed',0,5,.01]])if(!gaze||field!=='intensity')num(d,group,light,target,key('rune.'+field),name,R[field],min,max,step);
        num(d,group,light,target,key('cracks.intensity'),'Original crack brightness',C.intensity,0,5,.01);
        num(d,group,light,target,key('cracks.spread'),'Original crack glow spread',C.spread,0,8,.05);
        d(group,light,target,key('cracks.recolor'),'Recolor original cracks','bool',C.recolor);
        d(group,light,target,key('cracks.color'),'Original crack color','color',C.color);
      }
      const commonFields=['on','asset','label','x','offsetY','scale','rotation','lean','brightness','opacity','drift','driftSpeed','turn','labelX','labelGap','labelColor','layer','rune.symbol','rune.x','rune.y','rune.size','rune.angle','rune.slant','rune.height','rune.width','rune.depth','rune.roughness','rune.follow','rune.color','rune.intensity','rune.spread','rune.softness','rune.pulse','rune.pulseSpeed','cracks.intensity','cracks.spread','cracks.recolor','cracks.color'];
      for(let i=0;i<dock.length;i++){
        const [id,name]=dock[i],D=savedNavRocks[id],k='dock.'+id+'.';
        const keys=Object.fromEntries(commonFields.map(f=>[f,k+f]));
        rockControls('Bottom navigation',name,name+' · Carving',name+' · Rune light and cracks','dock-'+id,keys,D,D.rune,D.cracks,id,name,{x:(i+.5)/dock.length,minX:.02,maxX:.98,stepX:.01,unitX:'',y:0,labelColor:'#fff4de',symbol:id==='messages'?{def:D.rune.symbol||'raven',opts:[['raven','Raven · spread wings'],['ansuz','Original Ansuz rune']]}:null});
      }
      const gazeKeys={on:'gaze.runeOn',asset:'gaze.runeAsset',label:'gaze.title',x:'gaze.runeX',offsetY:'gaze.runeY',scale:'gaze.runeScale',rotation:'gaze.runeRotation',lean:'gaze.runeLean',brightness:'gaze.runeBrightness',opacity:'gaze.runeOpacity',drift:'gaze.runeDrift',driftSpeed:'gaze.runeDriftSpeed',turn:'gaze.runeTurn',labelX:'gaze.titleX',labelGap:'gaze.runeLabelGap',labelColor:'gaze.titleColor',layer:'gaze.runeLayer','rune.symbol':'gaze.runeSymbol','rune.x':'gaze.runeFaceX','rune.y':'gaze.runeFaceY','rune.size':'gaze.runeGlyphSize','rune.angle':'gaze.runeAngle','rune.slant':'gaze.runeSlant','rune.height':'gaze.runeHeight','rune.width':'gaze.runeWidth','rune.depth':'gaze.runeDepth','rune.roughness':'gaze.runeRoughness','rune.follow':'gaze.runeFollow','rune.color':'gaze.runeColor','rune.intensity':'gaze.runeIntensity','rune.spread':'gaze.runeGlow','rune.softness':'gaze.runeSoftness','rune.pulse':'gaze.runePulse','rune.pulseSpeed':'gaze.runePulseSpeed','cracks.intensity':'gaze.runeCracks','cracks.spread':'gaze.crackSpread','cracks.recolor':'gaze.runeRecolor','cracks.color':'gaze.crackColor'};
      rockControls('Hamdils Gaze','Rock','Carving','Rune light and cracks','search',gazeKeys,{rotation:0,lean:0,brightness:1,drift:2,driftSpeed:.16,turn:1.3},{x:.48,y:.45,size:.62,angle:-4,slant:.07,height:.96,width:.032,depth:.92,roughness:.65,follow:1.02,color:'#66e4ff',intensity:1.9,spread:.8,softness:.45,pulse:0,pulseSpeed:.12},{intensity:.7,spread:.15,recolor:false,color:'#66e4ff'},'home','Hamdils Gaze',{x:0,minX:-220,maxX:220,stepX:1,unitX:'px',y:0,labelColor:'#3f3025',symbol:{def:'sketch',opts:[['sketch','Refined open eye · contour carved'],['eye','Closed Nordic eye']]}});
      num(d,'Hamdils Gaze','Rock','search','gaze.runeRockSize','Base rock size',68,14,240,1,'px');
      d('Hamdils Gaze','Cast shadow','search','gaze.shadowOn','Cast shadow on the dust plane','bool',true);
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowLength','Shadow length',2.2,.1,8,.05,'×');
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowDarkness','Shadow darkness',.64,0,1);
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowWidth','Shadow width',.76,.12,2,.02,'×');
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowSoftness','Shadow edge softness',3,0,20,.25,'px');
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowAngle','Angle offset from star',0,-180,180,1,'°');
      num(d,'Hamdils Gaze','Cast shadow','search','gaze.shadowOffset','Start distance from stone',0,-80,120,1,'px');
      num(d,'Hamdils Gaze','Rock','search','gaze.motionSpeed','Overall gaze motion speed',1,0,20,.05,'×');
      d('Hamdils Gaze','Rock','search','gaze.motionPaused','Pause gaze motion','bool',false);
      d('Hamdils Gaze','Lettering','search','gaze.titleOn','Show gaze name','bool',true);
      num(d,'Hamdils Gaze','Lettering','search','gaze.titleY','Title vertical offset',9,-120,120,1,'px');
      num(d,'Hamdils Gaze','Lettering','search','gaze.titleFont','Title size',13,6,60,.5,'px');
      d('Hamdils Gaze','Lettering','search','gaze.titleFamily','Title font','select','serif',{opts:[['serif','Norse serif'],['sans','Clean sans-serif']]});
      d('Hamdils Gaze','Lettering','search','gaze.titleWeight','Title weight','select','500',{opts:[['300','Light'],['400','Regular'],['500','Medium'],['700','Bold']]});
      num(d,'Hamdils Gaze','Lettering','search','gaze.titleOpacity','Title opacity',.87,0,1);
      num(d,'Hamdils Gaze','Lettering','search','gaze.titleShadow','Title shadow softness',.5,0,20,.5);
      debrisControls('Hamdils Gaze','Debris','search','gaze.debris.',{count:19,min:1.5,max:6,speed:13,spread:67,y:0,opacity:.8,depth:.75,spin:.9,orbit:3,orbitRadius:44,orbitSpeed:.18,orbitTilt:.35,direction:-1},260);
    },
    onLoad(){
      // Keep all stable object keys and user positioning; migrate only the old default names.
      if(sc.P['object.picscan.labelText']==='PicScan')sc.P['object.picscan.labelText']='Odin ID';
      if(sc.P['object.virtualshop.labelText']==='Virtual Shop')sc.P['object.virtualshop.labelText']='Live Shop';
    },
    onShow(){M.motionFrame=null;openLinkedShadowPreview();if(M.previewClock==null)M.previewClock=N('clock.hour');if(M.innerPreviewClock==null)M.innerPreviewClock=N('clock.hour');updateSkyReadout(true);M.active=true;M.clip=null;goClip(activeSource());syncVideos();},
    onHide(){M.markerPreview=null;if(M.searchDialog?.open)M.searchDialog.close();M.active=false;Object.values(media).forEach(m=>m.video?.pause());M.drag=null;},
    onSet(k,v){if(/^moon[12]\.crack(Power|On)$/.test(k))M.crackPreview=null;
      if(k==='binary.preset'&&M.previewControl)M.previewControl.example=false;
      // Editing the example converts it into a real, savable custom orbit.
      // Do not reapply a template or replace any existing geometry.
      if(k.startsWith('binary.')&&Object.hasOwn(binaryGeometryDefaults,k.slice(7))&&M.previewControl?.example&&M.active&&!K.componentInstance&&K.cur===sc){
        M.previewControl.example=false;K.setVal('binary.preset','custom');
        K.status?.('Custom mutual orbit enabled. Your exact geometry and timing will be saved.');
      }
      if(k==='binary.preset'&&M.active&&!K.componentInstance&&K.cur===sc&&applyOrbitPreset(v,(key,value)=>K.setVal(key,value))){M.binaryAngle=0;previewOrbitsStart();}
      if(k==='clock.mode')M.previewControl=null;
      if(k==='preview.sceneRate'&&M.previewControl?.sceneRate){M.previewControl.sceneRate=Math.max(1,v);updateSkyReadout(true);syncVideos();}
      if(k==='clock.speed'&&M.previewControl?.mode==='day')M.previewControl.speed=Math.max(0,N('clock.speed'));
      if(k==='clock.hour'&&M.previewControl){M.previewControl.hour=N('clock.hour');updateSkyReadout(true);}
      if(k==='home.objectMaterial')categoryPreview=null;if(/^object\.[^.]+\.labelColor$/.test(k)&&K.cur===sc&&!K.componentInstance){const source=k+'Source';if(N(source)!=='custom')K.setVal(source,'custom');}if(M.searchDialog?.open&&(k.startsWith('holo.')||k==='gaze.title'))M.applyHolo?.();if(k==='clock.mode'||k==='clock.hour'){M.previewClock=N('clock.hour');M.innerPreviewClock=N('clock.hour');}
      // Test hour and speed never switch the saved clock mode implicitly.
      // The owner chooses LIVE, FIXED or ACCELERATED explicitly.
      if(k==='light.source'||k==='light.kind'){M.clip=null;goClip(activeSource());}if(k==='light.motion'||k==='search.motion'||k==='search.mode')syncVideos();},
    update(dt,now){const step=Math.max(0,Math.min(dt,.10)),elapsed=M.motionFrame!=null&&Number.isFinite(now)?(now-M.motionFrame)/1000:step;M.motionFrame=Number.isFinite(now)?now:null;const sceneRate=M.previewControl?.sceneRate||1,motionStep=(elapsed>=0&&elapsed<=1?elapsed:step)*sceneRate;advanceGas(motionStep);advancePageDebris(motionStep);const celestialStep=elapsed>=0?Math.min(elapsed,30):step;advanceCelestialMotion(celestialStep*sceneRate);
      if(M.previewControl?.mode==='day'&&!M.previewControl.paused)M.previewControl.hour+=celestialStep*Math.max(0,M.previewControl.speed??N('clock.speed'))/3600;
      updateSkyReadout();
      if(!M.previewControl&&N('clock.mode')==='preview'&&!noMotion){const elapsed=celestialStep/3600;M.previewClock=(M.previewClock??N('clock.hour'))+elapsed*N('clock.speed');M.innerPreviewClock=(M.innerPreviewClock??N('clock.hour'))+elapsed*N('orbit.inner.previewRate');}M.time+=step*sceneRate;if(!N('dock.motionPaused')&&(!noMotion||M.previewControl?.sceneRate))M.rockTime=(M.rockTime||0)+step*sceneRate*N('dock.motionSpeed');if(!N('gaze.motionPaused')&&(!noMotion||M.previewControl?.sceneRate))M.gazeTime=(M.gazeTime||0)+step*sceneRate*N('gaze.motionSpeed');if(Math.floor(M.time)!==M.lastSync){M.lastSync=Math.floor(M.time);syncVideos();}},
    draw,
    highlight(ctx,target,sub,H1){
      if(target==='marker')return;
      if(target==='binaryOrbit'){
        const p=M.lighting?.pair;if(N('binary.guide')&&p)H1(()=>{ctx.beginPath();for(const side of [-p.balance,1-p.balance])for(let j=0;j<=80;j++){const v=orbitOffset(K.W,tau*j/80),x=p.x+v.x*side,y=p.y+v.y*side;if(j)ctx.lineTo(x,y);else ctx.moveTo(x,y);}ctx.moveTo(p.x-4,p.y);ctx.lineTo(p.x+4,p.y);ctx.moveTo(p.x,p.y-4);ctx.lineTo(p.x,p.y+4);});return;
      }
      if(target==='solarPath'){
        if(N('cycle.sunGuide'))H1(()=>{ctx.beginPath();for(let j=0;j<=80;j++){const p=sunArc(K.W,K.H,j/80);if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}});return;
      }else if(target==='moon1'||target==='moon2'){
        const k=target+'.',picked=M.g.moons?.find(m=>m.id===target);if(sc.ui?.section?.includes('Surface & axis')){
          if(picked&&picked.visibility>.001&&N(k+'axisGuide'))H1(()=>{const a=N(k+'axisTilt')*Math.PI/180,r=picked.size*.72,dx=Math.sin(a)*r,dy=-Math.cos(a)*r;ctx.beginPath();ctx.moveTo(picked.x-dx,picked.y-dy);ctx.lineTo(picked.x+dx,picked.y+dy);});
          return;
        }
        if(sc.ui?.section?.includes('Path & orbit')&&N(k+'guide'))H1(()=>{ctx.beginPath();for(let j=0;j<=80;j++){const p=moonArc(K.W,K.H,k,j/80);if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}});return;
      }
      if(target==='search'){if(gazeMode())return;const g=M.g.search;if(g)H1(()=>{ctx.beginPath();ctx.roundRect(g.x-g.w/2-3,g.y-g.h/2-3,g.w+6,g.h+6,g.h/2+3);});}
      else if(target==='title'||target==='logo'){const g=target==='logo'?M.g.logo:M.g.brand;if(g)H1(()=>{ctx.beginPath();ctx.rect(g.x-g.w/2-3,g.y-g.h/2-3,g.w+6,g.h+6);});}
      else if(['hole','clock','orbitOuter','orbitInner','heat'].includes(target)) {
        // Keep the actual sun and its orbit silhouettes clean even during editing.
        return;
      } else if(target?.startsWith('node:')){
        const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.64,0,tau);});
      }else if(target?.startsWith('dock-')){const p=M.g.dock?.find(p=>p.key===target.slice(5));if(p)H1(()=>{ctx.beginPath();ctx.arc(p.x,p.y,p.size*.52,0,tau);});}
      else if(target==='dock'){H1(()=>{ctx.beginPath();ctx.rect(5,K.H-N('dock.y')-N('dock.size')/2,K.W-10,N('dock.size')+N('dock.font')+4);});}
      else if(target==='nodes'){M.g.nodes?.forEach(o=>H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.62,0,tau);}));}
      else H1(()=>{ctx.beginPath();ctx.rect(4,4,K.W-8,K.H-8);});
    },
    bounds(target){
      const sq=(x,y,s)=>({x:x-s/2,y:y-s/2,s});
      if(target==='search'){const g=M.g.search;if(g&&runeMode()){const r=runeLayout(),a=g.angle||0;return sq(g.x+r.x*Math.cos(a)-r.y*Math.sin(a),g.y+r.x*Math.sin(a)+r.y*Math.cos(a),Math.max(100,r.size*2.4));}return g?sq(g.x,g.y,g.w*1.24):sq(K.W/2,K.H*.36,K.W);}
      if(target==='marker'){const g=M.g.markers?.[0];return g?sq(g.x,g.y,Math.max(100,g.w*2)):sq(K.W/2,K.H*.17,K.W);}
      if(['clock','orbitOuter','orbitInner','heat'].includes(target)){const g=M.g.hole;return sq(K.W/2,Math.max(K.W*.30,(g?.y??K.H*.15)),K.W);}
      if(target==='binaryOrbit'){const p=M.lighting?.pair;return p?sq(p.x,p.y,Math.max(100,K.W*N('binary.distance')*2)):sq(K.W/2,K.H*.16,K.W);}
      if(target==='solarPath')return sq(K.W/2,K.H*.17,K.W);
      if(target==='moon1'||target==='moon2'){const m=M.g.moons?.find(m=>m.id===target);return m?sq(m.x,m.y,Math.max(100,m.size*2)):sq(K.W/2,K.H*.15,K.W);}
      if(target==='hole'){const g=M.g.hole;return g?sq(g.x,g.y,g.w*1.4):sq(K.W/2,K.H*.36,K.W);}
      if(target?.startsWith('node:')){const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)return sq(o.p.x,o.p.y,o.size*2.1);}
      if(target?.startsWith('dock-')){const p=M.g.dock?.find(p=>p.key===target.slice(5));if(p)return sq(p.x,p.y,Math.max(100,p.size*2.25));}
      if(target==='dock')return sq(K.W/2,K.H-N('dock.y'),K.W);
      return sq(K.W/2,K.H*.42,K.W);
    },
    pick(p){
      const marker=M.g.markers?.findLast(m=>hitBox(p,m));if(marker)return [markerGroup,marker.section];
      const near=(point,radius)=>Math.hypot(p.x-point.x,p.y-point.y)<=radius;
      const particleAt=items=>items?.findLast(item=>item.opacity>.035 && near(item,Math.max(1.5,item.size*.52)));
      if(particleAt(M.g.frontPageDebris))return ['Fragments','Page debris flow'];
      const local=group=>particleAt(M.g.localDebris?.filter(v=>v.group===group&&v.front));
      if(local('Bottom navigation'))return ['Bottom navigation','Passing & orbiting debris'];
      const dockItem=findDock(p)||(M.g.dock||[]).find(v=>hitBox(p,v.labelBox));
      if(dockItem)return ['Bottom navigation',dockItem.label];
      const localBehind=group=>particleAt(M.g.localDebris?.filter(v=>v.group===group&&!v.front));
      if(localBehind('Bottom navigation'))return ['Bottom navigation','Passing & orbiting debris'];
      if(local('Hamdils Gaze'))return ['Hamdils Gaze','Debris'];
      const gaze=M.g.search;
      if(gaze&&M.g.gazeLabel){
        const dx=p.x-gaze.x,dy=p.y-gaze.y,ca=Math.cos(gaze.angle),sa=Math.sin(gaze.angle);
        if(hitBox({x:dx*ca+dy*sa,y:dy*ca-dx*sa},M.g.gazeLabel))return ['Hamdils Gaze','Lettering'];
      }
      if(hitSearch(p))return runeMode()?['Hamdils Gaze','Rock']:['Light source','Search'];
      if(localBehind('Hamdils Gaze'))return ['Hamdils Gaze','Debris'];
      const label=findLabel(p);
      if(label)return ['Commerce',label.a.label+' · Lettering'];
      const icon=findNode(p);
      if(icon)return ['Commerce',icon.a.label+(brightHome()?' · 3D object':'')];
      if(hitBox(p,M.g.logo))return ['Camera','Brand logo'];
      if(hitBox(p,M.g.brand))return ['Camera','Homepage layout','title'];
      if(particleAt(M.g.backPageDebris))return ['Fragments','Page debris flow'];
      const fragmentAt=front=>M.g.fragments?.findLast(o=>(o.z>=0)===front && o.alpha>.035 && near(o.p,Math.max(1.5,o.size*.5)) &&
        (!brightHome()||!N('pageDebris.protectHeader')||p.y>=debrisTop(K.H)));
      const fragmentTopic=o=>['Fragments',o.kind==='large'?'Giant ruins':'Small debris'];
      const frontFragment=fragmentAt(true);
      if(frontFragment)return fragmentTopic(frontFragment);
      const orbitAt=front=>M.g.orbits?.findLast(o=>(o.depth>0)===front && o.alpha>.035 && near(o.p,Math.max(1.5,o.size*.5)));
      const orbitTopic=o=>{
        if(o.trail)return ['Light source','Orbital debris'];
        if(o.id==='inner')return ['Light source','Inner · minute remnant'];
        return ['Light source','Ring chunk '+(Number(o.id.split('-')[1])+1)];
      };
      const frontOrbit=orbitAt(true);
      if(frontOrbit)return orbitTopic(frontOrbit);
      const moons=(M.g.moons||[]).filter(m=>m.visibility>.05 && near(m,m.size*.5));
      if(moons.length){
        const top=moons.sort((a,b)=>(b.depth||0)-(a.depth||0)||b.i-a.i)[0];
        return ['Light source','Moon '+top.i+' · Surface & axis'];
      }
      const star=M.g.hole;
      if(star&&near(star,star.w*.5))return ['Light source',isStar()?'Source':'Black hole'];
      const backOrbit=orbitAt(false);
      if(backOrbit)return orbitTopic(backOrbit);
      const backFragment=fragmentAt(false);
      if(backFragment)return fragmentTopic(backFragment);
      return ['Environment','Deep space'];
    },
    pointer:{
      cancel(){M.drag=null;},
      down(p){
        syncVideos();const init=(type,g,extra={})=>({type,sx:p.x,sy:p.y,dx:g.x-p.x,dy:g.y-p.y,moved:false,...extra});
        if(hitSearch(p)){M.drag=init('search',M.g.search);return;}
        if(brightHome()&&hitBox(p,M.g.logo)){M.drag=init('logo',M.g.logo);return;}
        if(brightHome()&&hitBox(p,M.g.brand)){M.drag=init('brand',M.g.brand);return;}
        const lab=findLabel(p);if(lab){M.drag=init('label',lab.labelBox,{id:lab.a.id,lx:N('object.'+lab.a.id+'.labelX'),ly:N('object.'+lab.a.id+'.labelGap')});return;}
        const dockItem=findDock(p);if(dockItem){M.drag=init('dock',dockItem,{key:dockItem.key,label:dockItem.label});return;}
        const n=findNode(p);if(n){M.drag=init('node',n.p,{id:n.a.id});return;}
        const m=M.g.moons?.find(m=>m.visibility>.05&&Math.hypot(p.x-m.x,p.y-m.y)<m.size*.58);if(m){M.drag=init('moon',m,{i:m.i,k:m.k,cx:N(m.k+'x'),cy:N(m.k+'y'),bx:N('binary.centerX'),by:N('binary.centerY')});return;}
        const g=M.g.hole;if(g&&Math.hypot(p.x-g.x,p.y-g.y)<g.w*.58){M.drag=init('star',g);return;}
        M.drag=null;
      },
      move(p){
        const d=M.drag;if(!d)return;if(Math.hypot(p.x-d.sx,p.y-d.sy)<4&&!d.moved)return;d.moved=true;
        const x=clamp((p.x+d.dx)/K.W,.02,.98),y=clamp((p.y+d.dy)/K.H,.02,.98);
        if(d.type==='search'){K.setVal('search.x',x);K.setVal(brightHome()?'home.searchY':'search.y',y);return;}
        if(d.type==='logo'||d.type==='brand'){K.setVal('home.'+d.type+'X',x);K.setVal('home.'+d.type+'Y',y);return;}
        if(d.type==='label'){K.setVal('object.'+d.id+'.labelX',clamp(d.lx+p.x-d.sx,-180,180));K.setVal('object.'+d.id+'.labelGap',clamp(d.ly+p.y-d.sy,-160,160));return;}
        if(d.type==='dock'){K.setVal('dock.'+d.key+'.x',x);K.setVal('dock.'+d.key+'.offsetY',clamp(p.y+d.dy-(K.H-N('dock.y')),-500,150));return;}
        if(d.type==='moon'){if(pairActive()){K.setVal('binary.centerX',clamp(d.bx+(p.x-d.sx)/K.W,-.5,.5));K.setVal('binary.centerY',clamp(d.by+(p.y-d.sy)/K.H,-.3,.3));return;}K.setVal(d.k+'x',clamp(d.cx+(p.x-d.sx)/K.W,-.2,1.2));K.setVal(d.k+'y',clamp(d.cy+(p.y-d.sy)/K.H,-.2,.9));return;}
        if(d.type==='star'){if(N('clock.solarPath'))K.setVal('clock.solarPath',false);K.setVal('light.x',x);K.setVal(brightHome()?'home.starY':'light.y',y);return;}
        if(brightHome()){K.setVal('object.'+d.id+'.x',x);K.setVal('object.'+d.id+'.y',y);}else{const q=inverse({x:p.x+d.dx,y:p.y+d.dy});K.setVal('node.'+d.id+'.x',q.x);K.setVal('node.'+d.id+'.z',q.z);}
      },
      up(p){
        const d=M.drag;M.drag=null;if(!d)return;if(d.moved){K.commit();return;}
        if(d.type==='search'){openSearch();return;}
        if(d.type==='logo'||d.type==='brand'){K.openSectionOf(sc,'Camera',d.type==='logo'?'Brand logo':'Homepage layout');return;}
        if(d.type==='moon'){K.openSectionOf(sc,'Light source','Moon '+d.i+' · Surface & axis');return;}
        if(d.type==='star'){K.openSectionOf(sc,'Light source','Source');return;}
        if(d.type==='dock'){K.openSectionOf(sc,'Bottom navigation',d.label);return;}
        const a=activeCategories().find(a=>a.id===d.id);if(a)K.openSectionOf(sc,'Commerce',a.label+(brightHome()?(d.type==='label'?' · Lettering':' · 3D object'):''));
      }

    }
  });
  window.RagnarokHomeDraft=sc;
})();

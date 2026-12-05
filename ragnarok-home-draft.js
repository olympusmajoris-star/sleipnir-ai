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
  // These two approved cutouts have appeared as labels without art on the
  // owner's browser. Decode the exact PNGs directly from the same renderer
  // payload: no second CDN request, stale asset cache, or WebP decoder needed.
  // Keep the original full-size files as a fallback, without changing any
  // other category's material, visibility, geometry, or saved controls.
  const embeddedCategoryArt={
    retail:'data:image/png;base64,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',
    talktoorder:'data:image/png;base64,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'
  };
  for(const a of homeObjects){
    const src='home/'+(a.asset||a.id+'.webp'),inline=embeddedCategoryArt[a.id];
    if(!inline){originalTileArt[a.id]=img(src);continue;}
    const image=new Image();
    image.onerror=()=>{image.onerror=null;image.src=src+'?v=category-recovery-1204';};
    image.src=inline;originalTileArt[a.id]=image;
  }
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
    const brightness=(N(key+'surfaceBrightness')??1)*N('home.masterIconBrightness'), contrast=(N(key+'surfaceContrast')??1)*N('home.masterIconContrast');
    const saturation=(N(key+'surfaceSaturation')??1)*N('home.masterIconSaturation'), opacity=clamp((N(key+'surfaceOpacity')??1)*N('home.masterIconOpacity'),0,1);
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
  function moonDiameter(W,k){return W*N(k+'size')*N('binary.masterMoonSize');}
  function moonBrightness(k){return N(k+'surfaceBrightness')*N('binary.masterMoonBrightness');}
  function moonMargin(W,k){return moonDiameter(W,k)*Math.max(.5,N(k+'glowReach'))+W*N(k+'orbitRadius')+4;}
  function moonArc(W,H,k,t){return skyArc(W,H,t,N(k+'x'),N(k+'y'),N(k+'pathWidth'),N(k+'pathHeight'),N(k+'direction')==='reverse'?-1:1,moonMargin(W,k));}
  function moonSkyPosition(W,H,k,hour){return closedSkyPath(W,H,hour,N(k+'rise'),N(k+'set'),N(k+'x'),N(k+'y'),N(k+'pathWidth'),N(k+'pathHeight'),N(k+'direction')==='reverse'?-1:1,moonMargin(W,k));}
  function moonLightingWeight(k,hour,day,shared){
    const w=timeWindow(hour,N(shared+'rise'),N(shared+'set'),N('cycle.twilight')).weight;
    return N(k+'on')?w*(1-day+day*N(k+'dayVisible')):0;
  }
  function setMoonLight(m,weight){
    m.power=weight*N(m.k+'lightPower')*N('binary.masterMoonLight')*(.10+.90*m.phase);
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
    const visibility=N(k+'on')&&intersectsSky(W,H,p,moonDiameter(W,k)*Math.max(.5,N(k+'glowReach')))?1:0;
    const weight=moonLightingWeight(k,hour,day,k);
    const spin=N(k+'rotation')*Math.PI/180+(noMotion&&!M.previewControl?0:N(k+'spinMode')==='real'?(M.moonSpin?.[i-1]||0):((absolute-epoch)*N(k+'spinSpeed')*(N(k+'spinDirection')==='reverse'?-1:1)*Math.PI/180)%tau);
    const pulse=1+N(k+'crackPulse')*.5*Math.sin((noMotion?0:((absolute-epoch)*N(k+'crackPulseSpeed')*tau)%tau));
    const crackLightPower=N(k+'crackOn')?N(k+'crackPower')*pulse*N('binary.masterMoonCracks'):0,crackPower=M.crackPreview===i?10:crackLightPower;
    const m={...p,id:'moon'+i,k,i,size:moonDiameter(W,k),visibility,spin,pulse,crackPower,crackLightPower,color:N(k+'lightColor'),reach:W*N(k+'reach'),shadow:N(k+'shadows')};
    updateStarLitMoon(m,W,H,sun,absolute);setMoonLight(m,weight);return m;
  }
  function celestialState(W,H,hour=clockHours(),absolute=clockPhaseHours()){
    const enabled=brightHome()&&isStar()&&(N('cycle.on')||!!M.previewControl);
    const rise=N('clock.sunrise'),set=Math.max(rise+.25,N('clock.sunset'));
    const travelling=N('clock.solarPath')||M.previewControl?.mode==='day';
    const daytime=timeWindow(hour,rise,set,N('cycle.twilight')),lunarDay=enabled?daytime.weight:1;
    // A parked star is a persistent light, independent of the real-time lunar clock.
    const day=travelling?lunarDay:1;
    // Gas and dust hue has its own continuous twilight clock; crossing the
    // screen boundary never switches the palette abruptly.
    const gasDay=travelling&&enabled?timeWindow(hour,rise,set,N('cycle.dayGasTransition')).weight:1;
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
    return {enabled,day,gasDay,sun:sunLight,shadowSun,objectLights,starResidual:(1-day)*N('cycle.offscreenStarLight')*starDistanceFalloff(W,H,projected),moons,lights,strongest,hour,pair};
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
      gl.uniform4f(u.appearance,Math.max(inspect?.4:0,moonBrightness(k)),N(k+'detail'),N(k+'surfaceTint'),0);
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
    const raw=Math.max(inspect?.4:0,moonBrightness(k)),detail=Math.max(.62,N(k+'detail')),extra=Math.max(0,raw-1);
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
    const key=[texture,Math.round(m.spin*160),Math.round(m.phase*100),Math.round(m.angle*160),Math.round(m.pulse*100),N('binary.masterMoonBrightness'),...['axisTilt','axisLean','surfaceColor','surfaceTint','detail','surfaceBrightness','phaseSoftness','phaseCurvature','phaseRelief','earthshine','crackOn','crackColor','crackPower','crackThickness','crackSpread','crackThreshold','crackPulse','crackPulseSpeed'].map(a=>N(k+a)) ,inspect].join('|');
    const gpu=renderMoonGL(m,texture,image,key,inspect);if(gpu)return gpu;
    const map=moonMap(texture);
    if(!map||map.unreadable)return renderMoonDirect(m,image,inspect);
    if(moonKeys[m.i-1]===key)return c;
    moonKeys[m.i-1]=key;
    const im=q.createImageData(n,n),out=im.data,{data,cracks}=map,co=Math.cos,si=Math.sin,ca=co(axis),sa=si(axis),cb=co(lean),sb=si(lean),tint=rgbOf(N(k+'surfaceColor')),tintAmount=N(k+'surfaceTint'),detail=N(k+'detail'),brightness=Math.max(inspect?.4:0,moonBrightness(k)),earth=N(k+'earthshine'),soft=Math.max(.10,N(k+'phaseSoftness')),crackColor=rgbOf(N(k+'crackColor')),width=Math.round(N(k+'crackThickness')),spread=Math.round(N(k+'crackSpread')),threshold=N(k+'crackThreshold');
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
    const glow=N(m.k+'glow')*N('binary.masterMoonGlow')*(.15+.85*m.phase)*(inspect?1:1-.9*(m.eclipseCoverage||0)),r=m.size*N(m.k+'glowReach');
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
    const q=litIcon.getContext('2d'),n=litIcon.width,night=clamp(1-C.day,0,1),dark=night*N('cycle.objectDarkness');
    // Shared category-art illumination: daylight unchanged, continuous boost into night.
    const nightGain=1+night*((N('home.nightIconBrightness')??1.55)-1);
    q.clearRect(0,0,n,n);q.globalCompositeOperation='source-over';q.filter='brightness('+(Math.max(.18,1-dark)*nightGain)+')';q.drawImage(im,0,0,n,n);q.filter='none';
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
      const requestedRx=W*N(k+'radius'),clearance=radius+Math.max(N(k+'near'),N(k+'far'))*N('ring.masterSize')*.62+7;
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
        const p=position(theta,rx,ry,tilt),size=apparent(theta)*N(k2+'scale')*N('ring.masterSize');
        const art=i===0?N(k+'art'):N(k2+'art');
        out.push({...body('outer-'+i,theta,p,size,art,theta*N(k+'spin')+i*.71,clamp(N('ring.masterOpacity')*N(k2+'opacity'),0,1)),brightness:N('ring.masterBrightness')*N(k2+'brightness')});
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
      // Inspection uses several quick pulses without changing the real hourly schedule.
      const stagger=body.index*.08,elapsed=(seconds-M.markerPreview.start)-stagger;
      if(elapsed<0||elapsed>20)return null;
      const period=3.4,cycle=Math.floor(elapsed/period);
      seed='test:'+body.id+':'+cycle;
      start=M.markerPreview.start+stagger+cycle*period;
    }else{
      const hour=Math.floor(seconds/3600),within=seconds-hour*3600,span=3600/count,slot=Math.min(count-1,Math.floor(within/span));
      // Keep a stable per-target schedule within each hour. Placement,
      // duration and line geometry vary per appearance, not per animation frame.
      const offsetSeed=body.id+':'+slot+':'+count;
      start=hour*3600+slot*span+Math.max(0,span-10)*(.12+.76*markerRandom(offsetSeed+':time'));
      seed=body.id+':'+hour+':'+slot;
    }
    const age=seconds-start,duration=preview?Math.max(markerDuration(seed),Math.min(1.8,N('markers.maxSteady'))):markerDuration(seed);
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
  function markerPreviewStart(inspect=false){
    M.markerPreview={start:Date.now()/1000,inspect:!!inspect};
    K.status?.(inspect?'Marker inspection · 20 seconds · brighter preview only; saved appearance unchanged.':'Holographic marker preview · 20 seconds · real hourly timing and saved values unchanged.');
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
    d(g,prev,t,'markers.test','Preview markers now · 20 seconds','action',null,{onclick:()=>markerPreviewStart(false)});
    d(g,prev,t,'markers.inspect','Inspect markers · brighter preview only','action',null,{onclick:()=>markerPreviewStart(true),info:'Temporary brighter, larger markers for easy placement inspection. Real timing, size and opacity are unchanged.'});
    d(g,prev,t,'markers.stopTest','End marker preview','action',null,{onclick:markerPreviewStop});
    for(const body of celestialMarkerObjects){
      const k='markers.'+body.key+'.',sec=body.section;
      d(g,sec,t,k+'on','Show this object’s marker','bool',true);
      d(g,sec,t,k+'name','Holographic name','text',body.name);
      d(g,sec,t,k+'serial','Identification number','text',body.serial);
      num(d,g,sec,t,k+'rate','Appearances/hour · −1 uses shared timing',-1,-1,60,1,'/h');
      num(d,g,sec,t,k+'size','Individual marker size',1,.25,2,.05,'×');
      num(d,g,sec,t,k+'opacity','Individual marker visibility / brightness',1,0,2,.01,'×');
      num(d,g,sec,t,k+'glow','Individual glow strength',1,0,3,.05,'×');
      d(g,sec,t,k+'colorSource','Individual marker color mode','select','shared',{opts:[['shared','Use shared marker color'],['custom','Custom color for this object']]});
      d(g,sec,t,k+'color','Individual marker color','color','#57a6b9');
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
      const inspecting=preview&&M.markerPreview.inspect;
      const k='markers.'+body.key+'.',individualOpacity=N(k+'opacity'),alpha=clamp(markerEnvelope(e)*(inspecting?Math.max(.85,N('markers.opacity')):N('markers.opacity'))*individualOpacity*clamp(p.visibility,0,1),0,1);if(alpha<=.008)continue;
      const color=N(k+'colorSource')==='custom'?N(k+'color'):N('markers.color'),scale=N('markers.scale')*N(k+'size')*(inspecting?1.5:1),name=String(N(k+'name')||body.name).slice(0,42),serial=String(N(k+'serial')||'').slice(0,32);
      const fs=N('markers.nameSize')*scale,ids=N('markers.idSize')*scale,pad=N('markers.padding')*scale,showId=N('markers.showIds')&&!!serial;
      ctx.save();ctx.globalAlpha=alpha;ctx.globalCompositeOperation='source-over';ctx.lineWidth=N('markers.lineWidth')*scale;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineJoin='round';ctx.lineCap='round';
      ctx.font='600 '+fs+'px ui-monospace,monospace';const nw=ctx.measureText(name).width;
      ctx.font='400 '+ids+'px ui-monospace,monospace';const iw=showId?ctx.measureText(serial).width:0;
      const width=Math.min(W*.34,Math.max(12,nw+pad*2)),height=fs+pad*2,idHeight=showId?ids+scale*3:0;
      const g=markerGeometry(body,p,e,W,H,width,height,idHeight);const b=g.box;
      ctx.shadowColor=color;ctx.shadowBlur=N('markers.glow')*N(k+'glow')*scale;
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
      ctx.filter='brightness('+((o.size<8?.035:.30)*(o.brightness??1))+')'+(o.size<8?'':' saturate(.72)');
      actualRock(ctx,o.art,o.size);ctx.restore();
    } else if(o.brightness!==undefined&&o.brightness!==1){ctx.save();ctx.filter='brightness('+o.brightness+')';drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha*.94);ctx.restore();}else drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha*.94);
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
    const day=clamp(C.day,0,1),night=1-day,hueDay=clamp(C.gasDay??day,0,1),hueNight=1-hueDay,visibility=N('cycle.nightDustVisibility');
    const ambient=clamp(N('cycle.nightAmbient')*.60*visibility*night,0,1);
    const tint=N('cycle.moonTint'),neutralize=(col,amount)=>{const peak=Math.max(...col,.0001);return col.map(v=>1+(v/peak-1)*amount);};
    const hue=neutralize(rgbOf(N('cycle.nightGasColor')),N('cycle.nightGasHue'));
    const mixHue=col=>col.map((v,i)=>v*(hueDay+hueNight*hue[i]));
    const residual=clamp((C.starResidual||0)*visibility,0,1);
    return {base:[1,1,1],nightHue:N('cycle.nightGasColor'),nightHueAmount:hueNight*N('cycle.nightGasHue'),dayHue:N('cycle.dayGasColor'),dayHueAmount:hueDay*N('cycle.dayGasHue'),ambientColor:N('cycle.nightColor'),ambientAmount:ambient*tint,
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
      if(C.sun.power>.001){q.save();q.globalCompositeOperation='screen';q.translate(C.sun.x,C.sun.y);q.rotate(N('camera.roll')*Math.PI/180);q.scale(1,N('camera.tilt')*.49);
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
    if(M.lighting?.enabled&&N('cycle.allObjectShadows'))for(const p of M.g.dock)shadow(ctx,p,M.lighting.shadowSun,p.size,N(p.k+'opacity')*N('dock.masterOpacity')*.65);
    for(const p of M.g.dock){
      const {key,k,label,x,y:yy,size:sz}=p;
      if(runeNav){
        const S=runeNav.defaults().rocks[key];
        Object.assign(S,{rotation:N(k+'rotation'),lean:N(k+'lean'),brightness:N(k+'brightness')*N('dock.masterBrightness'),driftSpeed:N(k+'driftSpeed'),turn:N(k+'turn')});
        for(const field of ['x','y','size','angle','slant','height','width','depth','roughness','follow','intensity','color','spread','softness','pulse','pulseSpeed'])S.rune[field]=N(k+'rune.'+field);
        S.rune.intensity*=N('dock.masterRuneGlow');
        if(key==='messages')S.rune.symbol=N(k+'rune.symbol');
        for(const field of ['intensity','spread','recolor','color'])S.cracks[field]=N(k+'cracks.'+field);
        paintCarved(ctx,carvedAsset(key,N(k+'asset')),S,x,yy,sz,t,clamp(N(k+'opacity')*N('dock.masterOpacity'),0,1),N(k+'layer'));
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
      d('Light source','Solar path','solarPath','clock.solarPath','Travel on local-time solar arc · off keeps star lit in place','bool',true);
      num(d,'Light source','Solar path','solarPath','clock.sunrise','Sunrise (local hour)',6,0,12,.05,'h');
      num(d,'Light source','Solar path','solarPath','clock.sunset','Sunset (local hour)',18,12,24,.05,'h');
      num(d,'Light source','Solar path','solarPath','clock.solarWidth','Solar arc width',.85,.1,1.8);
      num(d,'Light source','Solar path','solarPath','clock.solarHeight','Solar arc height',.18,0,.7);
      num(d,'Light source','Solar path','solarPath','clock.returnLateral','Night return east / west extension',2.2,.25,4,.05,'× page width');
      num(d,'Light source','Solar path','solarPath','clock.returnLow','Night return depth below screen',.05,0,.8,.01,'× page height');
      d('Light source','Solar path','solarPath','cycle.sunGuide','Show Sun path editing guide','bool',true);
      d('Light source','Day & night preview','clock','cycle.on','Day / night cycle with two moons','bool',true);
      num(d,'Light source','Day & night preview','clock','cycle.twilight','Sunrise / sunset transition duration',1.5,.05,6,.05,'h');
      num(d,'Light source','Day & night preview','clock','cycle.dayGasTransition','Gas & dust gradual color transition',2,.10,6,.05,'h');
      // Show real solar schedule beside the live clock, not in a hidden second subject.
      d('Light source','Day & night preview','solarPath','clock.solarPath','Star follows real-time solar arc · Off = parked and lit','bool',true);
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
      num(d,'Light source',lt,'clock','cycle.dayGasTransition','Gas & dust gradual color transition',2,.10,6,.05,'h',{info:'Total duration of gradual day-to-night and night-to-day color blending around sunset and sunrise. Brightness and saved endpoint colors are independent.'});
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
      num(d,'Light source',binary,'binaryOrbit','binary.masterMoonSize','MASTER · both moon diameters',1,.3,2,.01,'×');
      num(d,'Light source',binary,'binaryOrbit','binary.masterMoonBrightness','MASTER · both moon surface brightness',1,0,3,.01,'×');
      num(d,'Light source',binary,'binaryOrbit','binary.masterMoonGlow','MASTER · both moon halo glow',1,0,3,.01,'×');
      num(d,'Light source',binary,'binaryOrbit','binary.masterMoonLight','MASTER · both reflected moonlight',1,0,3,.01,'×');
      num(d,'Light source',binary,'binaryOrbit','binary.masterMoonCracks','MASTER · both crack glow',1,0,3,.01,'×');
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
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.masterSize','MASTER · all outer chunk sizes',1,.3,3,.01,'×');
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.masterBrightness','MASTER · all outer chunk brightness',1,0,3,.01,'×');
      num(d,'Light source','Outer · hour remnant','orbitOuter','ring.masterOpacity','MASTER · all outer chunk visibility',1,0,1,.01,'×');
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
        num(d,'Light source',sec,'orbitOuter',key+'brightness','Individual brightness',1,0,3,.01,'×');
        num(d,'Light source',sec,'orbitOuter',key+'opacity','Individual visibility',1,0,1,.01,'×');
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
      num(d,'Commerce','General','nodes','home.objectScale','MASTER · all icon sizes',1,.5,1.65,.01,'×');
      num(d,'Commerce','General','nodes','home.masterIconBrightness','ALL ICONS · brightness (day and night)',1,0,3,.01,'×');
      num(d,'Commerce','General','nodes','home.nightIconBrightness','ALL ICONS · automatic night brightness boost',1.55,0,3,.01,'×');
      num(d,'Commerce','General','nodes','home.masterIconContrast','MASTER · all icon contrast',1,0,3,.01,'×');
      num(d,'Commerce','General','nodes','home.masterIconSaturation','MASTER · all icon saturation',1,0,3,.01,'×');
      num(d,'Commerce','General','nodes','home.masterIconOpacity','MASTER · all icon opacity',1,0,1,.01,'×');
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
      num(d,'Bottom navigation','Dock','dock','dock.size','MASTER · all rock sizes',68,16,140,1,'px');
      num(d,'Bottom navigation','Dock','dock','dock.masterBrightness','MASTER · all rock brightness',1,0,3,.01,'×');
      num(d,'Bottom navigation','Dock','dock','dock.masterOpacity','MASTER · all rock opacity',1,0,1,.01,'×');
      num(d,'Bottom navigation','Dock','dock','dock.masterRuneGlow','MASTER · all rune glow',1,0,3,.01,'×');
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

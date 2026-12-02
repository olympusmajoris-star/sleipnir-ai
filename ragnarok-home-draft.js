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
  const lightBuffer=makeCanvas(760,430), dustBuffer=makeCanvas(780,600), rockBuffer=makeCanvas(256,256), searchBuffer=makeCanvas(720,180), armsBuffer=makeCanvas(840,840), starBuffer=makeCanvas(360,360);
  const clips=[
    ['v4-pale-disk','White gold • gravitational lens',.49,.48,0],
    ['v1-garg-close','Golden ultramassive',.59,.54,.12],
    ['v1-garg-edge','Edge-on white-gold',.47,.43,.12],
    ['v1-white-tilt','Tilted white accretion disk',.50,.50,.12],
    ['ragnarok-interaction','Your interaction footage • live flowing light',.47,.49,0],
    ['ragnarok-solar','Star · real solar footage',.50,.50,0]
  ];
  const img = src => {const i=new Image(); i.src=src; return i;};
  clips.forEach(([id])=>{ media[id]={still:img('lib/stills/'+id+'.jpg')}; });
  // Solar footage: NASA/GSFC/SDO, Solar Visualization Studio (SVS 5577).
  // Dust photograph: NASA, ESA, Hubble Heritage (STScI/AURA)-ESA/Hubble Collaboration;
  // acknowledgement R. Chandar (University of Toledo) and J. Miller (University of Michigan).
  // The actual M74 dust lanes are projected at an oblique angle; no generated stripe texture.
  const dustPhoto=img('lib/stills/ragnarok-dust-m74.jpg');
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
    {id:'convenience',label:'Convenience Store',x:.50,y:.785,size:116}
  ];
  const objectsById=Object.fromEntries(homeObjects.map(a=>[a.id,a]));
  const objectArt={},objectClean={};
  for(const a of homeObjects){
    objectArt['modern:'+a.id]=img('home/ragnarok-'+a.id+'.webp');
    objectArt['norse:'+a.id]=img('home/ragnarok-norse-'+a.id+'.webp');
  }
  const brand=new Image();brand.crossOrigin='anonymous';
  brand.src='https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/slei-logo/logo%20trans.png';
  const brightHome=()=>N('home.style')!=='rocks';
  function activeCategories(){return brightHome()?homeObjects.filter(a=>N('object.'+a.id+'.on')):categories;}
  function cleanObject(id){
    const key=(N('home.objectMaterial')==='modern'?'modern':'norse')+':'+id;
    if(objectClean[key])return objectClean[key];
    const i=objectArt[key];if(!i?.naturalWidth)return null;
    const c=makeCanvas(i.naturalWidth,i.naturalHeight),q=c.getContext('2d',{willReadFrequently:true});
    q.drawImage(i,0,0);
    // Suppress partially transparent neutral studio-backdrop haze around each cutout.
    const d=q.getImageData(0,0,c.width,c.height);
    for(let j=3;j<d.data.length;j+=4){
      const a=d.data[j];d.data[j]=Math.round(clamp((a-145)/100,0,1)*255);
    }
    q.putImageData(d,0,0);return objectClean[key]=c;
  }
  const dock=[['home','Asgard'],['swap','Birka'],['track','Track'],['messages','Raven']];
  const num=(d,g,s,t,key,label,value,min,max,step=.01,unit='')=>d(g,s,t,key,label,'num',value,{min,max,step,unit});
  const N=(k)=>sc.P[k];
  function seeded(seed){let a=seed>>>0;return ()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296;};}
  const rng=seeded(42);
  const fragments=Array.from({length:300},(_,i)=>({x:(rng()*2-1)*1.33,z:rng()*2-.82,s:2+rng()*9,rot:rng()*tau,phase:rng()*tau,art:i%6,rate:.5+rng(),r:.13+Math.sqrt(rng())*.92,branch:i%5,scatter:(rng()-.5)*.55}));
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
  function drawSky(ctx,W,H){
    ctx.fillStyle='#03050a';ctx.fillRect(0,0,W,H);
    const i=ART[N('sky.photo')];
    ctx.save();ctx.globalAlpha=N('sky.strength');cover(ctx,i,0,0,W,H);ctx.restore();
    const v=ctx.createLinearGradient(0,0,0,H);
    v.addColorStop(0,'rgba(1,3,7,.37)');v.addColorStop(.5,'rgba(2,4,7,.58)');v.addColorStop(1,'rgba(1,3,8,.27)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(brightHome()){
      // Warm light travels over the whole photo field, rather than stopping at the central disk.
      const strength=N('home.illumination');
      const base=ctx.createLinearGradient(0,0,W*.65,H);
      base.addColorStop(0,'rgba(247,222,183,'+strength*.88+')');
      base.addColorStop(.38,'rgba(230,203,165,'+strength*.88+')');
      base.addColorStop(.73,'rgba(205,177,140,'+strength*.82+')');
      base.addColorStop(1,'rgba(190,164,132,'+strength*.78+')');
      ctx.save();ctx.globalCompositeOperation='screen';ctx.fillStyle=base;ctx.fillRect(0,0,W,H);ctx.restore();
    }
    if(!i){for(const [x,y,s,a] of stars){ctx.fillStyle='rgba(195,209,224,'+(a*.6)+')';ctx.fillRect(x*W,y*H,s,s);}}
  }
  // Photographic dust. All visible fine structure is measured Hubble image data.
  // Tone mapping and a broad feathered mask remove the galaxy nucleus and outer photo edge.
  function prepareArms(){
    if(!dustPhoto.naturalWidth)return false;
    const key=[N('arms.detail'),N('dust.warmth')].join('|');
    if(M.armsKey===key)return true;M.armsKey=key;
    const q=armsBuffer.getContext('2d',{willReadFrequently:true}),n=armsBuffer.width;
    q.clearRect(0,0,n,n);q.drawImage(dustPhoto,0,0,n,n);
    const im=q.getImageData(0,0,n,n),d=im.data;
    const smooth=(a,b,x)=>{let v=clamp((x-a)/(b-a),0,1);return v*v*(3-2*v);};
    const warm=N('dust.warmth'),detail=N('arms.detail');
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x),r=Math.hypot((x-n/2)/(n/2),(y-n/2)/(n/2));
      const lum=(d[i]*.26+d[i+1]*.56+d[i+2]*.18)/255;
      const a=(1-smooth(.58,1,r))*smooth(.035,.25,r);
      const tone=Math.pow(clamp((lum-.055)/.945,0,1),1.05+detail*.75);
      const heat=1-.58*r;
      d[i]=Math.min(255,255*tone*(1.34+.37*heat));
      d[i+1]=Math.min(255,255*tone*(1.05+.22*heat-.13*warm));
      d[i+2]=Math.min(255,255*tone*(.90+.08*heat-.24*warm));
      d[i+3]=Math.round(255*a);
    }
    q.putImageData(im,0,0);
    // Sample the actual bright gas lanes to distribute physical debris among them.
    const rand=seeded(783),samples=[];
    for(let k=0;k<15000&&samples.length<300;k++){
      const x=rand()*2-1,y=rand()*2-1,r=Math.hypot(x,y);
      if(r<.12||r>.96)continue;
      const i=4*(Math.floor((y+1)*.5*(n-1))*n+Math.floor((x+1)*.5*(n-1)));
      if(rand()<d[i]/255*d[i+3]/255*.75)samples.push({x,y});
    }
    M.photoPoints=samples;
    return true;
  }
  function armAngle(){return noMotion?0:M.time*N('arms.speed')*.018;}
  function dustDimensions(W,H){return {w:W*N('dust.width')*1.23*N('arms.stretchX'),h:H*.81*N('camera.tilt')*N('dust.depth')*.62*N('arms.stretchY')*(brightHome()?N('home.dustHeight'):1)};}
  function dustCenter(L,H){return brightHome()?H*N('home.dustCenter'):L.y+H*.025;}
  function drawArms(ctx,W,H,L){
    if(!N('arms.on')||!prepareArms())return;
    const {w,h}=dustDimensions(W,H);
    ctx.save();ctx.translate(L.x,dustCenter(L,H));ctx.rotate(N('camera.roll')*Math.PI/180);
    ctx.scale(w/armsBuffer.width,h/armsBuffer.height);
    ctx.rotate(armAngle());ctx.globalAlpha=clamp(N('arms.strength')*N('dust.strength')*N('dust.texture')*(brightHome()?1.35:1),0,1);ctx.globalCompositeOperation='screen';
    ctx.drawImage(armsBuffer,-armsBuffer.width/2,-armsBuffer.height/2);
    ctx.restore();
  }
  function drawPlane(ctx,W,H,L){
    if(!N('dust.on'))return;
    drawArms(ctx,W,H,L);
    // Broad scattered sunlight, with no drawn spiral filaments.
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.translate(L.x,L.y+H*.025);ctx.rotate(N('camera.roll')*Math.PI/180);ctx.scale(1,N('camera.tilt')*.49);
    const haze=N('light.haze')*N('dust.strength');
    fillRadial(ctx,0,0,W*N('light.reach'),[[0,'rgba(255,193,122,'+haze*.55+')'],[.3,'rgba(170,96,42,'+haze*.25+')'],[1,'rgba(60,29,13,0)']]);
    ctx.restore();
  }
  function drawStar(ctx,L,W,H){
    const id='ragnarok-solar',m=media[id];goClip(id);
    const v=m.video,i=N('light.motion')&&!noMotion&&v&&v.readyState>=2?v:m.still;
    const iw=i.videoWidth||i.naturalWidth,ih=i.videoHeight||i.naturalHeight;
    const dia=W*(brightHome()?N('home.starSize'):N('star.diameter')),size=dia*1.17,glow=N('star.glow');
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
  function shadow(ctx,P,L,size,alpha=1){
    if(!N('shadow.on')||size<9)return;
    const dx=P.x-L.x,dy=P.y-L.y,dist=Math.hypot(dx,dy);if(dist<6)return;
    const a=Math.atan2(dy,dx),l=size*N('shadow.length')*(.72+dist/(K.W*1.5)),w=size*.42;
    ctx.save();ctx.translate(P.x,P.y+size*.18);ctx.rotate(a);
    const g=ctx.createLinearGradient(0,0,l,0);const op=N('shadow.strength')*alpha;
    g.addColorStop(0,'rgba(0,0,0,'+op+')');g.addColorStop(.58,'rgba(0,0,0,'+op*.66+')');g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.filter='blur('+N('shadow.softness')+'px)';
    ctx.beginPath();ctx.moveTo(-size*.07,-w/2);ctx.lineTo(l,-w*.12);ctx.lineTo(l,w*.12);ctx.lineTo(-size*.07,w/2);ctx.quadraticCurveTo(-size*.15,0,-size*.07,-w/2);ctx.fill();
    ctx.restore();
  }
  function drawRock(ctx,P,L,size,art,angle,dim=1,orb=false){
    art=Number(art);
    if(size<14) {
      ctx.save();ctx.globalAlpha=dim*.8;ctx.translate(P.x,P.y);ctx.rotate(angle);
      actualRock(ctx,art,size);ctx.restore();return;
    }
    const q=rockBuffer.getContext('2d'),s=256;
    q.clearRect(0,0,s,s);q.save();q.translate(s/2,s/2);q.rotate(angle);
    if(orb){q.beginPath();q.arc(0,0,s*.37,0,tau);q.clip();}
    const ok=actualRock(q,art,orb?s*1.08:s*.83);q.restore();if(!ok)return;
    // Re-light the real silhouette from the same source point.
    const a=Math.atan2(L.y-P.y,L.x-P.x),vx=Math.cos(a),vy=Math.sin(a);
    q.globalCompositeOperation='source-atop';
    const g=q.createLinearGradient(s/2+vx*s*.48,s/2+vy*s*.48,s/2-vx*s*.48,s/2-vy*s*.48);
    const d=N('light.rockShade'),warm=N('light.rockGlow')*Math.max(.28,1-Math.hypot(P.x-L.x,P.y-L.y)/K.H);
    g.addColorStop(0,'rgba(255,204,146,'+warm+')');g.addColorStop(.26,'rgba(232,177,112,'+warm*.24+')');
    g.addColorStop(.49,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(2,4,10,'+d+')');
    q.fillStyle=g;q.fillRect(0,0,s,s);q.globalCompositeOperation='source-over';
    ctx.save();ctx.globalAlpha=dim;ctx.drawImage(rockBuffer,P.x-size*.6,P.y-size*.6,size*1.2,size*1.2);ctx.restore();
  }
  function makeObjects(t){
    const moving=N('fragments.motion')&&!noMotion,phase=moving?t*N('fragments.speed'):0, out=[];
    const count=N('fragments.count');
    for(const a of fragments.slice(0,count)){
      let x=a.x+Math.sin(phase*.16*a.rate+a.phase)*.055,z=a.z+Math.cos(phase*.1+a.phase)*.016;
      let p=project(x,z);
      if(N('arms.on')&&N('fragments.followArms')){
        const point=M.photoPoints?.[a.art+fragments.indexOf(a)]||{x:a.x*.62,y:a.z*.7};
        const u0=point.x+a.scatter*.08*N('fragments.spread'),v0=point.y+a.scatter*.035*N('fragments.spread');
        const theta=armAngle()+phase*.001*a.rate,roll=N('camera.roll')*Math.PI/180;
        const {w,h}=dustDimensions(K.W,K.H),px=(u0*Math.cos(theta)-v0*Math.sin(theta))*w/2,py=(u0*Math.sin(theta)+v0*Math.cos(theta))*h/2;
        p={x:K.W*N('light.x')+px*Math.cos(roll)-py*Math.sin(roll),y:dustCenter({y:K.H*(brightHome()?N('home.starY'):N('light.y'))},K.H)+px*Math.sin(roll)+py*Math.cos(roll),s:Math.max(.38,1+v0*N('camera.depth'))};
        z=v0;
      }
      let size=a.s*N('fragments.size')*p.s;
      out.push({p,size,art:a.art,rot:a.rot+phase*.035*a.rate,kind:'dust',z,alpha:.7});
    }
    if(!brightHome()&&N('large.on'))for(const a of large.slice(0,N('large.count'))){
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
  function drawHomeHeader(ctx,W,H){
    if(!N('home.brand'))return;
    const y=H*N('home.brandY'),fs=N('home.brandFont');
    ctx.save();ctx.font='700 '+fs+'px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.shadowColor='rgba(16,9,4,.75)';ctx.shadowBlur=6;ctx.fillStyle=N('home.brandColor');
    const bw=brand.naturalWidth?fs*1.48:0,tw=ctx.measureText('SLEIPNIR').width,offset=bw?(bw+8)/2:0;
    if(bw){ctx.drawImage(brand,W/2-(tw+bw+8)/2,y-bw/2,bw,bw);}
    ctx.fillText('SLEIPNIR',W/2+offset,y);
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
        ctx.shadowColor='rgba(35,22,14,'+N('home.objectShadow')+')';
        ctx.shadowBlur=7;ctx.shadowOffsetY=6;
        ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();
      }
      if(N('nodes.labels')){
        ctx.save();ctx.textAlign='center';ctx.textBaseline='top';ctx.font='700 '+N('home.labelSize')+'px system-ui,sans-serif';
        ctx.fillStyle=N('home.labelColor');ctx.shadowBlur=4;ctx.shadowColor='rgba(10,5,2,.88)';
        ctx.fillText(a.label,p.x,p.y+size*.49+3);ctx.restore();
      }
    }
    M.g.nodes=nodes;
  }
  function searchGeometry(L,W,H){
    const mode=isStar()&&N('search.mode')==='integrated'?'separate':N('search.mode');
    if(mode==='off')return null;
    return {mode,x:mode==='integrated'?L.x:W*N('search.x'),
      y:brightHome()?H*N('home.searchY'):mode==='integrated'?L.y+H*N('search.offset'):H*N('search.y'),
      w:W*(brightHome()?N('home.searchWidth'):N('search.width')),h:N('search.height')};
  }
  function drawSearch(ctx,L,W,H){
    const g=searchGeometry(L,W,H); M.g.search=g;if(!g)return;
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
    ctx.save();ctx.translate(g.x,g.y);
    const bg=ctx.createLinearGradient(0,-g.h/2,0,g.h/2);
    bg.addColorStop(0,'rgba(2,3,6,.55)');bg.addColorStop(.26,'rgba(1,2,4,.96)');
    bg.addColorStop(.7,'rgba(1,2,4,.96)');bg.addColorStop(1,'rgba(3,4,7,.66)');
    ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(-g.w/2,-g.h/2,g.w,g.h,g.h*.5);ctx.fill();
    ctx.strokeStyle='rgba(255,221,165,.30)';ctx.lineWidth=.7;ctx.stroke();
    const text=N('search.hint'),font=N('search.font');
    ctx.font='500 '+font+'px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
    const tw=ctx.measureText(text).width, x=-(tw+23)/2;
    ctx.strokeStyle='rgba(230,220,204,.88)';ctx.lineWidth=1.35;ctx.beginPath();ctx.arc(x+6,-2,5.3,0,Math.PI*2);ctx.moveTo(x+10,2);ctx.lineTo(x+14,6);ctx.stroke();
    ctx.fillStyle='rgba(237,229,215,.9)';ctx.fillText(text,x+21,0);
    ctx.restore();
  }
  function hitSearch(p){
    const g=M.g.search;return !!(g&&Math.abs(p.x-g.x)<g.w/2+5&&Math.abs(p.y-g.y)<Math.max(24,g.h/2+4));
  }
  function openSearch(){
    if(M.searchDialog?.open)return;
    if(!M.searchDialog){
      const d=document.createElement('dialog');d.style.cssText='background:#111720;color:#e9e6dd;border:1px solid #6c5947;border-radius:16px;padding:20px;width:min(420px,90vw);box-shadow:0 15px 90px #000;max-height:75vh';
      d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><strong>Search Sleipnir</strong><button type="button" data-close>Close</button></div><input type="search" aria-label="Search preview" placeholder="Search the universe" style="width:100%;height:42px;margin-bottom:12px;background:#080c12;color:#ede7d9;border:1px solid #78664f;border-radius:25px;padding:0 14px"><p style="font-size:12px;color:#99aaba">Studio preview · categories only. Live product search is not connected here.</p><div data-results></div>';
      const input=d.querySelector('input'),results=d.querySelector('[data-results]');
      function update(){
        const q=input.value.trim().toLowerCase();results.replaceChildren();
        for(const a of activeCategories().filter(a=>!q||a.label.toLowerCase().includes(q))){
          const b=document.createElement('button');b.type='button';b.textContent=a.label;b.style.cssText='display:block;width:100%;text-align:left;margin:6px 0;padding:10px';b.onclick=()=>{d.close();K.openSectionOf(sc,'Commerce',a.label+(brightHome()?' · 3D object':''));};results.append(b);
        }
        if(!results.children.length){const e=document.createElement('p');e.textContent='No draft category matches.';results.append(e);}
      }
      input.addEventListener('input',update);d.querySelector('[data-close]').onclick=()=>d.close();
      d.addEventListener('close',()=>{K.previewCovered=false;syncVideos();});
      d.addEventListener('cancel',()=>{K.previewCovered=false;});
      document.body.appendChild(d);M.searchDialog=d;M.updateSearch=update;
    }
    M.searchDialog.querySelector('input').value='';M.updateSearch();
    K.previewCovered=true;M.searchDialog.showModal();M.searchDialog.querySelector('input').focus();
  }
  function drawDock(ctx,W,H,L){
    M.g.dock=[];
    if(!N('dock.on'))return;
    const y=H-N('dock.y'),size=N('dock.size'),labels=N('dock.labels');
    ctx.save();
    const g=ctx.createLinearGradient(0,y-size,0,H);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,brightHome()?'rgba(36,23,13,.22)':'rgba(0,0,0,.74)');ctx.fillStyle=g;ctx.fillRect(0,y-size,W,H-y+size);
    for(let i=0;i<dock.length;i++){
      const [key,label]=dock[i],x=W*(i+.5)/dock.length,im=ART[key];
      if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size);
      if(labels){ctx.font='600 '+N('dock.font')+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle=brightHome()?'#fff4de':'#c0e5ee';if(brightHome()){ctx.shadowColor='#26180e';ctx.shadowBlur=4;}ctx.fillText(label,x,y+size*.45+2);}
      M.g.dock.push({x,y,label,size});
    }
    ctx.restore();
  }
  function draw(ctx,now,studio){
    const W=K.W,H=K.H,L={x:W*N('light.x'),y:H*(brightHome()?N('home.starY'):N('light.y'))};M.g={hole:null,nodes:[],dock:[]};
    drawSky(ctx,W,H);
    drawPlane(ctx,W,H,L);
    const objects=makeObjects(M.time);
    for(const o of objects)if(o.z<0)shadow(ctx,o.p,L,o.size,o.alpha*.72);
    for(const o of objects)if(o.z<0)drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);
    drawHole(ctx,L,W,H);
    for(const o of objects)if(o.z>=0)shadow(ctx,o.p,L,o.size,o.alpha*(o.kind==='node'?1:.65));
    for(const o of objects)if(o.z>=0)drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);
    if(brightHome()){drawHomeHeader(ctx,W,H);drawHomeObjects(ctx,W,H,L);}else{drawLabels(ctx,objects);M.g.nodes=objects.filter(o=>o.kind==='node');}
    const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,brightHome()?'rgba(0,0,0,.04)':'rgba(0,0,0,.22)');v.addColorStop(.13,'rgba(0,0,0,0)');v.addColorStop(.82,'rgba(0,0,0,0)');v.addColorStop(1,brightHome()?'rgba(0,0,0,.04)':'rgba(0,0,0,.25)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(!brightHome()&&N('title.on')){ctx.save();ctx.font='500 '+N('title.size')+'px Georgia,serif';ctx.fillStyle='#e1d1b6';ctx.textAlign='center';ctx.textBaseline='top';ctx.letterSpacing='5px';ctx.fillText(N('title.text'),W/2,34);ctx.restore();}
    if(!brightHome()&&N('light.searchLabel')){ctx.save();ctx.fillStyle='rgba(235,222,202,.85)';ctx.font='500 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('SEARCH',L.x,L.y+W*N('light.size')*.30+12);ctx.restore();}
    drawSearch(ctx,L,W,H);
    drawDock(ctx,W,H,L);
    if(studio)K.hl(ctx,now);
  }
  function findNode(p){return [...(M.g.nodes||[])].reverse().find(o=>Math.hypot(o.p.x-p.x,o.p.y-p.y)<Math.max(25,o.size*.62));}
  const sc=K.screen({
    id:ID,area:'Home',title:'Ragnarök · homepage draft',docId:'sleipnir_ragnarok_home_draft_v1',
    crumb:'Sleipnir › Home · Remains of Asgard <small>· visual draft only</small>',
    docMeta:{widget:'HomePage',part:'Ragnarök independent visual draft',source:'Studio first, no app deployment'},
    startGroup:'Camera',startSection:'Homepage layout',
    spec(d){
      d('Camera','Homepage layout','camera','home.style','Homepage appearance','select','objects',{opts:[['objects','Original home · realistic objects'],['rocks','Previous space-rock draft']]});
      num(d,'Camera','Homepage layout','camera','home.illumination','Whole-page illumination',.86,0,1);
      num(d,'Camera','Homepage layout','camera','home.dustHeight','Full-page dust extension',2.75,.6,4.5);
      num(d,'Camera','Homepage layout','camera','home.dustCenter','Dust vertical center',.50,.15,.85);
      d('Camera','Homepage layout','title','home.brand','Show Sleipnir title','bool',true);
      num(d,'Camera','Homepage layout','title','home.brandY','Title vertical position',.23,.08,.8);
      num(d,'Camera','Homepage layout','title','home.brandFont','Title size',23,12,42,1,'px');
      d('Camera','Homepage layout','title','home.brandColor','Title color','color','#fff3cf');
      num(d,'Camera','Perspective','camera','camera.tilt','Camera pitch / plane depth',.80,.25,1.25);
      num(d,'Camera','Perspective','camera','camera.depth','Near / far size difference',.24,0,.65);
      num(d,'Camera','Perspective','camera','camera.roll','Dust plane roll',-3,-30,30,1,'°');
      d('Camera','Title','title','title.on','Show homepage title','bool',false);
      d('Camera','Title','title','title.text','Title','text','SLEIPNIR');
      num(d,'Camera','Title','title','title.size','Title size',15,10,30,1,'px');
      d('Light source','Source','hole','light.kind','Central light','select','star',{opts:[['star','Star · NASA solar footage'],['blackhole','Black hole (previous draft)']]});
      num(d,'Light source','Source','hole','home.starY','Home star vertical position',.135,.06,.60);
      num(d,'Light source','Source','hole','home.starSize','Home star diameter',.185,.06,.5);
      num(d,'Light source','Source','hole','star.diameter','Star diameter',.27,.08,.70);
      num(d,'Light source','Source','hole','star.glow','Star light bloom',.86,0,1);
      d('Light source','Black hole','hole','light.source','Optional black hole footage','select','v1-garg-edge',{opts:clips.filter(c=>c[0]!=='ragnarok-solar').map(c=>[c[0],c[1]])});
      d('Light source','Source','hole','light.motion','Play footage','bool',true);
      num(d,'Light source','Source','hole','light.x','Horizontal position',.50,.15,.85);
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
      d('Light source','Search','search','search.mode','Search design','select','separate',{opts:[['integrated','Elongated black hole'],['separate','Separate flowing aperture'],['off','Hidden']]});
      d('Light source','Search','search','search.motion','Animate actual gas footage','bool',true);
      d('Light source','Search','search','search.hint','Search hint','text','Search Sleipnir');
      num(d,'Light source','Search','search','search.stretch','Elongate main black hole',1.26,1,1.9);
      num(d,'Light source','Search','search','home.searchY','Home search vertical position',.31,.08,.85);
      num(d,'Light source','Search','search','home.searchWidth','Home search width',.86,.25,.95);
      num(d,'Light source','Search','search','search.width','Aperture width (screen ratio)',.59,.25,.91);
      num(d,'Light source','Search','search','search.height','Aperture height',32,20,66,1,'px');
      num(d,'Light source','Search','search','search.offset','Integrated vertical offset',.016,-.13,.13);
      num(d,'Light source','Search','search','search.x','Separate horizontal position',.50,.15,.85);
      num(d,'Light source','Search','search','search.y','Separate vertical position',.11,.07,.85);
      num(d,'Light source','Search','search','search.glow','Flowing light intensity',1.10,.25,2.3);
      num(d,'Light source','Search','search','search.rim','Animated gas visibility',.70,0,1);
      num(d,'Light source','Search','search','search.font','Search text size',13,10,21,1,'px');
      d('Light source','Search','hole','light.searchLabel','Extra search caption (optional)','bool',false);
      d('Environment','Deep space','camera','sky.photo','Existing starfield','select','space_08',{opts:[['space_08','Dark deep space'],['space_01','Deep galaxy field'],['space2_08','Dark field II'],['space_04','Amber nebula'],['space2_07','Shattered cloud']]});
      num(d,'Environment','Deep space','camera','sky.strength','Background photograph opacity',.48,0,1);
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
      num(d,'Environment','Spiral arms','camera','arms.speed','Photographic plane rotation',.45,0,3);
      d('Environment','Shadows','camera','shadow.on','Projected shadows','bool',true);
      num(d,'Environment','Shadows','camera','shadow.length','Shadow length multiplier',3.1,.2,7,.1,'×');
      num(d,'Environment','Shadows','camera','shadow.strength','Shadow darkness',.70,0,1);
      num(d,'Environment','Shadows','camera','shadow.softness','Penumbra softness',4.1,0,12,.2,'px');
      d('Fragments','Small debris','camera','fragments.motion','Slow drift','bool',true);
      num(d,'Fragments','Small debris','camera','fragments.count','Tiny debris count',190,0,300,1);
      d('Fragments','Small debris','camera','fragments.followArms','Travel along dust arms','bool',true);
      num(d,'Fragments','Small debris','camera','fragments.spread','Debris scatter across arms',.9,.12,2.8);
      num(d,'Fragments','Small debris','camera','fragments.size','Tiny debris size',.48,.15,2);
      num(d,'Fragments','Small debris','camera','fragments.speed','Motion speed',.35,0,3);
      d('Fragments','Giant ruins','camera','large.on','Drifting Asgard ruins','bool',true);
      num(d,'Fragments','Giant ruins','camera','large.count','Large fragments',3,0,12,1);
      num(d,'Fragments','Giant ruins','camera','large.size','Ruins scale',.70,.2,2.4);
      d('Fragments','Giant ruins','camera','large.rotate','Gradual rotation','bool',true);
      num(d,'Commerce','General','nodes','nodes.scale','All commerce objects scale',.92,.45,2);
      d('Commerce','General','nodes','nodes.labels','Show category labels','bool',true);
      num(d,'Commerce','General','nodes','nodes.font','Label font size',12,8,22,.5,'px');
      d('Commerce','General','nodes','nodes.labelColor','Label color','color','#dfdfd8');
      d('Commerce','General','nodes','home.objectMaterial','Category artwork','select','norse',{opts:[['norse','Norse carved stone'],['modern','Modern photo objects']]});
      num(d,'Commerce','General','nodes','home.objectScale','Photo object scale',1,.5,1.65);
      num(d,'Commerce','General','nodes','home.labelSize','Photo object label size',14,9,22,.5,'px');
      d('Commerce','General','nodes','home.labelColor','Photo object label color','color','#fff8e9');
      num(d,'Commerce','General','nodes','home.objectShadow','Photo object shadow',.52,0,1);
      for(const a of homeObjects){
        const k='object.'+a.id+'.',sec=a.label+' · 3D object',tar='node:'+a.id;
        d('Commerce',sec,tar,k+'on','Show object','bool',true);
        num(d,'Commerce',sec,tar,k+'x','Horizontal position',a.x,.08,.92);
        num(d,'Commerce',sec,tar,k+'y','Vertical position',a.y,.14,.88);
        num(d,'Commerce',sec,tar,k+'size','Object size',a.size,38,200,1,'px');
        num(d,'Commerce',sec,tar,k+'rot','Object rotation',0,-180,180,1,'°');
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
      num(d,'Bottom navigation','Dock','dock','dock.size','Rock size',48,24,84,1,'px');
      num(d,'Bottom navigation','Dock','dock','dock.y','Height from bottom',53,30,125,1,'px');
      d('Bottom navigation','Dock','dock','dock.labels','Show labels','bool',true);
      num(d,'Bottom navigation','Dock','dock','dock.font','Text size',12,8,22,.5,'px');
    },
    onShow(){M.active=true;M.clip=null;goClip(activeSource());syncVideos();},
    onHide(){M.active=false;Object.values(media).forEach(m=>m.video?.pause());M.drag=null;},
    onSet(k){if(k==='light.source'||k==='light.kind'){M.clip=null;goClip(activeSource());}if(k==='light.motion'||k==='search.motion'||k==='search.mode')syncVideos();},
    update(dt){M.time+=Math.min(dt,.10);if(Math.floor(M.time)!==M.lastSync){M.lastSync=Math.floor(M.time);syncVideos();}},
    draw,
    highlight(ctx,target,sub,H1){
      if(target==='search'){const g=M.g.search;if(g)H1(()=>{ctx.beginPath();ctx.roundRect(g.x-g.w/2-3,g.y-g.h/2-3,g.w+6,g.h+6,g.h/2+3);});}
      else if(target==='hole'||target==='title') {
        const g=M.g.hole;if(g)H1(()=>{ctx.beginPath();ctx.ellipse(g.x,g.y,g.w/2,g.h/2,0,0,tau);});
      } else if(target?.startsWith('node:')){
        const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.64,0,tau);});
      }else if(target==='dock'){H1(()=>{ctx.beginPath();ctx.rect(5,K.H-N('dock.y')-N('dock.size')/2,K.W-10,N('dock.size')+N('dock.font')+4);});}
      else if(target==='nodes'){M.g.nodes?.forEach(o=>H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.62,0,tau);}));}
      else H1(()=>{ctx.beginPath();ctx.rect(4,4,K.W-8,K.H-8);});
    },
    bounds(target){
      const sq=(x,y,s)=>({x:x-s/2,y:y-s/2,s});
      if(target==='search'){const g=M.g.search;return g?sq(g.x,g.y,g.w*1.24):sq(K.W/2,K.H*.36,K.W);}
      if(target==='hole'){const g=M.g.hole;return g?sq(g.x,g.y,g.w*1.4):sq(K.W/2,K.H*.36,K.W);}
      if(target?.startsWith('node:')){const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)return sq(o.p.x,o.p.y,o.size*2.1);}
      if(target==='dock')return sq(K.W/2,K.H-N('dock.y'),K.W);
      return sq(K.W/2,K.H*.42,K.W);
    },
    pick(p){
      if(hitSearch(p))return ['Light source','Search'];
      const a=findNode(p);if(a)return ['Commerce',a.a.label+(brightHome()?' · 3D object':'')];
      const g=M.g.hole;if(g&&Math.abs(p.x-g.x)<g.w*.5&&Math.abs(p.y-g.y)<g.h*.5)return ['Light source',isStar()?'Source':'Black hole'];
      if(p.y>K.H-N('dock.y')-N('dock.size')/2)return ['Bottom navigation','Dock'];
      return ['Camera','Perspective'];
    },
    pointer:{
      down(p){syncVideos();if(hitSearch(p)){M.drag={search:true,sx:p.x,sy:p.y,moved:false};return;}const n=findNode(p);M.drag=n?{id:n.a.id,sx:p.x,sy:p.y,dx:n.p.x-p.x,dy:n.p.y-p.y,moved:false}:null;},
      move(p){const d=M.drag;if(!d||d.search)return;if(Math.hypot(p.x-d.sx,p.y-d.sy)<4&&!d.moved)return;d.moved=true;if(brightHome()){K.setVal('object.'+d.id+'.x',clamp((p.x+d.dx)/K.W,.08,.92));K.setVal('object.'+d.id+'.y',clamp((p.y+d.dy)/K.H,.14,.88));}else{const {x,z}=inverse({x:p.x+d.dx,y:p.y+d.dy});K.setVal('node.'+d.id+'.x',x);K.setVal('node.'+d.id+'.z',z);}},
      up(p){const d=M.drag;M.drag=null;if(d?.search){if(Math.hypot(p.x-d.sx,p.y-d.sy)<12)openSearch();return;}if(d?.moved){K.commit();return;}if(d){const a=activeCategories().find(a=>a.id===d.id);if(a)K.openSectionOf(sc,'Commerce',a.label+(brightHome()?' · 3D object':''));return;}const g=M.g.hole;if(g&&Math.hypot(p.x-g.x,p.y-g.y)<g.w*.5){K.openSectionOf(sc,'Light source',isStar()?'Source':'Black hole');return;}const b=M.g.dock?.find(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.size*.65);if(b)K.status(b.label+' · visual draft only; existing app navigation is unchanged.');}
    }
  });
  window.RagnarokHomeDraft=sc;
})();

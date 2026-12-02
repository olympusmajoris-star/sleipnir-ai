/* Ragnarök — independent visual-only Sleipnir homepage draft.
   All photo/rock media is reused from the existing Studio. No live app routes,
   marketplace records, customer data, or existing design documents are changed. */
(() => {
  'use strict';
  const K = window.StudioKit;
  const { clamp } = K;
  const ID = 'ragnarok-home-draft';
  const ART = {}, media = {};
  const tau = Math.PI * 2;
  const M = {time:0, active:false, drag:null, ready:false, g:{}, dustKey:'', clip:null};
  const makeCanvas = (w,h) => Object.assign(document.createElement('canvas'),{width:w,height:h});
  const lightBuffer=makeCanvas(760,430), dustBuffer=makeCanvas(780,600), rockBuffer=makeCanvas(256,256);
  const clips=[
    ['v4-pale-disk','White gold • gravitational lens',.49,.48,0],
    ['v1-garg-close','Golden ultramassive',.59,.54,.12],
    ['v1-garg-edge','Edge-on white-gold',.47,.43,.12],
    ['v1-white-tilt','Tilted white accretion disk',.50,.50,.12]
  ];
  const img = src => {const i=new Image(); i.src=src; return i;};
  clips.forEach(([id])=>{ media[id]={still:img('lib/stills/'+id+'.jpg')}; });
  const noMotion=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function goClip(id) {
    if(M.clip===id)return;
    Object.values(media).forEach(m=>m.video?.pause());
    M.clip=id;
    const m=media[id];if(!m)return;
    if(!m.video) {
      const v=document.createElement('video');
      v.muted=true;v.autoplay=false;v.loop=true;v.playsInline=true;v.preload='auto';
      v.src='lib/clips/'+id+'.mp4';m.video=v;
    }
    if(M.active&&sc.P['light.motion']&&!noMotion)m.video.play().catch(()=>{});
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
  const dock=[['home','Asgard'],['swap','Birka'],['track','Track'],['messages','Raven']];
  const num=(d,g,s,t,key,label,value,min,max,step=.01,unit='')=>d(g,s,t,key,label,'num',value,{min,max,step,unit});
  const N=(k)=>sc.P[k];
  function seeded(seed){let a=seed>>>0;return ()=>{a=(Math.imul(1664525,a)+1013904223)>>>0;return a/4294967296;};}
  const rng=seeded(42);
  const fragments=Array.from({length:130},(_,i)=>({x:(rng()*2-1)*1.33,z:rng()*2-.82,s:3+rng()*10,rot:rng()*tau,phase:rng()*tau,art:i%6,rate:.5+rng()}));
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
    if(!i){for(const [x,y,s,a] of stars){ctx.fillStyle='rgba(195,209,224,'+(a*.6)+')';ctx.fillRect(x*W,y*H,s,s);}}
  }
  // Actual accretion footage projected into a feathered, oblique dust plane.
  function prepareDust(){
    const src=media['v1-garg-close'].still;if(!src.naturalWidth)return false;
    const key=String(N('dust.texture'))+'|'+String(N('dust.warmth'))+'|'+!!ART.space2_07;if(key===M.dustKey)return true;M.dustKey=key;
    const q=dustBuffer.getContext('2d'),w=dustBuffer.width,h=dustBuffer.height;
    q.clearRect(0,0,w,h);
    const g=q.createRadialGradient(w*.5,h*.39,12,w*.5,h*.46,w*.5);
    g.addColorStop(0,'rgba(240,178,103,.83)');g.addColorStop(.32,'rgba(143,96,65,.72)');g.addColorStop(.72,'rgba(68,47,39,.48)');g.addColorStop(1,'rgba(16,19,26,0)');
    q.fillStyle=g;q.fillRect(0,0,w,h);
    // Lower-left disk dust from the user's existing cinematic image.
    q.save();q.globalAlpha=N('dust.texture');q.globalCompositeOperation='screen';
    q.filter='brightness(.56) saturate('+N('dust.warmth')+')';
    const sw=src.naturalWidth,sh=src.naturalHeight;
    q.translate(w*.5,h*.47);q.rotate(-.09);
    q.drawImage(src,sw*.025,sh*.42,sw*.42,sh*.40,-w*.73,-h*.52,w*1.46,h*1.04);
    q.restore();
    // Smooth elliptical edges, not a hard ellipse or UI ring.
    // Real nebula microstructure blended into the disk dust.
    if(ART.space2_07) {
      q.save();q.globalCompositeOperation='screen';q.globalAlpha=.32*N('dust.texture');
      q.filter='brightness(.48) saturate(.45) sepia(.38)';
      const n=ART.space2_07;
      q.drawImage(n,0,n.naturalHeight*.25,n.naturalWidth,n.naturalHeight*.52,0,0,w,h);
      q.restore();
    }
    q.globalCompositeOperation='destination-in';
    q.save();q.translate(w*.5,h*.5);q.scale(w*.5,h*.5);
    const edge=q.createRadialGradient(0,0,.05,0,0,1);
    edge.addColorStop(0,'#fff');edge.addColorStop(.37,'rgba(255,255,255,.96)');
    edge.addColorStop(.70,'rgba(255,255,255,.54)');edge.addColorStop(1,'rgba(255,255,255,0)');
    q.fillStyle=edge;q.fillRect(-1,-1,2,2);q.restore();q.globalCompositeOperation='source-over';
    return true;
  }
  function drawPlane(ctx,W,H,L){
    if(!N('dust.on'))return;
    ctx.save();
    ctx.translate(L.x,L.y+H*.085);
    ctx.rotate(N('camera.roll')*Math.PI/180);
    const w=W*N('dust.width'),h=H*.81*N('camera.tilt')*N('dust.depth');
    ctx.globalAlpha=N('dust.strength');
    if(prepareDust())ctx.drawImage(dustBuffer,-w/2,-h*.41,w,h);
    ctx.restore();
    // The same disk lights dust. Local falloff rather than a full-screen tint.
    ctx.save();ctx.globalCompositeOperation='screen';
    ctx.translate(L.x,L.y+H*.04);ctx.scale(1,N('camera.tilt')*.8);
    fillRadial(ctx,0,0,W*N('light.reach'),[[0,'rgba(255,195,124,'+N('light.haze')+')'],[.3,'rgba(170,96,42,'+N('light.haze')*.40+')'],[1,'rgba(60,29,13,0)']]);
    ctx.restore();
  }
  function drawHole(ctx,L,W,H){
    const id=N('light.source'),m=media[id],config=clips.find(v=>v[0]===id)||clips[0];if(!m)return;
    goClip(id);
    let i=m.video;
    if(!N('light.motion')||noMotion||!i||i.readyState<2)i=m.still;
    const iw=i.videoWidth||i.naturalWidth,ih=i.videoHeight||i.naturalHeight;
    const size=W*N('light.size'),hh=size*.61;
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
      let p=project(x,z),size=a.s*N('fragments.size')*p.s;
      out.push({p,size,art:a.art,rot:a.rot+phase*.035*a.rate,kind:'dust',z,alpha:.7});
    }
    if(N('large.on'))for(const a of large.slice(0,N('large.count'))){
      const x=((a.x-phase*.022*a.rate+3.4*500)%3.4+3.4)%3.4-1.7;
      const p=project(x,a.z),size=a.s*N('large.size')*p.s;
      out.push({p,size,art:a.art,rot:a.rot+(N('large.rotate')?phase*.06*a.rate:0),kind:'large',z:a.z,alpha:.55});
    }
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
  function drawDock(ctx,W,H,L){
    M.g.dock=[];
    if(!N('dock.on'))return;
    const y=H-N('dock.y'),size=N('dock.size'),labels=N('dock.labels');
    ctx.save();
    const g=ctx.createLinearGradient(0,y-size,0,H);
    g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.74)');ctx.fillStyle=g;ctx.fillRect(0,y-size,W,H-y+size);
    for(let i=0;i<dock.length;i++){
      const [key,label]=dock[i],x=W*(i+.5)/dock.length,im=ART[key];
      if(im)ctx.drawImage(im,x-size/2,y-size/2,size,size);
      if(labels){ctx.font='600 '+N('dock.font')+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#c0e5ee';ctx.fillText(label,x,y+size*.45+2);}
      M.g.dock.push({x,y,label,size});
    }
    ctx.restore();
  }
  function draw(ctx,now,studio){
    const W=K.W,H=K.H,L={x:W*N('light.x'),y:H*N('light.y')};M.g={hole:null,nodes:[],dock:[]};
    drawSky(ctx,W,H);
    drawPlane(ctx,W,H,L);
    const objects=makeObjects(M.time);
    for(const o of objects)if(o.z<0)shadow(ctx,o.p,L,o.size,o.alpha*.72);
    for(const o of objects)if(o.z<0)drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);
    drawHole(ctx,L,W,H);
    for(const o of objects)if(o.z>=0)shadow(ctx,o.p,L,o.size,o.alpha*(o.kind==='node'?1:.65));
    for(const o of objects)if(o.z>=0)drawRock(ctx,o.p,L,o.size,o.art,o.rot,o.alpha,o.orb);
    drawLabels(ctx,objects);
    M.g.nodes=objects.filter(o=>o.kind==='node');
    const v=ctx.createLinearGradient(0,0,0,H);v.addColorStop(0,'rgba(0,0,0,.22)');v.addColorStop(.13,'rgba(0,0,0,0)');v.addColorStop(.82,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.25)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
    if(N('title.on')){ctx.save();ctx.font='500 '+N('title.size')+'px Georgia,serif';ctx.fillStyle='#e1d1b6';ctx.textAlign='center';ctx.textBaseline='top';ctx.letterSpacing='5px';ctx.fillText(N('title.text'),W/2,34);ctx.restore();}
    if(N('light.searchLabel')){ctx.save();ctx.fillStyle='rgba(235,222,202,.85)';ctx.font='500 11px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('SEARCH',L.x,L.y+W*N('light.size')*.30+12);ctx.restore();}
    drawDock(ctx,W,H,L);
    if(studio)K.hl(ctx,now);
  }
  function findNode(p){return [...(M.g.nodes||[])].reverse().find(o=>Math.hypot(o.p.x-p.x,o.p.y-p.y)<Math.max(25,o.size*.62));}
  const sc=K.screen({
    id:ID,area:'Home',title:'Ragnarök · homepage draft',docId:'sleipnir_ragnarok_home_draft_v1',
    crumb:'Sleipnir › Home · Remains of Asgard <small>· visual draft only</small>',
    docMeta:{widget:'HomePage',part:'Ragnarök independent visual draft',source:'Studio first, no app deployment'},
    startGroup:'Camera',startSection:'Perspective',
    spec(d){
      num(d,'Camera','Perspective','camera','camera.tilt','Camera pitch / plane depth',.80,.25,1.25);
      num(d,'Camera','Perspective','camera','camera.depth','Near / far size difference',.24,0,.65);
      num(d,'Camera','Perspective','camera','camera.roll','Dust plane roll',-3,-30,30,1,'°');
      d('Camera','Title','title','title.on','Show homepage title','bool',false);
      d('Camera','Title','title','title.text','Title','text','SLEIPNIR');
      num(d,'Camera','Title','title','title.size','Title size',15,10,30,1,'px');
      d('Light source','Black hole','hole','light.source','Existing cinematic footage','select','v4-pale-disk',{opts:clips.map(c=>[c[0],c[1]])});
      d('Light source','Black hole','hole','light.motion','Play footage','bool',true);
      num(d,'Light source','Black hole','hole','light.x','Horizontal position',.50,.15,.85);
      num(d,'Light source','Black hole','hole','light.y','Vertical position',.36,.17,.65);
      num(d,'Light source','Black hole','hole','light.size','Disk width (screen ratio)',.78,.28,1.65);
      num(d,'Light source','Black hole','hole','light.roll','Tilt disk',0,-50,50,1,'°');
      num(d,'Light source','Lighting','hole','light.exposure','Accretion exposure',1.15,.4,2.3);
      num(d,'Light source','Lighting','hole','light.saturation','Saturation',.76,0,1.7);
      num(d,'Light source','Lighting','camera','light.reach','Illumination reach',.90,.25,2.5);
      num(d,'Light source','Lighting','camera','light.haze','Scattered gold light',.45,0,1);
      num(d,'Light source','Lighting','camera','light.rockGlow','Warm illuminated rock edges',.42,0,1);
      num(d,'Light source','Lighting','camera','light.rockShade','Dark side of rock',.82,0,1);
      d('Light source','Search','hole','light.searchLabel','Show search label','bool',false);
      d('Environment','Deep space','camera','sky.photo','Existing starfield','select','space_08',{opts:[['space_08','Dark deep space'],['space_01','Deep galaxy field'],['space2_08','Dark field II'],['space_04','Amber nebula'],['space2_07','Shattered cloud']]});
      num(d,'Environment','Deep space','camera','sky.strength','Background photograph opacity',.48,0,1);
      d('Environment','Cosmic dust','camera','dust.on','Show dusty plane','bool',true);
      num(d,'Environment','Cosmic dust','camera','dust.width','Plane width',1.7,.8,3);
      num(d,'Environment','Cosmic dust','camera','dust.depth','Plane depth',.95,.45,1.8);
      num(d,'Environment','Cosmic dust','camera','dust.strength','Dust visibility',.83,0,1);
      num(d,'Environment','Cosmic dust','camera','dust.texture','Real disk texture opacity',.76,0,1);
      num(d,'Environment','Cosmic dust','camera','dust.warmth','Dust saturation',.62,0,1.6);
      d('Environment','Shadows','camera','shadow.on','Projected shadows','bool',true);
      num(d,'Environment','Shadows','camera','shadow.length','Shadow length multiplier',3.1,.2,7,.1,'×');
      num(d,'Environment','Shadows','camera','shadow.strength','Shadow darkness',.70,0,1);
      num(d,'Environment','Shadows','camera','shadow.softness','Penumbra softness',4.1,0,12,.2,'px');
      d('Fragments','Small debris','camera','fragments.motion','Slow drift','bool',true);
      num(d,'Fragments','Small debris','camera','fragments.count','Tiny debris count',85,0,130,1);
      num(d,'Fragments','Small debris','camera','fragments.size','Tiny debris size',.66,.15,2);
      num(d,'Fragments','Small debris','camera','fragments.speed','Motion speed',.35,0,3);
      d('Fragments','Giant ruins','camera','large.on','Drifting Asgard ruins','bool',true);
      num(d,'Fragments','Giant ruins','camera','large.count','Large fragments',3,0,12,1);
      num(d,'Fragments','Giant ruins','camera','large.size','Ruins scale',.70,.2,2.4);
      d('Fragments','Giant ruins','camera','large.rotate','Gradual rotation','bool',true);
      num(d,'Commerce','General','nodes','nodes.scale','All commerce objects scale',.92,.45,2);
      d('Commerce','General','nodes','nodes.labels','Show category labels','bool',true);
      num(d,'Commerce','General','nodes','nodes.font','Label font size',12,8,22,.5,'px');
      d('Commerce','General','nodes','nodes.labelColor','Label color','color','#dfdfd8');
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
    onShow(){M.active=true;M.clip=null;goClip(N('light.source'));},
    onHide(){M.active=false;Object.values(media).forEach(m=>m.video?.pause());M.drag=null;},
    onSet(k){if(k==='light.source'){M.clip=null;goClip(N(k));}if(k==='light.motion'){const m=media[M.clip];if(m?.video){if(N(k)&&!noMotion)m.video.play().catch(()=>{});else m.video.pause();}}},
    update(dt){M.time+=Math.min(dt,.10);},
    draw,
    highlight(ctx,target,sub,H1){
      if(target==='hole'||target==='title') {
        const g=M.g.hole;if(g)H1(()=>{ctx.beginPath();ctx.ellipse(g.x,g.y,g.w/2,g.h/2,0,0,tau);});
      } else if(target?.startsWith('node:')){
        const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.64,0,tau);});
      }else if(target==='dock'){H1(()=>{ctx.beginPath();ctx.rect(5,K.H-N('dock.y')-N('dock.size')/2,K.W-10,N('dock.size')+N('dock.font')+4);});}
      else if(target==='nodes'){M.g.nodes?.forEach(o=>H1(()=>{ctx.beginPath();ctx.arc(o.p.x,o.p.y,o.size*.62,0,tau);}));}
      else H1(()=>{ctx.beginPath();ctx.rect(4,4,K.W-8,K.H-8);});
    },
    bounds(target){
      const sq=(x,y,s)=>({x:x-s/2,y:y-s/2,s});
      if(target==='hole'){const g=M.g.hole;return g?sq(g.x,g.y,g.w*1.4):sq(K.W/2,K.H*.36,K.W);}
      if(target?.startsWith('node:')){const o=M.g.nodes?.find(o=>o.a.id===target.split(':')[1]);if(o)return sq(o.p.x,o.p.y,o.size*2.1);}
      if(target==='dock')return sq(K.W/2,K.H-N('dock.y'),K.W);
      return sq(K.W/2,K.H*.42,K.W);
    },
    pick(p){
      const a=findNode(p);if(a)return ['Commerce',a.a.label];
      const g=M.g.hole;if(g&&Math.abs(p.x-g.x)<g.w*.5&&Math.abs(p.y-g.y)<g.h*.5)return ['Light source','Black hole'];
      if(p.y>K.H-N('dock.y')-N('dock.size')/2)return ['Bottom navigation','Dock'];
      return ['Camera','Perspective'];
    },
    pointer:{
      down(p){const n=findNode(p);M.drag=n?{id:n.a.id,sx:p.x,sy:p.y,dx:n.p.x-p.x,dy:n.p.y-p.y,moved:false}:null;},
      move(p){const d=M.drag;if(!d)return;if(Math.hypot(p.x-d.sx,p.y-d.sy)<4&&!d.moved)return;d.moved=true;const {x,z}=inverse({x:p.x+d.dx,y:p.y+d.dy});K.setVal('node.'+d.id+'.x',x);K.setVal('node.'+d.id+'.z',z);},
      up(p){const d=M.drag;M.drag=null;if(d?.moved){K.commit();return;}if(d){const a=categories.find(a=>a.id===d.id);K.openSectionOf(sc,'Commerce',a.label);return;}const g=M.g.hole;if(g&&Math.hypot(p.x-g.x,p.y-g.y)<g.w*.5){K.openSectionOf(sc,'Light source','Black hole');return;}const b=M.g.dock?.find(o=>Math.hypot(o.x-p.x,o.y-p.y)<o.size*.65);if(b)K.status(b.label+' · visual draft only; existing app navigation is unchanged.');}
    }
  });
  window.RagnarokHomeDraft=sc;
})();

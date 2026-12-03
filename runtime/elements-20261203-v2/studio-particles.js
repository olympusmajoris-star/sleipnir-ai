/* Seeded decorative particles. Artwork is supplied by the host; this module never fetches it. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudioParticles = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';
  const TAU = Math.PI * 2, DEG = Math.PI / 180, MAX_COUNT = 200;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const number = (v, d, a, b) => Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Number(v), a, b) : d;
  const mod = (n, span) => ((n % span) + span) % span;
  const smooth = n => { const x = clamp(n, 0, 1); return x * x * (3 - 2 * x); };
  const opposite = {left:'right', right:'left', top:'bottom', bottom:'top'};
  const edgeOptions = [['auto','Automatic'],['left','Left'],['right','Right'],['top','Top'],['bottom','Bottom']];

  const defaults = Object.freeze({
    enabled:true, appearance:'assets', assets:Object.freeze([]), count:24,
    sizeMin:8, sizeMax:28, sizeVariance:1, spacing:1, scatter:.9,
    speedMin:12, speedMax:34, angle:180, directionSpread:20,
    drift:0, driftPeriod:6, wobble:0, wobblePeriod:5,
    rotation:0, rotationSpread:360, spinMin:-12, spinMax:12,
    depthMin:.15, depthMax:1, parallax:.35, acceleration:0, gravity:0,
    boundary:'wrap', entryEdge:'auto', exitEdge:'auto', loop:true, paused:false,
    opacity:1, opacityVariance:.15, fadeIn:.06, fadeOut:.06,
    tint:'#aebbc8', tintAmount:0, brightness:1,
    shadow:0, shadowColor:'#000000', shadowBlur:8, shadowX:0, shadowY:3,
    glow:0, glowColor:'#75d9ff', glowBlur:10, lineThickness:2,
    interactive:true, pushStrength:1, pushRadius:120, impulseDecay:2, seed:1742
  });
  const schema = [];
  function control(key, group, label, type, extra) {
    schema.push(Object.freeze({key,group,label,type,default:defaults[key],...extra}));
  }
  const range = (key, group, label, min, max, step, unit, extra) => control(key,group,label,'range',{min,max,step,...(unit?{unit}:{}),...extra});
  control('enabled','Artwork & amount','Show particles','checkbox');
  control('appearance','Artwork & amount','Particle artwork','select',{options:[['assets','My images / videos'],['circle','Simple circles'],['square','Simple squares'],['triangle','Simple triangles'],['line','Simple streaks']]});
  control('assets','Artwork & amount','Choose particle images / videos','assets',{multiple:true,when:{key:'appearance',value:'assets'}});
  range('count','Artwork & amount','Number of particles',0,MAX_COUNT,1);
  range('sizeMin','Size & spacing','Smallest size',.5,240,.5,'px');
  range('sizeMax','Size & spacing','Largest size',.5,240,.5,'px');
  range('sizeVariance','Size & spacing','Size variation',0,1,.01);
  range('spacing','Size & spacing','Spread across the area',.25,2,.01,'×');
  range('scatter','Size & spacing','Scatter within the spacing',0,1, .01);
  range('speedMin','Travel','Slowest speed',0,500,1,'px/s');
  range('speedMax','Travel','Fastest speed',0,500,1,'px/s');
  range('angle','Travel','Travel direction',-180,180,1,'°',{when:{key:'exitEdge',value:'auto'}});
  range('directionSpread','Travel','Variation in direction',0,180,1,'°');
  range('acceleration','Travel','Acceleration along the path',-200,200,1,'px/s²');
  range('gravity','Travel','Downward pull along the path',-500,500,1,'px',{help:'A decorative curved path. Positive values pull down; negative values pull up.'});
  range('drift','Drift & wobble','Sideways drift distance',0,300,1,'px');
  range('driftPeriod','Drift & wobble','Seconds per drift cycle',.25,60,.25,'s');
  range('wobble','Drift & wobble','Wobble angle',0,90,1,'°');
  range('wobblePeriod','Drift & wobble','Seconds per wobble cycle',.25,60,.25,'s');
  range('rotation','Rotation','Starting angle',-180,180,1,'°');
  range('rotationSpread','Rotation','Variation in starting angle',0,360,1,'°');
  range('spinMin','Rotation','Lowest spin speed',-360,360,1,'°/s');
  range('spinMax','Rotation','Highest spin speed',-360,360,1,'°/s');
  range('depthMin','Depth','Farthest depth',0,1,.01);
  range('depthMax','Depth','Nearest depth',0,1,.01);
  range('parallax','Depth','Depth changes size and speed',0,1,.01);
  control('boundary','Edges & playback','At the end of the path','select',{options:[['wrap','Re-enter immediately'],['bounce','Turn back'],['exit','Leave the area']]});
  control('entryEdge','Edges & playback','Entry edge','select',{options:edgeOptions});
  control('exitEdge','Edges & playback','Exit edge','select',{options:edgeOptions});
  control('loop','Edges & playback','Repeat the journey','checkbox',{help:'When off, each particle leaves after its first pass. Wrap repeats immediately with no waiting interval.'});
  control('paused','Edges & playback','Pause movement','checkbox');
  range('opacity','Opacity & fades','Opacity',0,1,.01);
  range('opacityVariance','Opacity & fades','Variation in opacity',0,1,.01);
  range('fadeIn','Opacity & fades','Fade in over this share of the path',0,.49,.01);
  range('fadeOut','Opacity & fades','Fade out over this share of the path',0,.49,.01);
  control('tint','Color & light','Shape / tint color','color');
  range('tintAmount','Color & light','Tint strength on artwork',0,1,.01);
  range('brightness','Color & light','Brightness',0,3,.05,'×');
  range('shadow','Shadow','Shadow strength',0,1,.01);
  control('shadowColor','Shadow','Shadow color','color');
  range('shadowBlur','Shadow','Shadow softness',0,60,1,'px');
  range('shadowX','Shadow','Shadow left / right',-60,60,1,'px');
  range('shadowY','Shadow','Shadow up / down',-60,60,1,'px');
  range('glow','Glow','Glow strength',0,1,.01);
  control('glowColor','Glow','Glow color','color');
  range('glowBlur','Glow','Glow spread',0,60,1,'px');
  range('lineThickness','Artwork & amount','Streak thickness',.5,20,.5,'px',{when:{key:'appearance',value:'line'}});
  control('interactive','Touch & mouse','Allow pushing / flicking','checkbox');
  range('pushStrength','Touch & mouse','Push / flick strength',0,4,.05,'×');
  range('pushRadius','Touch & mouse','Push / flick reach',10,400,1,'px');
  range('impulseDecay','Touch & mouse','How quickly a push settles',.1,8,.1,'/s');
  range('seed','Variation','Stable variation seed',0,4294967295,1);

  function color(value, fallback) { return typeof value==='string' && /^#[a-f\d]{6}$/i.test(value) ? value.toLowerCase() : fallback; }
  function asset(value) {
    if (typeof value==='string') value={url:value};
    if (!value || typeof value!=='object' || typeof value.url!=='string') return null;
    const url=value.url.trim();
    if (!url || url.length>8192 || /[\x00-\x1f\x7f]/.test(url) || /^\/\//.test(url)) return null;
    // This is a source descriptor only. The owner-aware host resolver performs all loading.
    if (/^[a-z][a-z\d+.-]*:/i.test(url) && !/^(https:\/\/|blob:|idb:|data:(?:image\/(?:png|jpeg|webp|gif|avif)|video\/(?:mp4|webm));base64,)/i.test(url)) return null;
    return {url,kind:value.kind==='video'?'video':'image',name:typeof value.name==='string'?value.name.slice(0,180):''};
  }
  function normalize(input={}) {
    const raw=input && typeof input==='object'?input:{}, out={};
    for (const s of schema) {
      const value=raw[s.key];
      if (s.type==='range') out[s.key]=number(value,s.default,s.min,s.max);
      else if (s.type==='checkbox') out[s.key]=typeof value==='boolean'?value:s.default;
      else if (s.type==='select') out[s.key]=s.options.some(o=>o[0]===value)?value:s.default;
      else if (s.type==='color') out[s.key]=color(value,s.default);
      else if (s.type==='assets') out.assets=(Array.isArray(value)?value:[]).slice(0,64).map(asset).filter(Boolean);
    }
    out.count=Math.round(out.count); out.seed=Math.round(out.seed)>>>0;
    for (const [lo,hi] of [['sizeMin','sizeMax'],['speedMin','speedMax'],['spinMin','spinMax'],['depthMin','depthMax']]) if(out[lo]>out[hi]) [out[lo],out[hi]]=[out[hi],out[lo]];
    // A straight pass cannot enter and leave through the same edge.
    if(out.entryEdge!=='auto' && out.exitEdge===out.entryEdge) out.exitEdge=opposite[out.entryEdge];
    return out;
  }
  function random(seed,id,slot) {
    let h=(seed ^ Math.imul(id+1,0x9e3779b1) ^ Math.imul(slot+1,0x85ebca6b))>>>0;
    h=Math.imul(h^(h>>>16),0x7feb352d); h=Math.imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function createState() {
    return {offset:0,lastInput:null,lastTime:0,paused:false,pauseTime:0,impulses:[],lastPositions:[],settings:null};
  }
  function clock(s,time,state) {
    const t=number(time,0,0,1e9);
    if(!state) return s.paused?0:t;
    if(state.lastInput!==null && t<state.lastInput) {state.offset=0;state.paused=false;state.impulses=[];}
    if(s.paused) {
      if(!state.paused) state.pauseTime=state.lastInput===null?Math.max(0,t-state.offset):state.lastTime;
      state.paused=true;
    } else if(state.paused) {state.offset=t-state.pauseTime;state.paused=false;}
    state.lastInput=t;state.lastTime=state.paused?state.pauseTime:Math.max(0,t-state.offset);state.settings=s;
    return state.lastTime;
  }
  function edgePoint(edge,lane,b) {
    const u=clamp(lane,0,1);
    if(edge==='left') return {x:b.left,y:b.top+u*(b.bottom-b.top)};
    if(edge==='right') return {x:b.right,y:b.top+u*(b.bottom-b.top)};
    if(edge==='top') return {x:b.left+u*(b.right-b.left),y:b.top};
    return {x:b.left+u*(b.right-b.left),y:b.bottom};
  }
  function ray(point,d,b) {
    const times=[];
    if(d.x>1e-9)times.push((b.right-point.x)/d.x); else if(d.x<-1e-9)times.push((b.left-point.x)/d.x);
    if(d.y>1e-9)times.push((b.bottom-point.y)/d.y); else if(d.y<-1e-9)times.push((b.top-point.y)/d.y);
    const distance=Math.min(...times.filter(n=>n>=-1e-7));
    return {x:point.x+d.x*Math.max(0,distance),y:point.y+d.y*Math.max(0,distance)};
  }
  function route(s,point,d,b,lane,phase) {
    let start,end;
    if(s.entryEdge==='auto' && s.exitEdge==='auto') {
      start=ray(point,{x:-d.x,y:-d.y},b);end=ray(point,d,b);
      const length=Math.hypot(end.x-start.x,end.y-start.y)||1;
      return {start,end,length,phase:clamp(Math.hypot(point.x-start.x,point.y-start.y)/length,0,1)};
    }
    const entry=s.entryEdge==='auto'?opposite[s.exitEdge]:s.entryEdge;
    start=edgePoint(entry,lane,b);
    if(s.exitEdge!=='auto') end=edgePoint(s.exitEdge,clamp(lane+(phase-.5)*s.directionSpread/180,0,1),b);
    else {
      // An entry edge points inward; preserve the tangential part of the selected angle.
      d={...d};
      if(entry==='left')d.x=Math.max(.001,Math.abs(d.x));
      if(entry==='right')d.x=-Math.max(.001,Math.abs(d.x));
      if(entry==='top')d.y=Math.max(.001,Math.abs(d.y));
      if(entry==='bottom')d.y=-Math.max(.001,Math.abs(d.y));
      end=ray(start,d,b);
    }
    return {start,end,length:Math.max(1,Math.hypot(end.x-start.x,end.y-start.y)),phase};
  }
  function fold(value,lo,hi,bounce) {
    const span=hi-lo;
    if(!bounce)return lo+mod(value-lo,span);
    const n=mod(value-lo,span*2);return lo+(n<=span?n:span*2-n);
  }
  function positions(input,time,width,height,state) {
    const s=normalize(input), W=number(width,1,1,16384), H=number(height,1,1,16384), t=clock(s,time,state);
    if(!s.enabled || !s.count) {if(state)state.lastPositions=[];return [];}
    const cols=Math.max(1,Math.ceil(Math.sqrt(s.count*W/H))), rows=Math.ceil(s.count/cols), result=[];
    if(state)state.impulses=state.impulses.filter(e=>t-e.at<=Math.max(2,10/s.impulseDecay));
    for(let id=0;id<s.count;id++) {
      const r=slot=>random(s.seed,id,slot);
      const depth=s.depthMin+(s.depthMax-s.depthMin)*r(0), depthScale=1+s.parallax*(depth*1.3-.65);
      const mid=(s.sizeMin+s.sizeMax)/2;
      const size=(mid+(r(1)-.5)*(s.sizeMax-s.sizeMin)*s.sizeVariance)*depthScale, pad=size/2;
      const b={left:-pad,right:W+pad,top:-pad,bottom:H+pad};
      const gx=mod(.5+(((id%cols+.5+(r(2)-.5)*s.scatter)/cols)-.5)*s.spacing,1);
      const gy=mod(.5+(((Math.floor(id/cols)+.5+(r(3)-.5)*s.scatter)/rows)-.5)*s.spacing,1);
      const theta=(s.angle+(r(4)-.5)*s.directionSpread)*DEG;
      const path=route(s,{x:gx*W,y:gy*H},{x:Math.cos(theta),y:Math.sin(theta)},b,
        Math.abs(Math.cos(theta))>=Math.abs(Math.sin(theta))?gy:gx,r(5));
      const speed=(s.speedMin+(s.speedMax-s.speedMin)*r(6))*depthScale;
      const travelled=speed*t+.5*s.acceleration*t*t;
      const raw=path.phase+travelled/path.length;
      if(!s.loop && (raw<0 || raw>1))continue;
      let p;
      if(s.loop) {const cycle=mod(raw,s.boundary==='bounce'?2:1);p=s.boundary==='bounce'&&cycle>1?2-cycle:cycle;}
      else p=clamp(raw,0,1);
      const dx=(path.end.x-path.start.x)/path.length,dy=(path.end.y-path.start.y)/path.length;
      const bow=4*p*(1-p), drift=s.drift*Math.sin(TAU*t/s.driftPeriod+r(7)*TAU)*Math.sin(Math.PI*p);
      let x=path.start.x+(path.end.x-path.start.x)*p-dy*drift;
      let y=path.start.y+(path.end.y-path.start.y)*p+dx*drift+s.gravity*bow;
      if(s.interactive && state) for(const e of state.impulses) {
        const age=t-e.at;if(age<0)continue;
        if(!e.weights.has(id))e.weights.set(id,Math.max(0,1-Math.hypot(x-e.x,y-e.y)/e.radius));
        const weight=e.weights.get(id), travel=age*Math.exp(-s.impulseDecay*age)*weight*s.pushStrength;
        x+=e.dx*travel;y+=e.dy*travel;
      }
      if(s.boundary==='exit') {if(x<b.left||x>b.right||y<b.top||y>b.bottom)continue;}
      else {x=fold(x,b.left,b.right,s.boundary==='bounce');y=fold(y,b.top,b.bottom,s.boundary==='bounce');}
      const enter=s.fadeIn?smooth(p/s.fadeIn):1, leave=s.fadeOut?smooth((1-p)/s.fadeOut):1;
      result.push({id,x,y,size,depth,opacity:s.opacity*(1-s.opacityVariance*r(8))*enter*leave,
        rotation:s.rotation+(r(9)-.5)*s.rotationSpread+(s.spinMin+(s.spinMax-s.spinMin)*r(10))*t+
          s.wobble*Math.sin(TAU*t/s.wobblePeriod+r(11)*TAU),
        progress:p,assetIndex:s.assets.length?Math.floor(r(12)*s.assets.length):-1,visible:true});
    }
    result.sort((a,b)=>a.depth-b.depth||a.id-b.id);
    if(state)state.lastPositions=result;
    return result;
  }
  function impulse(state,event={}) {
    if(!state || !Array.isArray(state.impulses) || !state.settings?.interactive)return false;
    const s=state.settings,x=Number(event.x),y=Number(event.y);
    if(!Number.isFinite(x)||!Number.isFinite(y))return false;
    const at=state.paused?state.pauseTime:Number.isFinite(Number(event.time))?Math.max(0,Number(event.time)-state.offset):state.lastTime;
    const e={x,y,dx:number(event.dx,0,-2000,2000),dy:number(event.dy,0,-2000,2000),
      radius:number(event.radius,s.pushRadius,10,400),at,weights:new Map()};
    for(const p of state.lastPositions)e.weights.set(p.id,Math.max(0,1-Math.hypot(p.x-x,p.y-y)/e.radius));
    if(!e.dx&&!e.dy)return false;
    state.impulses.push(e);if(state.impulses.length>16)state.impulses.shift();return true;
  }
  const tinted=new WeakMap();
  function dimensions(source) {
    return {width:Number(source?.videoWidth||source?.naturalWidth||source?.width)||0,
      height:Number(source?.videoHeight||source?.naturalHeight||source?.height)||0};
  }
  function tintSource(source,s) {
    if(!s.tintAmount)return source;
    const src=String(source?.currentSrc||source?.src||'');
    const dim=dimensions(source), moving=typeof source?.currentTime==='number' || typeof source?.getContext==='function' ||
      /\.(?:gif|webp|avif)(?:$|[?#])|^data:image\/(?:gif|webp|avif);/i.test(src);
    if(!dim.width||!dim.height)return source;
    let cache=tinted.get(source);if(!cache){cache=new Map();tinted.set(source,cache);}
    const key=s.tint+'|'+s.tintAmount;
    if(cache.has(key)&&!moving)return cache.get(key);
    const ratio=Math.min(1,512/Math.max(dim.width,dim.height)),w=Math.max(1,Math.round(dim.width*ratio)),h=Math.max(1,Math.round(dim.height*ratio));
    let canvas=cache.get(key);
    if(!canvas) {
      if(typeof root.OffscreenCanvas==='function')canvas=new root.OffscreenCanvas(w,h);
      else if(root.document?.createElement) {canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;}
      if(!canvas)return source;
      if(cache.size>=4)cache.delete(cache.keys().next().value);cache.set(key,canvas);
    }
    const c=canvas.getContext('2d');if(!c)return source;
    c.clearRect(0,0,w,h);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.drawImage(source,0,0,w,h);
    c.globalCompositeOperation='source-atop';c.globalAlpha=s.tintAmount;c.fillStyle=s.tint;c.fillRect(0,0,w,h);
    c.globalAlpha=1;c.globalCompositeOperation='source-over';return canvas;
  }
  function rgba(hex,alpha) {
    const n=parseInt(hex.slice(1),16);return 'rgba('+(n>>>16)+','+(n>>>8&255)+','+(n&255)+','+alpha+')';
  }
  function shape(ctx,s,size) {
    ctx.fillStyle=s.tint;ctx.strokeStyle=s.tint;
    if(s.appearance==='square')ctx.fillRect(-size/2,-size/2,size,size);
    else if(s.appearance==='triangle') {ctx.beginPath();ctx.moveTo(0,-size/2);ctx.lineTo(size/2,size/2);ctx.lineTo(-size/2,size/2);ctx.closePath();ctx.fill();}
    else if(s.appearance==='line') {ctx.lineWidth=Math.min(s.lineThickness,size);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-size/2,0);ctx.lineTo(size/2,0);ctx.stroke();}
    else if(s.appearance==='circle') {ctx.beginPath();ctx.arc(0,0,size/2,0,TAU);ctx.fill();}
  }
  function render(ctx,input,time,width,height,resolveAsset,state,decorate) {
    if(!ctx || typeof ctx.save!=='function')return [];
    const s=normalize(input), list=positions(s,time,width,height,state), sources=new Map();
    const filters=['brightness('+s.brightness+')'];
    if(s.shadow)filters.push('drop-shadow('+s.shadowX+'px '+s.shadowY+'px '+s.shadowBlur+'px '+rgba(s.shadowColor,s.shadow)+')');
    if(s.glow)filters.push('drop-shadow(0px 0px '+s.glowBlur+'px '+rgba(s.glowColor,s.glow)+')');
    ctx.save();
    try {
      ctx.filter=filters.join(' ');
      for(const p of list) {
        if(p.opacity<=0)continue;
        let source=null,dim;
        if(s.appearance==='assets') {
          if(p.assetIndex<0 || typeof resolveAsset!=='function')continue;
          if(!sources.has(p.assetIndex)) {
            let resolved=null;
            try {resolved=resolveAsset(s.assets[p.assetIndex]);}catch {/* The host owns loading and can show its error. */}
            let candidate=resolved?.ready===false?null:resolved?.image||resolved?.element||resolved?.source||resolved;
            const size=dimensions(candidate);
            if(size.width&&size.height) {
              try {candidate=tintSource(candidate,s);}catch {/* Keep the original when a source cannot be tinted. */}
              sources.set(p.assetIndex,candidate);
            } else sources.set(p.assetIndex,null);
          }
          source=sources.get(p.assetIndex);if(!source)continue;
          dim=dimensions(source);
        }
        ctx.save();
        try {
          ctx.translate(p.x,p.y);ctx.rotate(p.rotation*DEG);ctx.globalAlpha*=p.opacity;
          let drawnWidth=p.size,drawnHeight=p.size,drawn=true;
          if(source) {
            const factor=p.size/Math.max(dim.width,dim.height),w=dim.width*factor,h=dim.height*factor;
            drawnWidth=w;drawnHeight=h;
            try {ctx.drawImage(source,-w/2,-h/2,w,h);}catch {drawn=false;/* A video may not have a decodable frame yet. */}
          } else shape(ctx,s,p.size);
          if(drawn&&typeof decorate==='function'){
            ctx.save();
            try {ctx.translate(-drawnWidth/2,-drawnHeight/2);decorate(ctx,drawnWidth,drawnHeight,p);}
            finally {ctx.restore();}
          }
        } finally {ctx.restore();}
      }
    } finally {ctx.restore();}
    return list;
  }
  return Object.freeze({MAX_COUNT,defaults,schema:Object.freeze(schema),normalize,createState,positions,render,impulse});
});

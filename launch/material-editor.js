/* Sleipnir launch material workstation. Exact original horse geometry and
   photographic ring assets; independent, non-destructive surface controls. */
(() => {
  'use strict';
  const N=512,C=N/2,R=246,$=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),
  smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const canvas=$('preview'),ctx=canvas.getContext('2d'),status=$('status'),panel=$('controls');
  const make=()=>Object.assign(document.createElement('canvas'),{width:N,height:N});
  const horseLayer=make(),ringLayer=make(),horseMask=make(),ringMask=make(),beam=make(),frameImage=make();
  const fields={wear:.18,scratches:.28,pitting:.22,patina:.20,brightness:1,polish:1,tint:'#b8c3cf',tintAmount:0,
    sweep:false,shineColor:'#ffffff',shineIntensity:.65,shineWidth:.17,shineSpeed:.65,shineAngle:-28,shineSoftness:.58,shineOffset:0,shineSource:'phone',motionSensitivity:1.05,motionSmoothness:.65};
  const defaults={horse:{...fields},ring:{...fields,style:'solid',thickness:1}};
  const key='sleipnir-launch-materials-v1';
  const beamStart={horse:performance.now(),ring:performance.now()};
  const motion={active:false,requested:false,simulated:false,origin:null,last:null,targetX:0,targetY:0,x:{horse:0,ring:0},y:{horse:0,ring:0}};
  const copy=x=>JSON.parse(JSON.stringify(x));
  let state=copy(defaults),part='horse',ready=false,dirty=true,elapsed=0,start=0,animating=false,raf=0,reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const styles=[['solid','Original solid silver'],['chain','Interlinked chain'],['braid','Braided metal'],['segments','Interlocking plates'],['openChain','Open oval links'],['openKnot','Open Norse knotwork']];
  const descriptions={wear:'Overall age and weathering',scratches:'Fine hairline scratches',pitting:'Tiny dents and pitted metal',patina:'Soft tarnish and age variation',brightness:'Overall brightness of this metal',polish:'Gloss / burnished highlight strength',tint:'Metal color',tintAmount:'Amount of color added to the original silver',sweep:'A focused moving flashlight reflection on the actual metal',shineColor:'Tint of the flashlight reflection',shineIntensity:'Extra shine within the beam only',shineWidth:'Size of the circular flashlight beam',shineSpeed:'How fast the beam moves',shineAngle:'Direction of the beam sweep',shineSoftness:'Soft or defined edge of the flashlight beam',shineOffset:'Move the sweep path perpendicular to its direction',motionSensitivity:'How far the reflection moves when you tilt the phone',motionSmoothness:'How softly the reflection follows your movement',thickness:'Thin or widen the band without changing its outer diameter'};
  const numeric=[
    ['wear','Weathered look',0,1,.01,'%'],
    ['scratches','Scratches',0,1,.01,'%'],
    ['pitting','Pitting / tiny dents',0,1,.01,'%'],
    ['patina','Patina / tarnish',0,1,.01,'%'],
    ['brightness','Metal brightness',.25,2.5,.01,'×'],
    ['polish','Polish / glaze finish',0,2,.01,'×']
  ];
  const shineFields=[['shineIntensity','Extra shine inside beam',0,2.5,.01,'×'],['shineWidth','Flashlight beam size',.025,.8,.005,'×'],['shineSoftness','Beam edge softness',0,1,.01,'%'],['shineSpeed','Sweep speed',0,4,.01,'×'],['shineAngle','Sweep direction',-180,180,1,'°'],['shineOffset','Beam path offset',-1,1,.01,'×']];
  const motionFields=[['motionSensitivity','Phone movement sensitivity',.15,3,.01,'×'],['motionSmoothness','Movement smoothing',0,1,.01,'%']];
  const imagePaths={original:'launch/emblem-original.webp?v=1203',weathered:'launch/emblem.webp?v=1203-weathered',linked:'launch/linked-rings.webp?v=1203',open:'launch/open-rings.webp?v=1203'};
  const images={};let originalPixels,weatherPixels;const styleCache=new Map();
  const meta=Object.fromEntries([...numeric,...shineFields,...motionFields,['tintAmount','Color strength',0,1,.01,'%'],['thickness','Ring thickness',.15,1.6,.01,'×']].map(t=>[t[0],t]));
  function validate(data){
    const out=copy(defaults);
    for(const p of ['horse','ring'])for(const k of Object.keys(out[p])){
      const v=data?.[p]?.[k],old=out[p][k];
      if(typeof old==='number'&&Number.isFinite(v)){const m=meta[k];out[p][k]=m?clamp(v,m[2],m[3]):v;}
      else if(typeof old==='boolean'&&typeof v==='boolean')out[p][k]=v;
      else if(k==='style'&&styles.some(([id])=>id===v))out[p][k]=v;
      else if(k==='shineSource'&&['phone','automatic'].includes(v))out[p][k]=v;
      else if(typeof old==='string'&&/^#[0-9a-f]{6}$/i.test(v||''))out[p][k]=v;
    }
    return out;
  }
  try{const saved=localStorage.getItem(key);if(saved)state=validate(JSON.parse(saved));}catch{}
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}};
  function set(k,v){
    const a=state[part];a[k]=v;
    const isBeam=k==='sweep'||k.startsWith('shine')||k.startsWith('motion');
    // Editing a light control immediately turns its preview on, so it is
    // never necessary to hunt for a separate switch to see the change.
    if(k.startsWith('shine')||k.startsWith('motion')){a.sweep=true;const el=$(part+'-sweep');if(el)el.checked=true;}
    if(isBeam){beamStart[part]=performance.now();}
    else dirty=true;
    save();animating=false;elapsed=SleipnirLaunch.duration;request();
  }
  function element(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
  function group(title){const e=element('section',null,'control-group');e.append(element('h3',title));panel.append(e);return e;}
  function number(parent,[k,label,min,max,step,unit]){
    const row=element('div',null,'control-row'),lab=element('label',label),wrap=element('div',null,'range-wrap');
    lab.htmlFor=part+'-'+k;lab.title=descriptions[k]||label;
    const slider=element('input'),num=element('input');slider.type='range';slider.id=lab.htmlFor;num.type='number';num.setAttribute('aria-label',label+' exact value');
    const multiplier=unit==='%'?100:1,disp=v=>(v*multiplier).toFixed(unit==='%'||step===1?0:step<.01?3:2);
    slider.min=min;slider.max=max;slider.step=step;slider.value=state[part][k];num.min=min*multiplier;num.max=max*multiplier;num.step=step*multiplier;num.value=disp(state[part][k]);
    slider.addEventListener('input',()=>{num.value=disp(+slider.value);set(k,+slider.value);});
    num.addEventListener('change',()=>{if(num.value==='')return;const v=clamp(+num.value/multiplier,min,max);num.value=disp(v);slider.value=v;set(k,v);});
    wrap.append(slider,num,element('span',unit,'unit'));row.append(lab,wrap);parent.append(row);
  }
  function color(parent,k,label){
    const row=element('div',null,'control-row color-row'),lab=element('label',label),c=element('input'),hex=element('input');
    lab.htmlFor=part+'-'+k;c.id=lab.htmlFor;c.type='color';c.value=state[part][k];hex.type='text';hex.value=c.value.toUpperCase();hex.maxLength=7;hex.setAttribute('aria-label',label+' hex');
    c.oninput=()=>{hex.value=c.value.toUpperCase();set(k,c.value);};hex.onchange=()=>{if(/^#[0-9a-f]{6}$/i.test(hex.value)){c.value=hex.value;set(k,c.value);}else hex.value=c.value.toUpperCase();};
    row.append(lab,c,hex);parent.append(row);
  }
  function toggle(parent,k,label){
    const row=element('label',null,'toggle-row'),c=element('input');c.type='checkbox';c.id=part+'-'+k;c.checked=state[part][k];c.onchange=()=>set(k,c.checked);row.append(c,element('span',label));parent.append(row);
  }
  function motionStatus(){
    const el=$('motion-status');if(el)el.textContent=motion.active?'Phone movement connected · hold the phone naturally and tap Recenter.':motion.simulated?'Desktop tilt simulation is active.':'Phone mode uses the sensors when enabled. Desktop uses the automatic sweep until you simulate a tilt.';
  }
  const angularDiff=(a,b)=>((a-b+540)%360)-180;
  function onOrientation(e){
    if(!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    const beta=e.beta,gamma=e.gamma;motion.last={beta,gamma};
    if(!motion.origin){motion.origin={beta,gamma};motion.active=true;motion.simulated=false;motionStatus();}
    const gx=angularDiff(gamma,motion.origin.gamma)/32,gy=angularDiff(beta,motion.origin.beta)/32;
    const angle=(screen.orientation?.angle||0)*Math.PI/180;
    motion.targetX=clamp(gx*Math.cos(angle)+gy*Math.sin(angle),-1.35,1.35);
    motion.targetY=clamp(gy*Math.cos(angle)-gx*Math.sin(angle),-1.35,1.35);request();
  }
  async function enableMotion(){
    const el=$('motion-status');
    try{
      if(!window.DeviceOrientationEvent)throw Error('This browser does not expose phone orientation. Use the tilt simulator below.');
      if(!motion.requested){
        // Safari may require this explicit user gesture; no sensor data is uploaded.
        const type=window.DeviceOrientationEvent;
        if(typeof type.requestPermission==='function'&&await type.requestPermission()!=='granted')throw Error('Motion permission was not granted. Use desktop simulation or enable motion in your browser.');
        motion.requested=true;window.addEventListener('deviceorientation',onOrientation,{passive:true});
      }
      if(el)el.textContent='Waiting for a phone movement… tilt the phone gently.';
      setTimeout(()=>{if(!motion.active&&$('motion-status'))$('motion-status').textContent='No sensor readings yet. Use desktop tilt simulation if testing on a computer.';},2500);
      request();
    }catch(e){if(el)el.textContent=e.message;}
  }
  function motionControls(parent){
    const line=element('div',null,'control-row'),label=element('label','Light movement source'),select=element('select');select.id=part+'-shineSource';label.htmlFor=select.id;
    for(const [id,name] of [['phone','Phone movement'],['automatic','Automatic sweep']]){const o=element('option',name);o.value=id;select.append(o);}select.value=state[part].shineSource;select.onchange=()=>set('shineSource',select.value);line.append(label,select);parent.append(line);
    const buttons=element('div',null,'motion-buttons'),enable=element('button','Enable phone movement'),center=element('button','Recenter');
    enable.type=center.type='button';enable.onclick=enableMotion;center.onclick=()=>{if(motion.last)motion.origin={...motion.last};motion.targetX=0;motion.targetY=0;motion.x={horse:0,ring:0};motion.y={horse:0,ring:0};request();};
    buttons.append(enable,center);parent.append(buttons);const message=element('p',null,'help');message.id='motion-status';parent.append(message);motionStatus();
    motionFields.forEach(x=>number(parent,x));
    const detail=element('details',null,'tilt-simulator'),summary=element('summary','Desktop tilt simulator');detail.append(summary);
    for(const [axis,label] of [['X','Tilt left / right'],['Y','Tilt forward / back']]){
      const row=element('div',null,'control-row'),lab=element('label',label),slider=element('input');slider.type='range';slider.id='tilt-'+axis;lab.htmlFor=slider.id;slider.min=-1;slider.max=1;slider.step=.01;slider.value=motion['target'+axis];
      slider.oninput=()=>{motion.simulated=true;motion.active=false;motion['target'+axis]=+slider.value;state[part].shineSource='phone';state[part].sweep=true;const check=$(part+'-sweep'),source=$(part+'-shineSource');if(check)check.checked=true;if(source)source.value='phone';save();motionStatus();elapsed=SleipnirLaunch.duration;animating=false;request();};row.append(lab,slider);detail.append(row);
    }
    parent.append(detail);
  }
  function controls(){
    panel.replaceChildren();$('horseTab').classList.toggle('active',part==='horse');$('ringTab').classList.toggle('active',part==='ring');
    $('horseTab').setAttribute('aria-pressed',String(part==='horse'));$('ringTab').setAttribute('aria-pressed',String(part==='ring'));
    $('selected').textContent=part==='horse'?'Horse metal only':'Ring metal only';
    if(part==='ring'){
      const s=group('Ring design');const options=element('div',null,'style-options');
      for(const [id,label] of styles){const b=element('button',label,id===state.ring.style?'chosen':'');b.type='button';b.setAttribute('aria-pressed',String(id===state.ring.style));b.onclick=()=>{set('style',id);controls();};options.append(b);}s.append(options);
      number(s,meta.thickness);s.append(element('p','Thickness changes the band, not the horse or the ring diameter. Open links and knotwork have real gaps.','help'));
    }
    const w=group('Weathering & surface');numeric.forEach(x=>number(w,x));
    const tint=group('Metal color');color(tint,'tint','Metal tint');number(tint,meta.tintAmount);
    const shine=group('Flashlight reflection');toggle(shine,'sweep','Enable moving spotlight');shine.append(element('p','The metal remains visible. Only the area under the moving beam becomes brighter. Adjusting a beam control automatically shows it.','help'));color(shine,'shineColor','Beam color');motionControls(shine);shineFields.forEach(x=>number(shine,x));
  }
  function pixels(image){const c=make(),q=c.getContext('2d',{willReadFrequently:true});q.drawImage(image,0,0,N,N);return q.getImageData(0,0,N,N).data;}
  function random(x,y){const a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a);}
  // Deterministic, multiscale surface texture. Scratches and pits have real
  // dark grooves and lit shoulders, each with its own independent strength.
  const grain=new Float32Array(N*N),pitDark=new Float32Array(N*N),pitLight=new Float32Array(N*N),scratchDark=new Float32Array(N*N),scratchLight=new Float32Array(N*N),age=new Float32Array(N*N);
  function noise(x,y,scale,salt){
    const px=x/scale+salt,py=y/scale-salt,ix=Math.floor(px),iy=Math.floor(py),u=smooth(0,1,px-ix),v=smooth(0,1,py-iy);
    return (random(ix,iy)*(1-u)+random(ix+1,iy)*u)*(1-v)+(random(ix,iy+1)*(1-u)+random(ix+1,iy+1)*u)*v;
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const j=y*N+x;
    grain[j]=(random(x,y)-.5)*.44+(noise(x,y,3,93)-.5)*.56;
    age[j]=noise(x,y,31,17)*.52+noise(x,y,13,71)*.32+noise(x,y,5,24)*.16;
  }
  let seed=97131;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  function markLine(a,x0,y0,x1,y1,weight,opacity){
    const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1;
    for(let y=Math.max(0,Math.floor(Math.min(y0,y1)-weight-2));y<=Math.min(N-1,Math.ceil(Math.max(y0,y1)+weight+2));y++)for(let x=Math.max(0,Math.floor(Math.min(x0,x1)-weight-2));x<=Math.min(N-1,Math.ceil(Math.max(x0,x1)+weight+2));x++){
      const t=clamp(((x-x0)*dx+(y-y0)*dy)/(len*len)),d=Math.hypot(x-x0-dx*t,y-y0-dy*t),v=(1-smooth(weight*.2,weight+1,d))*Math.min(1,t*7,(1-t)*7)*opacity;
      a[y*N+x]=Math.max(a[y*N+x],v);
    }
  }
  for(let i=0;i<550;i++){
    const x=rand()*N,y=rand()*N,len=5+rand()*42,ang=(rand()-.5)*1.7+(i%5===0?1.6:.37),w=.24+rand()*.75,dx=Math.cos(ang)*len,dy=Math.sin(ang)*len;
    markLine(scratchDark,x,y,x+dx,y+dy,w,.45+rand()*.55);
    markLine(scratchLight,x-.65,y-.65,x+dx-.65,y+dy-.65,w*.64,.39+rand()*.5);
  }
  for(let i=0;i<850;i++){
    const x=rand()*N,y=rand()*N,r=.65+Math.pow(rand(),1.7)*3.6,op=.4+rand()*.6;
    for(let yy=Math.max(0,Math.floor(y-r-2));yy<=Math.min(N-1,Math.ceil(y+r+2));yy++)for(let xx=Math.max(0,Math.floor(x-r-2));xx<=Math.min(N-1,Math.ceil(x+r+2));xx++){
      const j=yy*N+xx,d=Math.hypot(xx-x,yy-y);
      const groove=(1-smooth(r*.25,r,d))*op,lip=(1-smooth(.2,1.05,Math.abs(d-r)))*op*clamp((x-xx+y-yy)/(r*1.4)+.48);
      pitDark[j]=Math.max(pitDark[j],groove);pitLight[j]=Math.max(pitLight[j],lip);
    }
  }
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  function stylePixels(style){
    if(styleCache.has(style))return styleCache.get(style);
    if(style==='solid')return originalPixels;
    const ids={chain:[images.linked,0,3,[12,10,498,500]],braid:[images.linked,1,3,[12,7,499,500]],segments:[images.linked,2,3,[8,5,505,502]],openChain:[images.open,0,2,[0,0,512,512]],openKnot:[images.open,1,2,[0,0,512,512]]},
      [im,col,cols,crop]=ids[style],c=make(),q=c.getContext('2d',{willReadFrequently:true}),cw=im.naturalWidth/cols,
      [x0,y0,x1,y1]=crop,sx=cw/512,sy=im.naturalHeight/512,sw=(x1-x0)*sx,sh=(y1-y0)*sy,
      z=490/Math.max(sw,sh);
    q.drawImage(im,col*cw+x0*sx,y0*sy,sw,sh,(N-sw*z)/2,(N-sh*z)/2,sw*z,sh*z);
    const data=q.getImageData(0,0,N,N).data;styleCache.set(style,data);return data;
  }
  function shade(r,g,b,y,j,s,metal,weatherDiff){
    const lum=(r*.2126+g*.7152+b*.0722)/255,a=Math.pow(s.wear,1.35),
      scratches=Math.pow(s.scratches,1.45),pitting=Math.pow(s.pitting,1.4),patina=Math.pow(s.patina,1.45),
      // Each slider has a visible effect even when the overall weathering is zero.
      wear=a*(grain[j]*.34-.15*age[j]-.045-pitDark[j]*.17+scratchLight[j]*.08+weatherDiff*.75)
          +scratches*(scratchLight[j]*.39-scratchDark[j]*.53)
          +pitting*(pitLight[j]*.29-pitDark[j]*.65)
          +patina*(.045-.46*smooth(.25,.80,age[j]));
    const tint=rgb(s.tint),l=clamp((lum-.45)*s.polish+.45+wear,0,1),baseGain=s.brightness;
    const vals=[r,g,b],out=[];
    for(let k=0;k<3;k++){
      const neutral=vals[k]/255+(l-lum),col=neutral*(tint[k]/185);
      out[k]=clamp((neutral*(1-s.tintAmount)+col*s.tintAmount)*baseGain);
      out[k]=(vals[k]/255+(out[k]-vals[k]/255)*metal)*255;
    }
    return out;
  }
  function build(){
    if(!ready)return;
    const qh=horseLayer.getContext('2d'),qr=ringLayer.getContext('2d'),mh=horseMask.getContext('2d'),mr=ringMask.getContext('2d'),hd=qh.createImageData(N,N),rd=qr.createImageData(N,N),hm=mh.createImageData(N,N),rm=mr.createImageData(N,N);
    const h=state.horse,r=state.ring,rs=stylePixels(r.style),isSolid=r.style==='solid';
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const j=y*N+x,i=j*4,dx=x-C+.5,dy=y-C+.5,rad=Math.hypot(dx,dy);
      // Original horse silhouette and backing. The old solid outer band is
      // excluded from the horse layer, so alternate open rings have real gaps.
      if(rad<218){
        const a=originalPixels[i+3],lum=(originalPixels[i]*.2126+originalPixels[i+1]*.7152+originalPixels[i+2]*.0722)/255,
          m=smooth(.22,.43,lum),d=((weatherPixels[i]+weatherPixels[i+1]+weatherPixels[i+2])-(originalPixels[i]+originalPixels[i+1]+originalPixels[i+2]))/765;
        const [rr,gg,bb]=shade(originalPixels[i],originalPixels[i+1],originalPixels[i+2],y,j,h,m,d);
        hd.data[i]=rr;hd.data[i+1]=gg;hd.data[i+2]=bb;hd.data[i+3]=a;
        hm.data[i]=hm.data[i+1]=hm.data[i+2]=255;hm.data[i+3]=a*m;
      }
      // Radial remapping preserves the outside radius while thinning the
      // individual links and open holes. The horse never moves or scales.
      if(rad<170||rad>256)continue;
      const rr=R+(rad-R)/r.thickness;
      if(rr<165||rr>257||rad===0)continue;
      const sx=clamp(Math.round(C-.5+dx*rr/rad),0,N-1),sy=clamp(Math.round(C-.5+dy*rr/rad),0,N-1),p=(sy*N+sx)*4;
      if(isSolid&&rr<218)continue;
      const a=rs[p+3];if(!a)continue;
      const lum=(rs[p]*.2126+rs[p+1]*.7152+rs[p+2]*.0722)/255,metal=isSolid?smooth(.22,.43,lum):.8+.2*smooth(.13,.45,lum),
        d=isSolid?((weatherPixels[p]+weatherPixels[p+1]+weatherPixels[p+2])-(rs[p]+rs[p+1]+rs[p+2]))/765:0;
      const [rrr,ggg,bbb]=shade(rs[p],rs[p+1],rs[p+2],y,j,r,metal,d);
      rd.data[i]=rrr;rd.data[i+1]=ggg;rd.data[i+2]=bbb;rd.data[i+3]=a;
      rm.data[i]=rm.data[i+1]=rm.data[i+2]=255;rm.data[i+3]=a*metal;
    }
    qh.putImageData(hd,0,0);qr.putImageData(rd,0,0);mh.putImageData(hm,0,0);mr.putImageData(rm,0,0);dirty=false;
  }
  function sweep(q,mask,s,now,which){
    if(!s.sweep||s.shineIntensity<=0)return;
    const b=beam.getContext('2d'),theta=s.shineAngle*Math.PI/180,ux=Math.cos(theta),uy=Math.sin(theta),period=6/Math.max(.01,s.shineSpeed);
    // Begin immediately on the metal, and travel across it like a flashlight
    // spot. The ring starts at its rim, the horse starts at its center.
    const initial=which==='ring'?.22:.5,seconds=Math.max(0,now-beamStart[which])/1000;
    const p=s.shineSpeed===0||reduced.matches?initial:(initial+seconds/period)%1,dist=(p*2-1)*N*.84,offset=s.shineOffset*N*.45;
    const tracking=s.shineSource==='phone'&&(motion.active||motion.simulated),blend=clamp(1-s.motionSmoothness*.91,.045,1);
    motion.x[which]+=(motion.targetX-motion.x[which])*blend;motion.y[which]+=(motion.targetY-motion.y[which])*blend;
    const neutral=which==='ring'?-.52*N:0;
    const radius=Math.max(4,N*s.shineWidth),
      cx=tracking?C+ux*neutral-uy*offset+motion.x[which]*N*.56*s.motionSensitivity:C+ux*dist-uy*offset,
      cy=tracking?C+uy*neutral+ux*offset+motion.y[which]*N*.56*s.motionSensitivity:C+uy*dist+ux*offset,
      color=rgb(s.shineColor);
    const softness=s.shineSoftness,core=.18+(1-softness)*.48,energy=s.shineIntensity,rgba=a=>'rgba('+color.join(',')+','+clamp(a)+')';
    // The circular hotspot and soft falloff are clipped to the metal mask,
    // never the dark backing or holes. Preserve original texture under it.
    const g=b.createRadialGradient(cx,cy,0,cx,cy,radius);
    g.addColorStop(0,rgba(energy));g.addColorStop(core,rgba(energy*.82));g.addColorStop(Math.min(.94,core+.16),rgba(energy*.28));g.addColorStop(1,rgba(0));
    b.clearRect(0,0,N,N);b.globalCompositeOperation='source-over';b.fillStyle=g;b.fillRect(0,0,N,N);b.globalCompositeOperation='destination-in';b.drawImage(mask,0,0);b.globalCompositeOperation='source-over';
    q.save();q.globalCompositeOperation='screen';q.drawImage(beam,0,0);q.restore();
    // Additional bright specular core for high intensity, independent from
    // the static polished finish and weathered metal.
    if(energy>.85){
      const g2=b.createRadialGradient(cx,cy,0,cx,cy,radius*.48);
      g2.addColorStop(0,rgba((energy-.85)*.48));g2.addColorStop(.35,rgba((energy-.85)*.24));g2.addColorStop(1,rgba(0));
      b.clearRect(0,0,N,N);b.fillStyle=g2;b.fillRect(0,0,N,N);b.globalCompositeOperation='destination-in';b.drawImage(mask,0,0);b.globalCompositeOperation='source-over';
      q.save();q.globalCompositeOperation='lighter';q.drawImage(beam,0,0);q.restore();
    }
  }
  function draw(now){
    if(!ready)return;if(dirty)build();
    const q=frameImage.getContext('2d');q.clearRect(0,0,N,N);q.drawImage(horseLayer,0,0);q.drawImage(ringLayer,0,0);sweep(q,horseMask,state.horse,now,'horse');sweep(q,ringMask,state.ring,now,'ring');
    const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    SleipnirLaunch.draw(ctx,w,h,elapsed,frameImage,{wideRing:state.ring.style!=='solid'||state.ring.thickness>1.05});
  }
  function tick(now){raf=0;if(!ready)return;if(animating){elapsed=reduced.matches?SleipnirLaunch.duration:Math.min((now-start)/1000,SleipnirLaunch.duration);if(elapsed>=SleipnirLaunch.duration)animating=false;}
    draw(now);if(animating||(!reduced.matches&&((state.horse.sweep&&state.horse.shineSpeed>0)||(state.ring.sweep&&state.ring.shineSpeed>0)))||((motion.active||motion.simulated)&&['horse','ring'].some(k=>state[k].sweep&&(Math.abs(motion.targetX-motion.x[k])>.001||Math.abs(motion.targetY-motion.y[k])>.001))))request();}
  function request(){if(!raf)raf=requestAnimationFrame(tick);}
  function replay(){animating=true;elapsed=0;start=performance.now();request();}
  $('horseTab').onclick=()=>{part='horse';controls();};
  $('ringTab').onclick=()=>{part='ring';controls();};
  $('replay').onclick=replay;$('finished').onclick=()=>{animating=false;elapsed=SleipnirLaunch.duration;request();};
  $('reset').onclick=()=>{state[part]=copy(defaults[part]);save();dirty=true;animating=false;elapsed=SleipnirLaunch.duration;controls();request();};
  $('export').onclick=()=>{const blob=new Blob([JSON.stringify({version:1,...state},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=element('a');a.href=url;a.download='sleipnir-launch-metal-preset.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent='Preset exported.';};
  $('import').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;state=validate(JSON.parse(await f.text()));save();dirty=true;controls();elapsed=SleipnirLaunch.duration;animating=false;request();status.textContent='Preset loaded.';}catch{status.textContent='That preset could not be read.';}e.target.value='';};
  controls();
  (async()=>{
    try{
      const [geometry]=await Promise.all([fetch('launch/paths.json').then(r=>{if(!r.ok)throw Error('Geometry');return r.json();}),...Object.entries(imagePaths).map(async([id,path])=>{const i=new Image();i.src=path;await i.decode();images[id]=i;})]);
      SleipnirLaunch.setGeometry(geometry);originalPixels=pixels(images.original);weatherPixels=pixels(images.weathered);ready=true;$('replay').disabled=false;$('finished').disabled=false;status.textContent='Changes are saved on this device.';new ResizeObserver(request).observe(canvas);reduced.addEventListener('change',request);replay();
    }catch(e){status.textContent='Launch artwork could not load. Reload to retry.';console.error(e);}
  })();
})();
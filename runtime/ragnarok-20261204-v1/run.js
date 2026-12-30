(()=>{'use strict';
const V='ragnarok-20261204-v1',ROOT='runtime/'+V+'/', K=window.StudioKit;
const canvas=document.getElementById('scene'),targets=document.getElementById('targets'),status=document.getElementById('status'),ctx=canvas.getContext('2d');
const allowed= new Set(['grocery','fastfood','restaurant','retail','convenience','fastcasual','pharmacy','valhalla','picscan','virtualshop','p2p','talktoorder','gaze']);
const disabled=new Set(['asgard','birka','track','raven']);const buttons=new Map();
// Only the updated native app advertises an Asgard route; older builds stay locked.
if(new URLSearchParams(location.search).get('asgard')==='1'){allowed.add('asgard');disabled.delete('asgard');}
if(new URLSearchParams(location.search).get('raven')==='1'){allowed.add('raven');disabled.delete('raven');}
let active=true,started=false,ready=false,frameId=0,previous=0,firstFrame=0,failed=false,statusTimer;
const webPreview=window.parent!==window&&new URLSearchParams(location.search).get('preview')==='1';
let parentOrigin='*';try{if(document.referrer)parentOrigin=new URL(document.referrer).origin;}catch(_){}
function emit(type,payload={}){const msg={v:1,version:V,type,...payload};if(window.SleipnirBridge?.postMessage)window.SleipnirBridge.postMessage(JSON.stringify(msg));else if(webPreview)window.parent.postMessage({source:'sleipnir-ragnarok-preview',...msg},parentOrigin);}
// Web preview has no native JavaScript channel. Allow the actual parent to request
// a repeat readiness notification after it installs its iframe listener. No user data.
if(webPreview)window.addEventListener('message',event=>{if(event.source!==window.parent||(parentOrigin!=='*'&&event.origin!==parentOrigin)||event.data?.source!=='sleipnir-ragnarok-preview-host'||event.data?.type!=='request-ready')return;if(ready)emit('ready',{snapshot:V});else if(failed)emit('error',{message:'The homepage renderer failed to load.'});});

function notice(message){status.textContent=message;status.classList.add('visible');clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.classList.remove('visible'),2600);}
function fail(e){if(failed)return;failed=true;notice('Unable to load Sleipnir home.');emit('error',{message:String(e?.message||e).slice(0,300)});cancelAnimationFrame(frameId);}
function navigate(id){if(disabled.has(id)){notice('This section is unavailable during testing.');return;}if(!allowed.has(id))return;if(window.SleipnirBridge?.postMessage||webPreview)emit('navigate',{target:id});else notice('This action opens its native Sleipnir page in the app.');}
// Native WebViews may lose the synthetic click after a touch release.
// Route a completed primary touch directly, while preserving mouse/keyboard clicks.
function bindTap(button,id){
 let touch=null,lastTouch=-Infinity;
 button.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&e.isPrimary)touch={id:e.pointerId,x:e.clientX,y:e.clientY};
 });
 button.addEventListener('pointercancel',e=>{if(touch?.id===e.pointerId)touch=null;});
 button.addEventListener('pointerup',e=>{
  const start=touch;if(!start||start.id!==e.pointerId)return;touch=null;
  lastTouch=performance.now();
  if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>14)return;
  navigate(id);
 });
 button.addEventListener('click',e=>{
  if(e.detail!==0&&performance.now()-lastTouch<700){lastTouch=-Infinity;return;}
  navigate(id);
 });
}
// Flutter can attach this frame at 0×0 and reveal it without a window resize.
let canvasWidth=0,canvasHeight=0,canvasPixelRatio=0;
function syncCanvasSize(){
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(width<=0||height<=0)return false;
 const pixelRatio=Math.min(2,window.devicePixelRatio||1);
 if(width!==canvasWidth||height!==canvasHeight||pixelRatio!==canvasPixelRatio){
  canvasWidth=width;canvasHeight=height;canvasPixelRatio=pixelRatio;
  K.W=390;K.H=390*height/width;
  canvas.width=Math.round(width*pixelRatio);canvas.height=Math.round(height*pixelRatio);
 }
 return true;
}
// Heimdall's Gaze is the thin search bar above the shopping icons. Odin has the
// tile. Set before every frame because older app builds still try to move them.
let bar=null;
const fixed={'object.talktoorder.on':true,'object.talktoorder.labelText':'Odin','object.talktoorder.size':87,
 'search.mode':'separate','search.look':'gaze','gaze.touchStyle':'rune','gaze.runeOn':true,'gaze.runeX':0,'gaze.runeY':0,'gaze.titleOn':false,
 'gaze.runeRockSize':25,'gaze.shadowOn':false,'gaze.debris.count':0,'gaze.debris.orbit':0,'gaze.runeDrift':0};
const topRow=new Set(['grocery','fastfood','restaurant','fastcasual']);
function layoutHome(){
 const P=K.cur.P;for(const [key,value] of Object.entries(fixed))if(Object.hasOwn(K.cur.DEF,key))P[key]=value;
 let top=K.H*.4205-54;
 const row=ready?window.SleipnirHomeTargets().filter(t=>topRow.has(t.id)):[];
 if(row.length)top=Math.min(...row.map(t=>t.y-t.h/2));
 bar={x:24,w:K.W-48,h:34,y:top-20};
 P['search.x']=(bar.x+21)/K.W;P['home.searchY']=(bar.y+bar.h/2)/K.H;
}
function drawBar(){
 const {x,y,w,h}=bar,r=h/2,cy=y+r;ctx.save();
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.arc(x+21,cy,12.5,0,Math.PI*2,true);
 ctx.fillStyle='rgba(9,12,15,.62)';ctx.fill('evenodd');
 ctx.beginPath();ctx.roundRect(x+.5,y+.5,w-1,h-1,r);ctx.strokeStyle='rgba(116,220,221,.55)';ctx.lineWidth=1;ctx.stroke();
 ctx.fillStyle='#f4e6c6';ctx.font='500 15px Georgia,serif';ctx.textBaseline='middle';ctx.textAlign='left';
 ctx.shadowColor='rgba(0,0,0,.7)';ctx.shadowBlur=2;ctx.fillText('Heimdall\u2019s Gaze',x+42,cy+.5);
 ctx.shadowBlur=0;ctx.strokeStyle='#74dcdd';ctx.lineWidth=1.7;ctx.lineCap='round';
 ctx.beginPath();ctx.arc(x+w-22,cy-1.5,5.2,0,Math.PI*2);ctx.moveTo(x+w-18.1,cy+2.4);ctx.lineTo(x+w-14,cy+6.5);ctx.stroke();
 ctx.restore();
}
function paintTargets(){
 const visible=new Set();for(const t of window.SleipnirHomeTargets()){
  if(t.id==='gaze'&&bar){t.x=bar.x+bar.w/2;t.y=bar.y+bar.h/2;t.w=bar.w;t.h=44;t.label='Search with Heimdall\u2019s Gaze';}
  if(!allowed.has(t.id)&&!disabled.has(t.id))continue;visible.add(t.id);
  let b=buttons.get(t.id);if(!b){b=document.createElement('button');b.className='target';b.type='button';b.dataset.target=t.id;b.setAttribute('aria-label',t.label);if(disabled.has(t.id))b.setAttribute('aria-disabled','true');bindTap(b,t.id);buttons.set(t.id,b);targets.appendChild(b);}
  const left=Math.max(0,t.x-t.w/2),top=Math.max(0,t.y-t.h/2);
  b.style.left=left/K.W*100+'%';b.style.top=top/K.H*100+'%';b.style.width=Math.min(t.w,K.W-left)/K.W*100+'%';b.style.height=Math.min(t.h,K.H-top)/K.H*100+'%';b.hidden=false;
 }
 for(const [id,b] of buttons)if(!visible.has(id))b.hidden=true;
}
function frame(now){
 if(!active||failed)return;
 try{
  if(!syncCanvasSize()){previous=0;firstFrame=0;frameId=requestAnimationFrame(frame);return;}
  if(!firstFrame)firstFrame=now;
  const dt=previous?Math.min(.1,Math.max(0,(now-previous)/1000)):0;previous=now;layoutHome();K.cur.update(dt,now);
  ctx.setTransform(canvas.width/K.W,0,0,canvas.height/K.H,0,0);ctx.clearRect(0,0,K.W,K.H);K.cur.draw(ctx,now,false);ctx.setTransform(canvas.width/K.W,0,0,canvas.height/K.H,0,0);drawBar();paintTargets();
  if(!ready&&window.SleipnirHomeArtReady()){ready=true;emit('ready',{snapshot:V});}
  if(!ready&&now-firstFrame>18000)throw Error('Category artwork did not finish loading.');
  frameId=requestAnimationFrame(frame);
 }catch(e){fail(e);}
}
function setActive(value){active=!!value;if(!started||failed)return;cancelAnimationFrame(frameId);previous=0;if(active){K.cur.onShow?.();frameId=requestAnimationFrame(frame);}else K.cur.onHide?.();}
window.SleipnirHomeRuntime={setActive};
document.addEventListener('visibilitychange',()=>setActive(!document.hidden));
(async()=>{try{
 const r=await fetch(ROOT+'snapshot.json',{cache:'force-cache'});if(!r.ok)throw Error('The fixed design snapshot is missing.');const snapshot=await r.json();
 if(snapshot.version!==V||snapshot.designId!=='sleipnir_ragnarok_home_draft_v1'||!snapshot.values||typeof snapshot.values!=='object')throw Error('Invalid design snapshot.');
 const sc=K.cur;if(!sc||sc.id!=='ragnarok-home-draft')throw Error('Renderer unavailable.');
 for(const [key,value] of Object.entries(snapshot.values))if(Object.hasOwn(sc.DEF,key))sc.P[key]=value;
 // No accelerated previews, editable controls or live draft writes in the tester app.
 sc.P['clock.mode']='live';sc.P['clock.solarPath']=true;sc.P['markers.on']=true;
 sc.onLoad?.();started=true;setActive(!document.hidden);
}catch(e){fail(e);}})();
})();

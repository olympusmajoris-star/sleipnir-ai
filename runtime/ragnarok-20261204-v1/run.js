(()=>{'use strict';
const V='ragnarok-20261204-v1',ROOT='runtime/'+V+'/', K=window.StudioKit;
const canvas=document.getElementById('scene'),targets=document.getElementById('targets'),status=document.getElementById('status'),ctx=canvas.getContext('2d');
const allowed= new Set(['grocery','fastfood','restaurant','retail','convenience','fastcasual','pharmacy','valhalla','picscan','virtualshop','p2p','talktoorder','birka','track','raven','gaze']);
const disabled=new Set(['asgard']);const buttons=new Map();
let active=true,started=false,ready=false,frameId=0,previous=0,firstFrame=0,failed=false,statusTimer;
const webPreview=window.parent!==window&&new URLSearchParams(location.search).get('preview')==='1';
let parentOrigin='*';try{if(document.referrer)parentOrigin=new URL(document.referrer).origin;}catch(_){}
function emit(type,payload={}){const msg={v:1,version:V,type,...payload};if(window.SleipnirBridge?.postMessage)window.SleipnirBridge.postMessage(JSON.stringify(msg));else if(webPreview)window.parent.postMessage({source:'sleipnir-ragnarok-preview',...msg},parentOrigin);}
// Web preview has no native JavaScript channel. Allow the actual parent to request
// a repeat readiness notification after it installs its iframe listener. No user data.
if(webPreview)window.addEventListener('message',event=>{if(event.source!==window.parent||(parentOrigin!=='*'&&event.origin!==parentOrigin)||event.data?.source!=='sleipnir-ragnarok-preview-host'||event.data?.type!=='request-ready')return;if(ready)emit('ready',{snapshot:V});else if(failed)emit('error',{message:'The homepage renderer failed to load.'});});

function notice(message){status.textContent=message;status.classList.add('visible');clearTimeout(statusTimer);statusTimer=setTimeout(()=>status.classList.remove('visible'),2600);}
function fail(e){if(failed)return;failed=true;notice('Unable to load Sleipnir home.');emit('error',{message:String(e?.message||e).slice(0,300)});cancelAnimationFrame(frameId);}
function navigate(id){if(disabled.has(id)){notice('Asgard is unavailable during testing.');return;}if(!allowed.has(id))return;if(window.SleipnirBridge?.postMessage||webPreview)emit('navigate',{target:id});else notice('This action opens its native Sleipnir page in the app.');}
function resize(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(2,window.devicePixelRatio||1);K.W=390;K.H=390*h/w;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
function paintTargets(){
 const visible=new Set();for(const t of window.SleipnirHomeTargets()){
  if(!allowed.has(t.id)&&!disabled.has(t.id))continue;visible.add(t.id);
  let b=buttons.get(t.id);if(!b){b=document.createElement('button');b.className='target';b.type='button';b.dataset.target=t.id;b.setAttribute('aria-label',t.label);if(disabled.has(t.id))b.setAttribute('aria-disabled','true');b.addEventListener('click',()=>navigate(t.id));buttons.set(t.id,b);targets.appendChild(b);}
  const left=Math.max(0,t.x-t.w/2),top=Math.max(0,t.y-t.h/2);
  b.style.left=left/K.W*100+'%';b.style.top=top/K.H*100+'%';b.style.width=Math.min(t.w,K.W-left)/K.W*100+'%';b.style.height=Math.min(t.h,K.H-top)/K.H*100+'%';b.hidden=false;
 }
 for(const [id,b] of buttons)if(!visible.has(id))b.hidden=true;
}
function frame(now){
 if(!active||failed)return;
 try{
  const dt=previous?Math.min(.1,Math.max(0,(now-previous)/1000)):0;previous=now;K.cur.update(dt,now);
  ctx.setTransform(canvas.width/K.W,0,0,canvas.height/K.H,0,0);ctx.clearRect(0,0,K.W,K.H);K.cur.draw(ctx,now,false);paintTargets();
  if(!ready&&window.SleipnirHomeArtReady()){ready=true;emit('ready',{snapshot:V});}
  if(!ready&&now-firstFrame>18000)throw Error('Category artwork did not finish loading.');
  frameId=requestAnimationFrame(frame);
 }catch(e){fail(e);}
}
function setActive(value){active=!!value;if(!started||failed)return;cancelAnimationFrame(frameId);previous=0;if(active){K.cur.onShow?.();frameId=requestAnimationFrame(frame);}else K.cur.onHide?.();}
window.SleipnirHomeRuntime={setActive};
document.addEventListener('visibilitychange',()=>setActive(!document.hidden));window.addEventListener('resize',resize);
(async()=>{try{
 const r=await fetch(ROOT+'snapshot.json',{cache:'force-cache'});if(!r.ok)throw Error('The fixed design snapshot is missing.');const snapshot=await r.json();
 if(snapshot.version!==V||snapshot.designId!=='sleipnir_ragnarok_home_draft_v1'||!snapshot.values||typeof snapshot.values!=='object')throw Error('Invalid design snapshot.');
 const sc=K.cur;if(!sc||sc.id!=='ragnarok-home-draft')throw Error('Renderer unavailable.');
 for(const [key,value] of Object.entries(snapshot.values))if(Object.hasOwn(sc.DEF,key))sc.P[key]=value;
 // No accelerated previews, editable controls or live draft writes in the tester app.
 sc.P['clock.mode']='live';sc.P['clock.solarPath']=true;sc.P['markers.on']=true;
 sc.onLoad?.();resize();started=true;firstFrame=performance.now();setActive(!document.hidden);
}catch(e){fail(e);}})();
})();

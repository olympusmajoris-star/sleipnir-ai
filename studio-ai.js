(function (G) {
'use strict';
const K=G.StudioKit, D=G.document;
const allowed=s=>s && ['num','int','bool','color','select','text'].includes(s.type) && !/^(bg\.(mode|facing)|env\.(source|on))$/.test(s.k);
function control(s,value){
  if(!allowed(s))throw Error('This adjustment is not available to Studio AI.');
  if(s.type==='num'||s.type==='int'){
    if(typeof value!=='number'||!Number.isFinite(value)||value<Number(s.min)||value>Number(s.max)||(s.type==='int'&&!Number.isInteger(value)))throw Error('Value outside the allowed range: '+s.label);
  }else if(s.type==='bool'){if(typeof value!=='boolean')throw Error('Expected an on/off value: '+s.label);}
  else if(s.type==='color'){if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))throw Error('Expected a six-digit color: '+s.label);}
  else if(s.type==='select'){const opt=s.opts?.find(o=>o[0]===value);if(!opt)throw Error('Unknown selection: '+s.label);}
  else if(typeof value!=='string'||value.length>160||/[\u0000-\u001f]/.test(value))throw Error('Invalid text: '+s.label);
  return value;
}
function plan(spec,changes){
  if(!Array.isArray(changes)||changes.length>20)throw Error('Invalid change list.');
  const seen=new Set(), by=new Map(spec.map(s=>[s.k,s]));
  return changes.map(c=>{if(!c||typeof c.key!=='string'||seen.has(c.key))throw Error('Duplicate or missing adjustment.');seen.add(c.key);const s=by.get(c.key);return{key:c.key,value:control(s,c.value),label:s.label};});
}
if(typeof module!=='undefined')module.exports={plan,control,allowed};
if(!D||!K)return;
const style=D.createElement('style');style.textContent=`
#areaBar{position:relative}#studio-ai-toggle{position:absolute;right:10px;top:4px;z-index:2;flex:none;padding:4px 10px;font-size:11px;color:#c9f8eb;border-color:#438477;background:#153c34}
#studio-ai-panel{display:none;grid-column:4;grid-row:2;min-height:0;min-width:0;background:#111b25;border-left:1px solid #345265;flex-direction:column;color:#e2eaf3;z-index:30}
#studio-ai-panel.open{display:flex}
#studio-ai-panel header{display:flex;align-items:center;gap:6px;padding:10px;border-bottom:1px solid #345265}
#studio-ai-panel header strong{flex:1;color:#bcf4df}
#studio-ai-context{font-size:11px;padding:8px 10px;color:#a4c3d5;background:#101821;border-bottom:1px solid #284252;overflow-wrap:anywhere}
#studio-ai-log{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:10px;overscroll-behavior:contain}
.studio-ai-msg{padding:9px;border-radius:9px;background:#1a2b38;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.studio-ai-msg.user{background:#244b43;margin-left:14px}
.studio-ai-msg.error{background:#442b2a;color:#ffd5cf}
#studio-ai-form{padding:9px;border-top:1px solid #345265;display:flex;flex-direction:column;gap:7px}
#studio-ai-message{width:100%;min-height:85px;resize:vertical;max-height:170px;background:#0a131b;border:1px solid #365364;color:#e2eaf3;border-radius:7px;padding:8px;font:inherit}
#studio-ai-form button{border-color:#438477;background:#153c34;color:#dcfff4}
#studio-ai-form small{color:#9bb1bf}
@media(min-width:1100px){#app.studio-ai-open{grid-template-columns: minmax(135px,15vw) minmax(235px,27vw) minmax(250px,1fr) minmax(265px,23vw)!important}}
@media(max-width:1099px){#studio-ai-panel{position:fixed;right:0;top:79px;bottom:0;width:min(330px,94vw);box-shadow:0 0 30px #0009}}
@media(max-width:820px){#studio-ai-panel{top:0;z-index:99;width:min(360px,100vw)}#studio-ai-toggle{position:fixed;top:8px;left:8px;z-index:40}}
`;D.head.append(style);
let point=null, pinned=false, busy=false, history=[], panel, targetLine, log, input, send, toggle;
const el=(t,txt)=>{const e=D.createElement(t);if(txt!==undefined)e.textContent=txt;return e;};
const extOpen=()=>!!D.querySelector('#extDlg[open],#store-workspace[open]');
function route(){const s=K.cur;return s?{screen:s.id,title:D.getElementById('previewCaption')?.textContent||String(s.crumb||s.id).replace(/<[^>]*>/g,''),group:s.ui?.group||'',section:s.ui?.section||'',visibleAdjustment:D.getElementById('workTitle')?.textContent||'',subject:new URLSearchParams(G.location.search).get('subject')||'',nav:new URLSearchParams(G.location.search).get('nav')||''}:null;}
function context(){
 const s=K.cur,r=route();if(!s||!s.loaded||K.viewOnly||K.componentInstance||extOpen())throw Error('Open an editable Studio page first.');
 const fields=s.SPEC.filter(allowed).map(q=>({key:q.k,label:q.label,group:q.group,section:q.section,target:q.target,type:q.type,value:s.P[q.k],default:q.def,min:q.min,max:q.max,step:q.step,unit:q.unit,options:q.opts,info:String(q.info||'').slice(0,250)}));
 return {...r,point:point?.screen===s.id?point:null,fields};
}
function updateTarget(){if(!targetLine)return;const r=route();let t=r?.title||'No editable page';if(r?.visibleAdjustment)t+=' · '+r.visibleAdjustment;else if(r?.group)t+=' · '+r.group;if(point&&point.screen===r?.screen)t+=' · '+(pinned?'Pinned: ':'Pointing at: ')+point.label;targetLine.textContent=t;}
function pointer(e){
 const s=K.cur;if(!s||!s.loaded||pinned||extOpen()||panel?.contains(e.target))return;
 const row=e.target.closest?.('[data-studio-control-key]');
 if(row){const q=s.SPEC.find(q=>q.k===row.dataset.studioControlKey);if(q){point={screen:s.id,key:q.k,label:q.label,group:q.group,section:q.section,target:q.target};updateTarget();}return;}
 const stage=D.getElementById('stage');
 if(e.target===stage){const b=stage.getBoundingClientRect();if(!b.width||!b.height)return;const x=(e.clientX-b.left)/b.width*K.W,y=(e.clientY-b.top)/b.height*K.H;let hit=null;try{hit=s.pick?.({x,y});}catch{};point={screen:s.id,x:Math.round(x),y:Math.round(y),group:hit?.[0]||'',section:hit?.[1]||'',label:hit&&!(hit[0]==='Camera'&&hit[1]==='Perspective')?hit.join(' / '):'Unidentified preview point'};updateTarget();}
}
function message(role,text){const n=el('div',text);n.className='studio-ai-msg '+role;log.append(n);log.scrollTop=log.scrollHeight;}
function stable(v){if(v&&typeof v==='object'&&!Array.isArray(v))return JSON.stringify(Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));return JSON.stringify(v);}
async function ask(e){
 e.preventDefault();if(busy)return;const text=input.value.trim();if(!text)return;let ctx;
 try{ctx=context();}catch(err){message('error',err.message);return;}
 const sc=K.cur, snapshot=JSON.stringify(sc.P), routeBefore=JSON.stringify(route()), priorSaved=sc.lastSaved;
 busy=true;send.disabled=true;input.value='';message('user',text);send.textContent='Working…';
 try{
  const result=await G.StudioJobs.request('/functions/v1/studio-ai-assistant',{method:'POST',body:{message:text,history:history.slice(-10),context:ctx}});
  if(!result||typeof result.reply!=='string')throw Error('The assistant returned an invalid response.');
  const changes=plan(sc.SPEC,result.changes);
  if(changes.length){
    if(K.cur!==sc||JSON.stringify(sc.P)!==snapshot||JSON.stringify(route())!==routeBefore||extOpen())throw Error('Your design or page changed while I was working. Nothing was changed; please ask again.');
    // Avoid overwriting a different shared revision. The existing editor owns autosave.
    if(priorSaved && sc.lastSaved===priorSaved && typeof K.readSavedDesign==='function'){
      const remote=await K.readSavedDesign(sc.docId);
      if(stable(remote.values||{})!==stable(JSON.parse(priorSaved)))throw Error('A newer shared edit was found. Refresh before applying this request.');
    }
    if(K.cur!==sc||JSON.stringify(sc.P)!==snapshot||JSON.stringify(route())!==routeBefore||extOpen())throw Error('Your design changed while I was working. No AI changes applied.');
    const effective=changes.filter(c=>JSON.stringify(sc.P[c.key])!==JSON.stringify(c.value));
    if(effective.length){
      for(const c of effective)K.setVal(c.key,c.value);
      K.commit();
      message('assistant',result.reply+'\n\nApplied to live preview: '+effective.map(c=>c.label).join(', ')+'. Undo is available. Watch the Studio save status.');
    }else message('assistant',result.reply+'\n\nThese settings already match.');
  }else message('assistant',result.reply);
  history.push({role:'user',content:text},{role:'assistant',content:result.reply});
 }catch(err){message('error',err.message||'The request failed.');}
 finally{busy=false;send.disabled=false;send.textContent='Send';updateTarget();}
}
function start(){
 if(D.getElementById('studio-ai-panel'))return;
 const app=D.getElementById('app'), area=D.getElementById('areaBar');if(!app||!area||!G.StudioJobs)return;
 panel=el('aside');panel.id='studio-ai-panel';panel.setAttribute('aria-label','Studio AI chat');
 const header=el('header'), title=el('strong','Studio AI'), reset=el('button','New chat'), close=el('button','Close');
 reset.onclick=()=>{if(busy)return;history=[];log.replaceChildren();message('assistant','Fresh conversation. Point at an object or control and tell me what to change.');};header.append(title,reset,close);
 targetLine=el('div');targetLine.id='studio-ai-context';const pin=el('button','Pin target');pin.title='Lock the current mouse target (Alt+P also works).';pin.onclick=()=>{if(!point)return;pinned=!pinned;pin.textContent=pinned?'Unpin target':'Pin target';updateTarget();};header.insertBefore(pin,close);D.addEventListener('keydown',e=>{if(e.altKey&&e.key.toLowerCase()==='p'){e.preventDefault();pin.click();}});log=el('div');log.id='studio-ai-log';log.setAttribute('aria-live','polite');
 const form=el('form');form.id='studio-ai-form';input=el('textarea');input.id='studio-ai-message';input.placeholder='Tell me what to change…';input.maxLength=2000;input.setAttribute('aria-label','Message Studio AI');send=el('button','Send');send.type='submit';form.append(input,send,el('small','Owner sign-in required. AI API usage may incur charges. Changes use your existing Undo and Save controls.'));form.onsubmit=ask;input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit();}};panel.append(header,targetLine,log,form);app.append(panel);
 toggle=el('button','Studio AI');toggle.id='studio-ai-toggle';toggle.type='button';area.append(toggle);
 function open(on){panel.classList.toggle('open',on);app.classList.toggle('studio-ai-open',on);toggle.classList.toggle('on',on);toggle.setAttribute('aria-expanded',String(on));G.dispatchEvent(new Event('resize'));updateTarget();}
 toggle.onclick=()=>open(!panel.classList.contains('open'));close.onclick=()=>open(false);
 message('assistant','Ready to work on Asgard and Sleipnir. Point to the preview or an adjustment, then tell me what to change. I can edit existing controls live. New features require a Studio code update.');
 D.addEventListener('pointermove',pointer,{passive:true});G.addEventListener('studio:page-shown',()=>{point=null;pinned=false;pin.textContent='Pin target';updateTarget();});G.addEventListener('studio:page-leaving',()=>{point=null;pinned=false;pin.textContent='Pin target';});D.addEventListener('click',e=>{if(e.target.closest('#screens,#areas,#apps,#tabs,#chips')&&!pinned)point=null;if(panel.classList.contains('open'))setTimeout(updateTarget,0);});
 open(!K.viewOnly && G.innerWidth>=1100);
}
Promise.resolve(K.ready).then(start);
})(typeof window==='undefined'?globalThis:window);

/* Shared development focus; targets are plans, not automatic time telemetry. */
(function(){
'use strict';
if(new URLSearchParams(location.search).has('transition-frame'))return;
const ID='development_allocation_v1',PATH='/rest/v1/studio_designs?id=eq.'+ID;
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const pct=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(100,Math.round(Number(v)))):90;
const minutes=v=>Math.max(0,Math.min(100000000,Math.round(Number(v)||0)));
let state={sleipnirTarget:90,sleipnirMinutes:0,commerceMinutes:0},revision=null,connected=false,editingRevision=null,busy=false,loading=false;
function normal(data){return{sleipnirTarget:pct(data?.sleipnirTarget??90),sleipnirMinutes:minutes(data?.sleipnirMinutes),commerceMinutes:minutes(data?.commerceMinutes)};}
const style=el('style');style.textContent=`
#dev-alloc-compact{margin-left:auto;display:flex;align-items:center;gap:12px;padding:1px 6px;border-color:#30475a;background:#101d29;color:#e6f1f9;font-size:10px;line-height:1.15;min-width:0;white-space:nowrap}
#dev-alloc-compact .dev-alloc-kicker{color:#92b0c4;font-size:9px;font-weight:600}
.dev-alloc-mini{display:flex;align-items:center;gap:4px}.dev-alloc-mini b{font-variant-numeric:tabular-nums}.dev-alloc-track{display:block;background:#293949;border-radius:9px;height:5px;overflow:hidden;min-width:35px}.dev-alloc-fill{display:block;height:100%;border-radius:9px;background:#3984db}.dev-alloc-fill.side{background:#24b978}.dev-alloc-mini .dev-alloc-track{width:48px}
#dev-alloc-dialog{background:#101a24;color:#e6f1f9;border:1px solid #3a5367;border-radius:16px;padding:22px;width:min(475px,calc(100% - 24px));max-height:85vh;overflow:auto}
#dev-alloc-dialog::backdrop{background:#0009;backdrop-filter:blur(3px)}
#dev-alloc-dialog h2{margin:0;font-size:20px}#dev-alloc-dialog h3{margin:20px 0 8px;font-size:13px;color:#a8c5d7}
#dev-alloc-dialog p{line-height:1.6;color:#a8bac8;margin:6px 0 12px}
.dev-alloc-head,.dev-alloc-line,.dev-alloc-actions{display:flex;align-items:center;gap:9px;justify-content:space-between}.dev-alloc-head h2{flex:1}
.dev-alloc-line{margin:10px 0 5px}.dev-alloc-line strong{font-size:17px;font-variant-numeric:tabular-nums}
#dev-alloc-dialog .dev-alloc-track{height:11px;width:100%;min-width:0}
#dev-alloc-dialog input[type=range]{width:100%;accent-color:#3984db}.dev-alloc-actions{justify-content:flex-end;flex-wrap:wrap;margin-top:10px}
#dev-alloc-dialog .dev-alloc-primary{background:#21583e;border-color:#3a9a67;color:#e8fff1}
#dev-alloc-status{min-height:20px;font-size:11px}.dev-alloc-time{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.dev-alloc-time input{width:88px}
html.viewonly #dev-alloc-compact{display:none!important}
@media(max-width:820px){#dev-alloc-compact{position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom) + 9px);z-index:6;gap:7px;padding:7px;background:#101d29e8;backdrop-filter:blur(8px);margin:0}.dev-alloc-mini .dev-alloc-track{width:29px}#dev-alloc-compact .dev-alloc-kicker{display:none}body:has(#side.open) #dev-alloc-compact{bottom:calc(52vh + 8px)}}
@media(min-width:821px) and (max-width:1080px){#dev-alloc-compact{gap:6px}.dev-alloc-mini .dev-alloc-track{width:30px}}
`;document.head.append(style);
function track(v,side){const t=el('span','dev-alloc-track');const f=el('span','dev-alloc-fill'+(side?' side':''));f.style.width=v+'%';t.append(f);return{t,f};}
const compact=el('button');compact.id='dev-alloc-compact';compact.type='button';compact.setAttribute('aria-haspopup','dialog');compact.title='Shared development allocation';
const kicker=el('span','dev-alloc-kicker','TARGET FOCUS');
function mini(name,side){const n=el('span','dev-alloc-mini');const b=el('b','', '');const bar=track(0,side);n.append(el('span','',name),b,bar.t);return{n,b,f:bar.f};}
const a=mini('Sleipnir',false),b=mini('3D commerce',true);compact.append(kicker,a.n,b.n);
const dlg=el('dialog');dlg.id='dev-alloc-dialog';dlg.setAttribute('aria-labelledby','dev-alloc-title');
const head=el('div','dev-alloc-head'),title=el('h2','','Development focus'),close=el('button','','Close');title.id='dev-alloc-title';close.type='button';head.append(title,close);
const explain=el('p','','Keep Sleipnir the primary project. The two target percentages always add up to 100%.');
function line(name,side){const l=el('div','dev-alloc-line'),v=el('strong','','');l.append(el('span','',name),v);const bar=track(0,side);return{l,v,bar};}
const main=line('Sleipnir development',false),experiment=line('Independent 3D commerce',true);
const target=el('input');target.type='range';target.min='0';target.max='100';target.step='1';target.setAttribute('aria-label','Sleipnir target percent');
const actions=el('div','dev-alloc-actions'),reset=el('button','','Reset to 90 / 10'),save=el('button','dev-alloc-primary','Save shared target');reset.type=save.type='button';actions.append(reset,save);
const actualTitle=el('h3','','Recorded work — actual split'),actual=el('p','','No work time recorded yet.');actual.id='dev-alloc-actual';
const actMain=line('Sleipnir actual',false),actSide=line('3D commerce actual',true);const actualBars=el('div');actualBars.hidden=true;actualBars.append(actMain.l,actMain.bar.t,actSide.l,actSide.bar.t);
const time=el('div','dev-alloc-time'),project=el('select');project.setAttribute('aria-label','Project');for(const [v,l] of [['sleipnirMinutes','Sleipnir'],['commerceMinutes','3D commerce']]){const op=el('option','',l);op.value=v;project.append(op);}
const mins=el('input');mins.type='number';mins.min='1';mins.max='1440';mins.step='1';mins.placeholder='Minutes';mins.setAttribute('aria-label','Minutes worked');
const log=el('button','','Record time');log.type='button';time.append(project,mins,log);const note=el('p','','Actual percentages use only manually recorded work; no background monitoring.');
const status=el('p','','Connecting to shared plan…');status.id='dev-alloc-status';status.setAttribute('role','status');
dlg.append(head,explain,main.l,main.bar.t,experiment.l,experiment.bar.t,target,actions,actualTitle,actual,actualBars,time,note,status);
function paintTarget(v){v=pct(v);main.v.textContent=v+'%';experiment.v.textContent=(100-v)+'%';main.bar.f.style.width=v+'%';experiment.bar.f.style.width=(100-v)+'%';}
function render(){const n=state.sleipnirTarget;a.b.textContent=n+'%';a.f.style.width=n+'%';b.b.textContent=(100-n)+'%';b.f.style.width=(100-n)+'%';compact.setAttribute('aria-label','Development target: Sleipnir '+n+' percent, 3D commerce '+(100-n)+' percent');const total=state.sleipnirMinutes+state.commerceMinutes;actualBars.hidden=!total;if(total){const v=Math.round(state.sleipnirMinutes/total*100);actMain.v.textContent=v+'%';actMain.bar.f.style.width=v+'%';actSide.v.textContent=(100-v)+'%';actSide.bar.f.style.width=(100-v)+'%';actual.textContent=(total/60).toFixed(1)+' hours recorded.';}else actual.textContent='No work time recorded yet.';if(!dlg.open){target.value=n;paintTarget(n);} }
async function refresh(){if(loading||busy)return;loading=true;try{const rows=await window.StudioJobs.request(PATH+'&select=data,updated_at',{auth:false});if(!rows?.[0])throw Error('Shared plan missing');state=normal(rows[0].data);revision=rows[0].updated_at;connected=true;render();status.textContent='Shared plan · updated '+new Date(revision).toLocaleString();}catch(e){connected=false;status.textContent='Offline — showing the last known plan. Reconnect to save.';}finally{loading=false;}}
async function saveData(newData,expected){if(busy)return;busy=true;save.disabled=log.disabled=true;status.textContent='Saving shared plan…';try{const rows=await window.StudioJobs.request(PATH+'&updated_at=eq.'+encodeURIComponent(expected),{method:'PATCH',headers:{Prefer:'return=representation'},body:{data:{schema:1,...newData},updated_by:'studio-development-allocation',updated_at:new Date().toISOString()}});if(!rows?.length)throw Error('Plan changed elsewhere. Reopen the panel and try again.');state=normal(rows[0].data);revision=rows[0].updated_at;connected=true;editingRevision=revision;target.value=state.sleipnirTarget;paintTarget(state.sleipnirTarget);render();status.textContent='Saved · '+new Date(revision).toLocaleString();return true;}catch(e){status.textContent=e.message||'Could not save the shared plan.';return false;}finally{busy=false;save.disabled=log.disabled=false;}}
compact.onclick=()=>{target.value=state.sleipnirTarget;paintTarget(state.sleipnirTarget);editingRevision=revision;dlg.showModal();refresh().then(()=>{if(!busy&&dlg.open&&editingRevision==null){editingRevision=revision;target.value=state.sleipnirTarget;paintTarget(state.sleipnirTarget);}});};close.onclick=()=>dlg.close();target.oninput=()=>paintTarget(target.value);reset.onclick=()=>{target.value='90';paintTarget(90);};
save.onclick=async()=>{if(!connected||!editingRevision){status.textContent='Reconnect to the shared plan, then reopen this panel.';return;}await saveData({...state,sleipnirTarget:pct(target.value)},editingRevision);};
log.onclick=async()=>{const m=Number(mins.value);if(!Number.isInteger(m)||m<1||m>1440){status.textContent='Enter between 1 and 1440 minutes.';return;}if(!connected||!revision){status.textContent='Reconnect before recording time.';return;}const field=project.value;if(await saveData({...state,[field]:minutes(state[field]+m)},revision)){mins.value='';}};
function mount(){if($('dev-alloc-compact'))return;const cap=document.querySelector('#areaBar>.nav-caption');if(!cap||!window.StudioJobs)return;cap.append(compact);document.body.append(dlg);const mq=matchMedia('(max-width:820px)');const place=()=>{(mq.matches?document.body:cap).append(compact);};place();mq.addEventListener?.('change',place);render();refresh();window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},30000);}
if($('areaBar'))mount();else window.addEventListener('DOMContentLoaded',mount,{once:true});
})();

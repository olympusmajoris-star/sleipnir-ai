/* Shared programmatic access for ChatGPT and Opus; existing app authorization applies. */
(function(G){'use strict';
function create({url,publicKey,accessToken,fetch:send=globalThis.fetch,baseURL='https://olympusmajoris-star.github.io/sleipnir-ai/'}={}){
 if(!/^https:\/\/afnihsdxtisneuyehatw\.supabase\.co\/?$/.test(url||''))throw Error('Use the existing Asgard project.');url=url.replace(/\/$/,'');
 async function request(path,{owner=false,method='GET',body}={}){const token=owner?(typeof accessToken==='function'?await accessToken():accessToken):publicKey;if(!token)throw Error(owner?'Owner connection required.':'Public project key required.');const r=await send(url+path,{method,cache:'no-store',redirect:'error',headers:{apikey:publicKey,Authorization:'Bearer '+token,'Content-Type':'application/json',...(method==='POST'||method==='PATCH'?{Prefer:'return=representation'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});if(!r.ok)throw Error('Shared studio request failed ('+r.status+').');if(r.status===204)return null;return r.json();}
 async function document(path){const r=await send(new URL(path,baseURL),{cache:'no-store'});if(!r.ok)throw Error('Studio catalog unavailable.');return r.json();}
 const query=o=>new URLSearchParams(o).toString();
 const previews=['sample-bike','sample-post','sample-avatar','sample-market','sample-coffee','sample-sunset'];
 const actions=['hail','speak','share','keep'];
 const currentIDs=['asgard_sky','raven_dial','raven_directory','sleipnir_ragnarok_home_draft_v1','navigation'];
 async function privateList(table,names){
   const path='/rest/v1/'+table+'?'+query({select:'name',name:'in.('+names.join(',')+')'});
   return (await request(path,{owner:true})).map(r=>r.name);
 }
 async function currentSnapshot(){
   const rows=await request('/rest/v1/studio_preview_defaults?'+query({select:'snapshot',order:'created_at.desc',limit:1}),{owner:true});
   const snapshot=rows[0]?.snapshot;
   if(!snapshot?.docs||!snapshot.source)throw Error('Owner access to Studio defaults required.');
   return snapshot;
 }
 const isRaven=id=>id==='raven_dial'||id==='raven_directory';
 async function currentDesign(id){
   if(!currentIDs.includes(id))throw Error('Unknown current Studio page.');
   const [snapshot,rows]=await Promise.all([currentSnapshot(),
     request('/rest/v1/studio_designs?'+query({id:'eq.'+id,select:'id,page,updated_at,data'}),{owner:true})]);
   const spec=snapshot.docs[id], saved=rows[0];
   if(!spec||!saved)throw Error('Studio page unavailable. No changes made.');
   if(saved.data?.studioRevision && saved.data.effectiveValues && isRaven(id)){
     return {id,updated_at:saved.updated_at,baseline:saved.data.source,revision:saved.data.studioRevision,
       usingSharedEdits:true,values:{...saved.data.effectiveValues}};
   }
   const overlay=!spec.app || Date.parse(saved.updated_at)>=Date.parse(snapshot.version);
   const values={...spec.values};
   if(overlay){
     const fields=id==='navigation'?saved.data:saved.data.values;
     for(const [name,value] of Object.entries(fields||{})){
       if(Object.hasOwn(values,name))values[name]=value;
     }
   }
   return {id,updated_at:saved.updated_at,baseline:snapshot.source,usingSharedEdits:overlay,values};
 }
 async function connectionStatus(){
   const catalog=await document('studio-tool-catalog.json');
   const rows=await request('/rest/v1/studio_designs?'+query({select:'id,updated_at',id:'in.('+currentIDs.join(',')+')'}),{owner:!!accessToken});
   const missing=currentIDs.filter(id=>!rows.some(r=>r.id===id));
   const state={branch:catalog.currentStudio?.branch,baseline:null,missing,
     pages:rows.map(({id,updated_at})=>({id,updated_at})),privatePreviews:false,privateActions:false};
   if(!accessToken)return state;
   const [defaults,photos,icons]=await Promise.allSettled([currentSnapshot(),privateList('studio_preview_art',previews),privateList('asgard_post_art',actions)]);
   if(defaults.status==='fulfilled'){
     state.baseline=defaults.value.source;
     for(const id of currentIDs)if(!defaults.value.docs[id]&&!missing.includes(id))missing.push(id);
   }
   state.privatePreviews=photos.status==='fulfilled'&&previews.every(n=>photos.value.includes(n));
   state.privateActions=icons.status==='fulfilled'&&actions.every(n=>icons.value.includes(n));
   return state;
 }
 async function previewArt(name){
   const photo=previews.includes(name);
   if(!photo&&!actions.includes(name))throw Error('Unknown Studio preview.');
   const table=photo?'studio_preview_art':'asgard_post_art',field=photo?'webp_base64':'png_base64';
   const rows=await request('/rest/v1/'+table+'?'+query({select:field,name:'eq.'+name,limit:1}),{owner:true});
   if(!rows[0]?.[field])throw Error('The connected account cannot read this Studio preview.');
   return {name,mime:photo?'image/webp':'image/png',base64:rows[0][field]};
 }
 // Only save individual existing controls in the shared editor. Private media
 // never enters this path. Keep the historical raw row if an app snapshot superseded it.
 async function patchControls(id,expectedUpdatedAt,patch){
   if(!['asgard_sky','raven_directory','raven_dial'].includes(id))throw Error('Use the page editor for this design.');
   if(!patch||typeof patch!=='object'||Array.isArray(patch)||!Object.keys(patch).length)throw Error('Choose controls to edit.');
   if(!(await privateList('studio_preview_art',['sample-bike'])).includes('sample-bike'))throw Error('Owner connection required.');
   const [snapshot,rows]=await Promise.all([currentSnapshot(),
      request('/rest/v1/studio_designs?'+query({id:'eq.'+id,select:'id,data,updated_at'}),{owner:true})]);
   const spec=snapshot.docs[id],row=rows[0];
   if(!row||!expectedUpdatedAt||row.updated_at!==expectedUpdatedAt)throw Error('Studio changed. Reload before editing.');
   if(isRaven(id)&&row.data.studioRevision)throw Error('This is a saved snapshot. Edit the original Studio design to preserve its revision history.');
   const data={...row.data};
   const old=spec.app && Date.parse(row.updated_at)<Date.parse(snapshot.version);
   const values=old?{}:{...data.values};
   for(const [k,v] of Object.entries(patch)){
     const rule=spec.controls?.[k];
     if(!Object.hasOwn(spec.values,k)||!rule)throw Error('Use the Studio editor for this control.');
     const ok=rule[0]==='bool'?typeof v==='boolean':rule[0]==='color'?typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v):
       rule[0]==='select'?rule[1].includes(v):Number.isFinite(v)&&v>=rule[1]&&v<=rule[2]&&(rule[0]!=='int'||Number.isInteger(v));
     if(!ok)throw Error('Invalid Studio control value.');
     if(v===spec.values[k])delete values[k];else values[k]=v;
   }
   if(old)data.previousAppValues={updated_at:row.updated_at,values:data.values};
   data.values=values;data.changed=Object.keys(values).length;
   const updated_at=new Date().toISOString();
   if(!(Date.parse(updated_at)>Date.parse(row.updated_at))||Date.parse(updated_at)<Date.parse(snapshot.version))throw Error('Check the device clock before editing.');
   const result=await request('/rest/v1/studio_designs?'+query({id:'eq.'+id,updated_at:'eq.'+row.updated_at,select:'id,updated_at'}),
     {owner:true,method:'PATCH',body:{data,updated_at,updated_by:'studio-agent-client'}});
   if(result?.length!==1)throw Error('No edit confirmed. Reload the current design.');
   return result[0];
 }
 return {
  currentDesign,connectionStatus,previewArt,patchControls,
  discover:()=>document('studio-tool-catalog.json'),
  mediaCatalog:()=>document('shared-media-catalog.json'),
  listDesigns:()=>request('/rest/v1/studio_designs?select=id,page,updated_by,updated_at&order=updated_at.desc',{owner:!!accessToken}),
  getDesign:async id=>{if(typeof id!=='string'||!id)throw Error('Choose a design ID.');const rows=await request('/rest/v1/studio_designs?'+query({id:'eq.'+id,select:'*'}),{owner:!!accessToken});return rows[0]||null;},
  listMedia:async(bucket,prefix='',offset=0)=>{const m=await document('shared-media-catalog.json');if(!m.sources.some(s=>s.id===bucket&&s.live))throw Error('Use the media catalog for this source.');if(!Number.isSafeInteger(offset)||offset<0||prefix.split('/').includes('..'))throw Error('Invalid folder page.');return request('/storage/v1/object/list/'+encodeURIComponent(bucket),{method:'POST',body:{prefix,offset,limit:100,sortBy:{column:'name',order:'asc'}}});},
  workers:()=>request('/rest/v1/studio_forge_workers?select=id,name,capabilities,heartbeat_at,version&order=heartbeat_at.desc',{owner:true}),
  jobs:()=>request('/rest/v1/studio_work_jobs?select=*&order=created_at.desc&limit=100',{owner:true}),
  queue:({kind,storeId=null,label,payload,idempotencyKey})=>{if(!['scrape','render','image_inspection','cloud_prepare'].includes(kind)||!label||!payload||typeof payload!=='object'||Array.isArray(payload)||!/^[a-f0-9-]{36}$/i.test(idempotencyKey||''))throw Error('Use a supported job, payload and stable idempotency key.');return request('/rest/v1/studio_work_jobs',{owner:true,method:'POST',body:{kind,store_id:storeId,label:String(label).slice(0,160),payload,idempotency_key:idempotencyKey}});},
  artifact:async path=>{if(typeof path!=='string'||!path.startsWith('533a05da-fed8-4c92-ba94-7e4867ebce8f/')||path.split('/').includes('..'))throw Error('Invalid private artifact path.');const r=await request('/storage/v1/object/sign/studio-job-artifacts/'+path.split('/').map(encodeURIComponent).join('/'),{owner:true,method:'POST',body:{expiresIn:600}});return url+'/storage/v1'+(r.signedURL||r.signedUrl);}
 };
}
if(typeof module!=='undefined')module.exports={create};G.SharedStudioAgent={create};
})(typeof window==='undefined'?globalThis:window);

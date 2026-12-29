const test=require('node:test'), assert=require('node:assert/strict');
const {create}=require('../studio-agent-client.js');
const catalog=require('../studio-tool-catalog.json');
const defaults={version:'2026-12-28T12:00:00Z',source:'test',docs:Object.fromEntries(catalog.currentStudio.designIDs.map(id=>[id,{app:true,values:{'dial.size':120,'glass.glare':.25},controls:{'glass.glare':['num',0,1]}}]))};
function client(owner=true,conflict=false){
 const writes=[];
 const row={id:'raven_dial',updated_at:'2026-11-22T00:04:11Z',data:{values:{'dial.size':90},widget:'Raven'}};
 const api=create({url:'https://afnihsdxtisneuyehatw.supabase.co',publicKey:'public',accessToken:owner?()=>'session':undefined,
  fetch:async (u,opts)=>{
   const uri=new URL(u),key=uri.pathname.split('/').pop();
   const ok=x=>({ok:true,status:200,json:async()=>x});
   if(key==='studio-tool-catalog.json')return ok(catalog);
   if(key==='studio_preview_defaults'){assert.equal(opts.headers.Authorization,'Bearer session');return ok([{snapshot:defaults}]);}
   if(key==='studio_designs'){
    assert.equal(opts.headers.Authorization,owner?'Bearer session':'Bearer public');
    if(opts.method==='PATCH'){
     assert.equal(opts.headers.Authorization,'Bearer session');assert.equal(uri.searchParams.get('updated_at'),'eq.'+row.updated_at);
     writes.push(JSON.parse(opts.body));return ok(conflict?[]:[{id:row.id,updated_at:writes[0].updated_at}]);
    }
    if(uri.searchParams.get('id').startsWith('in.'))return ok(catalog.currentStudio.designIDs.map(id=>({id})));
    return ok([row]);
   }
   assert.equal(opts.headers.Authorization,'Bearer session');
   if(uri.searchParams.get('select')==='webp_base64')return ok([{webp_base64:'test'}]);
   return ok(uri.searchParams.get('name').slice(4,-1).split(',').map(name=>({name})));
  }});
 return {api,writes,row};
}
test('current client sees the app dial and distinguishes owner and anonymous media',async()=>{
 const {api,writes}=client();const d=await api.currentDesign('raven_dial');
 assert.equal(d.values['dial.size'],120);assert.equal(d.values['glass.glare'],.25);
 assert.equal(d.usingSharedEdits,false);assert.deepEqual((await api.connectionStatus()).missing,[]);
 assert.equal((await api.connectionStatus()).privatePreviews,true);assert.equal((await api.previewArt('sample-bike')).mime,'image/webp');
 const anon=client(false).api;await assert.rejects(anon.currentDesign('raven_dial'),/Owner/);assert.equal((await anon.connectionStatus()).privatePreviews,false);await assert.rejects(anon.previewArt('sample-bike'),/Owner/);
 await assert.rejects(anon.patchControls(d.id,d.updated_at,{'glass.glare':.5}),/Owner/);assert.equal(writes.length,0);
});
test('owner patch rejects stale, unbounded and unrecognized edits and retains old snapshot',async()=>{
 const {api,row,writes}=client();const patch={'glass.glare':.75};
 await assert.rejects(api.patchControls(row.id,'old',patch),/changed/);
 for(const invalid of [{'glass.glare':3},{media:'anything'},{'glass.glare':NaN}])await assert.rejects(api.patchControls(row.id,row.updated_at,invalid));
 assert.equal(writes.length,0);
 const RealDate=Date;
 try {
  global.Date=class extends RealDate{constructor(...args){super(...(args.length?args:['2026-12-30T00:00:00Z']));}};
  await api.patchControls(row.id,row.updated_at,patch);assert.equal(writes.length,1);
  assert.equal(writes[0].data.widget,'Raven');assert.deepEqual(writes[0].data.previousAppValues.values,row.data.values);
  assert.deepEqual(writes[0].data.values,patch);
  await assert.rejects(client(true,true).api.patchControls(row.id,row.updated_at,patch),/No edit confirmed/);
 } finally {global.Date=RealDate;}
});

test('saved live revisions return the resolved Studio design without mixing app defaults',async()=>{
 const {row,api}=client();
 row.data.studioRevision=7;row.data.effectiveValues={'dial.x':12};
 const state=await api.currentDesign('raven_dial');
 assert.equal(state.revision,7);
 assert.deepEqual(state.values,{'dial.x':12});
 await assert.rejects(api.patchControls(row.id,row.updated_at,{'glass.glare':.4}),/original Studio/);
});

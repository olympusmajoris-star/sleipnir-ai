'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const api = require('../studio-elements-surface.js');

test('exact scope is retained and unrelated query modes cannot be smuggled in', () => {
  const result = api.parseRequest('?page=Asgard%2Fconversation&store=store-7&aisle=frozen&part=top&layer=debris&interactive=1');
  assert.deepEqual(result.target, {page:'Asgard/conversation',store:'store-7',aisle:'frozen',part:'top',layer:'debris'});
  assert.equal(result.interactive, true);
  assert.throws(() => api.parseRequest('?page=Asgard&page=HomePage'));
  assert.throws(() => api.parseRequest('?page=Asgard&mode=draft'));
  assert.throws(() => api.parseRequest('?page=Asgard&interactive=true'));
  assert.throws(() => api.parseRequest('?page=Asgard&aisle=frozen'));
});

test('targets reject malformed or ambiguous identifiers instead of widening to a page', () => {
  for (const input of [{page:''},{page:' Asgard'},{page:'Asgard\n'},{page:8},{page:'a'.repeat(181)},
    {page:'Asgard',part:'x'.repeat(257)},{page:'Asgard',unknown:'hidden'}, {page:'Asgard',store:{id:'x'}}]) {
    assert.throws(() => api.target(input));
  }
  assert.equal(api.target({page:'Asgard',part:'top section'}).part,'top section');
  assert.notEqual(api.stamp(api.target({page:'Asgard'})),api.stamp(api.target({page:'Asgard',part:'top'})));
});

test('only a matching same-origin parent and per-host token can configure an iframe', () => {
  const parent = {}, self = {}, other = {};
  const env = {parent,self,origin:'https://studio.example'};
  const req = {hostToken:'abcdefghijklmnopqrstuvwx'};
  const event = {source:parent,origin:env.origin,data:{v:1,source:'studio-elements-host',token:req.hostToken}};
  assert.equal(api.acceptsMessage(event,req,env),true);
  assert.equal(api.acceptsMessage({...event,source:other},req,env),false);
  assert.equal(api.acceptsMessage({...event,origin:'https://untrusted.example'},req,env),false);
  assert.equal(api.acceptsMessage(event,{hostToken:''},env),false);
  assert.equal(api.acceptsMessage(event,req,{...env,parent:self}),false);
  assert.equal(api.acceptsMessage({...event,data:{...event.data,token:'wrong'}},req,env),false);
});

test('published validation preserves complete element-specific controls and rejects duplicate IDs', () => {
  const layer = {id:'debris-1',kind:'frame',elementType:'debris',particles:{count:35,spinMin:-40,spinMax:80,assets:[{url:'https://assets.example/stone.png'}]}};
  const row = api.publishedRow({revision:3,layers:[layer]});
  assert.deepEqual(row.layers[0],layer);
  assert.throws(() => api.publishedRow({revision:-1,layers:[]}));
  assert.throws(() => api.publishedRow({revision:3,layers:[layer,layer]}));
  assert.throws(() => api.publishedRow({revision:3,layers:[{id:'x',kind:'script'}]}));
});

function harness(search, read) {
  const events = [], calls = [], listeners = new Map(), documentListeners = new Map();
  let mounts = [];
  const host = {dataset:{},setAttribute(){},querySelectorAll(){return [];}};
  const document = {
    hidden:false,body:{classList:{toggle(){}}},
    getElementById:id=>id==='elements'?host:{},
    addEventListener:(type,fn)=>documentListeners.set(type,fn),
    removeEventListener:type=>documentListeners.delete(type)
  };
  const root = {
    document,location:{search,origin:'https://studio.example'},
    addEventListener:(type,fn)=>listeners.set(type,fn),
    removeEventListener:type=>listeners.delete(type),
    StudioElementsBridge:{postMessage:raw=>events.push(JSON.parse(raw))},
    PortableLayerStore:{read:target=>{calls.push(JSON.parse(JSON.stringify(target)));return read(target);}},
    StudioPageTools:{
      safeAction:value=>value,
      mount:options=>{const mount={options,pauses:[],disposed:false,syncs:0};mounts.push(mount);return {
        sync:()=>mount.syncs++,pause:value=>mount.pauses.push(value),dispose:()=>{mount.disposed=true;}
      };}
    }
  };
  root.parent=root;
  const context={window:root,document,location:root.location,URLSearchParams,
    setInterval:fn=>{root.poll=fn;return 1;},clearInterval:()=>{root.poll=null;}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../studio-elements-surface.js'),'utf8'),context);
  return {root,events,calls,listeners,documentListeners,document,mounts};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('surface pauses on hide, locks the query scope, and repeated active handshakes cannot cause a fetch loop', async () => {
  const h=harness('?page=Asgard&part=top',async()=>({revision:2,layers:[]}));
  await flush();
  assert.equal(h.events.at(-1).type,'ready');
  assert.equal(h.calls.length,1);
  h.root.StudioElements.setActive(true);
  await flush();
  assert.equal(h.calls.length,1);
  assert.throws(()=>h.root.StudioElements.configure({target:{page:'Asgard'}}));
  h.document.hidden=true;
  h.documentListeners.get('visibilitychange')();
  assert.equal(h.mounts[0].pauses.at(-1),true);
  h.root.poll();
  await flush();
  assert.equal(h.calls.length,1);
  h.root.StudioElements.dispose();
  assert.equal(h.mounts[0].disposed,true);
  assert.equal(h.root.poll,null);
});

test('a late read from a prior configured target cannot replace the active target', async () => {
  const pending=[];
  const h=harness('',target=>new Promise(resolve=>pending.push({target,resolve})));
  const first=h.root.StudioElements.configure({target:{page:'Asgard',part:'top'}});
  const second=h.root.StudioElements.configure({target:{page:'HomePage',part:'header'}});
  pending[1].resolve({revision:7,layers:[{id:'current',kind:'image'}]});
  await second;
  pending[0].resolve({revision:20,layers:[{id:'stale',kind:'image'}]});
  await first;
  const ready=h.events.filter(event=>event.type==='ready');
  assert.equal(ready.length,1);
  assert.equal(ready[0].target.page,'HomePage');
  assert.equal(h.mounts[1].options.getState().S._studioLayers[0].id,'current');
  assert.equal(h.mounts[0].disposed,true);
});

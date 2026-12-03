'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const particles=require('../studio-particles.js');
const script=fs.readFileSync(require.resolve('../studio-element-extensions.js'),'utf8');
function harness({readOnly=false,withMedia=true}={}){
 let doc={_studioLayers:[]},serial=0,selected='',syncHook=null,panelHook=null,basePanels=0;const snapshots=[],requests=[];
 const stage={querySelector:()=>null,addEventListener(){},removeEventListener(){}};
 const document={hidden:false,addEventListener(){},removeEventListener(){}};
 const media=withMedia?{open:request=>requests.push(request)}:undefined;
 const Tools={makeLayer:(kind,asset={})=>({id:'layer-'+(++serial),kind,name:asset.name||kind,src:asset.url||'',mediaKind:asset.kind||'image',width:120,height:120,x:195,y:350,opacity:1,fill:'#162931',fillOpacity:0}),mount:options=>{
  const api={
   selectedId:()=>selected,isEditing:()=>!readOnly,setPanelRenderer:fn=>{panelHook=fn;},setSyncListener:fn=>{syncHook=fn;},
   sync:()=>syncHook?.({layers:doc._studioLayers}),panel:()=>{basePanels++;},
   add:(kind,assets=[{}],configure)=>{if(readOnly)return;for(const asset of assets){const l=Tools.makeLayer(kind,asset);configure?.(l,asset);doc._studioLayers.push(l);selected=l.id;}api.commit();},
   commit:()=>{if(readOnly)return;api.sync();snapshots.push(JSON.parse(JSON.stringify(doc._studioLayers)));},
   pause(){api.sync();},dispose(){syncHook=null;panelHook=null;}
  };return api;
 }};
 const window={StudioPageTools:Tools,StudioParticles:particles};
 vm.runInNewContext(script,{window,document,CSS:{escape:s=>s},requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance:{now:()=>0}});
 const engine=Tools.mount({stage,media,getState:()=>({page:'Asgard',S:doc,sec:'design'}),readOnly});
 return {engine,requests,snapshots,get doc(){return doc;},switchDoc(){doc={_studioLayers:[]};},get basePanels(){return basePanels;}};
}

test('choosing or canceling a background adds nothing until selection, then saves one fully configured element',()=>{
 const h=harness();h.engine.chooseBackground();assert.equal(h.requests.length,1);assert.equal(h.doc._studioLayers.length,0);assert.equal(h.snapshots.length,0);
 h.requests[0].onSelect({kind:'gradient',colors:['#123456','#abcdef'],angle:42,name:'Chosen gradient'});
 assert.equal(h.doc._studioLayers.length,1);assert.equal(h.snapshots.length,1);
 const layer=h.snapshots[0][0];assert.equal(layer.elementType,'background');assert.equal(layer.backgroundKind,'gradient');assert.deepEqual(layer.gradientColors,['#123456','#abcdef']);assert.equal(layer.gradientAngle,42);assert.equal(layer.height,844);assert.equal(layer.name,'Chosen gradient');
});

test('Debris waits for chosen artwork and persists one complete particle layer atomically',()=>{
 const h=harness();h.engine.addDebris();assert.equal(h.requests.length,1);assert.equal(h.requests[0].multiple,true);assert.equal(h.snapshots.length,0);
 h.requests[0].onSelect([]);assert.equal(h.snapshots.length,0);assert.equal(h.doc._studioLayers.length,0);
 h.engine.addDebris();h.requests[1].onSelect([{url:'https://assets.example/stone.webp',kind:'image',name:'Stone'}]);
 assert.equal(h.snapshots.length,1);const layer=h.snapshots[0][0];assert.equal(layer.elementType,'debris');assert.equal(layer.particles.assets[0].url,'https://assets.example/stone.webp');assert.equal(layer.particles.appearance,'assets');assert.equal(layer.particles.count,particles.defaults.count);
});

test('late picker results cannot write into a changed document or a disposed editor',()=>{
 const h=harness();h.engine.chooseBackground();h.switchDoc();h.requests[0].onSelect({kind:'color',color:'#ffffff'});assert.equal(h.snapshots.length,0);assert.equal(h.doc._studioLayers.length,0);
 h.engine.addDebris();h.engine.dispose();h.requests[1].onSelect([{url:'https://assets.example/stone.webp',kind:'image'}]);assert.equal(h.snapshots.length,0);
});

test('read-only mounts never invoke authoring or media, and missing media capability is safe',()=>{
 const h=harness({readOnly:true});h.engine.chooseBackground();h.engine.chooseElement();h.engine.addDebris();h.engine.panel({});assert.equal(h.requests.length,0);assert.equal(h.snapshots.length,0);assert.equal(h.basePanels,0);
 const unavailable=harness({withMedia:false});assert.doesNotThrow(()=>{unavailable.engine.chooseBackground();unavailable.engine.addDebris();});assert.equal(unavailable.snapshots.length,0);
});

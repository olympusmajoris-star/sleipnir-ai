'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const particles=require('../studio-particles.js');
const symbols=require('../studio-symbols.js');
const script=fs.readFileSync(require.resolve('../studio-element-extensions.js'),'utf8');
function harness({readOnly=false,withMedia=true,withPanel=false}={}){
 let doc={_studioLayers:[]},serial=0,selected='',syncHook=null,panelHook=null,basePanels=0;const snapshots=[],requests=[];
 const stage={querySelector:()=>null,addEventListener(){},removeEventListener(){}};
 const created=[];
 class Node{
  constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.dataset={};this.attributes={};this.className='';this.isConnected=true;this._value='';created.push(this);}
  get value(){return this._value;}set value(value){this._value=String(value);}
  setAttribute(name,value){this.attributes[name]=String(value);}getAttribute(name){return this.attributes[name]??null;}
  append(...nodes){this.children.push(...nodes);}prepend(...nodes){this.children.unshift(...nodes);}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  querySelectorAll(selector){const result=[];const match=node=>selector.startsWith('.')?node.className.split(' ').includes(selector.slice(1)):selector==='[data-studio-group]'?node.dataset.studioGroup!==undefined:selector.split(',').includes(node.tagName.toLowerCase());const walk=node=>{for(const child of node.children){if(match(child))result.push(child);walk(child);}};walk(this);return result;}
 }
 const document={hidden:false,addEventListener(){},removeEventListener(){},createElement:tag=>new Node(tag)};
 const media=withMedia?{open:request=>requests.push(request)}:undefined;
 const Tools={makeLayer:(kind,asset={})=>({id:'layer-'+(++serial),kind,name:asset.name||kind,src:asset.url||'',mediaKind:asset.kind||'image',width:120,height:120,x:195,y:350,opacity:1,fill:'#162931',fillOpacity:0}),mount:options=>{
  const api={
   selectedId:()=>selected,isEditing:()=>!readOnly,setPanelRenderer:fn=>{panelHook=fn;},setSyncListener:fn=>{syncHook=fn;},
   sync:()=>syncHook?.({layers:doc._studioLayers}),panel:pn=>{basePanels++;if(withPanel){pn.children=[];const context=new Node('div');context.className='spt-context';pn.append(context);}},
   add:(kind,assets=[{}],configure)=>{if(readOnly)return;for(const asset of assets){const l=Tools.makeLayer(kind,asset);configure?.(l,asset);doc._studioLayers.push(l);selected=l.id;}api.commit();},
   commit:()=>{if(readOnly)return;api.sync();snapshots.push(JSON.parse(JSON.stringify(doc._studioLayers)));},
   pause(){api.sync();},dispose(){syncHook=null;panelHook=null;}
  };return api;
 }};
 const window={StudioPageTools:Tools,StudioParticles:particles,StudioSymbols:symbols};
 vm.runInNewContext(script,{window,document,CSS:{escape:s=>s},requestAnimationFrame:()=>1,cancelAnimationFrame(){},performance:{now:()=>0}});
 const engine=Tools.mount({stage,media,getState:()=>({page:'Asgard',S:doc,sec:'design'}),readOnly});
 return {engine,requests,snapshots,get doc(){return doc;},switchDoc(){doc={_studioLayers:[]};},get basePanels(){return basePanels;},renderPanel(){const panel=new Node('div');engine.panel(panel);return panel;},field(label){const result=created.findLast(node=>node.getAttribute('aria-label')===label);assert.ok(result,'Missing control: '+label);return result;}};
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
 const h=harness({readOnly:true});h.engine.chooseBackground();h.engine.chooseElement();h.engine.addDebris();h.engine.addSymbolImage();h.engine.addSymbolText();h.engine.panel({});assert.equal(h.requests.length,0);assert.equal(h.snapshots.length,0);assert.equal(h.basePanels,0);
 const unavailable=harness({withMedia:false});assert.doesNotThrow(()=>{unavailable.engine.chooseBackground();unavailable.engine.addDebris();});assert.equal(unavailable.snapshots.length,0);
});

test('symbol artwork attaches to the chosen parent only after selection and keeps the parent settings',()=>{
 const h=harness();h.engine.add('frame');const parent=h.doc._studioLayers[0],before=JSON.parse(JSON.stringify(parent)),count=h.snapshots.length;
 h.engine.addSymbolImage();assert.equal(h.requests[0].accept,'image/*');assert.equal(h.snapshots.length,count);assert.equal(parent.symbols,undefined);
 h.requests[0].onSelect({kind:'image',url:'https://assets.example/rune.webp',name:'Owned rune'});
 assert.equal(h.snapshots.length,count+1);assert.equal(parent.symbols.length,1);const symbol=parent.symbols[0];
 assert.equal(symbol.src,'https://assets.example/rune.webp');assert.equal(symbol.x,50);assert.equal(symbol.y,50);assert.equal(symbol.width,25);assert.equal(symbol.height,25);
 const {symbols:attached,...after}=parent;assert.deepEqual(after,before);
 h.engine.addSymbolText();assert.equal(parent.symbols[1].kind,'text');assert.equal(parent.symbols[1].text,'');assert.notEqual(parent.symbols[1].id,symbol.id);
});

test('pending symbol selections cannot cross parent, page, locked state, or disposal boundaries',()=>{
 const artwork={kind:'image',url:'https://assets.example/rune.webp',name:'Owned rune'};
 const h=harness();h.engine.add('frame');const first=h.doc._studioLayers[0];h.engine.addSymbolImage();h.engine.add('frame');const second=h.doc._studioLayers[1],count=h.snapshots.length;
 h.requests[0].onSelect(artwork);assert.equal(first.symbols,undefined);assert.equal(second.symbols,undefined);assert.equal(h.snapshots.length,count);
 h.engine.addSymbolImage();second.locked=true;h.requests[1].onSelect(artwork);h.engine.addSymbolText();assert.equal(second.symbols,undefined);assert.equal(h.snapshots.length,count);
 second.locked=false;h.engine.addSymbolImage();h.switchDoc();h.requests[2].onSelect(artwork);assert.equal(h.snapshots.length,count);
 h.engine.add('frame');h.engine.addSymbolImage();const last=h.doc._studioLayers[0],lastCount=h.snapshots.length;h.engine.dispose();h.requests[3].onSelect(artwork);assert.equal(last.symbols,undefined);assert.equal(h.snapshots.length,lastCount);
});

test('typed symbol numbers update the range and attached symbol immediately, while sliders update exact values',()=>{
 const h=harness({withPanel:true});h.engine.add('frame');h.engine.addSymbolText();h.renderPanel();
 const layer=h.doc._studioLayers[0],exact=h.field('Symbol width exact value'),range=h.field('Symbol width');
 exact.value='40';exact.oninput();
 assert.equal(layer.symbols[0].width,40);assert.equal(range.value,'40');assert.equal(exact.value,'40');
 range.value='60';range.oninput();
 assert.equal(layer.symbols[0].width,60);assert.equal(exact.value,'60');
 const angle=h.field('Symbol rotation exact value'),rotation=h.field('Symbol rotation');
 angle.value='-30';angle.oninput();
 assert.equal(layer.symbols[0].rotation,-30);assert.equal(rotation.value,'-30');
});

test('partial exact-value typing preserves the saved value and final changes restore or clamp it',()=>{
 const h=harness({withPanel:true});h.engine.add('frame');h.engine.addSymbolText();h.renderPanel();
 const layer=h.doc._studioLayers[0],exact=h.field('Symbol width exact value'),range=h.field('Symbol width');
 exact.value='40';exact.oninput();const saved=h.snapshots.length;
 for(const value of ['', '-', 'invalid', '300']){
  exact.value=value;exact.oninput();assert.equal(exact.value,value);assert.equal(range.value,'40');assert.equal(layer.symbols[0].width,40);
 }
 assert.equal(h.snapshots.length,saved);
 exact.value='';exact.onchange();assert.equal(exact.value,'40');assert.equal(layer.symbols[0].width,40);
 exact.value='invalid';exact.onchange();assert.equal(exact.value,'40');assert.equal(layer.symbols[0].width,40);
 exact.value='300';exact.onchange();assert.equal(exact.value,'200');assert.equal(range.value,'200');assert.equal(layer.symbols[0].width,200);
});

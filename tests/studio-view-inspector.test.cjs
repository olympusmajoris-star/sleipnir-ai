const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {explain, fieldMeta, getFields, drawZoom, install} = require('../studio-view-inspector.js');

const shadow={group:'Light source',section:'Icon shadows',target:'clock',k:'cycle.iconShadowFloor',label:'Minimum overnight icon shadow',type:'num',min:0,max:1,def:.57,unit:'× daylight'};
const moon={group:'Light source',section:'Moon 2 · Surface & axis',target:'moon2',k:'moon2.shadowSurfaceGain',label:'Dark-side surface brightness',type:'num',min:0,max:3,def:1,unit:'×'};

class Element {
  constructor(tag) {
    this.tag=tag; this.children=[]; this.events={}; this.attrs={}; this.width=400;this.height=800;
    this.clientWidth=400;this.clientHeight=300;this.styleValues={};this.classes=new Set();
    this.style={setProperty:(key,val)=>{this.styleValues[key]=val;}};
    this.classList={toggle:(key,v)=>v?this.classes.add(key):this.classes.delete(key)};
  }
  setAttribute(key,value){this.attrs[key]=String(value);if(key==='id')this.id=value;if(key==='hidden')this.hidden=true;}
  append(...children){this.children.push(...children);}
  insertBefore(child,ref){const at=this.children.indexOf(ref);this.children.splice(at<0?this.children.length:at,0,child);}
  replaceChildren(...children){this.children=children;}
  addEventListener(type,cb){(this.events[type] ||= []).push(cb);}
  emit(type,details={}){for(const cb of this.events[type] || [])cb({target:this,preventDefault(){},stopImmediatePropagation(){},...details});}
  focus(){}
  getContext(){return this.graphics || (this.graphics={draws:[],setTransform(){},fillRect(){},drawImage(...args){this.draws.push(args);}});}
  all(){return [this,...this.children.flatMap(child=>child.all())];}
}
function fixture() {
  const documentElement=new Element('html'),body=new Element('body'),head=new Element('div'),tools=new Element('button'),stage=new Element('canvas');
  head.id='workHead';tools.id='bTools';stage.id='stage';head.append(tools);body.append(head,stage);documentElement.append(body);
  const doc=new Element('document');Object.assign(doc,{documentElement,body,createElement:name=>new Element(name),getElementById:id=>documentElement.all().find(e=>e.id===id)});
  const screen={id:'ragnarok-home-draft',SPEC:[shadow,moon],P:{[shadow.k]:.62,[moon.k]:.85}};
  let context={screen,objectLabel:'Home',subjectLabel:'Icon shadows',adjustmentLabel:'Overnight strength',fields:[shadow],bounds:{x:60,y:100,s:80}};
  const storage=new Map(),frames=new Map(),win=new Element('window');let id=0;
  Object.assign(win,{document:doc,StudioKit:{W:400,H:800,cur:screen,inspectViewContext:()=>context},devicePixelRatio:1,
    localStorage:{getItem:key=>storage.get(key),setItem:(key,val)=>storage.set(key,val)},
    requestAnimationFrame:cb=>{frames.set(++id,cb);return id;},cancelAnimationFrame:key=>frames.delete(key)});
  const api=install(win,doc),drawer=doc.getElementById('studio-view-drawer');
  return {api,win,doc,screen,drawer,stage,storage,frames,context:()=>context,setContext:more=>{context={...context,...more};win.emit('studio:inspect-context');},
    find:(el,tag,value)=>el.all().find(node=>node.tag===tag && (node.textContent===value || node.attrs['aria-label']===value)),
    tick(){const f=[...frames.values()];frames.clear();f.forEach(cb=>cb());}};
}

test('field reference derives the selected keys, allowed choices, limits, units and actual current values',()=>{
  const screen={SPEC:[shadow,moon],P:{[shadow.k]:.62}};
  const fields=getFields({pairs:[['Light source','Icon shadows',[shadow.k]]]},screen);
  assert.deepEqual(fields,[shadow]);assert.match(explain(shadow),/off|far behind/);
  assert.match(fieldMeta(shadow,screen.P),/Current 0.62 × daylight/);
  assert.match(fieldMeta(shadow,screen.P),/Range 0 × daylight to 1 × daylight/);
  assert.match(explain(moon),/black/);
  const sel={k:'test',type:'select',label:'Clock source',def:'day',opts:[['real','Real seconds'],['day','Day clock']]};
  assert.match(fieldMeta(sel,{test:'real'}),/Current Real seconds.*Default Day clock.*Choices Real seconds, Day clock/);
});
test('Info opens for the chosen subject, follows selection changes and closes with Escape',()=>{
  const f=fixture(),button=f.find(f.doc.getElementById('studio-view-tools'),'button','Info');
  button.emit('click');assert.equal(f.drawer.hidden,false);assert.equal(button.attrs['aria-pressed'],'true');
  assert.ok(f.find(f.drawer,'h4',shadow.label));
  f.setContext({objectLabel:'Enceladus',subjectLabel:'Surface',adjustmentLabel:'Brightness',fields:[moon]});
  assert.ok(f.find(f.drawer,'h4',moon.label));assert.equal(f.find(f.drawer,'h4',shadow.label),undefined);
  f.doc.emit('keydown',{key:'Escape'});assert.equal(f.drawer.hidden,true);assert.equal(button.attrs['aria-pressed'],'false');
});
test('Zoom magnifies the live stage, pans, frames moving selections, and Fit page restores full framing',()=>{
  const f=fixture(),values=JSON.stringify(f.screen.P);f.api.open('zoom');
  const canvas=f.drawer.all().find(e=>e.tag==='canvas'),zoom=f.find(f.drawer,'input','Phone zoom');
  f.tick();let call=canvas.graphics.draws.at(-1);
  assert.equal(call[0],f.stage);assert.deepEqual(call.slice(1),[125,0,150,300]);
  zoom.value='4';zoom.emit('input');f.tick();call=canvas.graphics.draws.at(-1);
  assert.deepEqual(call.slice(3),[600,1200]);
  const left=call[1];canvas.emit('keydown',{key:'ArrowRight'});f.tick();assert.ok(canvas.graphics.draws.at(-1)[1]<left);
  f.find(f.drawer,'button','Focus selection').emit('click');f.tick();const focusLeft=canvas.graphics.draws.at(-1)[1];
  f.setContext({bounds:{x:150,y:280,s:80}});f.tick();assert.ok(canvas.graphics.draws.at(-1)[1]<focusLeft);
  f.find(f.drawer,'button','Fit page').emit('click');f.tick();assert.deepEqual(canvas.graphics.draws.at(-1).slice(1),[125,0,150,300]);
  f.api.close();assert.equal(f.frames.size,0);assert.equal(JSON.stringify(f.screen.P),values);
});
test('editor text enlargement applies independently of phone zoom and preserves scene settings',()=>{
  const f=fixture(),before=JSON.stringify(f.screen.P);f.api.open('zoom');
  const slider=f.find(f.drawer,'input','Editor text');slider.value='1.8';slider.emit('input');
  assert.equal(f.doc.documentElement.styleValues['--studio-reading-zoom'],1.8);
  assert.ok(f.doc.documentElement.classes.has('studio-reading-large'));
  assert.equal(f.find(f.drawer,'input','Phone zoom').value,'1');
  f.find(f.drawer,'button','Reset text').emit('click');assert.equal(f.doc.documentElement.styleValues['--studio-reading-zoom'],1);
  assert.equal(JSON.stringify(f.screen.P),before);
  const css=fs.readFileSync(path.join(__dirname,'../studio-view-inspector.css'),'utf8');
  assert.match(css,/studio-reading-large #controls>\.box/);assert.match(css,/zoom:var\(--studio-reading-zoom\)/);
  assert.match(css,/\.svi-body\{[^}]*overflow:auto/);
});
test('backing canvas follows display pixels and clamps panning at phone edges',()=>{
  const output=new Element('canvas'),source=new Element('canvas');
  const f=drawZoom(output,source,300,420,400,800,4,{x:-20,y:2000},2);
  assert.equal(output.width,600);assert.equal(output.height,840);assert.equal(f.left,0);assert.equal(f.top,420-f.height);
});

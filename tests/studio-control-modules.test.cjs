const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {controlModule}=require('../studio-compact-controls.js');

// Register the real Home specification without running its canvas or network.
// This checks actual authoring topics, including fields created in loops.
function homeSpecification(){
  let registered;
  const context={
    Image:class{constructor(){this.complete=false;this.naturalWidth=0;}},
    fetch:async()=>({ok:false}),Uint8ClampedArray,Map,Math,Date,Promise,
    URLSearchParams,performance:{now:()=>0},
    document:{
      createElement:()=>({width:0,height:0,getContext:()=>({}),style:{},setAttribute(){},appendChild(){}}),
      body:{appendChild(){}},head:{appendChild(){}}
    },
    window:{matchMedia:()=>({matches:false}),StudioKit:{
      clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
      screen(def){
        const spec=[];
        def.spec((group,section,target,k,label,type,value,opts)=>spec.push({group,section,target,k,label,type,value,opts}));
        registered={id:def.id,docId:def.docId,spec};
        return def;
      }
    }}
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8'),context);
  return registered;
}
const home=homeSpecification();
function topic(group,section){return home.spec.filter(s=>s.group===group&&s.section===section);}
function modules(spec){
  const out=new Map();
  for(const s of spec){const title=controlModule(s.k,s.section,home.id);if(!out.has(title))out.set(title,[]);out.get(title).push(s.k);}
  return out;
}

test('every real Home topic keeps all fields in modules of at most six controls',()=>{
  assert.equal(home.docId,'sleipnir_ragnarok_home_draft_v1');
  assert.ok(home.spec.length>600,'the full renderer specification must be registered');
  const topics=new Map();
  for(const s of home.spec){const key=s.group+' / '+s.section;if(!topics.has(key))topics.set(key,[]);topics.get(key).push(s);}
  let assigned=0;
  for(const [name,spec]of topics){
    const cards=modules(spec);
    if(spec.length>6)assert.ok(cards.size>1,name+' must have several modules');
    for(const [title,keys]of cards){assert.ok(keys.length<=6,`${name} → ${title} has ${keys.length} controls`);assigned+=keys.length;}
  }
  assert.equal(assigned,home.spec.length);
});

test('each category object has separate placement, surface, artwork and shadow modules',()=>{
  for(const subject of ['Grocery','Fast Food','Restaurant','Retail','Convenience Store','Fast Casual','Pharmacy','Valhalla','Odin ID','Live Shop','P2P']){
    const spec=topic('Commerce',subject+' · 3D object'),cards=modules(spec);
    assert.equal(spec.length,26);
    assert.equal(cards.size,7);
    assert.equal(cards.get('Object & placement').length,5);
    assert.equal(cards.get('Artwork position & size').length,4);
    assert.equal(cards.get('Artwork on the rock').length,4);
    assert.ok(cards.get('Artwork on the rock').every(k=>/\.tile(?:Squash|Slant|Relief|Follow)$/.test(k)));
    assert.equal(cards.get('Shadow shape').length,5);
    assert.equal(cards.get('Shadow appearance').length,2);
    const labels=modules(topic('Commerce',subject+' · Lettering'));
    assert.equal(labels.get('Text & visibility').length,2);
    assert.equal(labels.get('Lettering placement').length,4);
    assert.equal(labels.get('Font & weight').length,2);
    assert.equal(labels.get('Lettering color & finish').length,4);
  }
});

test('debris size, field, travel and orbit controls remain separate and related',()=>{
  const local=modules(topic('Hamdils Gaze','Debris'));
  assert.deepEqual([...local.values()].map(a=>a.length),[4,4,4,4]);
  assert.ok(local.get('Amount & size').includes('gaze.debris.min'));
  assert.ok(local.get('Amount & size').includes('gaze.debris.max'));
  assert.ok(local.get('Travel & spin').includes('gaze.debris.speed'));
  assert.ok(local.get('Orbiting fragments').includes('gaze.debris.orbitSpeed'));
  const field=modules(topic('Fragments','Small debris'));
  assert.equal(field.get('Debris amount & size').length,4);
  assert.equal(field.get('Debris motion').length,3);
  assert.equal(field.get('Field & depth').length,4);
});

test('carving appearance retains its own controls instead of merging with rock motion',()=>{
  const rock=modules(topic('Hamdils Gaze','Rock'));
  assert.equal(rock.get('Rock surface').length,4);
  assert.equal(rock.get('Placement & angle').length,6);
  assert.equal(rock.get('Rock motion').length,5);
  const carving=modules(topic('Hamdils Gaze','Carving'));
  assert.ok(carving.get('Carving detail').includes('gaze.runeDepth'));
  assert.ok(carving.get('Rune glow').includes('gaze.runeIntensity'));
  const cracks=modules(topic('Bottom navigation','Asgard · Rune light and cracks'));
  assert.equal(cracks.get('Original cracks').length,4);
  assert.equal(cracks.get('Rune glow').length,4);
  assert.equal(cracks.get('Breathing glow').length,2);
});

test('Home-specific keys do not change other screens or unknown topics',()=>{
  assert.equal(controlModule('object.grocery.tileScale','An existing topic','sky'),'An existing topic');
  assert.equal(controlModule('node.grocery.futureField','Future controls',home.id),'Future controls');
  assert.equal(controlModule('unknown.newSetting','Future controls',home.id),'Future controls');
  assert.equal(controlModule('op.thin','Look','sky'),'Hole strengths');
  assert.equal(controlModule('look.pulse','Look','sky'),'Pulse');
  assert.equal(controlModule('_studioLayers.width','Size & placement',home.id),'Dimensions');
});

test('both moons expose two independent surface brightness sliders in one compact module',()=>{
 for(const i of [1,2]){
  const k='moon'+i+'.',rows=home.spec.filter(s=>s.k===k+'litSurfaceGain'||s.k===k+'shadowSurfaceGain');
  assert.equal(rows.length,2);assert.ok(rows.every(s=>s.value===1&&s.type==='num'&&s.opts.min===0));
  assert.ok(rows.every(s=>controlModule(s.k,s.section,home.id)==='Independent side brightness'));
 }
});

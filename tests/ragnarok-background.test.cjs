const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

// Exercise the real private sky and fade painters with a canvas call recorder.
// Images and fetch are inert: this never opens or changes a saved design.
function renderer(){
  const log=[];let serial=0,screen;
  function canvas(name){
    const c={name:name||'canvas-'+serial++,width:0,height:0,style:{},setAttribute(){}};
    const stack=[];
    const q={canvas:c,globalAlpha:1,globalCompositeOperation:'source-over',fillStyle:'#000',
      save(){stack.push({globalAlpha:this.globalAlpha,globalCompositeOperation:this.globalCompositeOperation,fillStyle:this.fillStyle});},
      restore(){Object.assign(this,stack.pop());},
      fillRect(...args){log.push({op:'fill',canvas:c.name,color:this.fillStyle,args,alpha:this.globalAlpha});},
      clearRect(...args){log.push({op:'clear',canvas:c.name,args});},
      createLinearGradient(...args){
        const g={kind:'gradient',args,stops:[],addColorStop(at,color){this.stops.push([at,color]);}};return g;
      },
      drawImage(image,...args){log.push({op:'image',canvas:c.name,image:image.name||image.src,args,alpha:this.globalAlpha,blend:this.globalCompositeOperation});},
      getImageData(x,y,w,h){return {data:new Uint8ClampedArray(w*h*4)};},
      putImageData(data,x,y){log.push({op:'pixels',canvas:c.name,x,y,length:data.data.length});}
    };
    c.getContext=()=>q;return c;
  }
  const kit={
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
    screen(def){const P={};def.spec((group,section,target,key,label,type,value)=>{P[key]=value;});screen={...def,P};return screen;}
  };
  const context={
    Image:class{constructor(){this.complete=false;this.naturalWidth=0;}},
    fetch:async()=>({ok:false}),Uint8ClampedArray,Map,Math,Date,Promise,URLSearchParams,
    performance:{now:()=>0},document:{createElement:()=>canvas(),body:{appendChild(){}},head:{appendChild(){}}},
    window:{StudioKit:kit,matchMedia:()=>({matches:false})}
  };
  const source=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  assert.ok(source.includes('window.RagnarokHomeDraft=sc;'));
  vm.runInNewContext(source.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc; window.__skyTest={drawSky,drawSpaceFade,ART};'),context);
  const hooks=context.window.__skyTest;
  const main=canvas('main').getContext('2d');
  const paint=(now=1234)=>{log.length=0;hooks.drawSky(main,402,874,false,now);return JSON.parse(JSON.stringify(log));};
  const photo=()=>{hooks.ART[screen.P['sky.photo']]={name:'authored-photo',naturalWidth:800,naturalHeight:600};};
  return {kit,hooks,screen,main,log,paint,photo};
}

test('missing or unselected background hooks preserve the authored sky calls',()=>{
  const old=renderer();old.photo();const original=old.paint();
  const unselected=renderer();unselected.photo();
  unselected.kit.hasElementBackground=()=>false;
  unselected.kit.drawElementBackground=()=>assert.fail('an unselected background must not paint');
  assert.deepEqual(unselected.paint(),original);
  assert.ok(original.some(call=>call.op==='image'&&call.image==='authored-photo'));
  assert.equal(unselected.screen.docId,'sleipnir_ragnarok_home_draft_v1');
});

test('a chosen background replaces the sky photo and fallback stars before scene lighting',()=>{
  const r=renderer();r.photo();const before=JSON.stringify(r.screen.P);
  r.kit.hasElementBackground=id=>id==='ragnarok-home-draft';
  r.kit.drawElementBackground=(ctx,id,now)=>r.log.push({op:'chosen',canvas:ctx.canvas.name,id,now});
  const painted=r.paint(4567);
  assert.equal(painted[0].op,'fill');assert.equal(painted[0].color,'#03050a');
  assert.deepEqual(painted[1],{op:'chosen',canvas:'main',id:'ragnarok-home-draft',now:4567});
  assert.ok(!painted.some(call=>call.op==='image'&&call.image==='authored-photo'));
  assert.ok(painted.slice(2).some(call=>call.op==='fill'&&call.color.kind==='gradient'),'existing atmospheric lighting stays above the chosen sky');
  delete r.hooks.ART[r.screen.P['sky.photo']];
  assert.ok(!r.paint().some(call=>typeof call.color==='string'&&call.color.startsWith('rgba(195,209,224,')),'no fallback stars are imposed on chosen artwork');
  r.kit.hasElementBackground=()=>false;
  assert.ok(r.paint().some(call=>typeof call.color==='string'&&call.color.startsWith('rgba(195,209,224,')),'authored fallback stars remain without a chosen background');
  assert.equal(JSON.stringify(r.screen.P),before,'painting never edits any authored settings');
});

test('the sky fade uses the same selected background and animation timestamp',()=>{
  const r=renderer();r.screen.P['home.fadeOn']=true;
  r.kit.hasElementBackground=()=>true;
  r.kit.drawElementBackground=(ctx,id,now)=>r.log.push({op:'chosen',canvas:ctx.canvas.name,id,now});
  r.log.length=0;r.hooks.drawSpaceFade(r.main,402,874,9876);
  const chosen=r.log.filter(call=>call.op==='chosen');
  assert.equal(chosen.length,1);
  assert.equal(chosen[0].id,'ragnarok-home-draft');
  assert.equal(chosen[0].now,9876);
  assert.notEqual(chosen[0].canvas,'main');
  assert.ok(r.log.some(call=>call.op==='image'&&call.canvas===chosen[0].canvas&&call.blend==='destination-in'),'the selected sky is masked by the existing fade');
  assert.ok(r.log.some(call=>call.op==='image'&&call.canvas==='main'&&call.image===chosen[0].canvas),'the masked sky is composited into the same page');
});

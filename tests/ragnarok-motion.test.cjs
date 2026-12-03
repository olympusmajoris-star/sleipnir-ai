const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function scene(reduced=false){
  let screen;const context={Image:class{constructor(){this.naturalWidth=0;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>({}),style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:reduced}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
  const source=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  vm.runInNewContext(source.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.testMotion={advanceGas,armAngle,advancePageDebris,pageDebrisParticles,pageDebrisBounds,gasTileAxis,gasEnvelope,M};'),context);
  return {P:screen.P,...context.window.testMotion};
}
test('gas rotation integrates speed and direction without jumping or losing the previous phase',()=>{
  const s=scene();s.P['arms.speed']=0;s.P['gas.spinRate']=30;
  s.advanceGas(1);assert.ok(Math.abs(s.armAngle()-Math.PI/6)<1e-8);
  s.P['gas.direction']='reverse';s.advanceGas(.5);assert.ok(Math.abs(s.armAngle()-Math.PI/12)<1e-8);
  s.P['gas.spinOn']=false;const a=s.armAngle();s.advanceGas(2);assert.equal(s.armAngle(),a);assert.ok(s.M.gasTime>0);
});
test('debris continuously traverses the page in the requested direction with sizes and counts bounded',()=>{
  const s=scene();Object.assign(s.P,{'pageDebris.count':80,'pageDebris.front':.25,'pageDebris.wander':0,'pageDebris.speedVariation':0,'pageDebris.depth':0,'pageDebris.direction':180,'pageDebris.speed':20});
  const get=()=>[...s.pageDebrisParticles(402,874,false),...s.pageDebrisParticles(402,874,true)];const before=get();s.advancePageDebris(1);const after=get(),b=s.pageDebrisBounds(402,874);assert.equal(after.length,80);
  for(let i=0;i<after.length;i++){const p=after[i];assert.ok(p.x>=0&&p.x<402&&p.y>=b.y&&p.y<874);assert.ok(Math.abs(((before[i].x-p.x+402)%402)-20)<1e-6);assert.ok(p.size>=1.2&&p.size<=5.5);}
  s.P['pageDebris.move']=false;s.advancePageDebris(20);assert.deepEqual(get(),after);
});
test('debris exclusion follows the moved title, including bottom clearance and reduced motion',()=>{
  const s=scene(true);s.P['home.brandY']=.45;s.P['home.brandFont']=30;s.P['pageDebris.titleGap']=10;s.P['pageDebris.bottomGap']=45;
  const b=s.pageDebrisBounds(400,800);assert.equal(b.y,392.5);assert.equal(b.y+b.h,755);
  const get=()=>[...s.pageDebrisParticles(400,800,false),...s.pageDebrisParticles(400,800,true)];const before=get();s.advanceGas(10);s.advancePageDebris(10);assert.equal(s.armAngle(),0);assert.deepEqual(get(),before);for(const p of before)assert.ok(p.y>=b.y&&p.y<755);
  s.P['pageDebris.on']=false;assert.equal(get().length,0);
});

test('gas photo overlap is continuous exactly at opposing edges and keeps the mask independent',()=>{
 const s=scene(),n=840,first=s.gasTileAxis(0,n),last=s.gasTileAxis(1,n);
 assert.equal(first[1],last[0]);assert.equal(first[2],0);assert.equal(last[2],1);
 assert.equal(s.gasEnvelope(.5,.5,true),1);assert.equal(s.gasEnvelope(0,.5,true),0);assert.equal(s.gasEnvelope(.5,.5,false),0);
 // Near-edge sample weights approach the same color continuously.
 const color=u=>{const [a,b,w]=s.gasTileAxis(u,n);return a*w+b*(1-w)};
 assert.ok(Math.abs(color(.0001)-color(.9999))<1);
});
test('zero rotation speed actually stops even with legacy trim; cloud speed is independent',()=>{
 const s=scene();s.P['gas.spinRate']=0;s.P['arms.speed']=3;s.P['gas.turbulenceSpeed']=7;
 s.advanceGas(1);assert.equal(s.armAngle(),0);assert.equal(s.M.gasTime,7);
 s.P['gas.spinRate']=180;s.P['arms.speed']=0;s.P['gas.turbulenceSpeed']=0;
 s.advanceGas(1);assert.ok(Math.abs(s.armAngle()-Math.PI)<1e-8);assert.equal(s.M.gasTime,7);
});

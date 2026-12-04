const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function scene(reduced=false){
  let screen;const context={Image:class{constructor(){this.naturalWidth=0;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>({}),style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:reduced}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
  const source=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  vm.runInNewContext(source.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.skyTest={timeWindow,sunArc,moonArc,virtualSun,moonState,celestialState,lightAt,dustLights,M,moonSurfaces};'),context);
  return {P:screen.P,...context.window.skyTest};
}
test('day and night have continuous sunrise and sunset transitions and night wraps midnight',()=>{
 const s=scene(),a=s.timeWindow(6,6,18,1.5),b=s.timeWindow(18,6,18,1.5);
 assert.equal(a.weight,.5);assert.equal(b.weight,.5);
 assert.equal(s.timeWindow(12,6,18,1.5).weight,1);
 assert.equal(s.timeWindow(0,6,18,1.5).weight,0);
 assert.equal(s.timeWindow(23.999,18,6,1.5).weight,s.timeWindow(.001,18,6,1.5).weight);
 assert.ok(Math.abs(s.timeWindow(23.999,18,6,1.5).t-s.timeWindow(.001,18,6,1.5).t)<.001);
});
test('the selected moon skins, nighttime sources and independently adjustable light power work',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,day=s.celestialState(402,874,12,epoch+12),night=s.celestialState(402,874,0,epoch);
 assert.equal(s.P['moon1.surface'],'europa');assert.equal(s.P['moon2.surface'],'enceladus');
 assert.equal(s.moonSurfaces.length,22);assert.equal(day.day,1);assert.equal(day.moons[0].visibility,0);assert.equal(night.day,0);
 assert.ok(night.moons.every(m=>m.visibility>.95));assert.ok(night.lights.every(m=>m.id!=='sun'));
 assert.ok(night.moons[0].phase>.5&&night.moons[1].phase>.3);
 s.P['moon1.lightPower']=0;const dim=s.celestialState(402,874,0,epoch);
 assert.equal(dim.moons[0].power,0);assert.ok(dim.moons[1].power>0);
 assert.ok(s.lightAt(night.moons[1],night.moons[1].x,night.moons[1].y)>s.lightAt(night.moons[1],night.moons[1].x+900,night.moons[1].y));
 s.P['cycle.on']=false;const old=s.celestialState(402,874,0,epoch);
 assert.equal(old.enabled,false);assert.equal(old.moons.length,0);assert.equal(old.day,1);
});
test('crescent faces the star, phase tracks orbit and manual override works',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,C=s.celestialState(402,874,0,epoch),m=C.moons[0],sun=s.virtualSun(402,874,0);
 assert.ok(Math.abs(m.angle-Math.atan2(sun.y-m.y,sun.x-m.x))<1e-8);
 const later=s.celestialState(402,874,0,epoch+24*3).moons[0];assert.notEqual(later.phase,m.phase);
 s.P['moon1.phaseMode']='manual';s.P['moon1.phase']=.21;s.P['moon1.phaseAngle']=90;
 const manual=s.celestialState(402,874,0,epoch).moons[0];assert.equal(manual.phase,.21);assert.ok(Math.abs(manual.angle-Math.PI/2)<1e-8);
});
test('separate orbit and surface spin respond to direction and speed, including pause',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,W=402,H=874;
 s.P['moon1.spinSpeed']=60;s.P['moon1.spinDirection']='forward';s.P['moon1.orbitRadius']=.18;s.P['moon1.orbitPeriod']=4;
 const a=s.celestialState(W,H,0,epoch).moons[0],b=s.celestialState(W,H,0,epoch+1).moons[0];
 assert.ok(Math.abs((b.spin-a.spin)-Math.PI/3)<1e-8);assert.notEqual(a.x,b.x);
 s.P['moon1.spinDirection']='reverse';assert.ok(s.celestialState(W,H,0,epoch+1).moons[0].spin<a.spin);
 s.P['moon1.spinSpeed']=0;assert.equal(s.celestialState(W,H,0,epoch+9).moons[0].spin,a.spin);
});
test('gas illumination receives independent moving lunar positions, phase-scaled colors and emissive cracks',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,W=402,H=874;
 s.M.lighting=s.celestialState(W,H,0,epoch);const a=s.dustLights(W,H,W/2,H/2,W*2,H*2,0);
 assert.equal(a.day,0);assert.equal(a.positions.length,12);assert.equal(a.colors.length,9);assert.ok(a.colors.slice(3,6).some(v=>v>0));
 s.P['moon1.crackOn']=false;s.P['moon1.lightPower']=0;s.M.lighting=s.celestialState(W,H,0,epoch);
 const b=s.dustLights(W,H,W/2,H/2,W*2,H*2,0);assert.equal(b.colors.slice(3,6).reduce((x,y)=>x+y,0),0);assert.ok(b.colors.slice(6,9).some(v=>v>0));
});

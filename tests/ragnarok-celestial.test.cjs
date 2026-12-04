const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function scene(reduced=false){
  let screen;const context={Image:class{constructor(){this.naturalWidth=0;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>({}),style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:reduced}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
  const source=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  vm.runInNewContext(source.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.skyTest={timeWindow,sunArc,moonArc,virtualSun,moonState,celestialState,lightAt,dustLights,M,moonSurfaces,orbitPresets,applyOrbitPreset,advanceCelestialMotion,orbitOffset,previewDayStart,previewEverythingStart,previewOrbitsStart,previewPause,previewReturn,clockHours,clockPhaseHours,lunarIncidence,moonMap,renderMoon,moonSurfaceInspection,lunarGasLighting,fissureLevels,gasPlacement,closedSkyPath,intersectsSky,atmosphereLight,moonFaceState,previewCracks,moonLightSample,moonSurfaceFilter,moonSideExposure,applyAtmosphereHue,categoryShadowProjection,sc};'),context);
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
 assert.ok(night.moons.every(m=>m.phase>0&&m.phase<1));assert.notEqual(night.moons[0].phase,night.moons[1].phase);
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
 s.P['moon1.spinMode']='day';s.P['moon1.spinSpeed']=60;s.P['moon1.spinDirection']='forward';s.P['moon1.orbitRadius']=.18;s.P['moon1.orbitPeriod']=4;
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

test('real time axial spin advances in frozen sky mode, speed and reversal preserve angle',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000;s.P['clock.mode']='fixed';s.P['clock.hour']=0;s.P['moon1.spinRate']=60;s.P['moon2.spinRate']=12;
 const get=()=>s.celestialState(402,874,0,epoch).moons;
 let before=get();s.advanceCelestialMotion(1);let after=get();
 assert.ok(Math.abs((after[0].spin-before[0].spin)-Math.PI/3)<1e-8);
 assert.notEqual(after[1].spin,before[1].spin);
 s.P['moon1.spinRate']=0;s.advanceCelestialMotion(2);assert.equal(get()[0].spin,after[0].spin);
 s.P['moon1.spinRate']=30;s.P['moon1.spinDirection']='reverse';s.advanceCelestialMotion(1);assert.ok(Math.abs(get()[0].spin-Math.PI/6)<1e-8);
});
test('each preset yields editable binary geometry around a shared barycenter',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,W=402,H=874;assert.equal(Object.keys(s.orbitPresets).length,8);
 for(const key of Object.keys(s.orbitPresets).filter(k=>k!=='independent')){
  s.P['binary.preset']=key;assert.equal(s.applyOrbitPreset(key,(k,v)=>s.P[k]=v),true);s.M.binaryAngle=0;
  const a=s.celestialState(W,H,0,epoch),d=s.P['binary.balance'];assert.ok(a.pair);
  assert.ok(Math.abs((1-d)*a.moons[0].x+d*a.moons[1].x-a.pair.x)<1e-8);
  assert.ok(Math.abs((1-d)*a.moons[0].y+d*a.moons[1].y-a.pair.y)<1e-8);
  s.advanceCelestialMotion(s.P['binary.period']/4);const b=s.celestialState(W,H,0,epoch);assert.notEqual(a.moons[0].x,b.moons[0].x);
 }
 s.P['binary.preset']='balanced';s.applyOrbitPreset('balanced',(k,v)=>s.P[k]=v);s.M.binaryAngle=0;
 const a=s.celestialState(W,H,0,epoch),sep=Math.hypot(a.moons[0].x-a.moons[1].x,a.moons[0].y-a.moons[1].y);assert.ok(Math.abs(sep-W*.31)<1e-8);
 s.P['binary.distance']=.55;const b=s.celestialState(W,H,0,epoch);assert.ok(Math.abs(Math.hypot(b.moons[0].x-b.moons[1].x,b.moons[0].y-b.moons[1].y)-W*.55)<1e-8);
});
test('one-click day preview changes only transient playback; advances, pauses and returns',()=>{
 const s=scene();s.P['clock.mode']='fixed';s.P['clock.hour']=10;s.P['clock.speed']=3600;const before=JSON.stringify(s.P);
 s.previewDayStart();const start=s.clockHours();assert.ok(start<6);
 s.sc.update(.08,1000);s.sc.update(.08,1500);const moved=s.clockHours();assert.ok(moved>start+.5);
 s.previewPause();s.sc.update(.08,2000);assert.equal(s.clockHours(),moved);
 s.previewOrbitsStart();assert.ok(s.clockHours()<1||s.clockHours()>23);
 s.previewReturn();assert.equal(s.clockHours(),10);assert.equal(JSON.stringify(s.P),before);
});

test('the orbit test displays a mutual binary before selecting a preset, and never saves it',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,W=402,H=874;const before=JSON.stringify(s.P);
 assert.equal(s.P['binary.preset'],'auto');s.previewOrbitsStart();assert.ok(s.M.previewControl.example);
 const a=s.celestialState(W,H,0,epoch);assert.ok(a.pair);s.advanceCelestialMotion(2);const b=s.celestialState(W,H,0,epoch);assert.notEqual(a.moons[0].x,b.moons[0].x);
 s.previewReturn();assert.equal(JSON.stringify(s.P),before);assert.equal(s.celestialState(W,H,0,epoch).pair,null);
});
test('slow rendered frames do not slow the accelerated calendar or real-time axial motion',()=>{
 const s=scene();s.P['clock.speed']=3600;s.previewDayStart();s.sc.update(.08,1000);const start=s.clockHours();
 s.sc.update(.08,3500);assert.ok(Math.abs(s.clockHours()-start-2.5)<1e-7);
});

test('quarter-phase terminator is curved and terrain-aware rather than a straight plane',()=>{
 const s=scene(),b=.19,r=.10;
 const center=s.lunarIncidence(0,0,1,1,0,0,b,r,.5),edge=s.lunarIncidence(0,.8,.6,1,0,0,b,r,.5);
 assert.ok(center>edge+.08);assert.ok(edge>0);
 assert.notEqual(s.lunarIncidence(0,.4,Math.sqrt(.84),1,0,0,b,r,.1),s.lunarIncidence(0,.4,Math.sqrt(.84),1,0,0,b,r,.9));
});
test('surface controls retain original texture selections and separate inspection from saved lighting',()=>{
 const s=scene();const before=JSON.stringify(s.P);
 s.sc.ui={section:'Moon 1 · Surface & axis'};
 assert.equal(s.moonSurfaceInspection(),false);s.M.inspectMoonSurfaces=true;assert.equal(s.moonSurfaceInspection(),true);s.previewDayStart();assert.equal(s.moonSurfaceInspection(),false);
 s.previewReturn();assert.equal(JSON.stringify(s.P),before);
});
test('a blocked canvas readback is detected and cannot become a black moon texture',()=>{
 let screen,draws=0;
 const q={drawImage(){draws++},getImageData(){return {data:new Uint8ClampedArray(256*256*4)}},clearRect(){},save(){},translate(){},beginPath(){},arc(){},clip(){},rotate(){},restore(){},fillRect(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const ctx={Image:class{constructor(){this.naturalWidth=256;this.naturalHeight=256;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:t=>t==='webgl'?null:q,style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:false}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
 const src=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
 vm.runInNewContext(src.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.test={moonMap,renderMoon,celestialState};'),ctx);
 const t=ctx.window.test;
 assert.equal(t.moonMap('europa').unreadable,true);let n=draws;
 const m=t.celestialState(402,874,0,Date.UTC(2026,11,4)/3600000).moons[0];assert.ok(t.renderMoon(m,true));assert.ok(draws>n+10,'fallback projects the actual source photo instead of blank pixels');
});

test('black GPU output cannot cover the underlying actual moon photograph during night playback',()=>{
 let screen,draws=[];
 const q={drawImage(){},clearRect(){},save(){},translate(){},beginPath(){},arc(){},clip(){},rotate(){},restore(){},fillRect(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const ctx={Image:class{constructor(){this.naturalWidth=256;this.naturalHeight=256;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>q,style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:false}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
 const src=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
 vm.runInNewContext(src.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.test={drawMoon,celestialState,moonDirectRenders};renderMoon=()=>({black:true});'),ctx);
 const canvas={save(){},restore(){},createRadialGradient(){return {addColorStop(){}}},fillRect(){},beginPath(){},arc(){},fill(){},drawImage(im){draws.push([this.globalCompositeOperation,im]);}};
 const t=ctx.window.test,m=t.celestialState(402,874,0,Date.UTC(2026,11,4)/3600000).moons[0];m.crackPower=0;screen.P['moon1.litCrackDetail']=0;t.drawMoon(canvas,m);
 assert.equal(draws.length,2);assert.equal(draws[0][0],'source-over');assert.equal(draws[0][1],t.moonDirectRenders[0]);assert.equal(draws[1][0],'screen');assert.equal(draws[1][1].black,true);
});


test('saved custom binary geometry without an explicit preset is restored after reload and in fast-day playback',()=>{
 const s=scene(),epoch=Date.UTC(2026,11,4)/3600000,W=402,H=874;
 Object.assign(s.P,{'binary.axis':-6,'binary.period':96.5,'binary.balance':.7,'binary.centerX':-.14,'binary.distance':.565,'binary.inclination':37.5,'binary.periodHours':4.3,'binary.eccentricity':.29});
 const before=JSON.stringify(s.P);const a=s.celestialState(W,H,21,epoch+21);assert.ok(a.pair);assert.equal(a.pair.balance,.7);
 s.advanceCelestialMotion(96.5/4);const b=s.celestialState(W,H,21,epoch+21);assert.ok(Math.abs(b.pair.phase-a.pair.phase-Math.PI/2)<1e-8);assert.notEqual(b.moons[0].x,a.moons[0].x);
 s.previewDayStart();assert.ok(s.celestialState(W,H,21,epoch+21).pair);assert.equal(s.M.previewControl.example,false);
 s.previewReturn();assert.equal(JSON.stringify(s.P),before);
 s.P['binary.preset']='independent';assert.equal(s.celestialState(W,H,21,epoch+21).pair,null);
 s.previewOrbitsStart();assert.ok(s.M.previewControl.example);
 s.previewDayStart();assert.equal(s.celestialState(W,H,21,epoch+21).pair,null);
});


test('moonlit gas preserves a real moving light field with independently colored moons',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000;
 s.P['moon1.lightColor']='#ff0000';s.P['moon2.lightColor']='#00ffff';s.P['moon1.crackOn']=false;s.P['moon2.crackOn']=false;
 s.M.lighting=s.celestialState(W,H,0,e);const a=s.dustLights(W,H,W/2,H/2,W*2,H*2,0),b=s.lunarGasLighting(a);
 assert.ok(b.base.some(v=>v>0));assert.ok(b.colors[3]>0);assert.equal(b.colors[4],0);assert.ok(b.colors[7]>0);
 s.P['cycle.nightDustVisibility']=0;const c=s.lunarGasLighting(s.dustLights(W,H,W/2,H/2,W*2,H*2,0));assert.ok(c.base.every(v=>v===0));assert.ok(c.colors.every(v=>v===0));
});
test('fissure coverage interpolates actual atlas masks with a continuous adjustable threshold',()=>{
 const s=scene();assert.deepEqual(Array.from(s.fissureLevels(0),x=>Array.from(x)),[[0,1]]);assert.deepEqual(Array.from(s.fissureLevels(.95),x=>Array.from(x)),[[2,1]]);
 const middle=s.fissureLevels(.23);assert.equal(middle.length,2);assert.ok(Math.abs(middle[0][1]+middle[1][1]-1)<1e-10);
});
test('real overlay crack brightness controls affect the actual projected atlas independent of base moon',()=>{
 let screen,projected=[],draws=[];
 const q={drawImage(im,...args){projected.push([im.src,...args]);},clearRect(){},save(){},translate(){},beginPath(){},arc(){},clip(){},rotate(){},restore(){},fillRect(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const ctx={Image:class{constructor(){this.naturalWidth=768;this.naturalHeight=1408;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>q,style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:false}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
 const src=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
 vm.runInNewContext(src.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.test={drawMoonFissures,celestialState};'),ctx);
 const target={save(){},restore(){},beginPath(){},arc(){},clip(){},drawImage(){draws.push([this.globalCompositeOperation,this.globalAlpha]);}};
 const t=ctx.window.test,m=t.celestialState(402,874,0,Date.UTC(2026,11,4)/3600000).moons[0];m.crackPower=0;screen.P['moon1.litCrackDetail']=0;t.drawMoonFissures(target,m,1);assert.equal(draws.length,0);
 m.crackPower=.4;t.drawMoonFissures(target,m,1);const low=draws.at(-1)[1];m.crackPower=5;t.drawMoonFissures(target,m,1);assert.ok(draws.at(-1)[1]>low);assert.equal(draws.at(-1)[0],'source-over');assert.ok(projected.some(x=>x[0]?.includes('fissure-atlas')));
});


test('full-scene preview independently accelerates saved mutual orbit, axial motion, gas and debris without writing settings',()=>{
 const s=scene(),e=Date.UTC(2026,11,4)/3600000;
 s.P['binary.preset']='custom';s.P['binary.period']=96.5;s.P['preview.sceneRate']=10;s.P['clock.speed']=3600;
 const before=JSON.stringify(s.P);s.previewEverythingStart();
 assert.equal(s.M.previewControl.sceneRate,10);s.sc.update(.08,1000);
 const phase=s.M.binaryAngle,gas=s.M.gasAngle,debris=s.M.pageDebrisTime,h=s.clockHours();
 s.sc.update(.08,1500);
 assert.ok(Math.abs(s.M.binaryAngle-phase-5*Math.PI*2/96.5)<1e-7);
 assert.ok(s.M.gasAngle!==gas);assert.ok(Math.abs(s.M.pageDebrisTime-debris-5)<1e-8);
 assert.ok(Math.abs(s.clockHours()-h-.5)<1e-7);
 s.previewReturn();assert.equal(JSON.stringify(s.P),before);assert.equal(s.M.previewControl,null);
});


test('sun and saved moon pair travel continuously for 24 hours through the screen boundaries, never fade on screen',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000;
 Object.assign(s.P,{'binary.axis':-6,'binary.period':96.5,'binary.balance':.7,'binary.centerX':-.14,'binary.distance':.565,'binary.inclination':37.5,'binary.periodHours':4.3,'binary.eccentricity':.29,'moon1.x':.34548,'moon1.y':.08265,'moon2.x':.69296,'moon2.y':.24345,'moon2.size':.35});
 let last=null;const tracks={sun:[],moon1:[],moon2:[]};
 for(let step=0;step<=1440;step++){const h=step/60,C=s.celestialState(W,H,h,e+h);
   for(const body of [C.sun,...C.moons]){const arr=tracks[body.id];arr.push(body);assert.ok(body.visibility===0||body.visibility===1);
     const r=body.id==='sun'?W*s.P['home.starSize']/2:body.size/2;
     if(s.intersectsSky(W,H,body,r))assert.equal(body.visibility,1,'a body overlapping the screen must remain opaque');
     if(last){const prev=arr.at(-2);assert.ok(Math.hypot(body.x-prev.x,body.y-prev.y)<80,'continuous position at every minute, including rise/set and midnight');}
   }last=C;
 }
 for(const [id,track] of Object.entries(tracks)){
  const visible=track.filter(p=>p.visibility===1);assert.ok(visible.length>100,id+' is present across a substantial visible arc');
  assert.ok(track.some(p=>p.visibility===0),id+' returns naturally outside the viewport');
  assert.ok(Math.hypot(track[0].x-track.at(-1).x,track[0].y-track.at(-1).y)<1e-6,id+' repeats a full 24-hour route');
 }
 assert.ok(s.celestialState(W,H,0,e).lights.every(m=>m.id!=='sun'));
 assert.ok(s.celestialState(W,H,0,e).lights.some(m=>m.id==='moon1'));
 const dawn=s.celestialState(W,H,6.15,e+6.15),pre=s.celestialState(W,H,5.9,e+5.9),after=s.celestialState(W,H,6.4,e+6.4);
 assert.ok(dawn.sun.x<0&&dawn.sun.visibility===1,'star enters from left at sunrise');
 assert.ok(pre.pair.x<after.pair.x&&after.pair.x>W,'moon pair exits right around sunrise');
 assert.ok(after.moons.every(m=>m.visibility===0),'both moons leave by their saved moonset');

});
test('day and night use exactly the same gas placement and turbulence pivot when brightest source changes',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000;
 const day=s.celestialState(W,H,12,e+12);s.M.lighting=day;const a=s.gasPlacement(W,H,day.strongest);
 const night=s.celestialState(W,H,0,e);s.M.lighting=night;const b=s.gasPlacement(W,H,night.strongest);
 assert.equal(day.strongest.id,'sun');assert.notEqual(night.strongest.id,'sun');assert.equal(JSON.stringify(a),JSON.stringify(b));
 const light1=s.lunarGasLighting(s.dustLights(W,H,a.anchorX,a.center,a.w,a.h,a.roll));
 s.M.lighting=day;const light2=s.lunarGasLighting(s.dustLights(W,H,a.anchorX,a.center,a.w,a.h,a.roll));
 assert.notEqual(JSON.stringify(light1),JSON.stringify(light2),'only the light field is different');
});


test('dark moon face stays dark regardless of physical star phase, without changing emitted moonlight',()=>{
 const s=scene(),e=Date.UTC(2026,11,4)/3600000,C=s.celestialState(402,874,0,e);
 const m=C.moons[0];assert.equal(s.P['moon1.darkFace'],false);assert.equal(s.moonFaceState(m,false).phase,m.phase);s.P['moon1.darkFace']=true;const face=s.moonFaceState(m,false);assert.ok(m.phase>.18);assert.ok(face.phase<=.18);assert.equal(face.power,m.power);assert.equal(face.crackPower,m.crackPower);
 assert.equal(s.moonFaceState(m,true).phase,m.phase);
 s.P['moon1.darkFace']=false;assert.equal(s.moonFaceState(m,false).phase,m.phase);
});
test('max crack preview only changes chosen moon temporarily and restores original saved control values',()=>{
 const s=scene(),e=Date.UTC(2026,11,4)/3600000,before=JSON.stringify(s.P);
 const normal=s.celestialState(402,874,0,e);s.previewCracks(2);const C=s.celestialState(402,874,0,e);assert.equal(C.moons[1].crackPower,10);assert.equal(C.moons[1].emission,normal.moons[1].emission,'max preview must not relight the entire page');assert.ok(C.moons[0].crackPower<1);
 s.previewReturn();assert.equal(JSON.stringify(s.P),before);
 assert.ok(s.celestialState(402,874,0,e).moons[1].crackPower<1);
});
test('same atmospheric material receives full unmodified daylight and a distinct adjustable night hue',()=>{
 const s=scene(),e=Date.UTC(2026,11,4)/3600000;
 const day=s.atmosphereLight(s.celestialState(402,874,12,e+12)),night=s.atmosphereLight(s.celestialState(402,874,0,e));
 assert.deepEqual(Array.from(day.base),[1,1,1]);assert.deepEqual(Array.from(night.base),[1,1,1]);assert.equal(night.nightHueAmount,s.P['cycle.nightGasHue']);assert.equal(day.nightHueAmount,0);assert.ok(night.moon.every(m=>m.power>0));
 for(const m of night.moon){assert.ok(m.color[2]>m.color[0]+.2,'visible night hue shift');}
 s.P['cycle.moonTint']=0;s.P['cycle.nightGasHue']=0;const neutral=s.atmosphereLight(s.celestialState(402,874,0,e));assert.ok(neutral.moon.every(m=>m.color.every(v=>v===1)));
});


test('two full 24-hour cycles: relative star position determines lunar phase and star-only cast shadows even offscreen',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000;
 Object.assign(s.P,{'binary.axis':-6,'binary.period':96.5,'binary.balance':.7,'binary.centerX':-.14,'binary.distance':.565,'binary.inclination':37.5,'binary.periodHours':4.3,'binary.eccentricity':.29,'moon1.x':.34548,'moon1.y':.08265,'moon2.x':.69296,'moon2.y':.24345,'moon2.size':.35,'moon2.lightPower':.34,'moon2.crackPower':3.24,'moon1.detail':0,'moon1.surfaceBrightness':3,'moon2.surfaceBrightness':1.5});
 const saved=JSON.stringify(s.P),phases=[[],[]],angles=[[],[]];let old=null;const midnight=[];
 for(let step=0;step<=2880;step++){const absolute=e+step/60,h=step/60%24;
   s.advanceCelestialMotion(1/60);const C=s.celestialState(W,H,h,absolute),L=C.shadowSun;
   assert.equal(L.id,'sun');assert.equal(L.x,C.sun.x);assert.equal(L.y,C.sun.y);
   assert.ok(Number.isFinite(L.power)&&L.power>=0);if(C.day===0){assert.ok(L.power>0);assert.ok(L.power<.34);assert.ok(L.shadowSoftnessScale>1);}
   if(h===0)midnight.push(L.power);
   for(let i=0;i<2;i++){const m=C.moons[i];assert.ok(m.phase>=0&&m.phase<=1);assert.ok(Math.abs(m.angle-Math.atan2(C.sun.y-m.y,C.sun.x-m.x))<1e-9);
     if(m.visibility&&C.day<.5){phases[i].push(m.phase);angles[i].push(m.angle);}
     if(old){const p=old.moons[i];assert.ok(Math.abs(m.phase-p.phase)<.16,'no sudden phase flips');}
   }
   const light=s.atmosphereLight(C);assert.ok(light.base.every(v=>v>=0&&v<=1));
   if(C.day===0){assert.deepEqual(Array.from(light.base),[1,1,1]);assert.equal(light.nightHue,s.P['cycle.nightGasColor']);}
   old=C;
 }
 for(let i=0;i<2;i++){assert.ok(Math.max(...phases[i])-Math.min(...phases[i])>.2);assert.ok(Math.max(...angles[i])-Math.min(...angles[i])>1);}
 assert.equal(JSON.stringify(s.P),saved);assert.ok(midnight.length>=2);
});
test('spherical shade and emissive masks move with the actual light; shadow can be truly black',()=>{
 const s=scene(),m={k:'moon1.',i:1,phase:.5,angle:0,spin:0,reflection:1,dark:false};
 s.P['moon1.earthshine']=0;
 const a=s.moonLightSample(m,.7,0,Math.sqrt(.51)),b=s.moonLightSample(m,-.7,0,Math.sqrt(.51));
 assert.ok(a.illum>.5&&a.lit>.95);assert.equal(b.illum,0);assert.equal(b.lit,0);
 m.angle=Math.PI;const rotated=s.moonLightSample(m,.7,0,Math.sqrt(.51));assert.equal(rotated.illum,0);assert.equal(rotated.lit,0);
 s.P['moon1.surfaceBrightness']=3;s.P['moon1.detail']=0;const f=s.moonSurfaceFilter('moon1.',false);assert.notEqual(f,'contrast(0) brightness(3)');assert.ok(!f.includes('contrast(0)'));
});
test('offscreen shadows fade as the star travels away, never follow a moon',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000;
 const noon=s.celestialState(W,H,12,e+12),evening=s.celestialState(W,H,19,e+19),midnight=s.celestialState(W,H,0,e);
 assert.equal(noon.shadowSun.power,1);assert.ok(evening.shadowSun.power>midnight.shadowSun.power);
 assert.ok(midnight.shadowSun.power>0&&midnight.shadowSun.power<.2);assert.ok(midnight.shadowSun.shadowLengthScale>1&&midnight.shadowSun.shadowSoftnessScale>1);
 assert.notEqual(midnight.shadowSun.x,midnight.moons[0].x);s.P['cycle.offscreenShadows']=0;assert.equal(s.celestialState(W,H,0,e).shadowSun.power,0);
});

test('lit-side fracture pigment is visible even without emissive glow and is drawn from the actual photo atlas',()=>{
 let screen,ops=[],draws=[];
 const q={drawImage(im,...args){ops.push([this.globalCompositeOperation,im.src||'mask',...args]);},clearRect(){},save(){},translate(){},beginPath(){},arc(){},clip(){},rotate(){},restore(){},fillRect(){},moveTo(){},lineTo(){},closePath(){},fill(){}};
 const ctx={Image:class{constructor(){this.naturalWidth=768;this.naturalHeight=1408;}},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,performance:{now:()=>0},fetch:async()=>({ok:false}),document:{createElement:()=>({width:0,height:0,getContext:()=>q,style:{},setAttribute(){}})},window:{matchMedia:()=>({matches:false}),StudioKit:{clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),screen(def){const P={};def.spec((g,s,t,k,l,type,value)=>P[k]=value);screen={...def,P};return screen;}}}};
 const src=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
 vm.runInNewContext(src.replace('window.RagnarokHomeDraft=sc;','window.RagnarokHomeDraft=sc;window.test={drawMoonFissures,celestialState};'),ctx);
 const target={save(){},restore(){},beginPath(){},arc(){},clip(){},drawImage(){draws.push([this.globalCompositeOperation,this.globalAlpha]);}};
 const t=ctx.window.test,m=t.celestialState(402,874,0,Date.UTC(2026,11,4)/3600000).moons[0];m.crackPower=0;
 t.drawMoonFissures(target,m,1);assert.equal(draws.length,1);assert.equal(draws[0][0],'source-over');assert.equal(draws[0][1],screen.P['moon1.litCrackDetail']);
 assert.ok(ops.some(x=>x[1].includes('fissure-atlas')));assert.ok(ops.some(x=>x[0]==='destination-out'),'pigment is excluded from the dark side');
});

test('each moon has independent bright and dark surface exposure, neutral by default',()=>{
 const s=scene(),m1={k:'moon1.'},m2={k:'moon2.'};
 assert.equal(s.moonSideExposure(m1).bright,1);assert.equal(s.moonSideExposure(m1).dark,1);
 s.P['moon1.litSurfaceGain']=5;s.P['moon1.shadowSurfaceGain']=0;
 assert.equal(s.moonSideExposure(m1).bright,5);assert.equal(s.moonSideExposure(m1).dark,0);
 assert.equal(s.moonSideExposure(m2).bright,1);assert.equal(s.moonSideExposure(m2).dark,1);
});
test('night hue is a luminance-preserving color blend, not a veil or opacity multiplier',()=>{
 const s=scene(),e=Date.UTC(2026,11,4)/3600000,night=s.atmosphereLight(s.celestialState(402,874,0,e));
 const ops=[],gradient={addColorStop(){}},q={save(){},restore(){},fillRect(){ops.push([this.globalCompositeOperation,this.globalAlpha,this.fillStyle]);},createRadialGradient(){return gradient;},beginPath(){},arc(){},fill(){ops.push([this.globalCompositeOperation,this.globalAlpha]);}};
 s.applyAtmosphereHue(q,402,874,night);assert.ok(ops.length);assert.ok(ops.every(x=>x[0]==='color'));assert.equal(ops[0][2],s.P['cycle.nightGasColor']);
 for(let h=0;h<24;h+=.25){const l=s.atmosphereLight(s.celestialState(402,874,h,e+h));assert.deepEqual(Array.from(l.base),[1,1,1]);}
});
test('icon projection follows solar position across the entire day and remains faint offscreen',()=>{
 const s=scene(),W=402,H=874,e=Date.UTC(2026,11,4)/3600000,a={id:'grocery'};
 for(const material of ['originalTiles','modern','norse','glassTiles','debrisTiles','remnants']){
  s.P['home.objectMaterial']=material;
  for(const h of [0,6,9,12,15,18,21,23.9]){
   const L=s.celestialState(W,H,h,e+h).shadowSun,p=s.categoryShadowProjection(a,L,W,H);
   assert.ok(p.opacity>0);const expected=Math.atan2(p.P.y-L.y,p.P.x-L.x)+(s.P['gaze.shadowAngle']+s.P['object.grocery.castAngle'])*Math.PI/180;
   assert.ok(Math.abs(p.angle-expected)<1e-10);
   if(h===0)assert.ok(p.opacity<s.categoryShadowProjection(a,s.celestialState(W,H,12,e+12).shadowSun,W,H).opacity);
  }
 }
 s.P['object.grocery.castOn']=false;assert.equal(s.categoryShadowProjection(a,s.celestialState(W,H,12,e+12).shadowSun,W,H),null);
});

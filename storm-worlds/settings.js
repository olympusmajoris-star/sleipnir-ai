(function(S){
'use strict';
const settings=[
 ['rpm','Spin speed',.65,-10,10,.05,'rpm','planet.spinRate'],
 ['tilt','Axial tilt',23.44,-90,90,.01,'°','planet.axialTilt'],
 ['pitch','Axis toward / away',0,-90,90,.5,'°','planet.axisPitch'],
 ['longitude','Starting longitude',-15,-180,180,1,'°','planet.longitude'],
 ['density','Storm density',50,0,100,1,'%'],
 ['churn','Turbulence',100,0,250,1,'%'],
 ['intensity','Lightning intensity',100,0,200,1,'%'],
 ['sun','Sunlight',100,0,180,1,'%'],
 ['clouds','Cloud thickness',100,25,175,1,'%'],
 ['x','Rotate X · pitch',-58,-180,180,1,'°','material.rotationX'],
 ['y','Rotate Y · yaw',0,-180,180,1,'°','material.rotationY'],
 ['z','Rotate Z · roll',0,-180,180,1,'°','material.rotationZ']
];
const pref='raven.stormWorlds.v1.';
const read=k=>{try{return JSON.parse(localStorage.getItem(pref+k))}catch{return null}};
const write=(k,v)=>{try{localStorage.setItem(pref+k,JSON.stringify(v));return true}catch{return false}};
const base=Object.fromEntries(settings.map(([key,,d])=>[key,d]));base.pose=false;
const source=async()=>{
 try{
  const r=await fetch('/api/raven-editor/raven_directory',{cache:'no-store',signal:AbortSignal.timeout(4500)});
  if(!r.ok)return;
  const {values}=await r.json();
  for(const [k,,,min,max,,,prop] of settings)if(prop&&Number.isFinite(values[prop]))base[k]=S.clamp(values[prop],min,max);
  base.pose=values['planet.useMaterialPose']===true;
 }catch{}
};
function load(i){
 const saved=read('world.'+i)||{},obj={...base};
 for(const [k,,,min,max] of settings)if(Number.isFinite(saved[k]))obj[k]=S.clamp(saved[k],min,max);
 if(typeof saved.pose==='boolean')obj.pose=saved.pose;
 return obj;
}
function apply(p,c,realign=false){
 // Same eastward rate and geographic rotation convention as Raven Earth.
 p.spin=c.rpm;p.axis=-(c.tilt+(c.pose?c.z:0))*S.D;p.pitch=-(c.pitch+(c.pose?c.x:0))*S.D;
 if(realign)p.turn=-(c.longitude+(c.pose?c.y:0))*S.D;
 p.strength=c.intensity/100;p.churn=c.churn/100;p.depth=c.clouds/100;p.sunlight=c.sun/100;
 p.density=c.density;
 if(!p.density){p.events=p.events.filter(e=>e.manual);p.luminance=0;}
}
Object.assign(S,{settings,load,read,write,base,apply,source});
})(window.RavenStorms);

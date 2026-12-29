'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../studio-particles.js');
const base={...P.defaults,appearance:'circle',parallax:0,fadeIn:0,fadeOut:0,opacityVariance:0};
const pose=rows=>rows.map(({id,x,y,size,rotation,opacity})=>({id,x,y,size,rotation,opacity}));
const byId=rows=>rows.slice().sort((a,b)=>a.id-b.id);

test('all implemented settings have a control descriptor and defaults stay unchanged',()=>{
  assert.deepEqual(new Set(P.schema.map(s=>s.key)),new Set(Object.keys(P.defaults)));
  assert.equal(P.schema.length,new Set(P.schema.map(s=>s.key)).size);
  for(const s of P.schema){assert.ok(s.group&&s.label&&s.type);assert.ok(Object.hasOwn(s,'default'));}
  const saved=JSON.stringify(P.defaults);P.normalize({count:1000,assets:['x.png']});
  assert.equal(JSON.stringify(P.defaults),saved);assert.ok(Object.isFrozen(P.defaults));
});
test('normalization bounds workload and repairs numeric ranges without mutating input',()=>{
  const raw={count:9999,sizeMin:90,sizeMax:2,speedMin:90,speedMax:-4,seed:-1,spinMin:40,spinMax:-20,depthMin:1,depthMax:0};
  const saved=JSON.stringify(raw),n=P.normalize(raw);
  assert.equal(n.count,200);assert.equal(P.normalize({count:-5}).count,0);
  assert.deepEqual([n.sizeMin,n.sizeMax],[2,90]);assert.deepEqual([n.speedMin,n.speedMax],[0,90]);
  assert.deepEqual([n.spinMin,n.spinMax],[-20,40]);assert.deepEqual([n.depthMin,n.depthMax],[0,1]);
  assert.equal(n.seed,0);assert.equal(P.normalize({speedMax:Infinity}).speedMax,P.defaults.speedMax);
  assert.equal(JSON.stringify(raw),saved);
});
test('source descriptors reject executable and local filesystem schemes; no resolver runs in the model',()=>{
  const s=P.normalize({assets:[{url:'javascript:alert(1)'},{url:'file:///secret'},{url:'https://example.test/rock.png',kind:'image',authorization:'private'},'art/rock.webp','//example.test/rock.png']});
  assert.equal(s.assets.length,2);assert.deepEqual(Object.keys(s.assets[0]).sort(),['kind','name','url']);
  assert.equal(P.positions(s,3,390,200).length,s.count);
});
test('seeded positions and orientation are identical across independent calls',()=>{
  const a=P.positions(base,9.2,390,230),b=P.positions({...base},9.2,390,230);
  assert.deepEqual(a,b);assert.notDeepEqual(a,P.positions({...base,seed:base.seed+1},9.2,390,230));
  const first=byId(P.positions({...base,speedMin:0,speedMax:0,spinMin:0,spinMax:0},0,390,230));
  const later=byId(P.positions({...base,speedMin:0,speedMax:0,spinMin:0,spinMax:0},900,390,230));
  assert.deepEqual(first,later);
});
test('wrap keeps the requested count immediately present across large time jumps',()=>{
  const s={...base,count:200,boundary:'wrap',loop:true};
  for(const time of [0,.01,1,20,1000,1e6]){
    const points=P.positions(s,time,390,210);assert.equal(points.length,200);
    for(const p of points){assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));assert.ok(p.x>=-p.size/2&&p.x<=390+p.size/2);assert.ok(p.y>=-p.size/2&&p.y<=210+p.size/2);}
  }
});
test('wrap has no offscreen waiting interval at a crossing and bounce turns back',()=>{
  const s={...base,count:1,sizeMin:10,sizeMax:10,scatter:0,angle:0,directionSpread:0,speedMin:10,speedMax:10};
  const start=P.positions(s,0,100,100)[0];assert.equal(start.x,50);
  assert.ok(P.positions(s,5.49,100,100)[0].x>104);
  assert.ok(P.positions(s,5.51,100,100)[0].x<0);
  const a=P.positions({...s,boundary:'bounce'},5.49,100,100)[0].x;
  const b=P.positions({...s,boundary:'bounce'},5.51,100,100)[0].x;
  const c=P.positions({...s,boundary:'bounce'},6,100,100)[0].x;
  assert.ok(Math.abs(a-b)<.001);assert.ok(c<b);
});
test('nonlooping particles leave and remain absent on forward constant-speed travel',()=>{
  const s={...base,count:9,loop:false,boundary:'exit',angle:0,directionSpread:0,speedMin:20,speedMax:20};
  assert.equal(P.positions(s,0,100,100).length,9);
  assert.equal(P.positions(s,100,100,100).length,0);
});
test('explicit entry and exit produce a route through those edges',()=>{
  const s={...base,count:1,entryEdge:'top',exitEdge:'bottom',sizeMin:10,sizeMax:10,speedMin:10,speedMax:10,directionSpread:0};
  const p=P.positions(s,0,100,100)[0],q=P.positions(s,.1,100,100)[0];
  assert.equal(p.x,q.x);assert.ok(q.y>p.y);
  assert.equal(P.normalize({entryEdge:'left',exitEdge:'left'}).exitEdge,'right');
});
test('size variation, spacing, scatter, depth and asset variants produce stable changes',()=>{
  const fixed=P.positions({...base,sizeMin:4,sizeMax:24,sizeVariance:0},3,390,230);
  assert.ok(fixed.every(p=>p.size===14));
  const original=P.positions(base,0,390,230);
  for(const setting of [{spacing:.4},{scatter:0},{parallax:1}])assert.notDeepEqual(original,P.positions({...base,...setting},0,390,230));
  const s={...base,count:100,assets:['a.png','b.png','c.png']};
  const a=P.positions(s,0,390,230),b=P.positions(s,2,390,230);
  assert.deepEqual(a.map(p=>p.assetIndex),b.map(p=>p.assetIndex));assert.equal(new Set(a.map(p=>p.assetIndex)).size,3);
});
test('acceleration, downward curve, drift, wobble and spin affect only their intended dimensions',()=>{
  const s={...base,count:3,spinMin:0,spinMax:0};const a=P.positions(s,2,390,230);
  for(const patch of [{acceleration:10},{gravity:70},{drift:50}])assert.notDeepEqual(a.map(p=>[p.x,p.y]),P.positions({...s,...patch},2,390,230).map(p=>[p.x,p.y]));
  for(const patch of [{wobble:30},{spinMin:30,spinMax:30}]){
    const b=P.positions({...s,...patch},2,390,230);assert.deepEqual(a.map(p=>[p.x,p.y]),b.map(p=>[p.x,p.y]));assert.notDeepEqual(a.map(p=>p.rotation),b.map(p=>p.rotation));
  }
});
test('fade and opacity do not change geometry',()=>{
  const a=P.positions(base,2,390,230),b=P.positions({...base,opacity:.4,fadeIn:.49,fadeOut:.49},2,390,230);
  assert.deepEqual(a.map(p=>[p.x,p.y]),b.map(p=>[p.x,p.y]));assert.ok(b.every(p=>p.opacity<=.4));assert.ok(b.some(p=>p.opacity<.39));
});
test('per-layer runtime pauses at the displayed frame and resumes without a position jump',()=>{
  const runtime=P.createState();const a=P.positions(base,10,390,230,runtime);
  const b=P.positions({...base,paused:true},11,390,230,runtime);
  const c=P.positions({...base,paused:true},40,390,230,runtime);
  const d=P.positions(base,45,390,230,runtime),e=P.positions(base,46,390,230,runtime);
  assert.deepEqual(pose(a),pose(b));assert.deepEqual(pose(b),pose(c));assert.deepEqual(pose(c),pose(d));assert.notDeepEqual(pose(d),pose(e));
});
test('pushes use stable hit weights, decay, stay bounded and respect disabled interaction',()=>{
  const runtime=P.createState(),s={...base,count:1,speedMin:0,speedMax:0};const p=P.positions(s,0,300,200,runtime)[0];
  assert.equal(P.impulse(runtime,{x:p.x,y:p.y,dx:100,dy:0,time:0}),true);
  assert.ok(P.positions(s,.2,300,200,runtime)[0].x>p.x);
  assert.ok(Math.abs(P.positions(s,8,300,200,runtime)[0].x-p.x)<.01);
  for(let i=0;i<25;i++)P.impulse(runtime,{x:150,y:100,dx:100,time:8});assert.equal(runtime.impulses.length,16);
  P.positions({...s,interactive:false},9,300,200,runtime);assert.equal(P.impulse(runtime,{x:150,y:100,dx:1}),false);
  P.positions(s,100,300,200,runtime);assert.equal(runtime.impulses.length,0);
});
function context(){
  const calls=[],stack=[];return {calls,globalAlpha:.5,filter:'none',
    save(){stack.push({globalAlpha:this.globalAlpha,filter:this.filter});calls.push(['save']);},restore(){Object.assign(this,stack.pop());calls.push(['restore']);},
    translate(...a){calls.push(['translate',...a]);},rotate(...a){calls.push(['rotate',...a]);},
    drawImage(...a){calls.push(['drawImage',...a]);},fillRect(...a){calls.push(['fillRect',...a]);},
    beginPath(){},closePath(){},moveTo(){},lineTo(){},arc(){calls.push(['arc']);},fill(){calls.push(['fill']);},stroke(){calls.push(['stroke']);}
  };
}
test('render draws loaded assets once per particle, preserves aspect and does not substitute shapes',()=>{
  const ctx=context(),image={width:200,height:100};let loads=0;
  const s={...base,appearance:'assets',assets:[{url:'https://example.test/rock.png'}],count:4};
  P.render(ctx,s,1,300,200,a=>{loads++;assert.equal(a.url,s.assets[0].url);return image;});
  assert.equal(loads,1);const draws=ctx.calls.filter(c=>c[0]==='drawImage');assert.equal(draws.length,4);
  for(const d of draws)assert.equal(d[4]/d[5],2);
  assert.equal(ctx.globalAlpha,.5);assert.equal(ctx.filter,'none');assert.equal(ctx.calls.filter(c=>c[0]==='save').length,ctx.calls.filter(c=>c[0]==='restore').length);
  const unavailable=context();P.render(unavailable,s,1,300,200,()=>null);
  assert.equal(unavailable.calls.some(c=>['drawImage','arc','fillRect','fill'].includes(c[0])),false);
});
test('explicit geometry and zero count work without an asset loader',()=>{
  for(const appearance of ['circle','square','triangle','line']){
    const ctx=context();P.render(ctx,{...base,appearance,count:2},1,300,200);
    assert.ok(ctx.calls.some(c=>['arc','fillRect','fill','stroke'].includes(c[0])));
  }
  const ctx=context();assert.deepEqual(P.render(ctx,{...base,count:0},1,300,200),[]);
  assert.deepEqual(P.positions({...base,enabled:false},1,300,200),[]);
});
test('attached artwork follows each particle size and alpha without leaking changes to the next rock',()=>{
  const ctx=context(),image={width:200,height:100},decorated=[];
  const s={...base,appearance:'assets',assets:[{url:'https://example.test/rock.png'}],count:3};
  P.render(ctx,s,1,300,200,()=>image,undefined,(c,w,h,p)=>{
    assert.equal(w/h,2);assert.deepEqual(c.calls.at(-1),['translate',-w/2,-h/2]);
    assert.equal(c.globalAlpha,.5*p.opacity);decorated.push(p.id);c.globalAlpha=.01;
  });
  assert.equal(decorated.length,3);assert.equal(ctx.globalAlpha,.5);assert.equal(ctx.filter,'none');
  assert.equal(ctx.calls.filter(c=>c[0]==='save').length,ctx.calls.filter(c=>c[0]==='restore').length);
});
test('unavailable rock artwork has no floating decoration and decoration failures restore the canvas',()=>{
  let calls=0;const missing=context();
  P.render(missing,{...base,appearance:'assets',assets:[{url:'https://example.test/missing.png'}]},1,300,200,()=>null,undefined,()=>calls++);
  assert.equal(calls,0);
  const ctx=context();assert.throws(()=>P.render(ctx,{...base,appearance:'square',count:1},1,300,200,undefined,undefined,()=>{throw Error('decoration failed');}));
  assert.equal(ctx.globalAlpha,.5);assert.equal(ctx.filter,'none');
  assert.equal(ctx.calls.filter(c=>c[0]==='save').length,ctx.calls.filter(c=>c[0]==='restore').length);
});

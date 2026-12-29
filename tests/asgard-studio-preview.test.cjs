const test = require('node:test');
const assert = require('node:assert/strict');
const {skyHarness} = require('./helpers/sky-harness.cjs');
const {harness} = require('./helpers/dial-harness.cjs');
const motion = require('../raven-glass-1120.js');
const nav = require('../studio-navigation.js');
test('Whole feed and top strip stay live after the independent tier designer', () => {
  const {sc,K,canvas} = skyHarness();
  K.cur=sc;
  for(const [id,inspect] of [['whole-page',false],['hole-evolution',true],['top-strip',false],['whole-page',false]]){
    const page=nav.getPage('asgard','home',id);
    sc.ui={part:page.defaultGroup,group:page.defaultGroup};
    sc.enterPage(page.id);sc.update(0);sc.draw(canvas.getContext('2d'),0,true);
    assert.equal(sc.holeInspectionActive(),inspect);
    if(!inspect)assert.ok(sc.G().posts.length>0);
  }
});
test('Scrolling carries discovery away and keeps actions outside the picture',()=>{
  const {sc,draw}=skyHarness();
  assert.ok(sc.G().orbs.length);
  assert.ok(sc.scrollFeed(sc.stripHeight()));draw();
  assert.equal(sc.G().orbs.length,0);
  const first=sc.G().posts[0];
  assert.ok(first.bottomBox.y >= first.mediaBox.y+first.mediaBox.h-.01);
  assert.ok(first.keepBox.y+first.keepBox.h<=sc.G().feedBottom+.01);
  sc.enterPage('whole-page');draw();assert.equal(sc.ST.scroll,0);
});
test('Raven shows the pane before the common sideways motion, turns in order and flashes once',()=>{
  const h=harness(),d=h.dial,p=d.P;
  p['dial.entry.style']='sideTurn';p['rest.on']=false;d.replay();
  assert.equal(motion.duration(p,'glass'),480);assert.equal(motion.delay(p,'dial'),480);
  assert.equal(motion.duration(p,'dial'),1420);
  assert.equal(motion.entry(p,'dial',450,390,844).alpha,0);
  assert.ok(motion.entry(p,'glass',240,390,844).y>0);
  const rings=t=>[0,1,2].map(i=>motion.sidePose(p,t,i));
  assert.ok(rings(.14).every(r=>r.travel>0&&r.face<.1));
  assert.equal(rings(.44)[0].travel,0);
  assert.ok(rings(.44)[0].face>.97 && rings(.44)[1].face<.1);
  assert.ok(rings(.59)[1].face>.97 && rings(.59)[2].face<.1);
  assert.ok(rings(.75).every(r=>r.face===1));
  assert.equal(motion.connection(.72).pulse,0);assert.equal(motion.connection(.82).pulse,1);
  assert.equal(motion.connection(1).pulse,0);
  for(const t of [250,580,1000,1510,1650,2010,3800]) h.tick(t);
  assert.equal(d.ST.spin,0);assert.equal(d.ST.ready,true);
  d.replay();assert.equal(d.isEntering(),true);
});

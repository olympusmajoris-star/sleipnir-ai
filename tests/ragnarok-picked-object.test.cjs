const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const assert = require('node:assert/strict');

function fixture() {
  const state = {};
  const canvas = () => ({getContext:()=>({}),style:{},setAttribute(){}});
  const kit = {W:402,H:874,clamp:(v,min,max)=>Math.max(min,Math.min(max,v)),screen(def) {
    const P={};
    def.spec((group,section,target,key,label,type,value)=>{P[key]=value;});
    return {...def,P};
  }};
  const context = {window:{StudioKit:kit,matchMedia:()=>({matches:false})},
    document:{createElement:canvas}, Image:class {},URLSearchParams,Math,Map,Date,Promise,performance:{now:()=>0},fetch:async()=>({ok:false})};
  const src=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  vm.runInNewContext(src.replace('window.RagnarokHomeDraft=sc;', 'window.RagnarokHomeDraft=sc;window.testState=M;'),context);
  Object.assign(context.window.testState,{g:state});
  return {state,pick:(x,y)=>Array.from(context.window.RagnarokHomeDraft.pick({x,y}))};
}

test('phone preview selects the particular icon, its lettering and an empty background',()=>{
  const {state,pick}=fixture();
  state.nodes=[{a:{id:'grocery',label:'Grocery'},p:{x:60,y:370},size:60,labelBox:{x:60,y:417,w:55,h:18}}];
  assert.deepEqual(pick(60,370),['Commerce','Grocery · 3D object']);
  assert.deepEqual(pick(60,417),['Commerce','Grocery · Lettering']);
  assert.deepEqual(pick(375,300),['Environment','Deep space']);
});
test('picking overlapped moons selects the foremost visible surface',()=>{
  const {state,pick}=fixture();
  state.moons=[{i:1,x:90,y:120,size:82,visibility:1,depth:-15},{i:2,x:92,y:122,size:64,visibility:1,depth:11}];
  assert.deepEqual(pick(92,122),['Light source','Moon 2 · Surface & axis']);
  state.moons[1].visibility=0;
  assert.deepEqual(pick(92,122),['Light source','Moon 1 · Surface & axis']);
});
test('picking objects which pass in front selects the visible debris or clock remnant',()=>{
  const {state,pick}=fixture();
  state.hole={x:160,y:150,w:80,h:80};
  state.orbits=[{id:'outer-2',depth:.7,p:{x:162,y:150},alpha:1,size:16}];
  assert.deepEqual(pick(162,150),['Light source','Ring chunk 3']);
  state.frontPageDebris=[{x:162,y:150,size:8,opacity:1}];
  assert.deepEqual(pick(162,150),['Fragments','Page debris flow']);
  state.frontPageDebris=[];state.orbits=[];
  assert.deepEqual(pick(162,150),['Light source','Source']);
  state.fragments=[{kind:'large',z:.4,p:{x:183,y:510},size:52,alpha:1}];
  assert.deepEqual(pick(183,510),['Fragments','Giant ruins']);
});
test('a dock label selects its own rock and local floating debris opens its own editor',()=>{
  const {state,pick}=fixture();
  state.dock=[{label:'Birka',x:158,y:792,size:50,labelBox:{x:158,y:846,w:45,h:14}}];
  assert.deepEqual(pick(158,846),['Bottom navigation','Birka']);
  state.localDebris=[{x:132,y:815,size:10,opacity:.8,front:true,group:'Bottom navigation'}];
  assert.deepEqual(pick(132,815),['Bottom navigation','Passing & orbiting debris']);
});

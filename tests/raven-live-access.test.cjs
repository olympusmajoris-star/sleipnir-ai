const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('bike preview opens Raven Studio directly without opening Forge or asking for email',()=>{
 const buttons=[],opened=[],sc={id:'dial'},K={cur:sc};
 const win={StudioKit:K,addEventListener(){},setInterval(){},open:(...args)=>opened.push(args),
   StudioJobs:{current:()=>null,connect(){assert.fail('unexpected Forge popup')}}};
 const context={window:win,location:{search:'?edit=1'},document:{createElement:()=>({setAttribute(){}})}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../asgard-studio-preview.js'),'utf8'),context);
 win.AsgardStudioPreview.mount(sc,{appendChild:b=>buttons.push(b)},K);
 const bike=buttons.find(b=>b.textContent.includes('Bike & tree'));
 assert.doesNotMatch(bike.textContent,/Connect/);bike.onclick();
 assert.ok(opened[0][0].endsWith('#dial'));assert.equal(opened[0][2],'noopener,noreferrer');
});
test('existing device draft survives reload and Save cannot overwrite live Raven',async()=>{
 const src=fs.readFileSync(require.resolve('../studio-kit-1119.js'),'utf8');
 const map=new Map([['studioKit1119.raven_dial@app1229',JSON.stringify({'dial.y':72})]]);
 const ctx={localStorage:{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)},window:{StudioAppCurrent:{tag:'app1229',docs:{raven_dial:{}}}},
  fetch(){assert.fail('unexpected write')},clearTimeout,K:{},cur:null,status(){},diff:s=>s.P};
 vm.runInNewContext(src.slice(src.indexOf('function localGet(k)'),src.indexOf('/* ---------- registration & switching'))+';this.load=load;this.save=save;',ctx);
 const screen={docId:'raven_dial',DEF:{'dial.y':-18},P:{}};
 await ctx.load(screen);assert.equal(screen.P['dial.y'],72);
 ctx.window.StudioJobs={current:()=>({user:{id:'me'},access_token:'owner'}),request(){assert.fail('unexpected shared changes')}};
 ctx.window.StudioTransferConfig={owner:'me'};screen.sharedRead=true;
 screen.P['dial.y']=73;await ctx.save(screen,false);
 assert.equal(JSON.parse(map.get('studioKit1119.raven_dial@app1229'))['dial.y'],73);
});

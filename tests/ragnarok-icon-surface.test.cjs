const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function fixture() {
  const artwork = [], marks = [], changes = [], controls = [];
  let galleryOptions, commits = 0;
  function canvas() {
    const operations = [];
    const painter = {save(){},restore(){},clearRect(){},drawImage(image){
      operations.push({image,alpha:this.globalAlpha,filter:this.filter,blend:this.globalCompositeOperation});
    },fillRect(){operations.push({fill:this.fillStyle,alpha:this.globalAlpha,blend:this.globalCompositeOperation});}};
    return {width:1,height:1,operations,getContext:()=>painter};
  }
  class Photo {
    constructor(){this.complete=true;this.naturalWidth=320;this.naturalHeight=320;artwork.push(this);}
  }
  const kit = {
    clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
    screen(def){const P={};def.spec((group,section,target,key,label,type,value,options={})=>{
      controls.push({group,section,key,type,value,...options});P[key]=value;
    });this.cur={...def,P};return this.cur;},
    setVal(key,value){changes.push(key);this.cur.P[key]=value;}, commit(){commits++;}
  };
  const media={safeURL:s=>s,create:()=>({open(options){galleryOptions=options;}})};
  const context={Image:Photo,URL,URLSearchParams,Uint8ClampedArray,Math,Map,Date,Promise,
    location:{href:'https://host.example/home.html',search:''},performance:{now:()=>0},
    document:{createElement:canvas},fetch:async()=>({ok:false}),
    window:{matchMedia:()=>({matches:false}),StudioKit:kit,SharedStudioMedia:media,StudioTransferConfig:{url:'https://host.example'},
      StudioSymbols:{draw(ctx,input,w,h,resolve){marks.push({input:input[0],w,h,blend:ctx.globalCompositeOperation,image:resolve()});}}}};
  const source=fs.readFileSync(path.join(__dirname,'../ragnarok-home-draft.js'),'utf8');
  vm.runInNewContext(source.replace('window.RagnarokHomeDraft=sc;','window.qa={cleanObject,categoryArtwork,homeObjects};window.RagnarokHomeDraft=sc;'),context);
  const P=kit.cur.P;P['home.objectMaterial']='originalTiles';
  return {...context.window.qa,P,artwork,marks,controls,changes,kit,select:asset=>galleryOptions.onSelect(asset),commits:()=>commits};
}

test('all Home commerce icons default to their same original canvas and have independent surface controls',()=>{
  const f=fixture();
  for(const o of f.homeObjects){
    const key='object.'+o.id+'.';
    const rows=f.controls.filter(v=>v.section===o.label+' · Icon surface');
    assert.equal(rows.length,6);assert.ok(rows.every(r=>r.key.startsWith(key)));
    assert.equal(f.P[key+'surfaceOpacity'],1);assert.equal(f.P[key+'surfaceTintAmount'],0);
    assert.strictEqual(f.cleanObject(o.id),f.categoryArtwork(o.id));
  }
  const p='object.grocery.',other=f.cleanObject('retail');
  Object.assign(f.P,{[p+'surfaceBrightness']:1.6,[p+'surfaceContrast']:1.3,[p+'surfaceSaturation']:.2,
    [p+'surfaceTint']:'#aabbee',[p+'surfaceTintAmount']:.4,[p+'surfaceOpacity']:.65});
  const result=f.cleanObject('grocery');
  assert.equal(result.operations[0].filter,'brightness(1.6) contrast(1.3) saturate(0.2)');
  assert.equal(result.operations[0].alpha,.65);
  const tint=result.operations[1];assert.equal(tint.fill,'#aabbee');assert.equal(tint.alpha,.4);assert.equal(tint.blend,'source-atop');
  const calls=result.operations.length;assert.strictEqual(f.cleanObject('grocery'),result);assert.equal(result.operations.length,calls);
  assert.strictEqual(f.cleanObject('retail'),other);
  f.P[p+'surfaceOpacity']=0;f.cleanObject('grocery');assert.equal(result.operations[calls].alpha,0);
});

test('gallery and text carving are per-icon, cached, and clipped to the actual artwork',()=>{
  const f=fixture(),p='object.grocery.';
  f.P[p+'symbolMode']='text';f.P[p+'symbolText']='ᚱ';f.P[p+'symbolLook']='raised';f.P[p+'symbolX']=32;f.P[p+'symbolAngle']=54;
  f.cleanObject('grocery');assert.equal(f.marks.length,1);
  const mark=f.marks[0];assert.equal(mark.input.x,32);assert.equal(mark.input.rotation,54);assert.equal(mark.input.text,'ᚱ');assert.equal(mark.input.look,'raised');assert.equal(mark.blend,'source-atop');
  f.cleanObject('grocery');assert.equal(f.marks.length,1);
  f.controls.find(row=>row.key===p+'symbolPick').onclick();
  f.select({kind:'image',url:'https://host.example/mark.png'});
  assert.deepEqual(f.changes,[p+'symbolImage',p+'symbolMode']);assert.equal(f.commits(),1);
  f.cleanObject('grocery');assert.equal(f.marks.at(-1).input.kind,'image');assert.equal(f.marks.at(-1).image.src,'https://host.example/mark.png');
  f.cleanObject('retail');assert.equal(f.P['object.retail.symbolMode'],'off');assert.equal(f.marks.length,2);
});

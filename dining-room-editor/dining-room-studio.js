/* A restaurant owns its room selection and saved Studio overrides. */
(function (G) {
'use strict';
const PAGE = 'native-page:sit_down';
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi,n));
const states = ['Clear sky','Passing clouds','Overcast','Drizzle','Steady rain','Thunderstorm','Snow flurries','Steady snowfall','Sleet','Patchy fog'];
const weatherIds = ['clear','clouds','overcast','drizzle','rain','storm','flurries','snow','sleet','fog'];
const editable = ['scene','view','menu','table','finish','weather','intensity','wind','windSpeed','fog','skyMessage','skyStreams','motion','menuScale','menuTilt','skyPosition','skyTone','storeWeather','weatherTown','diningGuests','runes','menuLayout','tableHeight','menuHeight','menuPosition','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRunePieceSize','menuRuneCount','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos','popupPhotoSize','menuOrnament','menuOrnamentColor','menuAccentPhotos','menuAccentOpacity','menuAccentSize'];
const privateLayoutKeys=new Set(['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','runes','menuRuneOpacity','menuRunePieceSize','menuRuneCount','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos','popupPhotoSize','menuOrnament','menuOrnamentColor','menuAccentPhotos','menuAccentOpacity','menuAccentSize']);
const hash = text => Array.from(String(text)).reduce((n,c)=>Math.imul(n ^ c.charCodeAt(0),16777619) >>> 0,2166136261);
function settingsIn(doc) { return doc?.edits?.[PAGE]?.diningRoom || {}; }
function mergeSettings(doc, store, current, touched) {
  const result={...(doc||{version:1,storeId:store}),edits:{...doc?.edits}};
  const page={...result.edits[PAGE]}, settings={...page.diningRoom};
  for(const key of touched) {
    if(!editable.includes(key))continue;
    if(current[key]===undefined) delete settings[key]; else settings[key]=current[key];
  }
  page.diningRoom=settings;result.edits[PAGE]=page;return result;
}
function changedByOthers(base, remote, values, keys) {
  return keys.some(k=>base[k]!==remote[k] && remote[k]!==values[k]);
}
function defaultsFor(catalog, preset) {
  const first=catalog.scenes.find(s=>s.id===preset.scene);
  if(!first)throw Error('The assigned dining room is unavailable.');
  const family=catalog.tables.find(t=>t.id===(preset.table||first.table)) || catalog.tables[0];
  const wx=weatherIds.includes(preset.weather)?preset.weather:'clear';
  return {scene:first.id,view:preset.view||first.view,menu:preset.menu||catalog.menus[0].id,table:family.id,finish:preset.finish||first.finish||family.finishes[0].id,
    weather:wx,intensity:55,wind:-10,windSpeed:30,fog:preset.fog===true,skyMessage:false,skyStreams:false,
    skyTone:'original',storeWeather:false,weatherTown:'',diningGuests:true,motion:true,menuLayout:'single',tableHeight:42,menuHeight:65,menuPosition:100,menuTextSize:14,menuDescriptions:false,menuScale:100,menuTilt:8,menuNameSize:16,menuPriceSize:16,menuPhotoSize:84,menuItemsPerPage:4,menuPhotoSlots:'{}',menuTextSlots:'{}',menuNameWeight:600,menuPriceWeight:600,menuNameColor:'#2a2018',menuPriceColor:'#784528',menuPhotoLift:7,menuShadowX:0,menuShadowY:3,menuShadowBlur:8,menuShadowOpacity:32,menuShadowWidth:80,menuRuneOpacity:9,menuRunePieceSize:2,menuRuneCount:24,menuRuneSpeed:35,menuRuneDirection:'right',menuShowOriginalPhotos:false,popupPhotoSize:100,menuOrnament:true,menuOrnamentColor:'#8e6338',menuAccentPhotos:true,menuAccentOpacity:85,menuAccentSize:85,skyPosition:24,runes:false};
}
function spreadPages(rows) {
  const sections=new Map();
  for(const row of rows) {
    const section=(row.category||'Menu').split(/\s*\*\*\*/)[0].trim()||'Menu';
    if(!sections.has(section))sections.set(section,[]);
    sections.get(section).push(row);
  }
  const ordered=[...sections];
  // Give a single-dish opener a facing page with actual photographed specialties.
  if(ordered[0]?.[1].length===1){
    const candidates=ordered.slice(1).filter(([,items])=>items.length>=2 && items.some(r=>r.image_url));
    const facing=candidates.find(([name])=>/breakfast favorites/i.test(name))||candidates[0];
    if(facing){const next=ordered.indexOf(facing);ordered.splice(next,1);ordered.splice(1,0,facing);}
  }
  const leaves=[];
  for(const [name,items] of ordered){
    for(let i=0;i<items.length;i+=2)leaves.push({name,items:items.slice(i,i+2)});
  }
  const pages=[];
  for(let i=0;i<leaves.length;i+=2){
    const left=leaves[i], right=leaves[i+1];
    pages.push({name:left.name,labels:[left.name,right?.name||''],columns:[left.items,right?.items||[]]});
  }
  return pages;
}
// Houligan’s open book projects to a trapezoid on the table. Only its placement
// changes between room photographs. The photographed opener has its own crop.
function tabletopMenuQuad(top = .585) {
  const bottom = top + .323;
  return [[.103,top],[.894,top],[.982,bottom],[.015,bottom]];
}
function perspectiveMatrix(quad, width, height, paperWidth, paperHeight) {
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad.map(([x,y])=>[x*width,y*height]);
  const dx1=x1-x2, dx2=x3-x2, dx3=x0-x1+x2-x3, dy1=y1-y2, dy2=y3-y2, dy3=y0-y1+y2-y3;
  const det=dx1*dy2-dx2*dy1;
  const g=det?(dx3*dy2-dx2*dy3)/det:0, h=det?(dx1*dy3-dx3*dy1)/det:0;
  return [(x1-x0+g*x1)/paperWidth,(y1-y0+g*y1)/paperWidth,0,g/paperWidth,(x3-x0+h*x3)/paperHeight,(y3-y0+h*y3)/paperHeight,0,h/paperHeight,0,0,1,0,x0,y0,0,1];
}
// A hinged upright menu and a physically flat tabletop projection, in the same viewport.
function laydownMenuQuad(w,h,geometry,tilt,tableTop,progress){
  const d=Math.max(400,w*1.65),theta=tilt*Math.PI/180;
  const bottom=geometry.top+geometry.height,half=geometry.width/2;
  const scale=d/(d+geometry.height*Math.sin(theta));
  const top=bottom-geometry.height*Math.cos(theta)*scale;
  const upright=[[w/2-half*scale,top],[w/2+half*scale,top],[w/2+half,bottom],[w/2-half,bottom]];
  const near=h*.955, depth=clamp(geometry.height*.36,h*.17,h*.27);
  const far=Math.min(near-h*.105,Math.max(tableTop+h*.025,near-depth));
  const nearHalf=Math.min(half,w*.46),farHalf=nearHalf*.70;
  const flat=[[w/2-farHalf,far],[w/2+farHalf,far],[w/2+nearHalf,near],[w/2-nearHalf,near]];
  return upright.map((p,i)=>[(p[0]+(flat[i][0]-p[0])*progress)/w,(p[1]+(flat[i][1]-p[1])*progress)/h]);
}
function activeRoom(scene, view) {
  const id=Object.hasOwn(scene.views||{},view)?view:scene.view;
  const art=scene.views?.[id];
  return {...scene,...scene.viewGeometry?.[id],activeView:id,image:typeof art==='string'?art:art?.image||scene.image};
}
function selectedArtwork(preset, scene) {
  return preset.scene===scene.id && scene.activeView===scene.view && preset.sceneImage ? preset.sceneImage : scene.image;
}
// One complete scrollable leaf per menu category; never split a category into "cont." pages.
function categoryPages(rows) {
  const groups=new Map();
  for(const row of rows){
    const name=String(row.category||'Menu').trim()||'Menu';
    if(!groups.has(name))groups.set(name,[]);
    groups.get(name).push(row);
  }
  const pages=Array.from(groups,([name,items])=>({name,labels:[name],blocks:[{header:name},...items.map(row=>({row}))]}));
  return pages.length?pages:[{name:'Menu',labels:[],blocks:[]}];
}
function hasMoreMenuBelow(top,total,height) {
  return height>0 && total-top-height>3;
}
function sceneScrollProgress(current,delta){return clamp(current+delta/320,0,1);}
function shouldLowerMenu(scrollTop,delta,pose){return Number(pose)<.01&&Number(scrollTop)<=2&&delta<0;}
function artworkLaneSlots(count,size=2){
  const preferred=Math.max(1,Math.ceil(Math.sqrt(count*1.5)));
  const rows=Math.max(1,Math.min(preferred,Math.floor(145/(size+6))));
  const base=Math.floor(count/rows),extra=count%rows,slots=[];
  for(let row=0;row<rows;row++){
    const n=base+(row<extra?1:0),runway=Math.max(100+size,n*(size+8)),margin=(runway-100)/2;
    for(let col=0;col<n;col++)slots.push({row,col,n,rows,margin,phase:((col+.25+.5*(row%2))/n)%1});
  }
  return slots;
}
const publicApi={categoryPages,hasMoreMenuBelow,sceneScrollProgress,shouldLowerMenu,artworkLaneSlots,laydownMenuQuad,settingsIn,mergeSettings,changedByOthers,defaultsFor,spreadPages,tabletopMenuQuad,perspectiveMatrix,selectedArtwork,activeRoom};
if(typeof module!=='undefined')module.exports=publicApi;
if(!G.document)return;
const $=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const on=(node,name,fn,options)=>node.addEventListener(name,fn,options);
const query=new URLSearchParams(location.search), phone=query.get('view')==='phone';
const SB=G.StudioTransferConfig;
const originalBoothId='8f94c0df-d958-4a5f-973e-1a76ddfc050e';
const booth=G.HouligansRoom;
const isBooth=()=>!!booth && selected?.preset.id===booth.id;
const dataCache=new Map(), localWeather={key:'',request:0,reading:null,checked:0,pending:false,status:'',phase:'',timer:0};
let catalog, menuIndex=0, tab='layout', selected, renderOptions, resize, weatherStop=null, revision=0;
const currency=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const price=value=>value!==null&&value!==undefined&&Number.isFinite(Number(value))?currency.format(Number(value)):'';
const idIn=(list,id)=>list.find(x=>x.id===id)||list[0];
const assignedScene=()=>catalog.scenes.find(s=>s.id===selected.preset.scene);
function sceneFor(){
  const scene=activeRoom(assignedScene(),renderOptions.view);
  if(scene.activeView===scene.view && renderOptions.diningGuests!==false && scene.guestCutouts?.length){
    scene.cutouts=[...(scene.cutouts||[]),...scene.guestCutouts];
  }
  return scene;
}
function status(text,error=false){const node=$('#status');node.textContent=text;node.classList.toggle('status-error',error);}
function productPhoto(row){
  const source=row.image_url||row.serving_suggestion_url;
  if(!source)return '';
  try{const url=new URL(source,SB.url+'/storage/v1/object/public/menu-images/');return url.protocol==='https:'?url.href:'';}catch{return '';}
}
// Shared menu and popup transparent cutouts. Only exact SKU IDs with completed cutouts are mapped.
const menuCutoutIds=new Set([
  '31cb905f-098f-4163-9b13-34b61c8c5caa',
  'a65cb1d0-df0b-4e73-89d4-e4c3976d896b',
  '54c4653e-3719-4dd1-806b-c5b4594b9a6a',
  'c6deb82a-25d7-4245-b2ab-0da20dc10d04',
  'e7f1f419-d319-4d2c-9d23-a1e9e8cab487',
  '9ce9aff9-9c90-4d3a-bbd2-830f04369fa7',
  'edb6e060-d980-49b9-8555-9f17e6f63dea',
  'f8dbc843-4b66-4bf4-b049-f9ad8af51221'
,
  '6551f246-5bbf-4c17-99ca-eb67ffc371a4',
  'ceadc4d1-6d59-4400-865e-0034d65b0ac6',
  'b8823cd9-c9fe-40ca-b070-e58c99688a51',
  '0c315ecf-db3d-4b8c-b0b2-6f1fc7f588bc'
,
  'e47bab58-139d-42d5-bcb7-67af6e0a1e6d',
  '5f5426f3-afb8-407a-aa94-0433771de008',
  'cf23f4c5-fb4e-4e60-aeed-33bfb4db1074',
  'cfaec13d-6ee9-4e9f-a6c1-60b3890fa5eb'
]);
// Only read the existing shopper-facing cutout asset directory; no catalog writes.
const modernMenuCutoutIds=new Set(["b7fdd7f2-21b8-4938-b7a4-f8db07a42615","ce1d29cd-d682-422b-8a54-ef35000664f9","b688bd74-b634-4e7d-bb15-6b762732c21d","86226813-a3ce-4882-ae46-406ab309d864"]);
let cutoutDirectoryComplete=false;
async function loadCutoutDirectory(prefix,ids){
  try {
    const limit=500;
    for(let offset=0;offset<20000;offset+=limit){
      const response=await fetch(SB.url+'/storage/v1/object/list/menu-images',{
        method:'POST',signal:AbortSignal.timeout(10000),
        headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json'},
        body:JSON.stringify({prefix,limit,offset,sortBy:{column:'name',order:'asc'}})
      });
      if(!response.ok)return false;
      const files=await response.json();
      if(!Array.isArray(files))return false;
      for(const file of files){
        const match=/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.webp$/i.exec(file.name||'');
        if(match && file.metadata?.mimetype==='image/webp')ids.add(match[1]);
      }
      if(files.length<limit)return true;
    }
  }catch(error){console.warn('Menu cutout directory unavailable; using exact asset URLs.');}
  return false;
}
async function loadMenuCutoutIds(){
  const results=await Promise.all([loadCutoutDirectory('restaurant-menu-cutouts',menuCutoutIds),loadCutoutDirectory('restaurant-menu-modern-cutouts',modernMenuCutoutIds)]);cutoutDirectoryComplete=results.every(Boolean);
}
// Reuse previously validated transparent catalogue assets; no new catalogue exposure.
const verifiedLegacyCutoutFiles=new Set(["01efa801a0f30f3e9a80dcd6611324858e8b71f1beeaef9108f236c8437419b9.webp","0220ec790be31130357f3018686a879ae9ecfed366660c6829db270401bf0398.webp","0376a22fbab059917b44b3792ba554eea9bb5ad23c0d7a6c3ea21a1b2b6ee5e3.webp","046a5a0eb8b5543fe6f4de55c23591738a827185ed95007714c69ae569a44848.webp","050ee11bbf490e12880bce5fb11fd139db819b0002f0e07ab32c709a8451d64c.webp","05645bf7bda486252d4fa5f4c306c9d9e3e4bef27c7d77a2964b363904080d22.webp","09824e950b185dc38e2636bb472dce5ec8e72c2d54887a6bb21dcf078c12224f.webp","0ab0f3af89cf8007acd1496ad8167605128fb9a1499452f3626cc90e20460dcb.webp","0c52d06196fe1471fb5b789a9ff3b9f683dabab049337078a3503d5013fb3613.webp","0db7abb4e2c611fc6c0d0ae17d8b5aa69e45254a35ae715776a059fc96d21a91.webp","0e5057539eca2f616f49c3ca9ee042726929e0137ff532b49f85d3796d250658.webp","0e660ba6cec34b0bfcec5894525bbd91fd05e877a6654b61a37383fa75f758cc.webp","0f7efac0b54a08fa77cd2ee2ba3226379583ce83558c92be56a5134b7751d723.webp","0fb1053440256f206999cc394c4a33e331e2b8ef3b80c63e2eb86aa5f92ffad5.webp","11938111c9313a91fa376b2a020675c83d6c6a2a21c0d5a9998356903273ee2c.webp","15207059bcacaee05333112ae935bc45c8d032368f6583d83f7b11bdcb7e2b40.webp","1699db38f9a94f3c4ffd00c0a33fbe3cd1d770ffb6e2818a4af729b8af3a0cb0.webp","16cb2a7efa20b737eb09d8536ea36bfb19e4c00954654312285d70a8f3eff0e7.webp","1761f92919f5914f1f18cc61275f46be39febcd7047110969ba18d425661fe7b.webp","1aa970a13fe707e17c3bd770a77a8d99cf535ff03c0642a898ab7b4a43b421f8.webp","1bf3aa3019284d4333d6307fa1cf4a94f0d707b9bf78e0e8840d2d1c9674b39e.webp","1edb2048127a1b8498a970aa2680df995318227e8d25c87227588f6bd2893741.webp","1fb7bb1e2f67f2f46d7eb6d042ed31701c8afd30f3effda2badd00cd25a0e882.webp","200baf973fc76b0952a2ee52018284d7144596017225de2742c7a36e7584589e.webp","2144475e7a0f4683105293d7614e2a649ef028967a4d3e5a13fbbdb52e6fff2f.webp","21cce572955e55c8d900429dbfe985221b47f2a21ed6e80432e35359e15a1489.webp","22676025d7383d6cc1501d2dd9b52eb33a9787239045960078c05f1faeaeac61.webp","23f5095686b6c99bdf61aa39298323c952d0d2e6e6f210fc1d105a34f2d6c7b6.webp","247441ebf735698d92d4b63e1d33c080b6a76182c3070c9ca3320d37abe3ef5d.webp","25c8ceb79ae62b35d95078c31a4bced7602f8db3e4ecee587d5463f6b36de5dc.webp","2b2f613d30b3b1e986c3602d5f2325e499e47143b14e6aa3e04c88c01ffa49c7.webp","2cef26adc3e71e70f5052ae63aff9f516def4c4189b2ad989515432874ac4dac.webp","2d0bc7e5e03fab930cf6c5ed4e6724c4d5478a208939d62827f549aba85b0adf.webp","2d562e76663483ddbeac99ba370a521c3ab2aaa1f29a7e3ecb11195d7bf6b8b7.webp","2ddec821a1e800ead8eb49132d976134d112a4d3f73b45b56e864096fad0b9b9.webp","2f5f9ab35e9df2fac640458d8b261b017d73ad75a102adf3fdde80adc4814128.webp","35697c58ebd9bc44c0f466f1921982f96906c6b0eba52fafffcac49bf63ae9cd.webp","36a3ed53e55cf458b9226c16566bd0f592f3e6c0b84f874e2273b5a5d3a90078.webp","37fd9ce9487f0e3029b494cbfb0640cc28b08a219da3de3fb2adfa15d24ebf6b.webp","384b3077e9d6633575207675dc39dfc46cdf80f4f0ac200afba7390b9ba8674c.webp","38a1b24b867a95f684bd2111d2364992a956060aa0de227d9f009b07f986a945.webp","3aa65218381ad19e824c543c58b5ed55811da36e536a24b8fd0d3eee4aa94f29.webp","3c3896718f269c39122c321f13e6d0f8d4be881204014cad000913e1f4ab6883.webp","3d4454455bf998c17e8adbfcc7e88a411a11007e4ddcfe8f396b59e2496b573b.webp","4140f2e193105e66ffcb220f5044ba7cd54ed6fad097f5c51e970925f8744651.webp","438614ec65a4da7cd1f67f2da935f3f138e6c07bd27237c534f6180c6a79a26b.webp","459f994e9ffbfbbde127b0daf14ce4b42257e2ca28e91395435acf13723077fb.webp","45e8a915c889d27cbcd16a977d294121245b78eb5c2fb5aa7e4b22040a07b6de.webp","460a568287fdeb87a47aef15fc101c022ef0c692484ced77d5d6d2f491063302.webp","46d6c2c267d9cab4bd781a7f9d2385e4a36b75fd9c7aa24f099f69a18ad1e885.webp","47361afb4367e853e84df93316039f02093c383c7aa061a04d4e53a754a02301.webp","479568a8dd0e05c4d38d9fc9a24db727795bb6d16cb17a6f3738192e4e62d5db.webp","48fe4b30c93a5262271534be9c62a737a04cb665a5caf6d158b58ac4b4e61be6.webp","494b3ab9f923526dfe86e94a1e07843f48ad38d6d7cb52763e53feff67f28454.webp","4bef2bd70e833d1c4c4ee12f7d338c54498a31a2be8e596a79ead1661beb81d9.webp","4f07420e4f88b3c8108ffc97ab025cd09aa96f754bc85276d6d74986cde0b7d8.webp","50afc2af5f7a6d70fff42bb90e663323e997734ebf857d6d947414dd9a3e2054.webp","50c6ec26eb809c388c929fd491efe16fd2635aac5adf549a48378d518a51acf3.webp","51403385a60249e17a83fa328e81972e38e2d4bc0dfb8457abdb3c509f595783.webp","52ff76e8fe222e94585cacff91dc7277ac9f81579141b3255537167507c5cfa6.webp","53284baffe2f008f79d109994f2771950d854e3af2d440ee09fe71cf37e092d9.webp","56b3c2fa536a25ed3bd53b0b458f9af7b6551256353bc92da0f8d53b8b8bc8be.webp","585adb7dc7cac1efafc70124713e49eff0c451d50196622fbe667a125650e0fc.webp","591b606146b58b61c0a3b2b2fd88eef84f7341e90fdf74d30933cf2eb4f31d3a.webp","593d55670bd444f7c78bf2716addea9b0b556667e2643e00ac38210ce8647115.webp","59dcc9d12cd2b2af394866436155086f88be84d1470735f98bfbe5448f70ea17.webp","5de5b7cfda2598e0a87971f9a3736a31ce404934176c867895100acd67141d34.webp","5e6e440ddcbb133e610de3b006b91b12c2ddd40173a30b1836cc79106b46a280.webp","5eae51664826d8255fba3ecaca77a7908eca77b699876a461929441fc18fe5ca.webp","63488ae0a84033b295e6f6a28a8dc02cda6ebdfb4fc524af5858c93b40c09a98.webp","64661f99db1c55e77949653804272edd27b9feaf30a31b2e693ae3215ce2637e.webp","68d42c3129bc59b6d76050aede632613de8335ecc06bdfe77a2def8043807fde.webp","692cb51f7c6e8d4177582add9b35b3437810ffc4b0bfd5b97d721162d186c6d6.webp","69e03ff3bc3047d39211b140aaeeb2f6ee4d36642b358a21ed862755b0f7c38b.webp","6a0d2a52460c26d225dacd7fd4a826ef4e7a2347dc32977b93db6fd62fa668c1.webp","6abe628831fc93667c729f1e7ec3364ca85a89243ed33d6b512fa4f391ff9a7f.webp","6e3937c392234c1894f24a2fa8b7d7bd9a5d3fcf0131428547c05628b9a7b563.webp","6f3061d5fddd3adb97afa5b08cff9080e027c05edef4116faee86c96c4df9d61.webp","6f929d4023acca4947c7cd47341d3624c6f508adf418ab3643abff22a26d76e7.webp","6fc89a7de78119860ff2ac90c963d3549178b31ff5350d9d4c264a6b741d4a59.webp","701a2231dea50972f98bce5576be3f198f0f7256c238b8f12121a0a39ce241c5.webp","70b098179abe710ab1fc3e77b41ac3f506d1f11ee1a53a0a1021241ce1266712.webp","713124f1618065c73eed26e4966bcb2df23e392fc057930f79038c0916314c37.webp","72ed33cec6bf54b7bb0e108fe6ed762fa657cccf378905ebc77a43f4bcd9c375.webp","7484a3afea9e450fc9f8d7f7faa32c1961b20059c6d14ceb40b88ee13851b93b.webp","7563e8255ee4ac3569fa2364103bf3a11f693ad5e3c847f06534bb0ba59fd213.webp","7830048f0babb3ad3e76f7dc18d03a696e1d8732425df39cfa76e86ba315f5ac.webp","7acb86576cbe937b164ce5b33f766bae1591623f2c1a10115f9bdc9f7347e341.webp","7c961b0d5495c28c62193532279b8326d36b5f3da0e7b203d6e6225fb02b4df7.webp","7ccd50c2bf439422dd23cfcfebe51b09f82247397ebeed9c110f360e1d355741.webp","7ddb88dc95d92710275212e364fba74572fdfd7170273c78b93beb5af7d7903e.webp","7ef50e37b4186db939291ddcb9a0d02ecc5a68b6706c78755a98ac26d850385e.webp","8423b933fe83e9bf2c791812d87e50ad91243d0b88ab1d8818597aca4f618a17.webp","84533d7c642543f288f7af151a32a938b40ec6abd703e099c38d8aaa5b8993b8.webp","87c99593397eceea58766c85aeb75f6b5db8b705e6261c8141feb9bea3b7739b.webp","884bf6e8b644e509549809f78128da86e2d3db84fb5028f217b843d162631c1c.webp","893b13f43311c87661718c755d8a37e2c651da00da2f9f6b3795c838d5e2cc7a.webp","8ae32f6d91d0dd449caae21bdb7d58a76e1a6b3d62893bc227c07981c005d3c8.webp","8ae6946e388b9db4c8f41a8505761a9f6c3a710077f8b7bc44329bec785b952b.webp","8b5378859f4f7edde51e4fb67f81cf93d5c975698a48f8efdcd6e5eb3a8a5f07.webp","8d9ad71c3783b54dfa7f709979c6afc8cffd99ce69a88b8c7e2bfacfaf1a30d8.webp","8ed5a9444abfd1cd8bfc32c76e390a76f13215dd8313a0651f33277b9520bb8e.webp","90350e90fe1edeffd621825e52d0b5bbd4a2f1ab1f27f65dafce716bd44cad5d.webp","91e84149253f5431bdd05c2dc4235f0851ebd5e6a3a1fd4b3306c3c7c5e32444.webp","923c6ea365b08b8ea340d0ef0011e67e28dac73bae6f661a8ff938cff830cedd.webp","9443878d854487ccefc962ff065154b896c661b185eeef3b7fa8f62ff9dc0b31.webp","94d80ba72777fc2ba986e92d5f060a299cf4e3cc12f9f2ba8f491e72edb3a7b6.webp","94d81257ce03ca3e6243c72e91b75573390e674a84973ccd426d3304b7266251.webp","96388f44fff15c2383c173f253809ed525d5c1a7e665dd9180c4bfd3a451347d.webp","974e3604fc8f92f16ef7b57b3ab74ecaa453ea2cd63ea65e64a82b5e4a6e4638.webp","976507b40070634558fa0904e7512f50c963400afdd2cfe264f2ecba373fcbd0.webp","97b4af59103b78c42124e9e1d0bc93073dde17b5b5a23e9fa224834113b69cca.webp","9852b7c7440cd88cd38bea8aa8273368e00682ad103e15b4d71fb660af5b3314.webp","9a1e80e8a0d820599e7fef94d2f1e37b1fb5ec71b5a89ddce7d306bc321a3288.webp","9bd3b31d82513504e796fb4bbab248738223f9d1631c08717486904bfb522f5e.webp","9f7618a4127f708cae52a50314970d9f699fe79c65b2688b78c6bed62b1662d5.webp","9fcb5074eb5f4669749f8466300584c953fc57520f432134ff19b9fa4bddcd8c.webp","a02f8e2a5d27b2867813c2e46a04c508b437db579ee31f2a2b03e84b986dc847.webp","a042de4ba98e04901d8c0c7042da59e68fe5cfa3fc8377304621e9644380e701.webp","a1dc729dcdeccbfeab9043049cca88f3231ddb1011c5b72c94c97529bc03cbf5.webp","a2931f6b4c1aa7d81d58f87b7c47febb52e18fb893f17e04af4df7f9872e028e.webp","a2a7a993c6c55a02f574acd13dcdacc7632c486400ac6c81fcf1f845ac2f638d.webp","a2ba48b8e020816e369acaede6b60c7a0ac5447b8d0276f1d7e0e66eab0e005e.webp","a3936faeab3f8c4dabd6e32cca64169483ab12d3fb7c29fc7193ffad7ec8390b.webp","a45418e11a32a399d0b083393a142629f5984bf3aa12a5dd2f6eaac37a6848eb.webp","a4551fd7758d3e2d3d2884023f072ccffb75eb4e377b9e569b481030e6f2a3d8.webp","a51b1d3b2b2ae55ff5ce2bf9e932577b4b4152e398ed7360fb350bdbb9411670.webp","a5de396a1100db6a07e6f546a800ccff3b06c4d989f09d2de2fe2a20fdb032a6.webp","a635d5de052c275ca491494cc896bba1f2a5d542ee66520467a3b83bf46b6194.webp","a6545a34090a81deb270e3d446559eabd2548f22de7a50bf6105be50ee57c6df.webp","a6c13ccddf5d16feecf0d38889cfe1d3c0517d3283109ec8331615654c7df1de.webp","a77a35fd6e1c3d0a82a7369f910325188b120cd509f81641510de0b959d6a016.webp","a9e15e748f2c3d48a78dd5384497820f5001bc84bd05b0a1d99a011196fb3a55.webp","aa24b39b57df6fd7a8691b4ff0f152276efdd8aaf8bf08fd7b795194af9edd24.webp","aa6b8a690ff55fefd34baaf71eca55f5533e207a2177705ebcc7c2475591fb13.webp","aad2882e26e31975f6619e337ea0c2e3448a747ae7b4d5a325f8d9f2ee73040d.webp","abd600ab5c773a2a30be16a69b351ed6e7736ece40a18e7a4fdad635ec9703b0.webp","ac4d1b7ea2efb6853877929ff890d66fcc291542e7bbd4ff833dbcd99eb8c9d3.webp","adf4dbac60a4519ea84e9d625d4c949af034cece977f0f68d692decac8f1df4e.webp","ae1efd09eb4d8f2631aab6b5160b90a0ef337cf4d57846bc4601cfac64c00f17.webp","afac6d887e49e34c7fc0a0de5574965a752989d165bb532b4a0c379ae4dcadf4.webp","b13ff9119d77b03b17bd894959a52a3ad0f2770fc1f75b336d84782a93380aac.webp","b20de7c779a20e01140b92ffb987a42d07b7840074c03f2f5c865e3008029b7d.webp","b4f505e9f6b27b3fed0aeefa317987bb1450f94f3c944cd867baf4c23d68b792.webp","b743f11a9cdd6f6d4983ee933c2cebdfa59924eb160417e6f2af3a5db13a3d10.webp","b7ce417a7ce72467cbd99c5c66b641dbe578adeda1b97d0ca01f01ba0c75afe2.webp","b87846f1d452c2a6ee9a9cc29b76430358f42dc5f9c02a033d62d7eb10abb4e5.webp","b90bfdf3140caa31955b7ebcccb318390f3a4da83474f94956af503519292465.webp","b9cffc7d2fc5a95917d7d20884d6e8d3d515221c774081683a5b3a6b33dd74d6.webp","bb309c9df0d799d052bfd02aca738ec4c019335a1134ade586fa4cd6fe3a9cfb.webp","bd374b5a00e1097325a107ccdb922ca1aaf3603b4ee5e9452f39f055a049a467.webp","bd7d1c3692bfe8f5636f24446ad2ddce69cc73e12f1f5a69a859ec9f188aaf28.webp","c2956f2b8e78f54bee082b6b273046eb615da31321f4d5d6ea6e1a69b33fa0f8.webp","c33dd21f677158e0e0f440aedcc4debeb1c6eefc7458ac1040b55c371d4c575e.webp","c49f2fc9d075cbbc8710214fc259386f11f68f6b9eabee0007a271d7e295c027.webp","c6d491fe7841e63929f7bc007f6ccaf77b5491a168d9db3462b06e1b1f23a7ac.webp","c7109616f719809dedb8cf6273c937951e83ebb77b5113b01ce34f848526fd03.webp","c95f92fa0ccbb5b1d67d2879bf216c98eacbac6cbfebac73729f3716dda4fbd8.webp","c99a2fed0a59e7a12a6931b0506344b023fcbd9141b5c10ff80a3521429c290e.webp","c9b5f2835360ecdc9b342dcc8050f1a96857df57b4e3699727e48a1873c6072e.webp","ca07641d0e2dad897909d6c81b064c3a7f5b7c2d44cc9d4eed70e7912feb7e77.webp","cb0aca7c05a50c7734bb0bbec1fd514d665aca11189ada4f1d1ac88f96ece136.webp","cc3859ea521e2d45ae31b3aa37e37c28e0f39e88daaa5e84c5f78a356efbd6fa.webp","ccd54d00c6d9d1b5f19dc1f10c4e0234858d2dc526a515c8683ce79754d83ea9.webp","d069b2c51eb426444f6a0b9e9ffb2db41b3c3176adc16aeb75a3202843798e8f.webp","d3e2d270d753d02b9983bcc460a92c0958dbf8480b2a3c36d4cc3795eb0e3c04.webp","d40f4c508d10da6a15ffa30e4523297d021b6cea49a5f0280ed909ae8913b8f1.webp","db52547592c59583a7dd1651c0f8c1c13b6f9b3dc6ee13d8460018ed55875ee2.webp","dbbda4c2b081d61e8a5f81cced0c96a00104ea0a432946d9282c8508acb24e7c.webp","dbcd964559eddc8f65592a4c68e90449440456ebda0aecf341bef34730d05649.webp","dea252683f91d90b7ba0513aea654f85b2a901273e1fdd8c07d96ceaeb3d7769.webp","df30d5605888dd00f5d26f26e404cb3a14b475ea2dff6bd18777f17101a79257.webp","dfdb24fcf388e82e2efdae3c947ba02695bfa72e1e186d93517cf772112a5c92.webp","dff91c80a9c92aa21f34dca5c11d42de067800faae5e2c0ef8f4f1893ded7978.webp","e0d6ef8564bd112215e50b93a62c194720dbc5eb88d5fa5a388b13de9666c88e.webp","e350a3e1f99978d008bb9811964ad4b65e44a6a2f48949188abfe9e8bb85ec8a.webp","e350dc1d27090f235bbc3768a12313fca6676d7792d79f190c2c7c12d77e3c8b.webp","e63893762b91a12853c20770a8b89302cb1cb8f0a44f4c75f4b99cec9469502c.webp","e65e43c942715c9afec8e7e4ceb3601f48f00c74e4b472c2556787629cd7534c.webp","e6b13b9bc494d17b7321058d94f1f63d87cf5af1e8edd5538f33f7b5faf78852.webp","e874bb6933b9d4104a22508f24a3962234c69deea56cfd17bcef0f27032b0db9.webp","e92ff7d45c184d39bf741e0f2446b96961a5028c5b276828e2b9e6978dcee943.webp","ea43ba6a118d973c15f0e0e494eeac987a1c6f67fe9d9ec9b8b3e0612314ac4b.webp","ec28b4abb0d076d94991b212fd2b262a305f38c7cb7bfeb0ed1f70f402e8a0b7.webp","ec551824a341cf74319a6d6eed650b586bf1a933e95de66adc6f4de959d61104.webp","ed3a5f262292a15bb1c2b55572605346836655af007f7a1282ff206e54b3e28b.webp","edf8049d83ead23264c231f78abcdca4dc7ab3a6844d33f94f81811f4bc6f78d.webp","ef01847052dbb5935e2efd872f80e5535b8570eaba72ba9e69752304778e35f7.webp","efad7483bb01868824d7cd84e6f5fec44493fda6b6eb0be861dff5f17dde01bb.webp","f14c3c93580364c9e636e45d801c3773ca449a6fa0362a714f927667a33bb58f.webp","f23b791e91c532775fb7297092a46fedf061a3624981ecce0983ab65a0cec3b1.webp","f3002036ce860db74396ad421b9b864918405c47669b43269590e2884a025537.webp","f4974634d02b48f29dd07eab11898f443b9c25618f080dba431c22cf07b1cd97.webp","f6b02b144fafc3b51db6ba04c7e5f58a578322bcd61a3298753bb38103927cd1.webp","f6b9325d037c900aa24091f51748d51c50df5b89fec1a935a92c7a41bf9cfc3a.webp","f6be1c2acdbbef2b6be70e1b1e43299685509210695e3a53aa9aaaf0a0178f16.webp","f8335112bb476d181f4c2ec9ea113871ea0314c007bd8a342a49184bb6b8b170.webp","f8c8b7c20b23160cddaf12f25bebfd1c2e58822046b94057f0f584ccc8bcc49c.webp","f9b27d7962e7bd0d454124b5846c546f23c2d03c35f965701ebd9bd7a4de9f86.webp","fafbcade69bae90078cb4a289ad6c8e4aae3ab507c7933349d4af9152ee61fb5.webp","fc3858b9697a2805aecd2f1ad9ad9ab1d2b965256e80edc35089d105e33610d8.webp","fceffc48f03448fc15942bf54f8bf49ba614dc2651b0655aaf06235972071183.webp","fddcb8c724e006f32fd61d3f782fd2f9c52fd000ec1af2226fd3f9e1844a63b8.webp","fedc25bfad8ff458253d34e0a6de37908e0dab027b9ab4135b02082c3c32f862.webp","fff7df548b40b8101c035a7f2327eedc4438c6fafa1b417bd8716220aee34fb6.webp"]);
const verifiedOtherCutoutPaths=new Set(["https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/products/6d37ca23-3937-4ee0-ad62-74b297ec59f4.png","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/2b2e2eaa62ae645412a4a61f7c467eef9e81cd8c4bd051048a36625ac351068f.webp","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/8c1297974fce21563d2911f9392b3f961748e9c5f09a45bbad9dd71cabad9a8e.webp","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/b80ce97ab756c1e20ae4e48fcba502b99f3be2f18ce9146232466f584bc39885.webp","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/bb2b81f2186a1aab245682f36ef739e7080c6f11135b5ada99831d8d0a7e015b.webp","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/d36c8b7ea1b250cda928eaf819b90f67f390c1e07154202891f32b12b2cae3dc.webp","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/sit-down/menu-photos/v1/e1e440c64990b7e01024ec8b7041c4a85f96cbf1b9d5454524a5ffb0680cdb4e.webp"]);
const resolvedDishCutouts=new Map(),pendingDishCutouts=new Map();
const cutoutRoot=()=>SB.url+'/storage/v1/object/public/menu-images/';
function menuCutoutPhoto(row){
  const id=String(row.id),source=productPhoto(row);
  if(resolvedDishCutouts.has(id))return resolvedDishCutouts.get(id);
  if(modernMenuCutoutIds.has(id))return cutoutRoot()+'restaurant-menu-modern-cutouts/'+id+'.webp';
  if(menuCutoutIds.has(id))return cutoutRoot()+'restaurant-menu-cutouts/'+id+'.webp';
  if(!source)return '';
  const prefix=cutoutRoot()+'sit-down/cutouts/v1/';
  if(source.startsWith(prefix)&&verifiedLegacyCutoutFiles.has(source.slice(prefix.length)))return source;
  return verifiedOtherCutoutPaths.has(source)?source:'';
}
function dishCutoutCandidates(row){
  const id=String(row.id),known=menuCutoutPhoto(row);
  const urls=[];
  if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
    urls.push(cutoutRoot()+'restaurant-menu-modern-cutouts/'+id+'.webp');
    if(known)urls.push(known);
    urls.push(cutoutRoot()+'restaurant-menu-cutouts/'+id+'.webp');
  }else if(known)urls.push(known);
  return [...new Set(urls)];
}
function probeCutout(url){
  return new Promise(resolve=>{
    const im=new Image();let finished=false;
    const finish=ok=>{if(finished)return;finished=true;clearTimeout(timer);im.onload=im.onerror=null;resolve(ok?url:'');};
    const timer=setTimeout(()=>finish(false),9000);
    im.onload=()=>finish(im.naturalWidth>0);im.onerror=()=>finish(false);im.src=url;
  });
}
let cutoutActive=0;const cutoutQueue=[];
function pumpCutouts(){
  while(cutoutActive<6&&cutoutQueue.length){
    const task=cutoutQueue.shift();cutoutActive++;
    task().finally(()=>{cutoutActive--;pumpCutouts();});
  }
}
function resolveDishCutout(row,{priority=false}={}){
  const id=String(row.id);
  if(resolvedDishCutouts.has(id))return Promise.resolve(resolvedDishCutouts.get(id));
  if(pendingDishCutouts.has(id))return pendingDishCutouts.get(id);
  const result=new Promise(resolve=>{
    const task=async()=>{
      let found='';
      try{for(const url of dishCutoutCandidates(row)){found=await probeCutout(url);if(found)break;}}
      finally{if(found)resolvedDishCutouts.set(id,found);pendingDishCutouts.delete(id);resolve(found);}
    };
    if(priority)cutoutQueue.unshift(task);else cutoutQueue.push(task);
    pumpCutouts();
  });
  pendingDishCutouts.set(id,result);return result;
}
const attemptedMenuCutouts=new Set();let cutoutRedraw=0;
function discoverMenuCutout(row){
  const id=String(row.id);if(cutoutDirectoryComplete||attemptedMenuCutouts.has(id))return;
  attemptedMenuCutouts.add(id);
  const store=selected;
  resolveDishCutout(row).then(src=>{
    if(!src||selected!==store)return;
    if(!cutoutRedraw)cutoutRedraw=requestAnimationFrame(()=>{cutoutRedraw=0;if(selected===store){preview();options();}});
  });
}
function menuArtwork(row){return menuCutoutPhoto(row)||(renderOptions.menuShowOriginalPhotos?productPhoto(row):'');}
async function api(path, opt={}){
  const response=await fetch(SB.url+'/rest/v1/'+path,{signal:AbortSignal.timeout(14000),...opt,headers:{apikey:SB.key,Authorization:'Bearer '+SB.key,'Content-Type':'application/json',...opt.headers}});
  if(!response.ok){const error=new Error('Studio data request failed ('+response.status+').');error.status=response.status;throw error;}
  return response.status===204?null:response.json();
}
function cachedMenu(id) {
  try { const cached=JSON.parse(localStorage.getItem('asgard.catalog.'+id)||'[]');
    return Array.isArray(cached)?cached.filter(r=>r.store_id===id && r.name):[];
  } catch { return []; }
}
function rememberMenu(id,rows) {
  try { localStorage.setItem('asgard.catalog.'+id,JSON.stringify(rows)); } catch {}
}
async function restaurantMenuFile(venue) {
  const response=await fetch(venue.menuFile);
  if(!response.ok)throw Error('The published restaurant menu could not be loaded.');
  const menu=await response.json();
  if(!Array.isArray(menu.rows)||!menu.rows.length)throw Error('No verified menu entries.');
  return menu.rows.map(row=>({...row,store_id:venue.id}));
}
async function isConnectedBranch(venue) {
  const params=new URLSearchParams({p_store_ids:'{'+venue.catalogStoreId+'}'});
  const rows=await api('rpc/studio_palm_coast_editor_locations?'+params);
  // The same chain's catalog ID can be reassigned to an entirely different branch.
  const streetKey=a=>String(a||'').split(',')[0].toLowerCase()
    .replace(/\bdrive\b/g,'dr').replace(/\bparkway\b/g,'pkwy')
    .replace(/\b(?:state highway|state road|highway|hwy|fl)[ -]*(\d+)\b/g,'route$1')
    .replace(/[^a-z0-9]/g,'');
  const streets=[venue.address,venue.catalogAddress].map(streetKey);
  return rows.some(r=>r.id===venue.catalogStoreId && r.is_live===true && r.is_valhalla===false &&
    r.app_surface==='ordinary' && r.menu_type==='sit_down' &&
    /,\s*palm coast\s*,\s*(?:FL|Florida)\b/i.test(r.address) && streets.includes(streetKey(r.address)));
}
async function menuForRoom(venue){
  if(!venue.menuFile)return {rows:await menuItems(venue.id),source:'catalog'};
  if(venue.catalogStoreId){
    try{
      if(await isConnectedBranch(venue)){
        const rows=await menuItems(venue.catalogStoreId);
        if(rows.length)return {rows,source:'catalog'};
      }
    }catch{/* A published branch menu remains available during a directory or catalog outage. */}
  }
  return {rows:await restaurantMenuFile(venue),source:'restaurant'};
}
async function menuItems(id){
  const rows=[]; const columns='id,name,description,price,image_url,category,store_id,section_rank,sort_order';
  for(let offset=0;;offset+=500){
    const params=new URLSearchParams({select:columns,store_id:'eq.'+id,order:'section_rank.asc.nullslast,category,sort_order.asc.nullslast,name,id',limit:'500',offset:String(offset)});
    const batch=await api('products?'+params);
    rows.push(...batch.filter(r=>r.store_id===id && r.name));if(batch.length<500)return rows;
  }
}
function loadDoc(id){return api('studio_designs?'+new URLSearchParams({id:'eq.store_components_'+id,select:'id,data,updated_at',limit:1})).then(rows=>rows[0]||null);}
function localLayoutKey(id){return 'asgard.dining-room.private-layout.v2.'+id;}
function readLocalLayout(id){try{const v=JSON.parse(localStorage.getItem(localLayoutKey(id))||'{}');return Object.fromEntries(Object.entries(v).filter(([k])=>privateLayoutKeys.has(k)));}catch{return {};}}
function saveLocalLayout(id,values,keys){const saved=readLocalLayout(id);for(const k of keys){if(values[k]===undefined)delete saved[k];else saved[k]=values[k];}localStorage.setItem(localLayoutKey(id),JSON.stringify(saved));return saved;}
function backupKey(id){return 'asgard.dining-room.v1.'+id}
function readBackup(id){try{return JSON.parse(localStorage.getItem(backupKey(id))||'null');}catch{return null;}}
function keepBackup(s){try{if(!s.touched.size){localStorage.removeItem(backupKey(s.preset.id));return;}
  localStorage.setItem(backupKey(s.preset.id),JSON.stringify({base:s.base,values:s.values,keys:[...s.touched]}));
}catch{}}
function effective(s){
  const o={...defaultsFor(catalog,s.preset),...s.values};
  const valid=(v,d,lo,hi)=>Number.isFinite(Number(v))?clamp(Number(v),lo,hi):d;
  // Existing room photographs, table controls and menu bindings are retained.
   // Migrate saved spread presets for the one-page reader without writing
   // anything until the owner actually saves.
   const wasSpread=o.menuLayout==='spread';
   o.menuLayout='single';
   if(wasSpread){o.menuHeight=Math.max(Number(o.menuHeight)||34,65);o.menuPosition=100;}
   o.menuDescriptions=false;
   o.menuNameSize=valid(o.menuNameSize,16,10,30);
   o.menuPriceSize=valid(o.menuPriceSize,16,10,30);
   o.menuPhotoSize=valid(o.menuPhotoSize,84,24,190);
   o.menuItemsPerPage=Math.round(valid(o.menuItemsPerPage,4,1,8));
   o.menuNameWeight=Math.round(valid(o.menuNameWeight,600,400,800)/100)*100;
   o.menuPriceWeight=Math.round(valid(o.menuPriceWeight,600,400,800)/100)*100;
   o.menuPhotoSlots=typeof o.menuPhotoSlots==='string'?o.menuPhotoSlots:'{}';
   o.menuTextSlots=typeof o.menuTextSlots==='string'?o.menuTextSlots:'{}';
   o.menuNameColor=/^#[0-9a-f]{6}$/i.test(o.menuNameColor)?o.menuNameColor:'#2a2018';
   o.menuPriceColor=/^#[0-9a-f]{6}$/i.test(o.menuPriceColor)?o.menuPriceColor:'#784528';
   o.menuPhotoLift=valid(o.menuPhotoLift,7,0,32);
   o.menuShadowX=valid(o.menuShadowX,0,-40,40);
   o.menuShadowY=valid(o.menuShadowY,3,-12,40);
   o.menuShadowBlur=valid(o.menuShadowBlur,8,0,30);
   o.menuShadowOpacity=valid(o.menuShadowOpacity,32,0,100);
   o.menuShadowWidth=valid(o.menuShadowWidth,80,25,100);
   o.menuRuneOpacity=valid(o.menuRuneOpacity,9,0,100);
   o.menuRunePieceSize=valid(o.menuRunePieceSize,2,2,150);
   o.menuOrnament=o.menuOrnament!==false;o.menuAccentPhotos=o.menuAccentPhotos!==false;
   o.menuOrnamentColor=/^#[0-9a-f]{6}$/i.test(o.menuOrnamentColor)?o.menuOrnamentColor:'#8e6338';
   o.menuAccentOpacity=valid(o.menuAccentOpacity,85,0,100);o.menuAccentSize=valid(o.menuAccentSize,85,30,100);
   o.menuRuneCount=Math.round(valid(o.menuRuneCount,24,4,36));
   o.menuRuneSpeed=valid(o.menuRuneSpeed,35,0,100);
   o.menuRuneDirection=o.menuRuneDirection==='left'?'left':'right';
   o.menuShowOriginalPhotos=o.menuShowOriginalPhotos===true;
   o.popupPhotoSize=valid(o.popupPhotoSize,100,30,100);
  o.tableHeight=valid(o.tableHeight,42,20,80);
  o.menuHeight=valid(o.menuHeight,34,22,86);
  o.menuPosition=valid(o.menuPosition,92,0,100);
  o.menuTextSize=valid(o.menuTextSize,11,8,20);
  o.menuScale=valid(o.menuScale,100,55,105);
  o.menuTilt=valid(o.menuTilt,14,-15,28);
  return o;
}
function applyBackup(s, remote) {
  const local=phone?null:readBackup(s.preset.id);
  const localSaved=readLocalLayout(s.preset.id);s.base={...remote,...localSaved};s.values={...s.base};s.touched=new Set();
  if(local && Array.isArray(local.keys)){
    for(const k of local.keys.filter(k=>editable.includes(k))){
      s.base[k]=local.base?.[k];
      if(local.values?.[k]===undefined)delete s.values[k];else s.values[k]=local.values[k];
      s.touched.add(k);
    }
  }
  // Owner requested the new artwork size to start at the minimum once.
  // Preserve every other private layout preference and subsequent changes.
  try{const key='asgard.runeSize.v3.'+s.preset.id;if(!localStorage.getItem(key)){s.base.menuRunePieceSize=2;s.values.menuRunePieceSize=2;s.touched.delete('menuRunePieceSize');saveLocalLayout(s.preset.id,s.values,['menuRunePieceSize']);keepBackup(s);localStorage.setItem(key,'1');}}catch{}
}
function syncStatus(){
  const s=selected;$('#save').disabled=!s||!s.ready||!s.touched.size||s.saving;
  if(!s)return;
  if(s.error){status(s.error,true);return;}
  if(s.saving){status('Saving…');return;}
  status(s.touched.size?'Unsaved changes':s.ready?(s.snapshot?'Saved menu catalog':Object.keys(readLocalLayout(s.preset.id)).length?'Private menu layout saved in this browser':'Store settings loaded'):'Loading store…');
}
async function save(){
  const s=selected;if(!s||s.saving||!s.ready||!s.touched.size)return;
  s.saving=true;s.error='';syncStatus();
  const id=s.preset.id, allKeys=[...s.touched],keys=allKeys.filter(k=>!privateLayoutKeys.has(k)),
    localKeys=allKeys.filter(k=>privateLayoutKeys.has(k)),values={...s.values},base={...s.base};
  try{
    let localSaved=readLocalLayout(id);
    if(localKeys.length){
      localSaved=saveLocalLayout(id,values,localKeys);
      for(const k of localKeys){if(s.values[k]===values[k])s.touched.delete(k);if(values[k]===undefined)delete s.base[k];else s.base[k]=values[k];}
      keepBackup(s);
    }
    if(!keys.length)return;
    let saved;
    for(let attempt=0;attempt<3;attempt++){
      const current=await loadDoc(id), remote=settingsIn(current?.data);
      if(changedByOthers(base,remote,values,keys))throw Error('These room settings changed elsewhere. Your edits are kept here. Reload saved settings to compare.');
      const doc=mergeSettings(current?.data,id,values,keys), timestamp=new Date().toISOString();
      const change={data:doc,updated_at:timestamp,updated_by:'dining-room-studio'};
      const params=new URLSearchParams({select:'id,data,updated_at',id:'eq.store_components_'+id});
      if(current)params.set('updated_at','eq.'+current.updated_at);
      try{
        const rows=await api('studio_designs'+(current?'?'+params:''),{method:current?'PATCH':'POST',headers:{Prefer:'return=representation'},
          body:JSON.stringify(current?change:{...change,id:'store_components_'+id,page:'store_components'})});
        if(rows?.[0]){saved=rows[0];break;}
      }catch(err){if(err.status!==409 || attempt===2)throw err;}
    }
    if(!saved)throw Error('A newer edit reached Studio first. Your changes are still here; save again.');
    const remote=settingsIn(saved.data), pending={...s.values};
    for(const k of keys){if(pending[k]===values[k])s.touched.delete(k);}
    s.base={...remote,...localSaved};s.values={...s.base};for(const k of s.touched){if(pending[k]===undefined)delete s.values[k];else s.values[k]=pending[k];}
    keepBackup(s);
  }catch(err){s.error=err.message;}finally{s.saving=false;if(s===selected){renderOptions=effective(s);syncStatus();if(s.error)options();}}
}
function change(patch){
   const s=selected;if(!s)return;
   const layoutKeys=['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRunePieceSize','menuRuneCount','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos','popupPhotoSize','menuOrnament','menuOrnamentColor','menuAccentPhotos','menuAccentOpacity','menuAccentSize'];
   if(s.values.menuLayout==='spread'&&Object.keys(patch).some(k=>layoutKeys.includes(k))){
     patch={menuLayout:'single',menuDescriptions:false,menuHeight:renderOptions.menuHeight,menuPosition:renderOptions.menuPosition,...patch};
   }
  for(const [key,value] of Object.entries(patch)){
    if(!editable.includes(key))continue;
    if(value===undefined)delete s.values[key];else s.values[key]=value;
    if(s.values[key]===s.base[key])s.touched.delete(key);else s.touched.add(key);
  }
  s.error='';renderOptions=effective(s);keepBackup(s);syncStatus();preview();options();if(Object.hasOwn(patch,'storeWeather')||Object.hasOwn(patch,'weatherTown'))manageStoreWeather();
}
function setStoreUrl(id){const url=new URL(location.href);url.searchParams.set('store',id);history.replaceState(null,'',url);}
function existingRow(preset){return {preset,base:{},values:{},touched:new Set(),rows:[],ready:false,catalogReady:false,menuError:'',error:''};}
function menuScope(state){
  const p=state.preset;
  if(state.snapshot)return 'Previously loaded menu on this device';
  if(state.menuSource==='catalog'){
    if(p.branchNote)return p.branchNote;
    return p.catalogStoreId?'Connected Palm Coast store catalog':'';
  }
  if(state.menuSource==='restaurant')return [p.catalogStoreId?'Published menu fallback':'',p.menuScope].filter(Boolean).join(' · ');
  return p.branchNote||(!p.catalogStoreId?p.menuScope:'')||'';
}
function syncMenuOrigin(state){
  const p=state.preset, link=$('#toolsLink');
  $('#place').textContent=[p.address,menuScope(state)].filter(Boolean).join(' · ');
  $('#branchNotice').textContent=p.branchNote||'';
  if(p.menuFile && state.menuSource!=='catalog'){
    link.href=p.menuUrl;link.textContent='Official menu';link.target='_blank';link.rel='noopener';return;
  }
  const id=p.catalogStoreId||p.id;
  link.href='https://olympusmajoris-star.github.io/sleipnir-ai/store-editor.html?'+new URLSearchParams({store:id,type:'sit_down',classic:'1',native:'1',tab:'menu'});
  link.textContent='Classic menu-book tools';link.removeAttribute('target');
}
async function selectStore(preset){
  const ticket=++revision;menuIndex=0;selectedPhotoKey="";
  const s=dataCache.get(preset.id)||existingRow(preset);dataCache.set(preset.id,s);selected=s;renderOptions=effective(s);
  $('#stores').value=preset.id;$('#restaurantName').textContent=preset.name;document.title=preset.name+' · Dining rooms';
  $('#phoneLink').href=(isBooth()?'houligans.html?':'dining-room-studio.html?')+new URLSearchParams({store:preset.id,view:'phone'});
  syncMenuOrigin(s);
  for(const link of document.querySelectorAll('.restaurant-list a')) {
    if(link.dataset.id===preset.id)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  setStoreUrl(preset.id);if($('#dish').open)$('#dish').close();
  preview();options();syncStatus();manageStoreWeather();
  if(s.ready && s.catalogReady)return;
  if(!s.pending){
    function redraw(){
      if(selected!==s)return;
      renderOptions=effective(s);syncMenuOrigin(s);syncStatus();preview();options();manageStoreWeather();
    }
    const cached=(async()=>{
      const snapshot=cachedMenu(preset.catalogStoreId||preset.id);
      if (!snapshot.length || s.liveRows) return;
      s.rows=snapshot;s.catalogReady=true;s.snapshot=true;s.menuError='';redraw();
    })();
    const shared=loadDoc(preset.id).then(doc=>{
      applyBackup(s,settingsIn(doc?.data));s.ready=true;s.error='';redraw();
    }).catch(()=>{s.error='Saved controls could not load. Retry before saving.';redraw();});
    const live=menuForRoom(preset).then(({rows,source})=>{
      s.menuSource=source;
      if(source==='catalog'||!preset.catalogStoreId)rememberMenu(preset.catalogStoreId||preset.id,rows);s.rows=rows;s.liveRows=true;s.catalogReady=true;s.snapshot=false;s.menuError='';redraw();
    }).catch(async()=>{
      await cached.catch(()=>{});
      if(!s.catalogReady)s.menuError='Menu couldn’t load.';
      if(selected===s){syncStatus();options();if(!s.catalogReady)preview();}
    });
    s.pending=Promise.allSettled([shared,live,cached]).finally(()=>{s.pending=null;});
  }
  await s.pending;
  if(ticket===revision)syncStatus();
}
function field(label,control){const box=el('div','field'),lab=el('label','',label);lab.append(control);box.append(lab);return box;}
function dropdown(label,items,value,handler){
  const select=el('select');select.setAttribute('aria-label',label);
  for(const item of items){const option=el('option',null,item.label||item.name);option.value=item.id;option.selected=item.id===value;select.append(option);}
  on(select,'change',()=>handler(select.value));return field(label,select);
}
let draftFrame=0;
function range(label,min,max,key,suffix,{reflow=false,step=1}={}){
  const line=el('div','slider-line'),slider=el('input'),val=el('output','',renderOptions[key]+suffix);
  slider.type='range';slider.min=min;slider.max=max;slider.step=step;slider.value=renderOptions[key];slider.setAttribute('aria-label',label);
  on(slider,'input',()=>{
    renderOptions[key]=+slider.value;val.textContent=slider.value+suffix;
    if(reflow){if(draftFrame)cancelAnimationFrame(draftFrame);draftFrame=requestAnimationFrame(()=>{draftFrame=0;preview();});}
    else visualUpdate();
    if(key==='popupPhotoSize')applyDishPhotoSize();
  });
  on(slider,'change',()=>{if(draftFrame){cancelAnimationFrame(draftFrame);draftFrame=0;}change({[key]:+slider.value});});
  line.append(slider,val);return field(label,line);
}
function toggle(label,key){const wrap=el('label','check'),input=el('input');input.type='checkbox';input.checked=!!renderOptions[key];on(input,'change',()=>change({[key]:input.checked}));wrap.append(input,document.createTextNode(label));return wrap;}
function group(host,title,list,value,handler,swatch){
  host.append(el('h3','section-title',title));const wrap=el('div','group');
  for(const item of list){const b=el('button','choice');b.type='button';b.setAttribute('aria-pressed',String(item.id===value));if(swatch)b.append(swatch(item));b.append(document.createTextNode(item.label));on(b,'click',()=>handler(item.id));wrap.append(b);}
  host.append(wrap);
}
function swatch(color1,color2,cls=''){const s=el('span','chip-swatch '+cls);s.style.background='linear-gradient(115deg,'+color1+' 0% 45%,'+color2+' 100%)';return s;}

 let selectedPhotoKey='';
 let visibleMenuPages=[];
 const photoKey=row=>String(row.id||row.name+'|'+row.category);
 function photoSlots(){
   try{const data=JSON.parse(renderOptions.menuPhotoSlots||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?Object.assign(Object.create(null),data):Object.create(null);}catch{return Object.create(null);}
 }
 function photoSlot(row){
   const override=photoSlots()[photoKey(row)]||{};
   return {enabled:typeof override.enabled==='boolean'?override.enabled:!!menuArtwork(row),
     size:Number.isFinite(Number(override.size))?clamp(Number(override.size),24,190):renderOptions.menuPhotoSize,
     side:override.side==='right'?'right':'left',dx:clamp(Number(override.dx)||0,-350,350),dy:clamp(Number(override.dy)||0,-700,700)};
 }
 function editPhotoSlot(row,patch){
   const slots=photoSlots(),key=photoKey(row);
   slots[key]={...(slots[key]||{}),...patch};
   change({menuPhotoSlots:JSON.stringify(slots)});
 }

 function currentDish(){
   const rows=(visibleMenuPages[menuIndex]?.blocks||[]).filter(b=>b.row).map(b=>b.row);
   if(!rows.some(r=>photoKey(r)===selectedPhotoKey))selectedPhotoKey=rows.length?photoKey(rows[0]):'';
   return rows.find(r=>photoKey(r)===selectedPhotoKey)||null;
 }
 function textSlots(){
   try{const data=JSON.parse(renderOptions.menuTextSlots||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?Object.assign(Object.create(null),data):Object.create(null);}catch{return Object.create(null);}
 }
 function textSlot(row,kind){const v=textSlots()[photoKey(row)]?.[kind]||{};return {dx:clamp(Number(v.dx)||0,-350,350),dy:clamp(Number(v.dy)||0,-700,700)};}
 function editTextSlot(row,kind,patch){const slots=textSlots(),key=photoKey(row),entry=slots[key]||{};slots[key]={...entry,[kind]:{...(entry[kind]||{}),...patch}};change({menuTextSlots:JSON.stringify(slots)});}
 function colorField(label,key){
   const input=el('input');input.type='color';input.value=renderOptions[key];input.setAttribute('aria-label',label);
   on(input,'input',()=>{renderOptions[key]=input.value;for(const n of document.querySelectorAll('.reader-book'))applyMenuText(n);});
   on(input,'change',()=>change({[key]:input.value}));return field(label,input);
 }
 function positionFields(host,row,kind){
   if(!row)return;
   const isImage=kind==='image',v=isImage?photoSlot(row):textSlot(row,kind);
   for(const [axis,label,limit] of [['dx','Left / right',350],['dy','Up / down',700]]){
     const line=el('div','slider-line'),input=el('input'),out=el('output','',Math.round(v[axis])+' px');
     input.type='range';input.min=-limit;input.max=limit;input.step=1;input.value=v[axis];input.setAttribute('aria-label',kind+' '+label);
     on(input,'input',()=>{out.textContent=input.value+' px';const n=document.querySelector('.sit-book-leaf [data-dish-part="'+kind+'"][data-dish-key="'+CSS.escape(photoKey(row))+'"]');if(n){n.style.setProperty(axis==='dx'?'--dish-dx':'--dish-dy',input.value+'px');}});
     on(input,'change',()=>isImage?editPhotoSlot(row,{[axis]:+input.value}):editTextSlot(row,kind,{[axis]:+input.value}));
     line.append(input,out);host.append(field(label,line));
   }
   const reset=el('button','reset','Reset '+kind+' position');on(reset,'click',()=>isImage?editPhotoSlot(row,{dx:0,dy:0}):editTextSlot(row,kind,{dx:0,dy:0}));host.append(reset);
 }
 let suppressDishUntil=0;
 function movableDishPart(node,row,kind,slot){
   node.dataset.dishKey=photoKey(row);node.dataset.dishPart=kind;
   node.classList.add('movable-dish-part');
   node.style.setProperty('--dish-dx',(slot.dx||0)+'px');node.style.setProperty('--dish-dy',(slot.dy||0)+'px');
   if(phone)return;
   node.classList.add('studio-draggable');
   let drag=null;
   on(node,'pointerdown',e=>{
     if(e.button!==0)return;
     e.stopPropagation();selectedPhotoKey=photoKey(row);
     const paper=node.closest('.reader-paper'),bounds=paper?.getBoundingClientRect(),box=node.getBoundingClientRect();
     const sx=bounds&&paper.clientWidth?bounds.width/paper.clientWidth:1,sy=bounds&&paper.clientHeight?bounds.height/paper.clientHeight:1;
     drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:slot.dx||0,startY:slot.dy||0,sx:sx||1,sy:sy||1,bounds,box,moved:false,dx:slot.dx||0,dy:slot.dy||0};
     try{node.setPointerCapture(e.pointerId);}catch{}
     options();
   });
   on(node,'pointermove',e=>{
     if(!drag||e.pointerId!==drag.id)return;e.stopPropagation();
     const x=e.clientX-drag.x,y=e.clientY-drag.y;if(!drag.moved&&Math.abs(x)+Math.abs(y)<5)return;
     drag.moved=true;e.preventDefault();
     const b=drag.bounds,r=drag.box,dx=b?clamp(x,b.left-r.left,b.right-r.right):x,dy=b?clamp(y,b.top-r.top,b.bottom-r.bottom):y;
     drag.dx=clamp(Math.round(drag.startX+dx/drag.sx),-350,350);drag.dy=clamp(Math.round(drag.startY+dy/drag.sy),-700,700);
     node.style.setProperty('--dish-dx',drag.dx+'px');node.style.setProperty('--dish-dy',drag.dy+'px');
   });
   const finish=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;e.stopPropagation();if(d.moved){suppressDishUntil=Date.now()+500;const v={dx:d.dx,dy:d.dy};kind==='image'?editPhotoSlot(row,v):editTextSlot(row,kind,v);}};
   on(node,'pointerup',finish);on(node,'pointercancel',()=>{if(drag){drag=null;preview();options();}});
 }
 function photoInspector(host){
   host.append(el('h3','section-title','Image squares'),el('p','layout-note','Only finished transparent cutouts float and appear in the item popup. Select a dish on the visible page. Drag the image anywhere on the page, or use its size and position sliders. Add or remove squares for the selected dish.'));
   const current=visibleMenuPages[menuIndex],rows=(current?.blocks||[]).filter(b=>b.row).map(b=>b.row);
   if(!rows.length){host.append(el('p','note','No dishes on this page.'));return;}
   if(!rows.some(r=>photoKey(r)===selectedPhotoKey))selectedPhotoKey=photoKey(rows[0]);
   const row=rows.find(r=>photoKey(r)===selectedPhotoKey),slot=photoSlot(row);
   host.append(dropdown('Dish image square',rows.map(r=>({id:photoKey(r),label:r.name})),selectedPhotoKey,value=>{selectedPhotoKey=value;options();}));
   const actions=el('div','layout-presets'),add=el('button','choice',slot.enabled?'Image square added':'+ Add image square'),remove=el('button','choice','Remove image square');
   add.type=remove.type='button';add.disabled=slot.enabled;remove.disabled=!slot.enabled;
   on(add,'click',()=>editPhotoSlot(row,{enabled:true}));on(remove,'click',()=>editPhotoSlot(row,{enabled:false}));actions.append(add,remove);host.append(actions);
   if(slot.enabled){
     const line=el('div','slider-line'),slider=el('input'),value=el('output','',Math.round(slot.size)+' px');
     slider.type='range';slider.min=24;slider.max=190;slider.step=1;slider.value=slot.size;slider.setAttribute('aria-label','Selected image square size');
     on(slider,'input',()=>{value.textContent=slider.value+' px';const slots=photoSlots();slots[photoKey(row)]={...(slots[photoKey(row)]||{}),enabled:true,size:+slider.value};renderOptions.menuPhotoSlots=JSON.stringify(slots);if(draftFrame)cancelAnimationFrame(draftFrame);draftFrame=requestAnimationFrame(()=>{draftFrame=0;preview();});});
     on(slider,'change',()=>{if(draftFrame){cancelAnimationFrame(draftFrame);draftFrame=0;}editPhotoSlot(row,{enabled:true,size:+slider.value});});
     line.append(slider,value);host.append(field('Selected image size',line),
       dropdown('Image position',[{id:'left',label:'Left of name and price'},{id:'right',label:'Right of name and price'}],slot.side,side=>editPhotoSlot(row,{side})));
   }
   if(slot.enabled)positionFields(host,row,'image');
   const reset=el('button','reset','Use default image square');on(reset,'click',()=>{const slots=photoSlots();delete slots[photoKey(row)];change({menuPhotoSlots:JSON.stringify(slots)});});host.append(reset);
 }
function accentInspector(host){
  host.append(el('h3','section-title','Decorative menu accents'),
    toggle('Ornate border & flourishes','menuOrnament'),colorField('Border and flourish color','menuOrnamentColor'),
    toggle('Stationary food decoration','menuAccentPhotos'),
    range('Food accent opacity',0,100,'menuAccentOpacity','%',{reflow:true}),
    range('Food accent size',30,100,'menuAccentSize','%',{reflow:true}),
    el('p','layout-note','Food accents use real catalog cutouts, are non-clickable and only occupy available blank paper.'));
}
function options(){
  if(phone || !selected)return;
  const host=$('#options');host.replaceChildren();
  const scene=sceneFor(), o=renderOptions;
  if(tab==='layout'){
    host.append(el('h3','section-title','Table & menu layout'),el('p','layout-note','Adjust the actual phone view. Table height, book size, vertical position, tilt and typography are independent. Menu layout edits are saved privately in this browser for this restaurant. Existing room controls save as before.'));
     const readable=el('button','choice','Readable single-page menu');
     readable.type='button';
     on(readable,'click',()=>change({menuLayout:'single',menuHeight:65,menuPosition:100,menuTextSize:14,menuDescriptions:false,menuScale:100,menuTilt:8,menuNameSize:16,menuPriceSize:16,menuPhotoSize:84,menuItemsPerPage:4}));
     host.append(readable,
       el('p','layout-note','The menu starts flat. Tap the table or menu to raise it. Scroll down to browse dishes; scroll back to the top and then scroll up again to lower the menu. Turn left or right to change categories.'),
       range('Table height',20,80,'tableHeight','%'),
       range('Menu vertical position (up / down)',0,100,'menuPosition','%'),
       range('Menu height',22,86,'menuHeight','%',{reflow:true}),
       range('Menu width',55,105,'menuScale','%',{reflow:true}),
       range('Menu forward tilt',-15,28,'menuTilt','°'),
       el('p','layout-note','All dishes in a category stay on the same scrollable page.'),
       el('h3','section-title','Name controls'),
       dropdown('Selected dish',(visibleMenuPages[menuIndex]?.blocks||[]).filter(b=>b.row).map(b=>({id:photoKey(b.row),label:b.row.name})),currentDish()?photoKey(currentDish()):'',value=>{selectedPhotoKey=value;options();}),
       range('Dish name size',10,30,'menuNameSize',' px',{reflow:true}),
       range('Dish name weight',400,800,'menuNameWeight','',{reflow:true,step:100}),colorField('Name color','menuNameColor')
     );
     positionFields(host,currentDish(),'name');
     host.append(el('h3','section-title','Price controls'),
       range('Price size',10,30,'menuPriceSize',' px',{reflow:true}),
       range('Price weight',400,800,'menuPriceWeight','',{reflow:true,step:100}),colorField('Price color','menuPriceColor')
     );
     positionFields(host,currentDish(),'price');
     host.append(el('h3','section-title','Default photo size'),
       range('Image square size',24,190,'menuPhotoSize',' px',{reflow:true}),
       range('Popup food artwork size',30,100,'popupPhotoSize','%'),
       toggle('Show original photos while cutouts are pending','menuShowOriginalPhotos')
     );
     photoInspector(host);
     host.append(el('h3','section-title','Floating dishes · all images'),el('p','layout-note','One set of controls moves the height and shadow for every dish together. Individual image position and size are independent.'),
       range('Dish height above paper',0,32,'menuPhotoLift',' px',{reflow:true}),
       range('Shadow left / right',-40,40,'menuShadowX',' px',{reflow:true}),
       range('Shadow up / down',-12,40,'menuShadowY',' px',{reflow:true}),
       range('Shadow blur',0,30,'menuShadowBlur',' px',{reflow:true}),
       range('Shadow opacity',0,100,'menuShadowOpacity','%',{reflow:true}),
       range('Shadow width',25,100,'menuShadowWidth','%',{reflow:true}));
     const all=el('button','choice','Apply height and shadow to all dishes');all.type='button';
     on(all,'click',()=>change(Object.fromEntries(['menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth'].map(k=>[k,renderOptions[k]]))));host.append(all);
     accentInspector(host);
     host.append(el('h3','section-title','Rolling Norse background'),
       toggle('Show Norse artwork','runes'),
       range('Norse opacity',0,100,'menuRuneOpacity','%',{reflow:true}),
       range('Norse artwork size',2,150,'menuRunePieceSize','%',{reflow:true}),
       el('p','layout-note','Full-size artwork is not capped. Larger motifs travel with extra spacing and enter in sequence.'),
       range('Norse pieces at once',4,36,'menuRuneCount','',{reflow:true}),
       range('Rolling speed',0,100,'menuRuneSpeed','%',{reflow:true}),
       dropdown('Rolling direction',[{id:'right',label:'Left to right'},{id:'left',label:'Right to left'}],o.menuRuneDirection,menuRuneDirection=>change({menuRuneDirection})));
  }else if(tab==='scene'){
    const views=catalog.views.filter(v=>Object.hasOwn(scene.views||{},v.id)||v.id===scene.view);
    host.append(el('h3','section-title',scene.label));
    if(views.length>1)host.append(dropdown('View across your table',views,scene.activeView,view=>change({view})));
    if(scene.quietImage && scene.activeView===scene.view)host.append(toggle('Diners and staff','diningGuests'));
  }else if(tab==='menu'){
    group(host,'Menu case and binding',catalog.menus,o.menu,id=>change({menu:id}),m=>swatch(m.cover||m.accent,m.accent,'mini-page'));
    accentInspector(host);
    host.append(toggle('Rolling Norse artwork','runes'),range('Norse opacity',0,100,'menuRuneOpacity','%',{reflow:true}),range('Norse artwork size',2,150,'menuRunePieceSize','%',{reflow:true}),range('Norse pieces at once',4,36,'menuRuneCount','',{reflow:true}),range('Rolling speed',0,100,'menuRuneSpeed','%',{reflow:true}),el('p','layout-note','Book dimensions, tilt, names, prices, image squares and shadow controls are under Layout.'));
  }else if(tab==='table'){
    host.append(dropdown('Table material',catalog.tables,o.table,id=>{const t=idIn(catalog.tables,id);change({table:id,finish:t.finishes[0].id});}));
    const family=idIn(catalog.tables,o.table);group(host,family.label+' finishes',family.finishes,o.finish,id=>change({finish:id}),f=>swatch(f.color,f.accent||f.color));
  }else{
    const town=G.DiningTown.parseTown(o.weatherTown);
    host.append(toggle('Match town weather and time','storeWeather'),el('p','note',G.DiningTown.townLabel(town)),
      G.DiningTown.townPicker(town,value=>change({weatherTown:value})));
    const clock=el('p','note');clock.id='townClock';host.append(clock);
    const report=el('p','note');report.id='weatherReport';host.append(report);
    const manual=el('fieldset','manual-weather');
    manual.disabled=!!o.storeWeather;
    manual.append(dropdown('Outside weather',states.map((label,i)=>({id:weatherIds[i],label})),o.weather,id=>change({weather:id})),range('Intensity',5,100,'intensity','%'),range('Wind direction',-90,90,'wind','°'),range('Wind speed',0,100,'windSpeed','%'),toggle('Patchy window fog','fog'),
      dropdown('Sky appearance',[{id:'original',label:'Photographed sky'},{id:'golden',label:'Golden hour'},{id:'twilight',label:'Twilight'},{id:'night',label:'Night sky'}],o.skyTone,id=>change({skyTone:id})));
    host.append(manual,toggle('Animate weather and sky','motion'),el('h3','section-title','Sky previews'),toggle('Sample Raven message','skyMessage'),toggle('White-hot live-stream black hole','skyStreams'),range('Sky height',0,100,'skyPosition','%'));
    updateWeatherStatus();
  }
  const reset=el('button','reset','Restore this store’s '+({layout:'menu layout',scene:'room',menu:'menu style',table:'table',weather:'weather and sky'}[tab]));
  const keys={layout:['menuLayout','tableHeight','menuHeight','menuPosition','menuScale','menuTilt','menuTextSize','menuDescriptions','menuNameSize','menuPriceSize','menuPhotoSize','menuItemsPerPage','menuPhotoSlots','menuNameWeight','menuPriceWeight','menuTextSlots','menuNameColor','menuPriceColor','menuPhotoLift','menuShadowX','menuShadowY','menuShadowBlur','menuShadowOpacity','menuShadowWidth','menuRuneOpacity','menuRunePieceSize','menuRuneCount','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos','popupPhotoSize','menuOrnament','menuOrnamentColor','menuAccentPhotos','menuAccentOpacity','menuAccentSize'],scene:['scene','view','diningGuests'],menu:['menu','runes','menuRuneOpacity','menuRunePieceSize','menuRuneCount','menuRuneSpeed','menuRuneDirection','menuShowOriginalPhotos','popupPhotoSize','menuOrnament','menuOrnamentColor','menuAccentPhotos','menuAccentOpacity','menuAccentSize'],table:['table','finish'],weather:['weather','fog','intensity','wind','windSpeed','skyPosition','skyStreams','skyMessage','motion','skyTone','storeWeather','weatherTown']}[tab];on(reset,'click',()=>change(Object.fromEntries(keys.map(k=>[k,undefined]))));host.append(reset);
  if(selected.error || selected.menuError){
    const retry=el('button','reset',selected.ready?'Reload saved settings':'Retry loading');
    on(retry,'click',async()=>{const s=selected;if(s.ready && s.touched.size && !confirm('Replace unsaved room edits for this restaurant with the saved settings?'))return;
      if(s.ready){s.touched.clear();s.values={};s.base={};keepBackup(s);}s.ready=false;s.catalogReady=false;await selectStore(s.preset);});host.append(retry);
  }
}
function applyDishPhotoSize(){const d=$('#dish');if(d&&renderOptions)d.style.setProperty('--popup-photo-size',renderOptions.popupPhotoSize+'%');}
function dishDetail(row){
  const content=$('#dishBody');content.replaceChildren(el('h2','',row.name),el('b','',price(row.price)));
  const imageArea=el('div','dish-image-area');content.append(imageArea);
  const known=menuCutoutPhoto(row);
  const im=el('img');im.alt=row.name;im.hidden=!known;if(known)im.src=known;imageArea.append(im);
  const waiting=el('p','dish-image-status','Loading redesigned food image…');waiting.hidden=!!known;imageArea.append(waiting);
  on(im,'error',()=>{im.hidden=true;waiting.hidden=false;});
  resolveDishCutout(row,{priority:true}).then(src=>{if(!imageArea.isConnected)return;if(src){im.src=src;im.hidden=false;waiting.hidden=true;}else{imageArea.remove();}});
  applyDishPhotoSize();
  if(!phone){const size=el('div','dish-artwork-control');size.append(range('Popup food artwork size',30,100,'popupPhotoSize','%'));content.append(size);}
  if(row.description)content.append(el('p','',row.description));
  if(selected.preset.menuFile){
    const note=el('p','note',menuScope(selected));
    const link=el('a','','Official restaurant menu');link.href=selected.preset.menuUrl;link.target='_blank';link.rel='noopener';
    content.append(note, link);
  }
  $('#dish').showModal();
}
function readerFraction(){return 1-clamp(Number(renderOptions.tableHeight)/100,.20,.80);}
function readerGeometry(w,h){
  const width=w*.92*clamp(Number(renderOptions.menuScale)/100,.55,1.05);
  const height=Math.max(1,h*clamp(Number(renderOptions.menuHeight)/100,.22,.86)-8);
  const top=4+Math.max(0,h-height-8)*clamp(Number(renderOptions.menuPosition)/100,0,1);
  return {width,height,top,roomH:h*readerFraction()};
}
function applyMenuText(node){
   const body=clamp(Number(renderOptions.menuTextSize),8,20);
   node.style.setProperty('--reader-text',body+'px');
   node.style.setProperty('--reader-name',renderOptions.menuNameSize+'px');
   node.style.setProperty('--reader-price',renderOptions.menuPriceSize+'px');
   node.style.setProperty('--reader-name-weight',String(renderOptions.menuNameWeight));
   node.style.setProperty('--reader-price-weight',String(renderOptions.menuPriceWeight));
   node.style.setProperty('--reader-name-color',renderOptions.menuNameColor);
   node.style.setProperty('--reader-price-color',renderOptions.menuPriceColor);
   node.style.setProperty('--reader-heading',Math.max(10,body)+'px');
   node.style.setProperty('--reader-photo',renderOptions.menuPhotoSize+'px');
   node.style.setProperty('--dish-lift',renderOptions.menuPhotoLift+'px');
   node.style.setProperty('--shadow-x',renderOptions.menuShadowX+'px');
   node.style.setProperty('--shadow-y',renderOptions.menuShadowY+'px');
   node.style.setProperty('--shadow-blur',renderOptions.menuShadowBlur+'px');
   node.style.setProperty('--shadow-opacity',renderOptions.menuShadowOpacity/100);
   node.style.setProperty('--shadow-width',renderOptions.menuShadowWidth+'%');
   node.style.setProperty('--ornament-color',renderOptions.menuOrnamentColor);
   node.style.setProperty('--accent-opacity',renderOptions.menuAccentOpacity/100);
   node.style.setProperty('--accent-size',renderOptions.menuAccentSize+'%');
   node.style.setProperty('--rune-opacity',renderOptions.menuRuneOpacity/100);
   node.style.setProperty('--rune-size',renderOptions.menuRunePieceSize+'%');
   node.style.setProperty('--rune-duration',Math.max(6,105-renderOptions.menuRuneSpeed)+'s');
   node.style.setProperty('--rune-play',renderOptions.menuRuneSpeed===0?'paused':'running');
   node.style.setProperty('--rune-direction',renderOptions.menuRuneDirection==='left'?'reverse':'normal');
 }
 function readerRow(item,measure=false,spread=false){
   const b=el('button','reader-item reference-item-words single-photo-row');b.type='button';
   if(!measure)b.setAttribute('aria-label',item.name+' '+price(item.price));
   const source=menuArtwork(item),cutout=!!menuCutoutPhoto(item),slot=photoSlot(item);
   if(!measure&&!cutout)discoverMenuCutout(item);
   if(slot.enabled&&(source||!phone)){
     const square=el('span','reader-image-square'+(cutout?' floating-photo':'')+(!source?' missing-image-square':''));
     square.style.setProperty('--dish-square',slot.size+'px');
     if(source){const im=el(measure?'span':'img','reader-food-photo');if(!measure){im.loading='lazy';im.alt=item.name;im.src=source;on(im,'error',()=>im.style.visibility='hidden');}square.append(im);}
     else if(!measure)square.append(el('span','image-square-caption','Image square'));
     if(!measure)movableDishPart(square,item,'image',slot);b.append(square);b.dataset.photoSide=slot.side;
   }
   const words=el('div','reader-words'),heading=el('div','reader-name-line'),cost=price(item.price);
   const title=el('strong','',item.name);heading.append(title);if(!measure)movableDishPart(title,item,'name',textSlot(item,'name'));if(cost){const value=el('b','',cost);heading.append(value);if(!measure)movableDishPart(value,item,'price',textSlot(item,'price'));}
   words.append(heading);b.append(words);
   if(!measure)on(b,'click',()=>{if(Date.now()>suppressDishUntil)dishDetail(item);});return b;
 }
function focusPages(rows,w,h){return categoryPages(rows);}
function setCrop(el,url,r){
  const [l,t,rr,b]=r,ww=rr-l,hh=b-t;
  el.style.backgroundImage='url("'+url+'")';
  el.style.backgroundSize=(100/ww)+'% '+(100/hh)+'%';
  el.style.backgroundPosition=(l/(1-ww)*100)+'% '+(t/(1-hh)*100)+'%';
}
function menuFlourish(){
  const ns='http://www.w3.org/2000/svg',frame=el('div','reader-ornament');frame.setAttribute('aria-hidden','true');
  for(const corner of ['tl','tr','bl','br']){
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 64 64');svg.setAttribute('class','reader-corner '+corner);
    const paths=[
      'M4 58 V17 Q4 4 17 4 H58 M9 39 V19 Q9 9 19 9 H39',
      'M6 36 C24 33 34 20 29 12 C25 6 17 11 20 18 C22 22 27 20 26 16 M36 6 C33 24 20 34 12 29 C6 25 11 17 18 20 C22 22 20 27 16 26',
      'M11 43 C20 40 28 38 35 31 C40 26 43 20 43 11 M13 47 Q28 49 31 37 Q20 35 13 47 M47 13 Q49 28 37 31 Q35 20 47 13',
      'M5 54 Q18 52 21 43 M54 5 Q52 18 43 21'
    ];
    for(const d of paths){const p=document.createElementNS(ns,'path');p.setAttribute('d',d);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.2');p.setAttribute('stroke-linecap','round');svg.append(p);}
    const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx','8');dot.setAttribute('cy','8');dot.setAttribute('r','1.8');dot.setAttribute('fill','currentColor');svg.append(dot);frame.append(svg);
  }
  return frame;
}
function makeFoodAccent(page){
  const box=el('div','reader-food-accent');box.hidden=true;box.setAttribute('aria-hidden','true');
  const head=el('div','reader-accent-title','From the kitchen'),photos=el('div','reader-accent-photos');
  box.append(head,photos,el('div','reader-accent-foot','✧'));
  const localIds=new Set(page.blocks.filter(b=>b.row).map(b=>String(b.row.id)));
  const source=(selected.rows||[]).filter(r=>!localIds.has(String(r.id))&&(menuCutoutPhoto(r)||productPhoto(r)));
  const rank=r=>/burger|quesadilla|steak|pizza|pasta|salmon|chicken|salad|wing|sandwich|taco/i.test(r.name||'')?1:0;
  source.sort((a,b)=>Number(!!menuCutoutPhoto(b))-Number(!!menuCutoutPhoto(a))||rank(b)-rank(a));
  box._load=()=>{
    if(box.dataset.started)return;box.dataset.started='1';
    const seen=new Set(),chosen=[];
    for(const r of source){const cat=r.category||'';if(seen.has(cat))continue;seen.add(cat);chosen.push(r);if(chosen.length===2)break;}
    if(chosen.length<2)for(const r of source){if(chosen.includes(r))continue;chosen.push(r);if(chosen.length===2)break;}
    for(const r of chosen){
      const im=el('img');im.alt='';im.draggable=false;im.hidden=true;photos.append(im);
      const attach=url=>{if(!url||!box.isConnected)return;im.src=url;on(im,'load',()=>{im.hidden=false;box.classList.add('has-photos');});on(im,'error',()=>{im.hidden=true;});};
      const known=menuCutoutPhoto(r);if(known)attach(known);else resolveDishCutout(r).then(attach);
    }
  };
  return box;
}
function syncFoodAccent(content){
  const box=content.parentElement?.querySelector('.reader-food-accent');if(!box)return;
  const last=content.lastElementChild;
  const bottom=last?last.offsetTop+last.offsetHeight:content.clientHeight;
  const free=content.clientHeight-bottom-40;
  box.hidden=free<100||content.scrollHeight>content.clientHeight+3;
  if(!box.hidden){box.style.top=(bottom+12)+'px';box._load?.();}
}
function syncMenuScrollCue(content){
  syncFoodAccent(content);
  const cue=content.parentElement?.querySelector('.reader-scroll-cue');
  if(cue){const more=hasMoreMenuBelow(content.scrollTop,content.scrollHeight,content.clientHeight);cue.hidden=content.clientHeight<=0;const top=content.scrollTop<=2;cue.textContent=more?'More below  ▾':top?'Scroll up to view room  ▴':'End of section';cue.classList.toggle('room-hint',top&&!more);cue.tabIndex=top&&!more?0:-1;cue.setAttribute('aria-hidden',String(!(top&&!more)));}
}
function singlePaperFor(page,idx){
  const o=renderOptions,style=idIn(catalog.menus,o.menu);
  const config=selected.preset.menuCase;
  const chosen=o.menu===selected.preset.menu&&config ? config : {color:style.cover||style.accent,binding:style.binding};
  const right=idx%2===0;
  const url='assets/sit-down/menu/menu-page-'+(right?'right':'left')+'.png.png';
  const coverCrop=right?[.075,.075,.856,.961]:[.226,.077,.958,.945];
  const paperCrop=right?[.089,.093,.824,.920]:[.252,.093,.939,.920];
  const article=el('article','reader-book');article.dataset.readerCategory=page.name;article.dataset.readerStore=selected.preset.id;article.dataset.binding=chosen.binding||'leather';article.style.setProperty('--case',chosen.color||'#392519');applyMenuText(article);
  setCrop(article,url,coverCrop);
  article.append(el('span','reader-case-tint'));
  const paper=el('section','reader-paper reference-menu-paper');setCrop(paper,url,paperCrop);
  const [l,t,r,b]=coverCrop;paper.style.left=(paperCrop[0]-l)/(r-l)*100+'%';paper.style.right=(r-paperCrop[2])/(r-l)*100+'%';
  paper.style.top=(paperCrop[1]-t)/(b-t)*100+'%';paper.style.bottom=(b-paperCrop[3])/(b-t)*100+'%';
  if(o.menuOrnament){paper.classList.add('ornate-paper');paper.append(menuFlourish());}
  if(o.runes){
    const art=['ancient-norse-valknut','ancient-viking-runestone','ancient-viking-carving','ancient-runic-circle'];
    const field=el('div','reader-rune-field');field.setAttribute('aria-hidden','true');
    const count=o.menuRuneCount;
    for(const slot of artworkLaneSlots(count,o.menuRunePieceSize)){
      const {row,col,n,rows,phase,margin}=slot,seed=hash(selected.preset.id+'|'+idx+'|'+row+'|'+col);
      const piece=el('span','reader-rune-piece');
      piece.style.backgroundImage='url("'+SB.url+'/storage/v1/object/public/Vahalla%20bg/'+art[seed%art.length]+'-stockcake.jpg")';
      piece.style.top=((row+.5)*100/rows)+'%';piece.style.left=((col+.5)*100/n)+'%';
      piece.style.setProperty('--piece-delay',String(-phase));
      piece.style.setProperty('--runway-margin',margin+'%');
      field.append(piece);
    }
    paper.append(field);
  }
  const content=el('div','reader-paper-scroll');content.tabIndex=0;content.setAttribute('role','region');content.setAttribute('aria-label',page.name+' menu, scroll vertically for more dishes');
  if(selected.preset.logoUrl){
    const logo=el('img','reader-crest');logo.src=selected.preset.logoUrl;logo.alt=selected.preset.name;
    on(logo,'error',()=>logo.replaceWith(el('div','reader-wordmark',selected.preset.name)));content.append(logo);
  }else content.append(el('div','reader-wordmark',selected.preset.name));
  for(const block of page.blocks){
    if(block.header){content.append(el('h3','reader-section',block.header));continue;}
    content.append(readerRow(block.row));
  }
  if(!page.blocks.length)content.append(el('p','reader-description',selected.catalogReady?'No menu items for this restaurant yet.':selected.menuError||'Loading dishes…'));
  const cue=el('button','reader-scroll-cue','More below  ▾');cue.type='button';cue.hidden=true;cue.setAttribute('aria-hidden','true');on(cue,'click',()=>{if(content.scrollTop<=2&&!hasMoreMenuBelow(content.scrollTop,content.scrollHeight,content.clientHeight)){const plane=content.closest('.sit-book-plane');if(plane)animateSceneReveal(plane,1);}});
  if(o.menuAccentPhotos)paper.append(makeFoodAccent(page));
  paper.append(content,cue);on(content,'scroll',()=>syncMenuScrollCue(content),{passive:true});requestAnimationFrame(()=>syncMenuScrollCue(content));article.append(paper);
  if(['brass-post','field-guide'].includes(chosen.binding))article.append(el('span','reader-rivets'));
  if(chosen.binding==='clipboard')article.append(el('span','reader-clip'));
  article.append(el('span','reader-case-rim'));
  return article;
}
function spreadPaperFor(page,idx){
  const o=renderOptions,style=idIn(catalog.menus,o.menu),config=selected.preset.menuCase;
  const chosen=o.menu===selected.preset.menu&&config?config:{color:style.cover||style.accent,binding:style.binding};
  const book=el('article','book editor-spread');
  book.dataset.binding=chosen.binding||'leather';
  book.style.setProperty('--paper',style.paper||'#f2e5cb');
  book.style.setProperty('--ink',style.ink||'#2a2018');
  book.style.setProperty('--accent',style.accent||'#6a462d');
  book.style.setProperty('--cover',chosen.color||'#503320');
  book.style.setProperty('--book-font','Arial,system-ui,sans-serif');applyMenuText(book);
  for(let side=0;side<2;side++){
    const leaf=el('section','leaf reference-menu-paper');
    if(side===0)leaf.append(el('div','spread-venue',selected.preset.name));
    else leaf.append(el('div','spread-venue spread-venue-blank',' '));
    const content=el('div','spread-content');
    for(const block of page.leaves[side].blocks){
      if(block.header)content.append(el('h3','spread-reader-section',block.header));
      else content.append(readerRow(block.row,false,true));
    }
    if(!page.leaves[side].blocks.length&&side===0)content.append(el('p','reader-description',selected.catalogReady?'No menu items yet.':selected.menuError||'Loading dishes…'));
    leaf.append(content,el('div','page-no',String(idx*2+side+1)));book.append(leaf);
  }
  return book;
}
function paperFor(page,idx){return singlePaperFor(page,idx);}
function observedWeather(properties,now=Date.now()){
  const observed=Date.parse(properties?.timestamp);
  if(!Number.isFinite(observed)||observed>now+600000||now-observed>3*3600000)return null;
  const description=String(properties.textDescription||'').trim();
  const reports=(properties.presentWeather||[]).filter(r=>r&&!/^(?:VC|RE)/i.test(r.rawString||'')).map(r=>r.weather||'');
  const words=(description.replace(/(?:rain|showers?|snow|fog|mist|thunderstorms?) (?:nearby|in (?:the )?vicinity)/ig,'')+' '+reports.join(' ')).toLowerCase();
  if(!words.trim()||/^(?:unknown|unavailable|n\/a)$/i.test(words.trim()))return null;
  const mode=/thunder/.test(words)?'storm':/sleet|ice pellets|freezing rain/.test(words)?'sleet':/snow/.test(words)?(/light|flurr/.test(words)?'flurries':'snow'):/drizzle/.test(words)?'drizzle':/rain|shower/.test(words)?'rain':/fog|mist/.test(words)?'fog':/overcast|mostly cloudy/.test(words)?'overcast':/cloud/.test(words)?'clouds':'clear';
  const speed=properties.windSpeed, highCloud=(properties.cloudLayers||[]).map(layer=>({CLR:0,FEW:20,SCT:45,BKN:75,OVC:100})[layer.amount]).filter(Number.isFinite);
  return {mode,fog:/fog|mist/.test(words),description:description||reports.join(', '),observed,
    source:'National Weather Service · Flagler Executive Airport',cover:highCloud.length?Math.max(...highCloud):undefined,
    windSpeed:Number.isFinite(speed?.value)?speed.value*(String(speed.unitCode).includes('m_s')?3.6:1):undefined,windFrom:properties.windDirection?.value};
}
const weatherTown=()=>G.DiningTown.parseTown(renderOptions?.weatherTown);
const townKey=t=>[t.lat,t.lon,t.zone].join('/');
function currentWeather(){
  if(!renderOptions?.storeWeather || localWeather.key!==townKey(weatherTown()))return null;
  const r=localWeather.reading;return r&&Date.now()-r.observed<3*3600000?r:null;
}
function updateWeatherStatus(){
  if(!renderOptions)return;
  const town=weatherTown(), clock=G.DiningTown.formatTime(town), phase=G.DiningTown.solar(town),live=renderOptions.storeWeather;
  const time=$('#townClock'), report=$('#weatherReport'), label=$('.phone-top-label'),reading=currentWeather();
  if(time)time.textContent=clock+' · '+phase.label;
  if(report){
    report.hidden=!live;
    const age=reading?Math.max(0,Math.round((Date.now()-reading.observed)/60000)):0;
    const reportTime=reading?.issued?'For '+G.DiningTown.formatTime(town,reading.observed)+' · issued '+G.DiningTown.formatTime(town,reading.issued):
      reading?G.DiningTown.formatTime(town,reading.observed)+' ('+(age?age+' min ago':'just now')+')':'';
    const observed=reading?(reading.description||states[weatherIds.indexOf(reading.mode)])+' · '+reading.source+' · '+reportTime:'';
    report.textContent=[observed,localWeather.status].filter(Boolean).join(' · ')||'Checking current conditions…';
  }
  if(label){
    label.textContent=live?[town.name,clock,phase.label,reading?(reading.description||states[weatherIds.indexOf(reading.mode)]):localWeather.status.startsWith('Current weather unavailable')?'Weather unavailable':'Weather pending'].join(' · '):'Table menu';
    if(reading?.credit){
      const link=el('a','weather-credit',reading.credit);link.href='https://creativecommons.org/licenses/by/4.0/';
      link.target='_blank';link.rel='noopener';link.title=reading.credit+' · CC BY 4.0 · adapted as sky and weather effects';
      label.append(' · ',link);
    }
  }
}
async function readTownWeather(town){
  const home=G.DiningTown.home;
  if(town.zone===home.zone && Math.abs(town.lat-home.lat)<.09 && Math.abs(town.lon-home.lon)<.09){
    try{
      const response=await fetch('https://api.weather.gov/stations/KFIN/observations/latest',{headers:{Accept:'application/geo+json'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6500)});
      if(response.ok){const data=await response.json(),r=observedWeather(data.properties);if(r)return r;}
    }catch{/* Open-Meteo covers gaps when the station is unavailable. */}
  }
  return G.DiningTown.conditions(town);
}
async function refreshStoreWeather(force=false){
  if(!selected || !renderOptions.storeWeather || document.hidden)return;
  const town=weatherTown(), key=townKey(town), phase=G.DiningTown.solar(town).tone;
  if(key!==localWeather.key){
    Object.assign(localWeather,{key,checked:0,reading:null,pending:false,status:'',phase:''});
    localWeather.request++;
  }
  const stale=localWeather.reading&&!currentWeather();
  if(stale)localWeather.reading=null;
  if(phase!==localWeather.phase||stale){localWeather.phase=phase;visualUpdate();}
  updateWeatherStatus();
  const now=Date.now(),retryAfter=currentWeather()?15*60000:2*60000;
  if(localWeather.pending || !force&&now-localWeather.checked<retryAfter)return;
  const ticket=++localWeather.request;
  localWeather.pending=true;localWeather.checked=now;localWeather.status='Checking current conditions…';updateWeatherStatus();
  try{
    const reading=await readTownWeather(town);
    if(ticket!==localWeather.request)return;
    localWeather.reading=reading;localWeather.status='';
  }catch{
    if(ticket!==localWeather.request)return;
    localWeather.status=currentWeather()?'Update unavailable. Showing the last report.':'Current weather unavailable. Showing your manual weather.';
  }finally{
    if(ticket===localWeather.request){
      localWeather.pending=false;updateWeatherStatus();visualUpdate();
    }
  }
}
function manageStoreWeather(){
  clearInterval(localWeather.timer);localWeather.timer=0;
  if(renderOptions.storeWeather){
    refreshStoreWeather();localWeather.timer=setInterval(()=>refreshStoreWeather(),60000);
  }else{
    localWeather.request++;Object.assign(localWeather,{key:'',checked:0,reading:null,status:'',pending:false,phase:''});updateWeatherStatus();
    if(!phone)localWeather.timer=setInterval(()=>{if(!document.hidden)updateWeatherStatus();},60000);
  }
}
function polygon(points){return 'polygon('+points.map(([x,y])=>(x*100).toFixed(3)+'% '+(y*100).toFixed(3)+'%').join(',')+')';}
function photoPath(image){return typeof image==='string'&&/^assets\/sit-down\/[a-z\d/_-]+\.webp$/i.test(image)?image:'';}
const materialImages=new Map();
function textureAsset(family){
  if(!materialImages.has(family)){
    const im=new Image();on(im,'load',visualUpdate);im.src='assets/sit-down/surfaces/'+encodeURIComponent(family)+'.webp';
    materialImages.set(family,im);
  }
  return materialImages.get(family);
}
function trace(ctx,shape,w,h){
  if(!shape?.length)return;
  ctx.moveTo(shape[0][0]*w,shape[0][1]*h);
  for(const [x,y] of shape.slice(1))ctx.lineTo(x*w,y*h);ctx.closePath();
}
function paintTable(canvas,scene,preset,o,w,h,ratio){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  const sourceFamily=scene.table, sourceFinish=scene.finish;
  if(o.table===sourceFamily && o.finish===sourceFinish)return;
  const family=idIn(catalog.tables,o.table), f=idIn(family.finishes,o.finish), texture=textureAsset(family.id);
  const shape=scene.tablePolygon||[[0,.6],[1,.6],[1,1],[0,1]];
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.save();ctx.beginPath();trace(ctx,shape,w,h);ctx.clip();
  if(sourceFamily===family.id){
    // Retain the grain, stone flecks and reflections in the photographed material.
    canvas.style.mixBlendMode='color';ctx.globalAlpha=.81;ctx.fillStyle=f.color;ctx.fillRect(0,0,w,h);
  }else{
    canvas.style.mixBlendMode='normal';
    const top=Math.min(...shape.map(p=>p[1]))*h;
    ctx.fillStyle=f.color;ctx.fillRect(0,top,w,h-top);
    if(texture.complete && texture.naturalWidth){
      // Perspective foreshortening: distant rows sample more grain horizontally.
      for(let y=Math.floor(top);y<h;y+=2){
        const depth=clamp((y-top)/Math.max(1,h-top),0,1);
        const sw=texture.naturalWidth*(.98-.24*depth),sy=(depth*(.64+.36*depth))*texture.naturalHeight;
        ctx.drawImage(texture,(texture.naturalWidth-sw)/2,Math.min(texture.naturalHeight-4,sy),sw,3,0,y,w,2.4);
      }
      ctx.globalCompositeOperation='color';ctx.globalAlpha=.74;ctx.fillStyle=f.color;ctx.fillRect(0,top,w,h-top);
      ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=.42;ctx.fillStyle=f.accent||f.color;ctx.fillRect(0,top,w,h-top);
      ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    }else{
      const grad=ctx.createLinearGradient(0,top,w*.3,h);grad.addColorStop(0,f.accent||f.color);grad.addColorStop(.45,f.color);grad.addColorStop(1,f.accent||f.color);ctx.fillStyle=grad;ctx.fillRect(0,top,w,h-top);
    }
    const light=ctx.createLinearGradient(0,top,0,h);light.addColorStop(0,'#2c201e28');light.addColorStop(.2,'#ffedcd14');light.addColorStop(.84,'#33211609');light.addColorStop(1,'#170f1233');ctx.fillStyle=light;ctx.fillRect(0,top,w,h-top);
  }
  ctx.restore();
}
function skyMask(scene){
  return {panes:scene.windows||[],cutouts:scene.cutouts||[],sky:scene.skyWindows||scene.windows||[]};
}
function windowMist(ctx,w,h,t,amount){
  ctx.save();
  for(let i=0;i<16;i++){
    const x=((i*141.7+t*(.5+i%3))%(w*1.6+w*.5))-w*.24,y=h*(.06+(i*37%26)/100);
    const rx=w*(.1+(i%5)*.07),ry=h*(.025+(i%4)*.018);
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const mist=ctx.createRadialGradient(0,0,0,0,0,1);
    mist.addColorStop(0,'rgba(225,233,238,'+amount+')');mist.addColorStop(1,'rgba(225,233,238,0)');ctx.fillStyle=mist;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }ctx.restore();
}
// Seamless bands of multi-scale density move at different speeds behind the window frames.
const cloudTiles=new Map();
function cloudTile(band,dense,tone){
  const night=tone==='night',twilight=tone==='twilight',warm=tone==='golden';
  const key=[band,dense,tone].join('/');
  if(cloudTiles.has(key))return cloudTiles.get(key);
  const tile=document.createElement('canvas');tile.width=384;tile.height=112;
  const ctx=tile.getContext('2d'),img=ctx.createImageData(tile.width,tile.height);
  const values=new Float32Array(64*48);let state=band===0?3571:9437;
  for(let i=0;i<values.length;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;values[i]=state/4294967296;}
  function noise(u,v,cols,rows){
    const x=u*cols,y=v*rows,xi=Math.floor(x),yi=Math.floor(y);
    const dx=x-xi,dy=y-yi,sx=dx*dx*(3-2*dx),sy=dy*dy*(3-2*dy);
    const a=(yi%48)*64,b=((yi+1)%48)*64,i=xi%cols,j=(xi+1)%cols;
    const upper=values[a+i]+(values[a+j]-values[a+i])*sx;
    const lower=values[b+i]+(values[b+j]-values[b+i])*sx;
    return upper+(lower-upper)*sy;
  }
  const shadow=night?[32,43,67]:twilight?[79,77,101]:warm?[112,100,104]:dense?[77,89,104]:[107,130,149];
  const light=night?[135,148,171]:twilight?[204,174,184]:warm?[253,211,169]:[248,247,239];
  for(let y=0;y<tile.height;y++)for(let x=0;x<tile.width;x++){
    const u=x/tile.width,v=y/(tile.height-1);
    const n=.46*noise(u,v,6,3)+.29*noise(u,v+.32,12,7)+.16*noise(u,v+.13,24,13)+.09*noise(u,v+.41,48,24);
    const body=clamp((n-(dense?.21:.34))/(dense?.49:.34),0,1);
    const fade=Math.pow(Math.sin(Math.PI*v),.63);
    const shine=clamp(.11+n*.96+(1-v)*.34-v*.16,0,1);
    const ix=(y*tile.width+x)*4;
    for(let c=0;c<3;c++)img.data[ix+c]=shadow[c]+(light[c]-shadow[c])*shine;
    img.data[ix+3]=255*body*fade;
  }
  ctx.putImageData(img,0,0);cloudTiles.set(key,tile);return tile;
}
function drawCloudBanks(ctx,bounds,t,clouds){
  const {left,top,width,height}=bounds;
  for(let band=0;band<2;band++){
    const sw=width*(band?1.6:2),sh=height*(band?.91:.98);
    const vx=(.014+Math.abs(clouds.wind)*.022)*(band?1.6:1)*clouds.direction;
    const dx=(t*vx*width+sw*(band?.34:.07))%sw;
    const start=left+((dx%sw)+sw)%sw-sw;
    const y=top+height*(band?.13:-.23);
    const tile=cloudTile(band,clouds.dense,clouds.tone);
    ctx.globalAlpha=band?clouds.alpha*.84:clouds.alpha;
    for(let x=start;x<left+width;x+=sw)ctx.drawImage(tile,x,y,sw+.5,sh);
  }
  ctx.globalAlpha=1;
}
function effectLayer(canvas,scene,o,w,h,ratio){
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return ()=>{};
  const mask=skyMask(scene), areas=mask.panes.filter(p=>p.length>=3);
  if(!areas.length)return ()=>{};
  const coords=(mask.sky.length?mask.sky:areas).flat(), minX=Math.min(...coords.map(p=>p[0])), maxX=Math.max(...coords.map(p=>p[0])), minY=Math.min(...coords.map(p=>p[1])), maxY=Math.max(...coords.map(p=>p[1]));
  const observed=currentWeather(),tone=o.storeWeather?G.DiningTown.solar(weatherTown()).tone:o.skyTone;
  const mode=observed?.mode||o.weather,snow=['flurries','snow','sleet'].includes(mode),rain=['drizzle','rain','storm','sleet'].includes(mode);
  const dense=['overcast','storm','rain','snow','sleet','fog'].includes(mode);
  const cloudsOn=mode!=='clear'||observed?.cover>=28,haze=observed?!!observed.fog:!!(o.fog||mode==='fog');
  if(!snow&&!rain&&!cloudsOn&&!haze&&!o.skyStreams&&!o.skyMessage&&tone==='original')return ()=>{};
  const power=observed?clamp(({drizzle:.27,flurries:.30,rain:.72,snow:.80,storm:.97,sleet:.58})[mode]||.54,.05,1):clamp(Number(o.intensity)/100,.05,1);
  const direction=Number.isFinite(observed?.windFrom)?-Math.sin(observed.windFrom*Math.PI/180):Math.sin(Number(o.wind)/180*Math.PI);
  const wind=Number.isFinite(observed?.windSpeed)?clamp(observed.windSpeed/50,0,1):Number(o.windSpeed)/100;
  const skyBounds={left:minX*w,top:minY*h,width:Math.max(1,(maxX-minX)*w),height:Math.max(1,(maxY-minY)*h)};
  const count=Math.round((rain?126:87)*(mode==='flurries'||mode==='drizzle'?.48:1)*(.24+.76*power));
  let seed=hash(scene.id);const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const particles=Array.from({length:count},()=>({x:random(),y:random(),z:random(),a:random()*6.28}));
  const rainyGlass=scene.outdoor!==true && !/patio|terrace|porch|veranda/.test(scene.id);
  const beads=Array.from({length:Math.round(count*.7)},()=>({x:random(),y:random(),size:.35+random()*1.1}));
  const moving=o.motion&&(snow||rain||cloudsOn||o.skyStreams||o.skyMessage)&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,last=0;
  function paint(t){
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);ctx.save();ctx.beginPath();for(const p of areas)trace(ctx,p,w,h);ctx.clip();
    if(mask.cutouts.length){ctx.beginPath();ctx.rect(0,0,w,h);for(const p of mask.cutouts)trace(ctx,p,w,h);ctx.clip('evenodd');}
    // Extend the exposure adjustment across the window, then refine the actual sky separately.
    if(tone!=='original'){
      const outside={daylight:['#c6e2f63c','#ffe0b015'],golden:['#e6963a69','#f6b57c36'],twilight:['#3e416da1','#6a58764f'],night:['#08172bdc','#152436a6']}[tone];
      if(outside){
        const all=areas.flat(),bottom=Math.max(...all.map(p=>p[1]))*h;
        const shade=ctx.createLinearGradient(0,minY*h,0,Math.max(minY*h+1,bottom));
        shade.addColorStop(0,outside[0]);shade.addColorStop(1,outside[1]);ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
      }
    }
    ctx.save();ctx.beginPath();for(const p of mask.sky)trace(ctx,p,w,h);ctx.clip();
    if(tone!=='original'){
      const palette={daylight:['#8ecaf989','#dbedfb28'],golden:['#efad6bb3','#ffd1a167'],twilight:['#515684ba','#dd948855'],night:['#091329ed','#20314fb8']}[tone];
      if(palette){const wash=ctx.createLinearGradient(0,minY*h,0,Math.max(minY*h+1,maxY*h));wash.addColorStop(0,palette[0]);wash.addColorStop(1,palette[1]);ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);}
    }
    if(tone==='night'&&!dense&&!snow&&!rain){
      ctx.fillStyle='#edf2f9a8';for(const dot of particles.slice(0,mode==='clouds'?5:17)){ctx.beginPath();ctx.arc((minX+dot.x*(maxX-minX))*w,(minY+dot.y*(maxY-minY)*.48)*h,.34+.5*dot.z,0,Math.PI*2);ctx.fill();}
    }
    if(dense){ctx.fillStyle=mode==='storm'?'#202c4166':tone==='night'?'#15223556':'#73839143';ctx.fillRect(0,0,w,h);}
    if(cloudsOn)drawCloudBanks(ctx,skyBounds,t,{dense,tone,wind,direction:direction<-.08?-1:1,alpha:dense?.92:.89});
    if(o.skyMessage || o.skyStreams){
      const y=h*(minY+(maxY-minY)*(.12+.7*o.skyPosition/100)),x=(minX+(maxX-minX)*(.52+Math.sin(t*.038)*.27))*w;
      if(o.skyStreams){
        const ringX=o.skyMessage?x+w*.12:x,ringY=y-(o.skyMessage?10:0);ctx.save();ctx.translate(ringX,ringY);ctx.rotate(-.22);
        ctx.fillStyle='#070a0e';ctx.beginPath();ctx.arc(0,0,6.1,0,2*Math.PI);ctx.fill();ctx.strokeStyle='#fff8db';ctx.shadowColor='#ffecbe';ctx.shadowBlur=3;ctx.lineWidth=1;ctx.stroke();
        ctx.beginPath();ctx.ellipse(0,1,13,2.3,0,0,2*Math.PI);ctx.stroke();ctx.restore();
      }
      if(o.skyMessage){ctx.save();ctx.font='600 '+Math.max(10,w*.034)+'px Arial';ctx.textAlign='center';ctx.shadowBlur=3;ctx.shadowColor='#142539';ctx.lineWidth=2;ctx.strokeStyle='#334c5caa';ctx.strokeText('Meet me for dinner.',x,y+4);ctx.fillStyle='#fffaf2';ctx.fillText('Meet me for dinner.',x,y+4);ctx.restore();}
    }
    ctx.restore();
    if(haze)windowMist(ctx,w,h,2,.32);
    if(snow||rain){
      particles.forEach((p,i)=>{
        const flake=snow && (mode!=='sleet'||i%2===0);
        const speed=flake?(9+14*p.z):(90+90*p.z);
        const y=(p.y*(h+30)+t*speed)%(h+30)-15;
        const drift=t*direction*(3+32*wind)*(1+p.z)+(flake?Math.sin(t*.6+p.a)*5:0);
        const x=((p.x*w+drift)%(w+10)+(w+10))%(w+10)-5;
        if(flake){ctx.fillStyle='rgba(246,249,251,'+(.45+p.z*.5)+')';ctx.beginPath();ctx.arc(x,y,.55+1.35*p.z,0,2*Math.PI);ctx.fill();}
        else{ctx.strokeStyle='rgba(220,237,248,'+(.25+p.z*.34)+')';ctx.lineWidth=.55+p.z*.55;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+direction*(2+3*wind),y+3+p.z*6);ctx.stroke();}
      });
      if(rain&&rainyGlass){
        for(const b of beads){const x=b.x*w,y=b.y*h;ctx.fillStyle='#e7f2f575';ctx.beginPath();ctx.ellipse(x,y,b.size*.65,b.size,0,0,Math.PI*2);ctx.fill();}
      }
    }
    ctx.restore();
  }
  function tick(now){frame=0;if(document.hidden||!canvas.isConnected)return;if(now-last>=32){last=now;paint(now/1000+5);}frame=requestAnimationFrame(tick);}
  function visibility(){cancelAnimationFrame(frame);frame=0;if(moving&&!document.hidden)frame=requestAnimationFrame(tick);}
  paint(moving?performance.now()/1000+5:5);if(moving){on(document,'visibilitychange',visibility);visibility();}
  return ()=>{cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);};
}
// The room reveal is a transient shopper gesture, not a saved layout edit.
function setSceneReveal(plane,value){
  const base=plane._menuRoomGeometry;if(!base)return;
  const a=clamp(value,0,1),mix=(x,y)=>x+(y-x)*a;
  plane.dataset.sceneReveal=String(a);
  const pages=plane.querySelector('.sit-book-pages'),band=plane.querySelector('.reader-room-band');
  const {w,h,geometry,roomH,sourceW,sourceH,left,offset,aspect,tilt,tableEdge}=base;
  // Raise the view into a single, full-height original photograph. The image
  // keeps its aspect ratio and covers the entire viewport, with no extra
  // tabletop pasted onto its bottom edge.
  const fullH=Math.max(h,w/aspect),fullW=fullH*aspect;
  band.style.height=mix(roomH,h)+'px';
  for(const layer of band.children){
    layer.style.left=mix(left,(w-fullW)/2)+'px';
    layer.style.top=mix(offset,0)+'px';
    layer.style.width=mix(sourceW,fullW)+'px';
    layer.style.height=mix(sourceH,fullH)+'px';
  }
  if(a===0){
    pages.style.left=((w-geometry.width)/2)+'px';pages.style.top=geometry.top+'px';
    pages.style.transformOrigin='bottom center';
    pages.style.transform='perspective('+Math.max(400,w*1.65)+'px) rotateX('+tilt+'deg)';
  }else{
    // Project the same menu onto the actual tabletop as a flat trapezoid.
    // Both lower corners stay close to the customer while the far edge
    // recedes. Interpolate all four corners instead of pushing the book
    // offscreen with an extreme rotateX.
    const quad=laydownMenuQuad(w,h,geometry,tilt,tableEdge*fullH,a);
    pages.style.left='0px';pages.style.top='0px';pages.style.transformOrigin='top left';
    pages.style.transform='matrix3d('+perspectiveMatrix(quad,w,h,geometry.width,geometry.height).join(',')+')';
  }
  pages.style.pointerEvents=a>.5?'none':'';
  const back=plane.querySelector('.reader-room-back');if(back){back.hidden=false;back.textContent=a>=.4?'↑ Raise menu':'↓ Lower menu';back.setAttribute('aria-label',a>=.4?'Raise menu':'Lower menu to see room');}
  const tap=plane.querySelector('.reader-table-tap');if(tap){tap.hidden=a<.98;tap.style.top=clamp(tableEdge*fullH,0,h*.86)+'px';}
}
function stopSceneAnimation(plane){if(plane._sceneAnimation)cancelAnimationFrame(plane._sceneAnimation);plane._sceneAnimation=0;delete plane.dataset.sceneRevealTarget;}
function animateSceneReveal(plane,target){
  stopSceneAnimation(plane);const from=Number(plane.dataset.sceneReveal)||0;
  if(Math.abs(from-target)<.001||G.matchMedia('(prefers-reduced-motion: reduce)').matches){setSceneReveal(plane,target);return;}
  plane.dataset.sceneRevealTarget=String(target);
  const start=performance.now();
  function frame(now){
    if(!plane.isConnected)return;
    const t=clamp((now-start)/460,0,1),ease=t*t*(3-2*t);
    setSceneReveal(plane,from+(target-from)*ease);
    if(t<1)plane._sceneAnimation=requestAnimationFrame(frame);else stopSceneAnimation(plane);
  }
  plane._sceneAnimation=requestAnimationFrame(frame);
}
function installSceneScroll(viewport,plane){
  const active=()=>Number(plane.dataset.sceneRevealTarget??plane.dataset.sceneReveal)||0;
  const content=()=>plane.querySelector('.sit-book-leaf .reader-paper-scroll');
  const zoomed=()=>Number(viewport.dataset.zoom||1)>1.001;
  let wheelStartedInsideList=false,lastWheel=0,lastDirection=0;
  on(viewport,'wheel',e=>{
    if(e.ctrlKey||zoomed()||Math.abs(e.deltaY)<Math.abs(e.deltaX)*1.15||!e.deltaY)return;
    const now=performance.now(),c=content(),top=c?.scrollTop??0;
    const direction=Math.sign(e.deltaY);
    if(now-lastWheel>160||direction!==lastDirection)wheelStartedInsideList=top>2;
    lastWheel=now;lastDirection=direction;
    // Downward wheel motion is always ordinary list scrolling. A fresh
    // upward gesture at the very top is the only gesture that lowers the book.
    if(e.deltaY>=0||wheelStartedInsideList||!shouldLowerMenu(top,e.deltaY,active()))return;
    e.preventDefault();e.stopPropagation();animateSceneReveal(plane,1);
  },{passive:false,capture:true});
  let gesture=null;
  on(viewport,'touchstart',e=>{
    if(e.touches.length!==1||zoomed()){gesture=null;return;}
    const t=e.touches[0];gesture={x:t.clientX,y:t.clientY,atTop:(content()?.scrollTop??0)<=2,raised:active()<.01};
  },{passive:true});
  on(viewport,'touchmove',e=>{
    if(!gesture||e.touches.length!==1||zoomed()){gesture=null;return;}
    const t=e.touches[0],dx=t.clientX-gesture.x,dy=t.clientY-gesture.y;
    // Finger moving DOWN means scrolling toward the top of the list.
    // Finger moving UP only browses dishes; never lower the book.
    if(!gesture.raised||!gesture.atTop||dy<26||dy<Math.abs(dx)*1.25||!shouldLowerMenu(content()?.scrollTop??0,-dy,active()))return;
    if(e.cancelable)e.preventDefault();
    gesture=null;animateSceneReveal(plane,1);
  },{passive:false});
  const clear=()=>{gesture=null;};on(viewport,'touchend',clear,{passive:true});on(viewport,'touchcancel',clear,{passive:true});
}
function visualUpdate(){
  if(!selected)return;
  const plane=$('#reader .sit-book-plane');if(!plane)return;
  const w=plane.clientWidth,h=plane.clientHeight;if(!w||!h)return;
  const ratio=Math.min(G.devicePixelRatio||1,2),scene=sceneFor(),o=renderOptions;
  const paper=plane.querySelector('.sit-book-pages'),geometry=readerGeometry(w,h),roomH=geometry.roomH;
  paper.style.left=((w-geometry.width)/2)+'px';paper.style.top=geometry.top+'px';paper.style.width=geometry.width+'px';paper.style.height=geometry.height+'px';
  paper.style.transformOrigin='bottom center';paper.style.transform='perspective('+Math.max(400,w*1.65)+'px) rotateX('+o.menuTilt+'deg)';
  paper.querySelectorAll('.reader-paper-scroll').forEach(syncMenuScrollCue);

  // Independent foreground: raising the tabletop occludes the fixed camera
  // view rather than resizing the room. Keep the original photo aspect ratio
  // and project the windows/weather in precisely the same coordinate space.
  const edge=(scene.tablePolygon||[]).map(p=>p[1]).filter(y=>y<.85);
  const roomEdge=clamp(edge.length?Math.min(...edge):.59,.40,.75);
  const tableEdge=clamp(edge.length?Math.max(...edge):.59,.40,.75);
  const band=plane.querySelector('.reader-room-band'),photo=band.querySelector('.reader-room-photo');
  const aspect=photo.naturalWidth&&photo.naturalHeight?photo.naturalWidth/photo.naturalHeight:2/3;
  const topCrop=.035;
  // Use one fixed camera for the reference and raised-table positions.
  // A very low table may need a proportional camera crop to expose enough
  // real room pixels; never stretch the image or invent a second tabletop.
  const fixedH=Math.max(w/aspect,h*.58/(roomEdge-topCrop));
  const sourceH=Math.max(fixedH,roomH/(roomEdge-topCrop)),sourceW=sourceH*aspect;
  const offset=-sourceH*topCrop,left=(w-sourceW)/2;
  band.style.height=roomH+'px';
  for(const layer of band.children){
    layer.style.left=left+'px';layer.style.right='auto';layer.style.top=offset+'px';
    layer.style.width=sourceW+'px';layer.style.height=sourceH+'px';
  }

  // The foreground is independently cropped from the photographed tabletop.
  // Scale uniformly to cover its available area; the room never inherits
  // the table's transformation. Surface finishes use the same source space.
  const lower=plane.querySelector('.reader-table-band'),lowerH=h-roomH;
  const lowerSourceH=Math.max(w/aspect,lowerH/(1-tableEdge)),lowerSourceW=lowerSourceH*aspect;
  lower.style.top=roomH+'px';lower.style.height=lowerH+'px';
  for(const layer of lower.children){
    layer.style.left=((w-lowerSourceW)/2)+'px';layer.style.right='auto';
    layer.style.top=(-lowerSourceH*tableEdge)+'px';
    layer.style.width=lowerSourceW+'px';layer.style.height=lowerSourceH+'px';
  }
  paintTable(lower.querySelector('.surface'),scene,selected.preset,o,lowerSourceW,lowerSourceH,ratio);
  if(weatherStop)weatherStop();weatherStop=effectLayer(band.querySelector('.sky-canvas'),scene,o,sourceW,sourceH,ratio);
  plane._menuRoomGeometry={w,h,geometry,roomH,sourceW,sourceH,left,offset,aspect,tableEdge,tilt:o.menuTilt};setSceneReveal(plane,Number(plane.dataset.sceneReveal)||0);
}
function preview(){
  if(!selected||!catalog)return;
  if(weatherStop){weatherStop();weatherStop=null;}if(resize){resize.disconnect();resize=null;}
  const body=$('#reader'),bar=$('#bar');
  const previousArticle=body.querySelector('.sit-book-leaf .reader-book');
  const previousContent=previousArticle?.querySelector('.reader-paper-scroll');
  const previousScroll=previousContent?{store:previousArticle.dataset.readerStore,category:previousArticle.dataset.readerCategory,top:previousContent.scrollTop,reveal:Number(body.querySelector('.sit-book-plane')?.dataset.sceneRevealTarget??body.querySelector('.sit-book-plane')?.dataset.sceneReveal)||0}:null;
  body.replaceChildren();bar.replaceChildren();
  const pages=focusPages(selected.rows,body.clientWidth||390,body.clientHeight||650);visibleMenuPages=pages;
  menuIndex=clamp(menuIndex,0,pages.length-1);
  G.SitDownBook.mount({body,root:bar,pages,current:menuIndex,tilt:0,memoryKey:'dining:'+selected.preset.id,makePage:i=>paperFor(pages[i],i,i===0),onPage:i=>{const old=body.querySelector('.sit-book-plane');if(old){stopSceneAnimation(old);old.dataset.sceneReveal='0';}menuIndex=i;selectedPhotoKey='';preview();options();}});
  const pick=el('select','section-picker');pick.setAttribute('aria-label','Menu sections');const seen=new Set(),placeholder=el('option','','Sections');placeholder.value='';placeholder.selected=true;placeholder.disabled=true;pick.append(placeholder);
  pages.forEach((p,i)=>{for(const section of p.sectionLinks||p.labels||[p.name]){if(!section||seen.has(section))continue;seen.add(section);const opt=el('option','',section);opt.value=String(i);pick.append(opt);}});
  on(pick,'change',()=>{const old=body.querySelector('.sit-book-plane');if(old){stopSceneAnimation(old);old.dataset.sceneReveal='0';}menuIndex=Number(pick.value);selectedPhotoKey='';preview();options();});bar.firstElementChild.prepend(pick);
  const plane=body.querySelector('.sit-book-plane'),scene=sceneFor(),src=photoPath(renderOptions.diningGuests===false && scene.activeView===scene.view && scene.quietImage?scene.quietImage:selectedArtwork(selected.preset,scene));
  const photo=el('img','room-photo');photo.alt=scene.label+', seen from your table';photo.draggable=false;
  if(src)photo.src=src;
  on(photo,'error',()=>{const fallback=photoPath(scene.image);if(fallback && photo.getAttribute('src')!==fallback)photo.src=fallback;else if(selected)status('That dining-room photograph could not load. The store menu is available.',true);});
  const surface=el('canvas','surface'),effects=el('canvas','sky-canvas');surface.setAttribute('aria-hidden','true');effects.setAttribute('aria-hidden','true');
  const layers=[photo];
  if(scene.tableFront && scene.activeView===scene.view && renderOptions.diningGuests!==false){
    // The guest's tabletop occludes diners across the aisle independently of changes to the room photograph.
    const front=el('img','room-table-front');front.alt='';front.draggable=false;front.src=photoPath(scene.tableFront);
    front.style.clipPath=polygon(scene.tablePolygon);layers.push(front);
  }
  const band=el('div','reader-room-band'),bandPhoto=photo.cloneNode(true);bandPhoto.alt='';bandPhoto.className='room-photo reader-room-photo';
  if(src)bandPhoto.src=src;
  on(bandPhoto,'error',()=>{const f=photoPath(scene.image);if(f&&bandPhoto.getAttribute('src')!==f)bandPhoto.src=f;});
  band.append(bandPhoto,effects);
  const lower=el('div','reader-table-band');lower.append(...layers);
  lower.append(surface);plane.prepend(lower,band);
  const returnButton=el('button','reader-room-back','↓ Lower menu');returnButton.type='button';returnButton.setAttribute('aria-label','Lower menu to see room');on(returnButton,'click',()=>animateSceneReveal(plane,Number(plane.dataset.sceneRevealTarget??plane.dataset.sceneReveal)>=.4?0:1));plane.append(returnButton);
  const tableTap=el('button','reader-table-tap');tableTap.type='button';tableTap.hidden=true;tableTap.setAttribute('aria-label','Tap table or menu to raise menu');on(tableTap,'click',()=>animateSceneReveal(plane,0));plane.append(tableTap);
  installSceneScroll(body.querySelector('.sit-book-viewport'),plane);
  resize=new ResizeObserver(visualUpdate);resize.observe(plane);visualUpdate();
  const currentArticle=body.querySelector('.sit-book-leaf .reader-book');
  const sameStore=previousScroll&&currentArticle?.dataset.readerStore===previousScroll.store;
  setSceneReveal(plane,sameStore?previousScroll.reveal:1);
  if(previousScroll && currentArticle?.dataset.readerStore===previousScroll.store && currentArticle.dataset.readerCategory===previousScroll.category){
    const currentContent=currentArticle.querySelector('.reader-paper-scroll');if(currentContent){currentContent.scrollTop=previousScroll.top;syncMenuScrollCue(currentContent);}
  }
}
async function start(){
  if(!booth && query.get('store')===originalBoothId){
    const url=new URL('houligans.html',location.href);url.search=location.search;location.replace(url);return;
  }
  if(phone)document.body.classList.add('phone-only');
  if(query.get('embed')==='1'||window.self!==window.top)document.body.classList.add('studio-embedded');
  on(document,'visibilitychange',()=>{if(!document.hidden && renderOptions){updateWeatherStatus();refreshStoreWeather();}});
  on($('#save'),'click',save);on($('#closeDish'),'click',()=>$('#dish').close());
  on($('#dish'),'click',e=>{if(e.target===$('#dish'))$('#dish').close();});
  for(const b of document.querySelectorAll('[data-tab]'))on(b,'click',()=>{
    tab=b.dataset.tab;for(const other of document.querySelectorAll('[data-tab]'))other.setAttribute('aria-pressed',String(other===b));options();
  });
  const [response]=await Promise.all([fetch('dining-room-catalog.json'),loadMenuCutoutIds()]);if(!response.ok)throw Error('The dining room catalog could not be loaded.');
  catalog=await response.json();if(booth)catalog=booth.configure(catalog);
  if(!catalog.stores?.length||!catalog.scenes?.length||!catalog.menus?.length||!catalog.tables?.length)throw Error('The Palm Coast dining room catalog is empty.');
  const choices=[...catalog.stores].sort((a,b)=>a.name.localeCompare(b.name));
  const venues=[...choices];
  if(!booth)venues.push({id:originalBoothId,name:'Houligan’s Palm Coast'});
  venues.sort((a,b)=>a.name.localeCompare(b.name));
  const directory=$('.room-directory'),links=$('.restaurant-list');
  directory.querySelector('summary').textContent='All '+venues.length+' Palm Coast restaurants';
  directory.open=false;
  for(const venue of venues){
    const link=el('a','',venue.name);
    link.dataset.id=venue.id;
    const path=venue.id===originalBoothId?'houligans.html':'dining-room-studio.html';
    link.href=path+'?'+new URLSearchParams({store:venue.id});
    links.append(link);
  }
  for(const store of venues){const option=el('option','',store.name);option.value=store.id;$('#stores').append(option);}
  $('#stores').disabled=false;on($('#stores'),'change',()=>{const match=venues.find(s=>s.id===$('#stores').value);if(!match)return;
    if(!booth && match.id===originalBoothId){const url=new URL('houligans.html',location.href);url.search=location.search;url.searchParams.set('store',originalBoothId);location.assign(url);return;}
    if(booth && match.id!==booth.id){const url=new URL('dining-room-studio.html',location.href);url.search=location.search;url.searchParams.set('store',match.id);location.assign(url);return;}
    selectStore(match);});
  const requested=query.get('store')||booth?.id, current=choices.find(s=>s.id===requested || (requested && s.catalogStoreId===requested));
  if(requested && !current){
    // Never open a design or fetch catalog items for a restaurant outside this roster.
    document.body.classList.remove('phone-only');
    const select=$('#stores'), blank=el('option','','Choose a Palm Coast restaurant');blank.value='';blank.selected=true;select.prepend(blank);
    $('#restaurantName').textContent='Choose a restaurant';$('#bootError').hidden=false;$('#bootError').textContent='Choose a regular Palm Coast restaurant from the Studio directory to open its room.';
    on(select,'change',()=>{$('#bootError').hidden=true;},{once:true});status('Select a Palm Coast restaurant'); 
  }else await selectStore(current||choices.find(s=>/Outback Steakhouse/i.test(s.name))||choices[0]);
}
start().catch(error=>{status(error.message,true);$('#bootError').hidden=false;$('#bootError').textContent=error.message;});
})(typeof window==='undefined'?globalThis:window);

// Original procedural 3D shopping prototype. No manufacturer-specific geometry or fitment claims.
const $=id=>document.getElementById(id), E=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const names={
 'head-gasket':'Cylinder head gasket','spark-plug':'Spark plugs','ignition-coil':'Ignition coils','oil-filter':'Oil filter','air-filter':'Engine air filter','alternator':'Alternator','starter':'Starter','water-pump-gasket':'Water pump gasket','timing-gasket':'Timing tensioner gasket','intake-gasket':'Intake manifold gasket','exhaust-gasket':'Exhaust manifold gasket','cam-sensor':'Camshaft position sensor','crank-sensor':'Crankshaft position sensor','valve-cover-gasket':'Valve cover gasket','oil-pan-gasket':'Oil pan gasket','injector-harness':'Fuel injector wiring harness','oil-sensor':'Oil level sensor'
};
const systems={
 'head-gasket':'internal','spark-plug':'ignition','ignition-coil':'ignition','oil-filter':'oil','air-filter':'air','alternator':'electric','starter':'electric','water-pump-gasket':'cooling','timing-gasket':'cooling','intake-gasket':'air','exhaust-gasket':'air','cam-sensor':'sensor','crank-sensor':'sensor','valve-cover-gasket':'internal','oil-pan-gasket':'oil','injector-harness':'air','oil-sensor':'sensor'
};
let catalog={},popGeneration=0,stopMotion=()=>{},focusPart=()=>{},geometryReady=false;
let store=null, catalogConnected=false;
const usd=v=>Number.isFinite(Number(v))&&v!==null?'$'+Number(v).toFixed(2):'Price not provided';
function priceOf(k){const ps=(catalog[k]||[]).map(x=>Number(x.price)).filter(x=>Number.isFinite(x)&&x>0);return ps.length?(ps.length>1?'From ':'')+usd(Math.min(...ps)):'View catalog';}
function photo(url,alt){const n=E('img');if(typeof url==='string'&&/^https?:\/\//i.test(url)){n.src=url;n.alt=alt;n.loading='lazy';n.onerror=()=>{n.removeAttribute('src');n.alt='Photo unavailable';};}return n;}
function renderList(){const term=$('search').value.toLowerCase(),sys=$('system').value;const list=$('list');list.replaceChildren();for(const [k,label] of Object.entries(names)){if(sys!=='all'&&systems[k]!==sys)continue;const rows=catalog[k]||[];if(catalogConnected&&!rows.length)continue;if(term&&!label.toLowerCase().includes(term)&&!rows.some(p=>p.name.toLowerCase().includes(term)))continue;const b=E('button','part-row');b.type='button';const c=E('div','copy');c.append(E('b','',label),E('span','',catalogConnected?rows.length+' catalog option'+(rows.length===1?'':'s'):'Connect catalog for details'));if(rows.length)b.append(photo(rows[0].image_url,label));b.append(c,E('strong','',catalogConnected?priceOf(k):''));b.onclick=()=>{if(geometryReady){focusPart(k);for(const n of list.querySelectorAll('.part-row'))n.classList.remove('selected');b.classList.add('selected');}else openPart(k);};list.append(b);}if(!list.children.length)list.append(E('p','product-note','No matching catalog components in this view.'));}
function renderProducts(key,rows,note){const body=$('productBody');body.replaceChildren(E('p','product-note',note+' Exact vehicle fitment and current stock are unverified. Catalog samples only.'));for(const p of rows){const row=E('article','product'),copy=E('div');copy.append(E('h3','',p.full_name||p.name),E('div','price',usd(p.price)),E('p','',p.category||''));if(p.description){const d=E('details'),summary=E('summary','','Product description');d.append(summary,E('p','',p.description));copy.append(d);}copy.append(E('small','','Catalog product ID: '+p.id));row.append(photo(p.image_url,p.name),copy);body.append(row);}if(!rows.length)body.append(E('p','product-note','No catalog match is linked to this reference component.'));}
async function openPart(key){stopMotion();const gen=++popGeneration;const rows=catalog[key]||[];$('partTitle').textContent=names[key]||'Reference component';
 if(!catalogConnected){$('productBody').replaceChildren(E('p','product-note','Connect the Studio owner account to view real Advance catalog details and pricing.'));const b=E('button','primary','Connect Advance catalog');b.onclick=async()=>{if(await loadCatalog())openPart(key);};$('productBody').append(b);}
 else renderProducts(key,rows,'Advance Auto Parts catalog linked by component type.');
 if(!$('productDialog').open)$('productDialog').showModal();
 if(!catalogConnected||!rows.length)return;
 try{const ids=rows.map(p=>p.id).filter(x=>/^[a-f0-9-]{36}$/i.test(x));if(!ids.length)return;const q=new URLSearchParams({select:'id,name,full_name,description,price,image_url,category',store_id:'eq.'+store,id:'in.('+ids.join(',')+')'});const fresh=await window.StudioJobs.request('/rest/v1/products?'+q,{auth:true});if(gen!==popGeneration||!$('productDialog').open)return;catalog[key]=fresh;renderProducts(key,fresh,'Refreshed from the live product catalog.');renderList();}catch(e){/* Keep the last authenticated result; no public fallback. */}}
$('closeDialog').onclick=()=>$('productDialog').close();
$('productDialog').addEventListener('close',()=>popGeneration++);
$('search').addEventListener('input',renderList);
$('system').addEventListener('change',renderList);
const patterns={'head-gasket':'%cylinder head gasket%','spark-plug':'%spark plug%','ignition-coil':'%ignition coil%','oil-filter':'%engine oil filter%','air-filter':'%engine air filter%','alternator':'%alternator:%','starter':'%starter:%','water-pump-gasket':'%water pump gasket%','timing-gasket':'%timing chain tensioner gasket%','intake-gasket':'%intake manifold gasket%','exhaust-gasket':'%exhaust manifold gasket%','cam-sensor':'%camshaft position sensor%','crank-sensor':'%crankshaft position sensor%','valve-cover-gasket':'%valve cover gasket%','oil-pan-gasket':'%oil pan gasket%','injector-harness':'%fuel injector wiring harness%','oil-sensor':'%engine oil level sensor%'};
let connecting=false;
async function loadCatalog(){
 if(connecting)return false;connecting=true;$('connectCatalog').disabled=true;$('catalogState').textContent='Connecting to the owner catalog…';
 try{if(!window.StudioJobs)throw Error('Owner connection unavailable');await window.StudioJobs.connect();const stores=await window.StudioJobs.request('/rest/v1/stores?'+new URLSearchParams({select:'id',name:'eq.Advance Auto Parts (PC Pkwy)',limit:'1'}),{auth:true});if(!stores?.length)throw Error('Advance store not found');store=stores[0].id;
 const data={};const opts=Object.entries(patterns);for(let i=0;i<opts.length;i+=4){await Promise.all(opts.slice(i,i+4).map(async([key,pattern])=>{const q=new URLSearchParams({select:'id,name,full_name,description,price,image_url,category',store_id:'eq.'+store,name:'ilike.'+pattern,price:'gt.0',image_url:'not.is.null',order:'sort_order.asc.nullslast,name.asc',limit:'6'});data[key]=await window.StudioJobs.request('/rest/v1/products?'+q,{auth:true});}));}
 catalog=data;catalogConnected=true;renderList();$('catalogState').textContent=Object.values(catalog).flat().length+' live catalog sample products linked by type · fitment and stock not verified.';$('connectCatalog').textContent='Refresh Advance catalog';return true;
 }catch(e){$('catalogState').textContent=e.message||'Could not connect to catalog.';return false;}finally{connecting=false;$('connectCatalog').disabled=false;}}
$('connectCatalog').onclick=loadCatalog;renderList();
if(window.StudioJobs?.current())loadCatalog();
const appearanceIds=['tintEnabled','tintColor','tintIntensity','tagSize','tagColor','tagText'];
function updateAppearance(){const tag=$('tags');tag.style.setProperty('--tag-bg',$('tagColor').value);tag.style.setProperty('--tag-text',$('tagText').value);tag.style.setProperty('--tag-scale',Number($('tagSize').value)/100);try{localStorage.setItem('engine-lab-appearance-v1',JSON.stringify(Object.fromEntries(appearanceIds.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))));}catch(_){}}
try{const prefs=JSON.parse(localStorage.getItem('engine-lab-appearance-v1')||'{}');for(const id of appearanceIds){if(prefs[id]===undefined)continue;if($(id).type==='checkbox')$(id).checked=!!prefs[id];else $(id).value=prefs[id];}}catch(_){}
for(const id of appearanceIds)$(id).addEventListener('input',updateAppearance);updateAppearance();
try{
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
 build3D(T);
}catch(error){console.error(error);$('sceneStatus').textContent='3D unavailable';$('fail').hidden=false;for(const id of ['explode','freeze','separation','reassemble','flick','hideSelected','isolate','restore','reset','rotateX','rotateY','rotateZ','showTags','showReference'])$(id).disabled=true;}
function build3D(T){
 const host=$('canvasHost'),view=$('scene'),tags=$('tags');
 let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){renderer=makeSoftwareRenderer(T);}
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.45;host.append(renderer.domElement);
 const camera=new T.PerspectiveCamera(37,1,.1,100);camera.position.set(8,5.6,8.5);camera.lookAt(0,0,0);
 const world=new T.Scene(),root=new T.Group();world.add(root);
 world.add(new T.HemisphereLight(0xc4e0ff,0x4a3d31,2.25));
 for(const [p,c,intensity] of [[[5,8,6],0xfff5dc,4.5],[[-5,3,-4],0x8bbdff,3.4],[[0,-3,6],0x8c9db6,1.4]]){const l=new T.DirectionalLight(c,intensity);l.position.set(...p);world.add(l);}
 const materials={
  cast:new T.MeshStandardMaterial({color:0x88949e,metalness:.68,roughness:.38}),
  machined:new T.MeshStandardMaterial({color:0xc0c7c9,metalness:.82,roughness:.28}),
  dark:new T.MeshStandardMaterial({color:0x252e36,metalness:.45,roughness:.4}),
  black:new T.MeshStandardMaterial({color:0x141a20,metalness:.15,roughness:.66}),
  steel:new T.MeshStandardMaterial({color:0x656e76,metalness:.85,roughness:.32}),
  copper:new T.MeshStandardMaterial({color:0xb87943,metalness:.78,roughness:.4}),
  ceramic:new T.MeshStandardMaterial({color:0xece9df,metalness:0,roughness:.28}),
  rubber:new T.MeshStandardMaterial({color:0x17191b,roughness:.85}),
  gasket:new T.MeshStandardMaterial({color:0x7f8c94,metalness:.5,roughness:.5,side:T.DoubleSide}),
  filter:new T.MeshStandardMaterial({color:0x2a3036,metalness:.5,roughness:.35}),
  amber:new T.MeshStandardMaterial({color:0xb79c5a,metalness:.12,roughness:.72})
 };
 const parts=[],byKey=new Map(),ray=new T.Raycaster(),pointer=new T.Vector2(),nodes=[];
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 function mesh(parent,g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new T.Mesh(g,m.clone());o.userData.baseColor=o.material.color.clone();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o;}
 const box=(p,x,y,z,w,h,d,m)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const cyl=(p,x,y,z,r,h,m,rx=0,rz=0,r2=r,seg=32)=>mesh(p,new T.CylinderGeometry(r,r2,h,renderer.isSoftware?Math.min(seg,16):seg),m,x,y,z,rx,0,rz);
 const tor=(p,x,y,z,r,t,m,rx=0,ry=0)=>mesh(p,new T.TorusGeometry(r,t,renderer.isSoftware?5:10,renderer.isSoftware?24:56),m,x,y,z,rx,ry);
 function pipe(p,pts,r,m){const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)));return mesh(p,new T.TubeGeometry(curve,renderer.isSoftware?18:40,r,renderer.isSoftware?7:12,false),m);}
 function bolt(p,x,y,z,s=.08){cyl(p,x,y,z,s,.06,materials.steel,0,0,s,6);cyl(p,x,y-.045,z,s*.56,.08,materials.machined);}
 function plate(p,w,d,h,holes,mat){const sh=new T.Shape(),r=.12;sh.moveTo(-w/2+r,-d/2);sh.lineTo(w/2-r,-d/2);sh.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);sh.lineTo(w/2,d/2-r);sh.quadraticCurveTo(w/2,d/2,w/2-r,d/2);sh.lineTo(-w/2+r,d/2);sh.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);sh.lineTo(-w/2,-d/2+r);sh.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
  for(const [x,z,radius] of holes){const h=new T.Path();h.absarc(x,-z,radius,0,Math.PI*2,true);sh.holes.push(h);}
  const geo=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false,curveSegments:renderer.isSoftware?12:30});return mesh(p,geo,mat,0,-h/2,0,-Math.PI/2);}
 const bore=[-1.35,-.45,.45,1.35],holes=bore.map(x=>[x,0,.36]);
 function add(name,key,sys,pos,dir,build){const g=new T.Group();g.position.set(...pos);root.add(g);const item={name,key,sys,group:g,base:V(...pos),direction:V(...dir),hidden:false,offset:V(),tag:null};g.userData.part=item;build(g);g.traverse(o=>{if(o.isMesh){o.userData.part=item;nodes.push(o);}});parts.push(item);if(key){byKey.set(key,item);const b=E('button','part-tag');b.type='button';b.append(E('span','',names[key]||name),E('strong','',priceOf(key)));b.onclick=()=>{focusPart(key);openPart(key);};tags.append(b);item.tag=b;}return item;}
 // Cylinder block: open bores, machined deck, cast ribs and bolt points.
 add('Cylinder block',null,'internal',[0,-.35,0],[0,-.12,0],g=>{plate(g,3.8,1.65,1.28,holes,materials.cast);for(const x of bore){tor(g,x,.64,0,.365,.025,materials.machined,Math.PI/2);for(const z of [-.67,.67]){bolt(g,x,.66,z,.07);box(g,x,-.12,z,.08,.88,.17,materials.steel);}}for(const z of [-.86,.86])for(let i=0;i<7;i++)box(g,-1.65+i*.55,-.25,z,.065,.6,.13,materials.cast);});
 add('Cylinder head gasket','head-gasket','internal',[0,.31,0],[0,.62,0],g=>{plate(g,3.84,1.72,.06,holes,materials.gasket);for(const x of bore)tor(g,x,.045,0,.37,.015,materials.machined,Math.PI/2);});
 add('Cylinder head',null,'internal',[0,.62,0],[0,1.05,0],g=>{plate(g,3.81,1.72,.48,holes.map(([x,z])=>[x,z,.19]),materials.cast);for(const x of bore){for(const z of [-.39,.39]){cyl(g,x,.30,z,.14,.12,materials.machined);bolt(g,x,.41,z,.07);}}for(const z of [-.87,.87])for(let i=0;i<4;i++)box(g,bore[i],0,z,.58,.28,.12,materials.steel);});
 add('Valve cover gasket','valve-cover-gasket','internal',[0,.9,0],[0,1.6,0],g=>{plate(g,3.76,1.65,.055,[[0,0,.6]],materials.rubber);});
 add('Valve cover',null,'internal',[0,1.14,0],[0,2.3,0],g=>{box(g,0,0,0,3.82,.42,1.66,materials.dark);for(let i=0;i<10;i++)box(g,-1.7+i*.37,.24,0,.075,.08,1.4,materials.steel);for(const x of bore)for(const z of [-.66,.66])bolt(g,x,.27,z,.07);cyl(g,1.35,.27,.38,.23,.13,materials.black);});
 // Pistons and connecting rods are individually movable, reference only.
 for(let i=0;i<4;i++)add('Piston assembly '+(i+1),null,'internal',[bore[i],-.15,0],[(i-1.5)*.23,-1.50,(i%2?1:-1)*.42],g=>{cyl(g,0,.12,0,.30,.42,materials.machined);for(let j=0;j<3;j++)tor(g,0,.24-j*.065,0,.303,.018,materials.steel,Math.PI/2);cyl(g,0,-.09,0,.1,.63,materials.steel);tor(g,0,-.46,0,.16,.065,materials.steel,0,Math.PI/2);});
 add('Crankshaft',null,'internal',[0,-.98,0],[0,-2.30,0],g=>{cyl(g,0,0,0,.115,4.0,materials.steel,0,Math.PI/2);for(const x of bore){cyl(g,x,.13,0,.32,.16,materials.machined,0,Math.PI/2);cyl(g,x-.19,-.12,.16,.16,.20,materials.steel,0,Math.PI/2);}});
 add('Oil pan gasket','oil-pan-gasket','oil',[0,-1.04,0],[0,-2.8,0],g=>{plate(g,3.88,1.65,.06,[[0,0,.60]],materials.gasket);});
 add('Oil pan',null,'oil',[0,-1.31,0],[0,-3.40,0],g=>{box(g,0,0,0,3.83,.45,1.56,materials.cast);for(let i=0;i<9;i++)box(g,-1.6+i*.4,-.24,0,.08,.12,1.42,materials.steel);bolt(g,1.3,-.30,.6,.09);});
 add('Oil level sensor','oil-sensor','sensor',[1.65,-1.27,.7],[1.1,-3.0,.9],g=>{cyl(g,0,0,0,.12,.23,materials.steel);box(g,0,.16,0,.24,.15,.18,materials.black);cyl(g,0,-.28,0,.055,.45,materials.machined);});
 add('Spark plugs','spark-plug','ignition',[0,1.42,0],[0,3.05,-.1],g=>{for(const x of bore){cyl(g,x,0,0,.105,.33,materials.ceramic);cyl(g,x,-.22,0,.14,.12,materials.machined,0,0,.14,6);cyl(g,x,-.37,0,.085,.22,materials.steel);for(let j=0;j<5;j++)tor(g,x,-.28-j*.035,0,.086,.012,materials.machined,Math.PI/2);cyl(g,x,.19,0,.055,.09,materials.machined);}});
 add('Ignition coils','ignition-coil','ignition',[0,1.75,0],[0,3.9,0],g=>{for(const x of bore){box(g,x,.09,0,.42,.25,.46,materials.black);cyl(g,x,-.18,0,.09,.52,materials.rubber);box(g,x,.10,.28,.20,.16,.18,materials.dark);}});
 add('Intake manifold gasket','intake-gasket','air',[0,.55,.91],[0,.45,1.15],g=>{for(const x of bore){tor(g,x,0,0,.25,.05,materials.gasket);box(g,x,0,0,.09,.09,.04,materials.gasket);}});
 add('Intake manifold',null,'air',[0,.35,1.32],[0,.50,2.8],g=>{cyl(g,0,-.32,.55,.30,3.5,materials.black,0,Math.PI/2);for(const x of bore){pipe(g,[[x,.25,-.48],[x,.32,.10],[x,.03,.63],[x,-.3,.55]],.17,materials.dark);}box(g,1.62,-.25,.57,.35,.39,.45,materials.cast);});
 add('Air filter','air-filter','air',[2.18,.55,1.38],[1.9,.65,2.35],g=>{box(g,0,0,0,.95,.19,.75,materials.rubber);for(let i=0;i<12;i++)box(g,-.43+i*.078,.065,0,.045,.135,.64,materials.amber);});
 add('Fuel injector wiring harness','injector-harness','air',[0,.86,1.03],[0,1.5,2.1],g=>{pipe(g,[[-1.9,0,0],[-1,0,0],[0,0,0],[1,0,0],[1.9,0,0]],.035,materials.rubber);for(const x of bore){pipe(g,[[x,0,0],[x,-.12,.15],[x,-.27,.18]],.025,materials.rubber);box(g,x,-.29,.18,.17,.13,.16,materials.dark);}});
 add('Exhaust manifold gasket','exhaust-gasket','air',[0,.52,-.92],[0,.35,-1.0],g=>{for(const x of bore){tor(g,x,0,0,.24,.05,materials.gasket);}});
 add('Exhaust manifold',null,'air',[0,.24,-1.3],[0,.38,-2.8],g=>{for(const x of bore)pipe(g,[[x,.29,.44],[x,.12,-.16],[x*.57,-.4,-.58],[0,-.65,-.62]],.14,materials.steel);cyl(g,0,-.78,-.62,.27,.32,materials.cast);});
 add('Oil filter','oil-filter','oil',[-1.5,-.72,1.02],[-1.4,-1.0,1.8],g=>{cyl(g,0,0,0,.30,.58,materials.filter,Math.PI/2);cyl(g,0,0,.30,.31,.07,materials.machined,Math.PI/2);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(g,.25*Math.cos(a),.25*Math.sin(a),-.07,.035,.035,.40,materials.steel);}});
 add('Alternator','alternator','electric',[2.03,-.15,1.02],[2.1,.1,1.8],g=>{cyl(g,0,0,0,.38,.53,materials.cast,Math.PI/2);for(let i=0;i<12;i++){let a=i*Math.PI/6;box(g,.30*Math.cos(a),.30*Math.sin(a),0,.075,.08,.37,materials.dark);cyl(g,.22*Math.cos(a),.22*Math.sin(a),.03,.067,.30,materials.copper,Math.PI/2);}cyl(g,0,0,.35,.22,.10,materials.dark,Math.PI/2);for(let j=0;j<3;j++)tor(g,0,0,.32+j*.035,.22,.018,materials.steel);});
 add('Starter','starter','electric',[-2.00,-.42,-.66],[-2.15,-.15,-1.35],g=>{cyl(g,0,0,0,.24,.78,materials.steel,0,Math.PI/2);cyl(g,.4,0,0,.18,.25,materials.cast,0,Math.PI/2);cyl(g,0,.27,0,.12,.56,materials.dark,0,Math.PI/2);});
 add('Water pump gasket','water-pump-gasket','cooling',[2.03,.14,.12],[1.1,.32,0],g=>{tor(g,0,0,0,.30,.045,materials.gasket,0,Math.PI/2);for(let i=0;i<3;i++){let a=i*Math.PI*2/3;tor(g,0,.36*Math.cos(a),.36*Math.sin(a),.045,.02,materials.gasket,0,Math.PI/2);}});
 add('Water pump housing',null,'cooling',[2.25,.14,.12],[2.05,.4,0],g=>{cyl(g,0,0,0,.36,.30,materials.cast,0,Math.PI/2);cyl(g,.23,0,0,.20,.18,materials.steel,0,Math.PI/2);for(let i=0;i<6;i++){let a=i*Math.PI/3;box(g,.18,.25*Math.cos(a),.25*Math.sin(a),.10,.08,.08,materials.machined);}});
 add('Timing chain & gears',null,'cooling',[2.08,.22,-.45],[1.4,.5,-.8],g=>{for(const y of [-.64,.43]){cyl(g,0,y,0,.30,.15,materials.steel,0,Math.PI/2);tor(g,.09,y,0,.28,.035,materials.machined,0,Math.PI/2);}pipe(g,[[0,-.64,-.30],[0,.43,-.30],[0,.72,0],[0,.43,.30],[0,-.64,.30],[0,-.93,0],[0,-.64,-.30]],.045,materials.steel);});
 add('Timing tensioner gasket','timing-gasket','cooling',[2.15,-.19,-.46],[2.1,-.3,-1.9],g=>{tor(g,0,0,0,.17,.04,materials.gasket,0,Math.PI/2);});
 add('Camshaft position sensor','cam-sensor','sensor',[-1.98,.72,-.35],[-2.1,1.05,-1.22],g=>{cyl(g,0,0,0,.10,.30,materials.black,0,Math.PI/2);box(g,-.12,.09,0,.22,.22,.17,materials.dark);tor(g,.09,0,0,.11,.018,materials.rubber,0,Math.PI/2);});
 add('Crankshaft position sensor','crank-sensor','sensor',[-1.99,-.65,.2],[-2.2,-1.0,.5],g=>{cyl(g,0,0,0,.10,.36,materials.black,0,Math.PI/2);box(g,-.19,.08,0,.23,.20,.18,materials.dark);tor(g,.12,0,0,.10,.018,materials.rubber,0,Math.PI/2);});
 // Camera and animation. The entire group rotates as one; pieces keep their spatial relationship.
 let sep=0,target=0,playing=false,flickMode=false,drag=null,zoom=1,selection=null,isolated=false;
 const startQuat=new T.Quaternion().setFromEuler(new T.Euler(0,-.38,0));root.quaternion.copy(startQuat);
 const cameraDir=camera.position.clone().normalize(),cameraDistance=13.4;
 const setSep=n=>{target=sep=Math.max(0,Math.min(1,n));playing=false;$('separation').value=Math.round(sep*100);};
 function reset(){root.quaternion.copy(startQuat);zoom=1;selection=null;isolated=false;$('isolate').setAttribute('aria-pressed','false');}
 function updateParts(){const sys=$('system').value,refs=$('showReference').checked,tint=new T.Color($('tintColor').value),strength=$('tintEnabled').checked?Number($('tintIntensity').value)/100:0;for(const p of parts){p.group.visible=!p.hidden&&(refs||p.key!==null)&&(!isolated||!selection||p===selection);p.group.position.copy(p.base).addScaledVector(p.direction,sep).add(p.offset);
   p.group.traverse(o=>{if(!o.isMesh)return;const dim=sys!=='all'&&p.sys!==sys;const opacity=dim?.16:1;o.material.transparent=opacity<1;o.material.opacity=opacity;o.material.depthWrite=opacity>=1;if(o.userData.baseColor){o.material.color.copy(o.userData.baseColor);if(p===selection&&strength>0)o.material.color.lerp(tint,strength);}});}}
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
 function updateCamera(){const aspect=host.clientWidth/Math.max(1,host.clientHeight);const fit=aspect<1?1.35/aspect:1;camera.position.copy(cameraDir).multiplyScalar((cameraDistance+sep*10)*fit/zoom);camera.lookAt(0,sep*.12,0);}
 function arc(x,y){const rect=renderer.domElement.getBoundingClientRect(),s=Math.min(rect.width,rect.height),p=V((2*(x-rect.left)-rect.width)/s,(rect.height-2*(y-rect.top))/s,0),d=p.lengthSq();p.z=d<1?Math.sqrt(1-d):0;return p.normalize();}
 function rotate(from,to){const q=new T.Quaternion().setFromUnitVectors(from,to);const camQ=camera.quaternion;const worldQ=camQ.clone().multiply(q).multiply(camQ.clone().invert());root.quaternion.premultiply(worldQ).normalize();}
 function hit(e){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(nodes,false);return hits.find(h=>h.object.userData.part?.group.visible)?.object.userData.part||null;}
 const canvas=renderer.domElement,touches=new Map();let pinch=0;
 canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){const v=[...touches.values()];pinch=Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y);drag=null;return;}drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:arc(e.clientX,e.clientY),part:hit(e),moved:false};});
 canvas.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){const v=[...touches.values()],d=Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y);if(pinch>0)zoom=Math.max(.55,Math.min(2.6,zoom*d/pinch));pinch=d;return;}if(!drag||drag.id!==e.pointerId)return;const distance=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);if(distance>5)drag.moved=true;if(!flickMode||!drag.part){const next=arc(e.clientX,e.clientY);rotate(drag.last,next);drag.last=next;}});
 function end(e){touches.delete(e.pointerId);pinch=0;if(!drag||drag.id!==e.pointerId){drag=null;return;}const d=drag;drag=null;if(e.type==='pointercancel')return;if(flickMode&&d.part&&d.moved){d.part.hidden=true;return;}if(!d.moved&&d.part){selection=d.part;if(d.part.key)focusPart(d.part.key);else $('sceneStatus').textContent=d.part.name+' · reference geometry';}}
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.55,Math.min(2.6,zoom*Math.exp(-e.deltaY*.001)));},{passive:false});
 $('explode').onclick=()=>{target=1;playing=true;};$('freeze').onclick=()=>{target=sep;playing=false;};$('reassemble').onclick=()=>{for(const p of parts){p.hidden=false;p.offset.set(0,0,0);}isolated=false;$('isolate').setAttribute('aria-pressed','false');target=0;playing=true;};
 $('separation').oninput=e=>setSep(Number(e.target.value)/100);$('restore').onclick=()=>{for(const p of parts){p.hidden=false;p.offset.set(0,0,0);}isolated=false;$('isolate').setAttribute('aria-pressed','false');};$('reset').onclick=reset;
 $('hideSelected').onclick=()=>{if(selection){selection.hidden=true;isolated=false;$('isolate').setAttribute('aria-pressed','false');}};
 $('isolate').onclick=()=>{if(!selection)return;isolated=!isolated;$('isolate').setAttribute('aria-pressed',String(isolated));};
 $('flick').onclick=()=>{flickMode=!flickMode;$('flick').setAttribute('aria-pressed',String(flickMode));$('flick').textContent=flickMode?'Swipe mode ON':'Swipe parts away';};
 for(const [id,axis] of [['rotateX',V(1,0,0)],['rotateY',V(0,1,0)],['rotateZ',V(0,0,1)]])$(id).onclick=()=>root.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,Math.PI/8));
 stopMotion=()=>{playing=false;target=sep;};focusPart=key=>{selection=byKey.get(key)||null;if(selection){selection.hidden=false;if($('system').value!=='all'&&$('system').value!==selection.sys){$('system').value=selection.sys;renderList();}}};
 let last=performance.now(),raf=0,lastRender=0,renderKey='';
 function paintTags(){const w=host.clientWidth,h=host.clientHeight,sys=$('system').value,shown=[];for(const p of parts){if(!p.tag)continue;const b=p.tag;const visible=$('showTags').checked&&p.group.visible&&p===selection&&(!catalogConnected||(catalog[p.key]||[]).length>0);if(!visible){b.hidden=true;continue;}const v=p.group.getWorldPosition(V());v.project(camera);let x=(v.x*.5+.5)*w,y=(-v.y*.5+.5)*h-24;if(v.z>1||v.z<-1){b.hidden=true;continue;}y=Math.max(25,Math.min(h-52,y));const bw=Math.min(w<500?110:145,w*.37);x=Math.max(bw/2+3,Math.min(w-bw/2-3,x));if(shown.some(q=>Math.abs(q.x-x)<bw*.8&&Math.abs(q.y-y)<44)){b.hidden=true;continue;}b.hidden=false;b.style.left=x+'px';b.style.top=y+'px';const price=priceOf(p.key);if(b.lastElementChild.textContent!==price)b.lastElementChild.textContent=price;shown.push({x,y});}}
 function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(playing){const delta=target-sep;sep+=Math.sign(delta)*Math.min(Math.abs(delta),dt*.37);if(Math.abs(target-sep)<.001){sep=target;playing=false;}}$('separation').value=Math.round(sep*100);$('separationValue').textContent=Math.round(sep*100)+'%';$('sceneStatus').textContent=(flickMode?'Swipe mode · drag a part to hide it':playing?'Assembly moving':sep>0?'Frozen exploded assembly':'Assembled engine')+' · '+parts.filter(p=>!p.hidden).length+' components'+(selection?' · '+selection.name:'');$('hideSelected').disabled=!selection;$('isolate').disabled=!selection;updateCamera();updateParts();const key=[sep.toFixed(3),root.quaternion.toArray().map(v=>v.toFixed(4)).join(','),zoom.toFixed(3),$('system').value,$('showReference').checked,$('tintEnabled').checked,$('tintColor').value,$('tintIntensity').value,selection?.name,isolated,parts.map(p=>p.hidden?1:0).join(''),host.clientWidth,host.clientHeight].join('|');if(!renderer.isSoftware||key!==renderKey&&now-lastRender>35){renderer.render(world,camera);renderKey=key;lastRender=now;}paintTags();raf=requestAnimationFrame(frame);}
 geometryReady=true;raf=requestAnimationFrame(frame);window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);resizeObserver.disconnect();renderer.dispose();},{once:true});
}

// Software fallback uses the exact same indexed 3D meshes, world matrices, camera and raycasting.
// It is not a sprite simulation: each triangle is transformed, depth-sorted and shaded on the CPU.
function makeSoftwareRenderer(T){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});
 if(!ctx)throw Error('Canvas rendering unavailable');
 let w=1,h=1,dpr=1;
 const modelView=new T.Matrix4(),proj=new T.Matrix4(),pv=new T.Vector3(),normal=new T.Vector3();
 const va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),edge1=new T.Vector3(),edge2=new T.Vector3(),light=new T.Vector3(.35,.65,1).normalize();
 const convert=x=>Math.round(255*Math.max(0,Math.min(1,x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055)));
 function render(scene,camera){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const faces=[];
  scene.traverseVisible(m=>{
   if(!m.isMesh||!m.geometry?.attributes?.position)return;
   const geo=m.geometry,pos=geo.attributes.position,ix=geo.index,mat=m.material;if(!mat||Array.isArray(mat)||mat.opacity===0)return;
   modelView.multiplyMatrices(camera.matrixWorldInverse,m.matrixWorld);proj.multiplyMatrices(camera.projectionMatrix,modelView);
   const xyz=new Float32Array(pos.count*3),scr=new Float32Array(pos.count*2);
   for(let i=0;i<pos.count;i++){va.fromBufferAttribute(pos,i);vb.copy(va).applyMatrix4(modelView);pv.copy(va).applyMatrix4(proj);xyz[i*3]=vb.x;xyz[i*3+1]=vb.y;xyz[i*3+2]=vb.z;scr[i*2]=(pv.x*.5+.5)*w;scr[i*2+1]=(-pv.y*.5+.5)*h;}
   const n=ix?ix.count:pos.count,c=mat.color||new T.Color(0x9ba2a8),alpha=mat.opacity??1;
   for(let i=0;i+2<n;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,d=ix?ix.getX(i+2):i+2;
    va.fromArray(xyz,a*3);vb.fromArray(xyz,b*3);vc.fromArray(xyz,d*3);if(va.z>-.1||vb.z>-.1||vc.z>-.1)continue;
    normal.crossVectors(edge1.subVectors(vb,va),edge2.subVectors(vc,va));if(normal.z<=0&&mat.side!==T.DoubleSide)continue;normal.normalize();if(normal.z<0)normal.negate();
    const dot=Math.max(0,normal.dot(light)),shade=.38+.86*dot,shine=(mat.metalness||0)*Math.pow(Math.max(0,normal.z),10)*.21;
    const color='rgb('+convert(c.r*shade+shine)+','+convert(c.g*shade+shine)+','+convert(c.b*shade+shine)+')';
    faces.push([ (va.z+vb.z+vc.z)/3,scr[a*2],scr[a*2+1],scr[b*2],scr[b*2+1],scr[d*2],scr[d*2+1],color,alpha]);
   }
  });
  faces.sort((a,b)=>a[0]-b[0]);
  let old='',oldAlpha=-1;for(const f of faces){if(old!==f[7]){ctx.fillStyle=f[7];ctx.strokeStyle=f[7];old=f[7];}if(oldAlpha!==f[8]){ctx.globalAlpha=f[8];oldAlpha=f[8];}ctx.beginPath();ctx.moveTo(f[1],f[2]);ctx.lineTo(f[3],f[4]);ctx.lineTo(f[5],f[6]);ctx.closePath();ctx.fill();if(f[8]>.99){ctx.lineWidth=.35;ctx.stroke();}}
  ctx.globalAlpha=1;
 }
 return{isSoftware:true,domElement:canvas,setPixelRatio(v){dpr=Math.min(v,1.5);},setSize(width,height){w=width;h=height;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width=w+'px';canvas.style.height=h+'px';},render,dispose(){canvas.remove();}};
}

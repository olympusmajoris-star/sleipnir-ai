import json,shutil,os
s=open('tpl2.html').read()
def R(a,b,n=1):
    global s
    c=s.count(a);assert c==n,(c,a[:90]);s=s.replace(a,b)
D=json.load(open('data3.json'));I=json.load(open('../vh/stores.json'))
for q in D['s']:
    assert I[q['i']]['n'][:5]==q['n'][:5],(q['n'],I[q['i']]['n']);q['id']=I[q['i']]['id']
s=s.replace('__DATA__',json.dumps(D,separators=(',',':')))
R('<title>Valhalla flight preview</title>','<title>Valhalla</title>')
i=s.index('<meta name="claude:search"');j=s.index('\n',i);s=s[:i]+s[j+1:]
R('content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"')
R('<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>','<script src="three.min.js"></script>')
# full screen in the app: no frame, no tuning panel
R('@media(min-width:520px){#ph{width:min(390px,calc(96dvh*.4622));height:auto;aspect-ratio:390/844;border-radius:38px;box-shadow:0 24px 60px #3a4f5e66}}','@media(min-aspect-ratio:3/4){#ph{width:46.2085dvh}}')
i=s.index('@media(min-width:900px) and (pointer:fine)');j=s.index('\n',i);s=s[:i]+s[j+1:]
R('padding:14px;z-index:4}\n#bar h1','padding:calc(14px + var(--st,0px)) 14px 14px;z-index:4}\n#bar h1')
R('#sub{position:absolute;top:64px','#sub{position:absolute;top:calc(64px + var(--st,0px))')
R('top:var(--lt,104px)','top:calc(var(--lt,104px) + var(--st,0px))')
R('padding:60px 22px 40px','padding:60px 22px calc(40px + var(--sb,0px))')
R("try{Object.assign(V,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}","let ST=0;const Q=new URLSearchParams(location.search);if(/^(day|night)$/.test(Q.get('time')))V.time=Q.get('time');")
R("const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(V))}catch(e){}};","const keep=()=>{};")
R('y:max(98,b-54)','y:max(98+ST,b-54)');R("top=$('chips').offsetHeight+V.listTop+8","top=$('chips').offsetHeight+V.listTop+ST+8")
R('[310,V.listWidth+48,50,50]','[310+ST,V.listWidth+48,50,50]');R('fit(S,0,0,[100,14,40,14])','fit(S,0,0,[100+ST,14,40,14])')
# back works from the first screen too
R('<button id="bk" hidden aria-label="Back">','<button id="bk" aria-label="Back">')
s=s.replace("$('bk').hidden=true;","")
R("function back(){if(mode==='store')","function back(){if(mode==='all'){tell('back');return}if(mode==='store')")
R("'. Swipe for more.'","'. Tap to go in, swipe for more.'")
# a tap on a storefront opens that store
R("const drop=e=>{if(!grab||e.pointerId!==grab.id)return;","const drop=e=>{if(!grab||e.pointerId!==grab.id)return;if(!grab.on&&e.type==='pointerup'&&e.timeStamp-grab.t<700)enter(e.clientX,e.clientY);")
R("ph.addEventListener('pointerdown',e=>{if(mode!=='store'||fly||grab||e.target.closest('#bk')||row(cur.t).length<2)return;","ph.addEventListener('pointerdown',e=>{if(mode!=='store'||fly||grab||e.target.closest('#bk,.bh'))return;")
# a tap opens the door unless the street is clearly still moving, and a slow creep settles
R("on:!!strip&&roll!==0}","on:!!strip&&abs(roll)>.004}")
R("if(abs(roll)<.00012)roll=0","if(abs(roll)<.0007)roll=0")
# hold still while another screen is on top
R("function frame(now){step(now);","let awake=true,tick=0;function frame(now){if(!awake)return;step(now);")
R("labels();R.render(sc,cam);requestAnimationFrame(frame)}","labels();holes(now);R.render(sc,cam);tick=requestAnimationFrame(frame)}")
R("$('ld').classList.add('off');requestAnimationFrame(frame)})();","$('ld').classList.add('off');tell('ready');tick=requestAnimationFrame(frame)})();")
R("$('ld').textContent='The photo did not load. Reload the page to try again.';return}","$('ld').textContent='The town did not load.';tell('error');return}")
R("/* sky and rain at the stores */",""".bh{position:absolute;left:0;top:0;z-index:2;display:none;width:44px;height:44px;border-radius:50%;-webkit-tap-highlight-color:transparent}
.bh svg{position:absolute;overflow:visible;pointer-events:none;left:50%;top:50%}.bh svg path{fill:none;stroke:#fff;stroke-width:1.5;filter:drop-shadow(0 1px 2px #0009)}
.bh span{position:absolute;white-space:nowrap;padding:4px 9px;border-radius:7px;background:#0d1522d9;color:#fff;text-align:left;font-size:13px;font-weight:700;line-height:1.2}.bh small{display:block;font-size:12px;font-weight:600;color:#ffb9ac;font-variant-numeric:tabular-nums}
/* sky and rain at the stores */""")
APP=r"""
// THE APP. This page only says what was tapped; the app opens the menu, the stream or the page before it.
const host=window.parent!==window;let from='*';try{if(document.referrer)from=new URL(document.referrer).origin}catch(e){}
function tell(type,o={}){const m={v:1,source:'sleipnir-valhalla',type,...o};if(window.SleipnirBridge&&window.SleipnirBridge.postMessage)window.SleipnirBridge.postMessage(JSON.stringify(m));else if(host)window.parent.postMessage(m,from);tell.last=m}
let busy=0;const open=(t,o)=>{if(performance.now()<busy)return;busy=performance.now()+1500;tell(t,o)};
function enter(px,py){if(mode!=='store'||fly||!cur)return;const r=ph.getBoundingClientRect(),x=px-r.left,y=py-r.top;if(y<H*.22)return;let s=cur;
 if(strip&&y<H*.86){const w=(x-W/2)*unit();let b=null;for(const m of strip.p)if(m.visible&&abs(m.position.x-w)<STEP/2&&(!b||abs(m.position.x-w)<abs(b.position.x-w)))b=m;if(b)s=b.s}
 roll=0;open('store',{id:s.id,name:s.n})}
// real weather over Flagler, from the National Weather Service
async function outside(){if(Q.get('weather')){const w=Q.get('weather')==='rain'?'rain':'clear';if(w!==V.weather)shift(w);return}
 for(const k of['KFIN','KDAB'])try{const j=await(await fetch(`https://api.weather.gov/stations/${k}/observations/latest`,{headers:{Accept:'application/geo+json'}})).json(),p=j.properties;if(!p||!p.textDescription||Date.now()-new Date(p.timestamp)>75*6e4)continue;shift(/rain|drizzle|shower|thunder/i.test(p.textDescription)&&!/vicinity/i.test(p.textDescription)?'rain':'clear');return}catch(e){}}
function shift(w){if(w===V.weather)return;if(turning||fly||grab||S.some(s=>s.wait))return setTimeout(shift,400,w);V.weather=w;if(mode==='store'){weather();turn(NIGHT,true).then(weather)}else{toss(clear(-1))}}
// BLACK HOLES: one for each person live right now. The sky behind really bends around the edge.
// Followers set the size. Their face sits flat in the middle, and the tab shows who it is and how many are watching.
const BH={l:[],x:0,g:null};const LO=[0,1000,5000,25000,100000,500000],PXS=[66,74,82,90,99,108];
const big=n=>n>=1e6?(n/1e6).toFixed(1).replace('.0','')+'M':n>=1e4?Math.round(n/1e3)+'K':n>=1e3?(n/1e3).toFixed(1).replace('.0','')+'K':''+n;
const safe=u=>/^https:\/\//.test(u||'')?u:'';
function face(h){const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);g.fillStyle='#1b2433';g.fillRect(0,0,192,192);g.fillStyle='#fff';g.font='700 92px Figtree,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText((h.name||'?')[0].toUpperCase(),96,102);
 const u=safe(h.face);if(u){const i=new Image;i.crossOrigin='anonymous';i.onload=()=>{const k=Math.min(i.width,i.height);try{g.drawImage(i,(i.width-k)/2,(i.height-k)/2,k,k,0,0,192,192);t.needsUpdate=true}catch(e){}};i.src=u}return t}
function hole(h){const m=new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{sky:{value:null},who:{value:face(h)},rep:{value:new THREE.Vector2()},off:{value:new THREE.Vector2()},at:{value:new THREE.Vector2()},sz:{value:new THREE.Vector2()},k:{value:0}},
 vertexShader:'varying vec2 q;void main(){q=(uv-.5)*6.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 q;uniform sampler2D sky,who;uniform vec2 rep,off,at,sz;uniform float k;void main(){float r=length(q);if(r>2.9)discard;vec2 d=q/max(r,.001);
 float b=r-1.75/max(r,.6)*smoothstep(2.9,1.,r);vec2 u=at+d*b*sz;vec3 c=texture2D(sky,u*rep+off).rgb;float e=fwidth(r);
 c*=mix(.5,1.,smoothstep(1.,1.12,r));c=mix(vec3(0.),c,smoothstep(1.-e,1.+e,r));vec3 f=texture2D(who,q/1.72+.5).rgb;c=mix(f,c,smoothstep(.86-e,.86+e,r));gl_FragColor=vec4(c,k);}`,extensions:{derivatives:true}});
 const p=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);p.rotation.x=PI/2;p.visible=false;const b=document.createElement('button');b.className='bh';b.setAttribute('aria-label',`${h.name} is live`);const sp=document.createElement('span'),sm=document.createElement('small');sp.textContent=h.name;sp.append(sm);b.innerHTML='<svg width="1" height="1"><path/></svg>';b.append(sp);b.onclick=e=>{e.stopPropagation();if(mode==='store'&&!fly)open('stream',{id:h.id,name:h.name})};ph.append(b);
 return Object.assign(h,{p,b,sm,sp,ln:b.firstChild.firstChild})}
function streams(a){if(!Array.isArray(a))return;a=a.filter(h=>h&&h.id).slice(0,8);const was=new Map(BH.l.map(h=>[h.id,h])),now=[];for(const n of a){const o=was.get(n.id);was.delete(n.id);const h=o||hole({id:String(n.id),name:String(n.name||'Live').slice(0,18),face:n.face});h.fans=+n.fans||0;h.views=+n.views||0;h.sm.textContent=`${big(h.views)} watching`;h.d=PXS[LO.filter(q=>h.fans>=q).length-1]||66;now.push(h)}
 for(const h of was.values()){if(h.p.parent)h.p.parent.remove(h.p);h.p.material.uniforms.who.value.dispose();h.p.material.dispose();h.p.geometry.dispose();h.b.remove()}BH.l=now}
function holes(now){const q=FAR.s,t=q&&q.material.map,k=q&&q.visible?q.material.opacity:0,dt=min(60,now-(BH.t||now));BH.t=now;const n=BH.l.length,gap=236,span=max(n*gap,W+260),h0=(SK.B-SK.T)*IH;BH.x-=dt*.006;const near=mode==='store'&&!fly;
 BH.l.forEach((h,i)=>{const on=k>.02&&t;if(!on){h.p.visible=false;h.b.style.display='none';return}if(h.p.parent!==FAR.m)FAR.m.add(h.p);
  const u=unit();let x=((i*gap+BH.x+FAR.x/u*.12+70)%span+span)%span-130;const y=ST+53+54+(i%2?4:-2)+Math.sin(now/3100+i*2.1)*3,X=(x-W/2)*u,Y=(H/2-y)*u+EYE,rr=h.d/2*u;
  h.p.visible=x>-90&&x<W+90;h.p.position.set(X,-.335,Y);h.p.scale.set(rr*6,rr*6,1);h.p.renderOrder=strip?31.5:10.7;const m=h.p.material.uniforms,zb=q.position.z-h0/2;m.sky.value=t;m.rep.value.copy(t.repeat);m.off.value.copy(t.offset);m.at.value.set((X+FAR.W/2)/FAR.W,(Y-zb)/h0);m.sz.value.set(rr/FAR.W,rr/h0);m.k.value=k;
  const s=h.b.style,w=h.sp.offsetWidth||90,side=1;s.display=h.p.visible?'block':'none';s.opacity=k;s.pointerEvents=near?'auto':'none';s.width=s.height=h.d+'px';s.transform=`translate(${x-h.d/2}px,${y-h.d/2}px)`;
  if(h.side!==side||h.dd!==h.d){h.side=side;h.dd=h.d;const a=h.d/2;h.ln.setAttribute('d',`M${a*.9} ${-a*.44}L${a*.9+8} ${-a*.44-8}H${a+18}`);h.sp.style.left=2*a+18+'px';h.sp.style.top=a*.56-28+'px'}})}
function wake(a){a=!!a;if(a){busy=0;BH.t=0}if(a===awake)return;awake=a;cancelAnimationFrame(tick);const v=$('rain');if(a){rise.t=0;if(V.weather==='rain')v.play().catch(()=>{});tick=requestAnimationFrame(frame)}else v.pause()}
function inset(t,b){ST=max(0,min(90,+t||0));ph.style.setProperty('--st',ST+'px');ph.style.setProperty('--sb',max(0,min(60,+b||0))+'px');if(R.ready)size()}
window.Valhalla={streams,inset,setActive:wake,back(){fly=null;back()}};
addEventListener('message',e=>{if(!host||e.source!==window.parent)return;const d=e.data;if(!d||d.source!=='sleipnir-valhalla-host')return;if(d.type==='streams')streams(d.list);else if(d.type==='active')wake(d.on);else if(d.type==='back'){fly=null;back()}else if(d.type==='inset')inset(d.top,d.bottom);else if(d.type==='hello'&&R.ready)tell('ready')});
document.addEventListener('visibilitychange',()=>wake(!document.hidden));
outside();setInterval(outside,6e5);
"""
R("window.__v={",APP+"window.__v={")
R("get fly(){return fly}};","get fly(){return fly},get last(){return tell.last},get strip(){return strip}};")
# the store list follows the live database: a store you switch off disappears here too
R("const DATA={","const DATA0={")
R("const DEF={time","const LIVE=await Promise.race([fetch('https://afnihsdxtisneuyehatw.supabase.co/rest/v1/valhalla_stores?select=store_id&is_active=eq.true',{headers:{apikey:'sb_publishable_vW_PYB4UB5Nl78LuuYu6Aw_HGueXszb'}}).then(r=>r.ok?r.json():null).catch(()=>null),new Promise(k=>setTimeout(k,2500,null))]),OK=Array.isArray(LIVE)&&LIVE.length>20?new Set(LIVE.map(a=>a.store_id)):null,DATA={...DATA0,s:OK?DATA0.s.filter(a=>OK.has(a.id)):DATA0.s};\nconst DEF={time")
R("<script>{\nconst DATA0","<script>(async()=>{\nconst DATA0")
i=s.rindex("}</script>");s=s[:i]+"})();</script>"+s[i+len("}</script>"):]
shutil.rmtree('app',ignore_errors=True);shutil.copytree('v10','app');shutil.copy('package/build/three.min.js','app/three.min.js')
for f in('b.webp',):pass
open('app/index.html','w').write(s);print(len(s))

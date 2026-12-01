/* Birka Studio — independent phone marketplace preview. No checkout writes. */
(() => {
'use strict';
const K=window.StudioKit;
if(!K || K.screens.birka)return;
const root=K.SB.url+'/storage/v1/object/public/';
const cosmic= ['space_','space2_'].flatMap(prefix=>Array.from({length:8},(_,i)=>root+'asgard_ui/heimdall/'+prefix+String(i+1).padStart(2,'0')+'.jpg'));
const images=new Map(), state={rows:[],loading:false,error:'',query:'',category:'All',price:'Any',town:'Any',scroll:0,detail:null,photo:0,detailScroll:0,filters:null,cart:new Set(),clock:0,enter:0,down:null,hits:[],emit:[],total:0,max:0};
function img(url){if(!url)return null;if(!images.has(url)){const im=new Image();im.crossOrigin='anonymous';im.src=url;images.set(url,im);}return images.get(url);}
function ready(im){return im&&im.complete&&im.naturalWidth>0;}
function round(ctx,x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function stone(ctx,x,y,w,h,slot=0,cyan='#66E4FF'){
 const nav=K.rockNav?.NAV,ids=['home','track','share','swap'],base=nav?.assets?.[ids[slot%ids.length]]?.base;
 ctx.save();ctx.beginPath();ctx.moveTo(x+8,y+2);ctx.lineTo(x+w-10,y);ctx.lineTo(x+w-2,y+7);ctx.lineTo(x+w,y+h-10);ctx.lineTo(x+w-9,y+h-1);ctx.lineTo(x+10,y+h);ctx.lineTo(x,y+h-8);ctx.lineTo(x+1,y+10);ctx.closePath();ctx.clip();
 ctx.fillStyle='#19262e';ctx.fillRect(x,y,w,h);
 if(base){ctx.globalAlpha=.82;ctx.drawImage(base,112,170,288,172,x,y,w,h);ctx.globalAlpha=1;ctx.fillStyle='rgba(5,11,17,.27)';ctx.fillRect(x,y,w,h);}
 ctx.strokeStyle='#63808b';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 ctx.save();ctx.strokeStyle=cyan;ctx.globalAlpha=.45;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x+10,y+h-5);ctx.lineTo(x+w-10,y+h-5);ctx.stroke();ctx.restore();
}
function carved(ctx,text,x,y,size,cyan,align='center',max=1000){ctx.save();label(ctx,text,x+.7,y+1.1,size,'#000',700,align,max);ctx.shadowColor=cyan;ctx.shadowBlur=6;label(ctx,text,x,y,size,cyan,700,align,max);ctx.restore();}
function emitter(x,y,r,paint,clip=null){state.emit.push({x,y,r,paint,clip});}
function label(ctx,str,x,y,size=14,color='#f7f9fb',weight=400,align='left',max){ctx.font=weight+' '+size+'px Roboto,system-ui';ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(String(str),x,y,max||10000);}
function truncate(ctx,str,w,size=13,weight=500){ctx.font=weight+' '+size+'px Roboto,system-ui';let t=String(str);while(t.length>1&&ctx.measureText(t).width>w)t=t.slice(0,-1);return t===str?t:t.slice(0,-1)+'…';}
function wrap(ctx,str,w,size=14){ctx.font='400 '+size+'px Roboto,system-ui';const out=[];for(const para of String(str||'').split('\n')){let line='';for(const word of para.split(/\s+/)){const test=line?line+' '+word:word;if(line&&ctx.measureText(test).width>w){out.push(line);line=word;}else line=test;}out.push(line);}return out;}
function cover(ctx,im,x,y,w,h,pan=.5){if(!ready(im))return;const z=Math.max(w/im.naturalWidth,h/im.naturalHeight);const sw=w/z,sh=h/z;ctx.drawImage(im,(im.naturalWidth-sw)*pan,(im.naturalHeight-sh)/2,sw,sh,x,y,w,h);}
function hit(x,y,w,h,fn){state.hits.push({x,y,w,h,fn});}
function money(p){return (p.price_cents/100).toLocaleString('en-US',{style:'currency',currency:'USD'});}
function title(p){return (p.body||'Item').split('\n')[0].trim();}
function cat(p){return (p.realm_slug||'other').split('-')[0].replace(/^./,c=>c.toUpperCase());}
function options(f){if(f==='category')return ['All',...new Set(state.rows.map(cat))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));if(f==='town')return ['Any',...new Set(state.rows.map(p=>p.pickup_town).filter(Boolean))];return ['Any','Under $25','$25–$100','$100+'];}
function visible(){const q=state.query.toLowerCase().trim();return state.rows.filter(p=>(!q||[p.body,p.pickup_town,p.realm_slug].join(' ').toLowerCase().includes(q))&&(state.category==='All'||cat(p)===state.category)&&(state.town==='Any'||p.pickup_town===state.town)&&(state.price==='Any'||state.price==='Under $25'&&p.price_cents<2500||state.price==='$25–$100'&&p.price_cents>=2500&&p.price_cents<=10000||state.price==='$100+'&&p.price_cents>10000));}
async function reload(){if(state.loading)return;state.loading=true;state.error='';try{
 const url=K.SB.url+'/rest/v1/social_posts?select=id,body,price_cents,size_class,pickup_town,realm_slug,image_urls&kind=eq.sale&sale_status=eq.active&topic=eq.test_swap&order=created_at.desc&limit=100';
 const res=await fetch(url,{headers:{apikey:K.SB.key,Authorization:'Bearer '+K.SB.key},cache:'no-store'});
 if(!res.ok)throw Error('Listings unavailable ('+res.status+')');state.rows=await res.json();state.scroll=0;
 }catch(e){state.error='Listings could not load. Tap Reload listings.';}finally{state.loading=false;}}
function add(p){state.cart.add(p.id);K.status('Preview cart: '+state.cart.size+' item(s). No orders are placed in Studio.');}
function open(p){state.detail=p;state.photo=0;state.detailScroll=0;}
function showSearch(){const d=document.createElement('dialog');d.style.cssText='background:#141b22;color:white;border:1px solid #5cdbed;border-radius:16px;padding:16px;width:min(340px,90vw);font:16px system-ui';const h=document.createElement('label');h.textContent='Search Birka';const input=document.createElement('input');input.type='search';input.value=state.query;input.placeholder='Search items';input.style.cssText='display:block;width:100%;margin:12px 0;padding:12px;border-radius:8px;border:1px solid #647780;background:#0a1118;color:white;font-size:16px;box-sizing:border-box';const b=document.createElement('button');b.textContent='Done';b.style.cssText='padding:8px 20px;background:#64def0;color:#07151d;border:0;border-radius:8px;font-weight:700';input.oninput=()=>{state.query=input.value;state.scroll=0;};b.onclick=()=>d.close();d.onclose=()=>d.remove();d.append(h,input,b);document.body.append(d);d.showModal();input.focus();input.addEventListener('keydown',e=>{if(e.key==='Enter')d.close();});}
function header(ctx,W,P){
 const h=P['birka.header'], dur=P['birka.seconds'], t=state.clock*P['birka.speed'], idx=Math.floor(t/dur)%cosmic.length,u=(t%dur)/dur,pre=img(cosmic[idx]),next=img(cosmic[(idx+1)%cosmic.length]);
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,h);ctx.clip();ctx.fillStyle='#07121e';ctx.fillRect(0,0,W,h);ctx.globalAlpha=P['birka.sky'];cover(ctx,pre,0,0,W,h,.1+.8*u);ctx.globalAlpha=P['birka.sky']*Math.max(0,(u-.78)/.22);cover(ctx,next,0,0,W,h,.1);ctx.restore();
 const g=ctx.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(4,9,15,.15)');g.addColorStop(1,'rgba(4,9,15,.72)');ctx.fillStyle=g;ctx.fillRect(0,0,W,h);
 const nav=K.rockNav?.NAV,r=nav?.S?.rocks?.swap,asset=nav?.assets?.swap,cy=h*.57;
 const time=new Intl.DateTimeFormat([], {hour:'numeric',minute:'2-digit',hour12:false}).format(new Date());const wake=Math.min(1,state.enter/Math.max(.1,P['birka.entrance']));label(ctx,time,16,18,12,'rgba(3,9,14,'+(1-wake*.6)+')',700);
 if(asset&&r)asset.draw(ctx,r,46,cy,69,state.clock,1.05);
 label(ctx,'BIRKA',83,cy-10,P['birka.title'],'#fff',700);label(ctx,'Local finds · Delivered by Sleipnir',83,cy+16,11,'#d4e5ed',400,'left',W-90);
 round(ctx,W-63,12,51,28,9,'rgba(7,18,27,.8)','#59cbdc');label(ctx,'+ Sell',W-37,26,12,'#9cebfa',600,'center');hit(W-70,8,65,34,()=>K.status('Sell opens the listing composer in the app. Studio preview only.'));
}
function tile(ctx,p,x,y,w,ph,P){const cyan=P['birka.accent'],info=Math.max(72,P['birka.info']),h=ph+info;round(ctx,x,y,w,h,11,'#151b22','#2b3a44');ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,ph,[11,11,0,0]);ctx.clip();ctx.fillStyle='#222c35';ctx.fillRect(x,y,w,ph);const im=img(p.image_urls?.[0]);cover(ctx,im,x,y,w,ph);if(!ready(im))label(ctx,'Loading photo…',x+w/2,y+ph/2,11,'#a8bac4',400,'center');ctx.restore();
 const sy=y+ph,clip={x,y,w,h},t=truncate(ctx,title(p),w-18,P['birka.itemTitle'],500),town=truncate(ctx,p.pickup_town||'Local',w-32,11,500);
 label(ctx,t,x+9,sy+14,P['birka.itemTitle'],'#eef5fb',500);
 const bx=x+w-61,by=sy+info-34,bw=53,priceY=sy+info-21;
 const light=(g)=>{g.save();g.strokeStyle=cyan;g.lineWidth=1;g.globalAlpha*=.76;
  g.beginPath();g.moveTo(x+8,sy+1);g.lineTo(x+w-8,sy+1);g.stroke();
  for(const side of [0,1]){const xx=side?x+w-4:x+4,dir=side?-1:1;g.beginPath();g.moveTo(xx,sy+9);g.lineTo(xx,sy+3);g.lineTo(xx+dir*13,sy+3);g.stroke();}
  g.restore();carved(g,'⌖',x+13,sy+33,12,cyan);label(g,town,x+23,sy+33,11,cyan,500,'left',w-32);
  carved(g,money(p),x+9,priceY,P['birka.price'],cyan,'left',w-76);
  round(g,bx,by,bw,28,8,'#0c1820',cyan);carved(g,state.cart.has(p.id)?'Added':'Buy',bx+bw/2,by+14,12,cyan);};
 light(ctx);emitter(x+w*.5,sy+info*.54,w*.72,light,clip);
 hit(x,y,w,h,()=>open(p));hit(bx,by,bw,28,()=>add(p));return h;}
function details(ctx,W,H,P,bottom){
 const p=state.detail;if(!p)return;state.hits=[];ctx.fillStyle='rgba(0,0,0,.76)';ctx.fillRect(0,0,W,bottom);
 const x=12,y=28,w=W-24,h=bottom-y-8;round(ctx,x,y,w,h,16,'#131c24','#45636c');label(ctx,'Item details',x+16,y+22,16,'white',700);label(ctx,'×',x+w-23,y+22,27,'#bcebf2',600,'center');hit(x+w-50,y,50,44,()=>{state.detail=null;});
 const photos=p.image_urls||[],ph=Math.min(w*.77,h*.38),py=y+48;ctx.save();ctx.beginPath();ctx.roundRect(x+12,py,w-24,ph,10);ctx.clip();ctx.fillStyle='#27313a';ctx.fillRect(x+12,py,w-24,ph);cover(ctx,img(photos[state.photo]),x+12,py,w-24,ph);ctx.restore();
 if(photos.length>1){label(ctx,'‹',x+25,py+ph/2,32,'white',700,'center');label(ctx,'›',x+w-25,py+ph/2,32,'white',700,'center');hit(x+12,py,45,ph,()=>state.photo=(state.photo+photos.length-1)%photos.length);hit(x+w-57,py,45,ph,()=>state.photo=(state.photo+1)%photos.length);}
 const ty=py+ph+18,descTop=ty+48,foot=y+h-56;ctx.save();ctx.beginPath();ctx.rect(x+12,ty-10,w-24,foot-ty+5);ctx.clip();let yy=ty-state.detailScroll;
 for(const line of wrap(ctx,title(p),w-32,16)){label(ctx,line,x+16,yy,16,'#fff',600);yy+=20;}label(ctx,money(p),x+16,yy+8,23,'#fff',700);yy+=37;
 const description=(p.body||'').split('\n').slice(1).join('\n')||'No additional description provided.';
 for(const line of wrap(ctx,description,w-32,14)){label(ctx,line,x+16,yy,14,'#d1dae0');yy+=19;}
 for(const line of ['Area: '+(p.pickup_town||'Local'),'Category: '+cat(p),'Pickup class: '+(p.size_class||'Not specified'),'Condition: Not specified','Sleipnir delivery · confirmation required','Seller identity is private.']){label(ctx,line,x+16,yy+7,13,'#a9bbc6');yy+=22;}state.detailMax=Math.max(0,yy+state.detailScroll-foot+12);ctx.restore();
 round(ctx,x+12,foot,w-24,43,9,P['birka.accent']);label(ctx,state.cart.has(p.id)?'Added to preview cart':'Buy',W/2,foot+21,15,'#07141a',700,'center');hit(x+12,foot,w-24,43,()=>add(p));}
function filters(ctx,W,bottom,P){if(!state.filters)return;state.hits=[];ctx.fillStyle='rgba(0,0,0,.75)';ctx.fillRect(0,0,W,bottom);const f=state.filters,opts=options(f),x=20,w=W-40,hh=Math.min(bottom-80,55+opts.length*39),y=bottom/2-hh/2;round(ctx,x,y,w,hh,14,'#17232b','#4d7781');label(ctx,f==='town'?'Nearby':f==='price'?'Price':'Category',x+16,y+20,17,'white',700);label(ctx,'×',x+w-20,y+20,24,'#fff',600,'center');hit(x+w-48,y,48,40,()=>state.filters=null);opts.slice(0,Math.floor((hh-42)/39)).forEach((v,i)=>{const py=y+42+i*39;label(ctx,v,x+16,py+17,14,v===state[f]?P['birka.accent']:'#e5edf3',500);hit(x,py,w,39,()=>{state[f]=v;state.filters=null;state.scroll=0;});});}
const sc=K.screen({id:'birka',title:'Birka',area:'Asgard',docId:'birka_marketplace',crumb:'Asgard › Birka <small>· Marketplace preview</small>',docMeta:{widget:'Birka',part:'Two-column marketplace',source:'48 test listings; no order writes'},startGroup:'Birka',startSection:'Header',
 rockContext(){return {page:'swap'};},
 spec(def){def('Birka','Header','birka.header','birka.header','Header height','num',108,{min:75,max:170,step:1,unit:'px'});def('Birka','Header','birka.header','birka.title','Title size','num',29,{min:20,max:42,step:1,unit:'px'});def('Birka','Entrance','birka.header','birka.entrance','Cyan awakening duration','num',.85,{min:0,max:2,step:.05,unit:'s'});def('Birka','Cosmic playlist','birka.header','birka.sky','Background visibility','num',.8,{min:0,max:1,step:.01});def('Birka','Cosmic playlist','birka.header','birka.seconds','Seconds per background','num',14,{min:5,max:60,step:1});def('Birka','Cosmic playlist','birka.header','birka.speed','Playback speed','num',1,{min:0,max:3,step:.05});def('Birka','Product grid','birka.grid','birka.gap','Card spacing','num',9,{min:4,max:20,step:1,unit:'px'});def('Birka','Product grid','birka.grid','birka.ratio','Photo height to width','num',.85,{min:.55,max:1.2,step:.05});def('Birka','Product grid','birka.grid','birka.info','Info strip height','num',74,{min:72,max:95,step:1});def('Birka','Filter stones','birka.header','birka.tabHeight','Filter stone height','num',44,{min:38,max:62,step:1,unit:'px'});def('Birka','Filter stones','birka.header','birka.tabSize','Carved label size','num',14,{min:11,max:18,step:1});def('Birka','Entrance','birka.header','birka.light','Reveal illumination strength','num',.85,{min:0,max:1.5,step:.05});def('Birka','Floating deal stones','birka.grid','birka.dealOn','Show floating shortcuts','bool',true);def('Birka','Floating deal stones','birka.grid','birka.dealSpeed','Crossing speed','num',1,{min:.25,max:2.5,step:.05});def('Birka','Floating deal stones','birka.grid','birka.dealWidth','Stone width','num',104,{min:80,max:145,step:1,unit:'px'});def('Birka','Floating deal stones','birka.grid','birka.dealY','Height over product photos','num',.52,{min:.18,max:.8,step:.02});def('Birka','Product grid','birka.grid','birka.itemTitle','Item title size','num',13,{min:10,max:19,step:1});def('Birka','Product grid','birka.grid','birka.price','Price size','num',18,{min:13,max:25,step:1});def('Birka','Product grid','birka.grid','birka.accent','Accent color','color','#66E4FF');},
 toolbar:[{label:'Reload listings',onclick:reload},{label:'Next sky',onclick:()=>{state.clock+=sc.P['birka.seconds']/Math.max(.1,sc.P['birka.speed']);}}],
 onShow(){state.enter=0;if(!state.rows.length&&!state.loading)reload();},onHide(){state.detail=null;state.filters=null;},
 update(dt){const n=Math.max(0,Math.min(.1,dt));state.clock+=n;state.enter+=n;},
 draw(ctx,now,studio){const W=K.W,H=K.H,P=this.P;state.hits=[];state.emit=[];ctx.fillStyle='#090e15';ctx.fillRect(0,0,W,H);header(ctx,W,P);
 const y=P['birka.header']+6,gap=P['birka.gap'],searchH=42,filtersY=y+searchH+8,tabH=P['birka.tabHeight'],top=filtersY+tabH+10,bottom=H-Math.max(90,K.rockNav?.footprint(this)||0),rows=visible();
 round(ctx,10,y,W-20,searchH,11,'#141d25','#445762');carved(ctx,'⌕',27,y+21,24,P['birka.accent']);emitter(28,y+21,85,g=>{carved(g,'⌕',27,y+21,24,P['birka.accent']);});label(ctx,state.query||'Search Birka',45,y+21,16,state.query?'#fff':'#b1bdc8',400,'left',W-80);hit(10,y,W-20,searchH,showSearch);
 if(state.query){label(ctx,'×',W-27,y+21,22,'#bde6ef',500,'center');hit(W-46,y,38,searchH,()=>{state.query='';state.scroll=0;});}
 const fw=(W-40)/3,cyan=P['birka.accent'];[['category','Category','ᚲ'],['price','Price','ᚠ'],['town','Nearby','ᚱ']].forEach(([f,l,rune],i)=>{const x=10+i*(fw+10),v=state[f],s=(v==='Any'||v==='All')?l:v;stone(ctx,x,filtersY,fw,tabH,i,cyan);
  const light=g=>{carved(g,rune,x+14,filtersY+tabH*.5,15,cyan);carved(g,truncate(g,s,fw-44,P['birka.tabSize'],700),x+27,filtersY+tabH*.5,P['birka.tabSize'],cyan,'left',fw-43);carved(g,'⌄',x+fw-13,filtersY+tabH*.5,18,cyan);};
  light(ctx);emitter(x+fw/2,filtersY+tabH*.5,fw*.95,light);hit(x,filtersY,fw,tabH,()=>state.filters=f);
 });
 const w=(W-20-gap)/2,ph=w*P['birka.ratio'],rh=ph+Math.max(72,P['birka.info'])+gap;state.max=Math.max(0,Math.ceil(rows.length/2)*rh-(bottom-top));state.scroll=Math.max(0,Math.min(state.max,state.scroll));ctx.save();ctx.beginPath();ctx.rect(0,top,W,Math.max(0,bottom-top));ctx.clip();const hitsBefore=state.hits.length;
 rows.forEach((p,i)=>{const yy=top+Math.floor(i/2)*rh-state.scroll;if(yy+rh<top||yy>bottom)return;tile(ctx,p,10+(i%2)*(w+gap),yy,w,ph,P);});
 state.hits.splice(hitsBefore,state.hits.length-hitsBefore,...state.hits.slice(hitsBefore).map(a=>({...a,y:Math.max(top,a.y),h:Math.max(0,Math.min(bottom,a.y+a.h)-Math.max(top,a.y))})).filter(a=>a.h>0));
 if(P['birka.dealOn'] && rows.length && !state.detail && !state.filters){
  const shortcuts=[['Under $25',()=>{state.price='Under $25';state.scroll=0;}],['$25–$100',()=>{state.price='$25–$100';state.scroll=0;}],['Nearby',()=>state.filters='town'],['New finds',()=>{state.query='';state.category='All';state.price='Any';state.town='Any';state.scroll=0;}]];
  const cycle=14/P['birka.dealSpeed'],cl=state.clock%cycle,u=cl/(cycle*.80),idx=Math.floor(state.clock/cycle)%shortcuts.length;
  if(u<=1){const dw=P['birka.dealWidth'],dh=38,dx=W+dw/2-(W+dw*1.6)*u,dy=top+ph*P['birka.dealY']-dh/2+Math.sin(state.clock*1.8)*3;
   ctx.save();ctx.shadowColor='rgba(0,0,0,.65)';ctx.shadowBlur=8;stone(ctx,dx,dy,dw,dh,idx,cyan);ctx.restore();
   const glow=g=>{carved(g,shortcuts[idx][0],dx+dw/2,dy+dh/2,13,cyan);};
   glow(ctx);emitter(dx+dw/2,dy+dh/2,70,glow,{x:0,y:top,w:W,h:bottom-top});hit(Math.max(0,dx),dy,Math.max(0,Math.min(W,dx+dw)-Math.max(0,dx)),dh,shortcuts[idx][1]);}
 }

 if(!rows.length)label(ctx,state.loading?'Loading listings…':state.error||'No matching items',W/2,top+45,14,'#a5b8c4',500,'center',W-24);ctx.restore();
 details(ctx,W,H,P,bottom);filters(ctx,W,bottom,P);if(studio)K.hl(ctx,now);
 },
 pointer:{down(p){state.down={x:p.x,y:p.y,scroll:state.scroll,detail:state.detailScroll,moved:false};},move(p){const d=state.down;if(!d)return;const dy=p.y-d.y;if(Math.abs(dy)>8||Math.abs(p.x-d.x)>10)d.moved=true;if(d.moved&&!state.filters){if(state.detail)state.detailScroll=Math.max(0,Math.min(state.detailMax||0,d.detail-dy));else state.scroll=Math.max(0,Math.min(state.max,d.scroll-dy));}},up(p){const d=state.down;state.down=null;if(!d||d.moved)return;const a=state.hits.slice().reverse().find(a=>p.x>=a.x&&p.x<=a.x+a.w&&p.y>=a.y&&p.y<=a.y+a.h);if(a)a.fn();},cancel(){state.down=null;}},
 pick(p){return p.y<this.P['birka.header']?['Birka','Cosmic playlist']:['Birka','Product grid'];},
 bounds(base){return base==='birka.header'?{x:0,y:0,s:K.W}:{x:0,y:this.P['birka.header'],s:K.W};},
 highlight(ctx,base,sub,H1){if(base==='birka.header')H1(()=>{ctx.beginPath();ctx.rect(2,2,K.W-4,this.P['birka.header']-4);});else if(base==='birka.grid')H1(()=>{ctx.beginPath();ctx.rect(3,this.P['birka.header']+96,K.W-6,K.H-this.P['birka.header']-210);});}
});
/* Paint only over Birka's completed frame, including its own navigation row.
   First frame shows the moving cosmic strip; cyan lights reveal the rest. */
const baseDraw=sc.draw;
sc.draw=function(ctx,now,studio){
 baseDraw.call(this,ctx,now,studio);
 const duration=this.P['birka.entrance'];
 if(!duration||state.enter>=duration)return;
 const W=K.W,H=K.H,top=this.P['birka.header'],u=Math.max(0,Math.min(1,(state.enter/duration-.10)/.90)),e=u*u*(3-2*u);
 ctx.save();ctx.beginPath();ctx.rect(0,top,W,H-top);ctx.clip();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1-e;ctx.fillStyle='#000';ctx.fillRect(0,top,W,H-top);
 const bloom=Math.sin(Math.PI*u)*this.P['birka.light'];const awaken=Math.min(1,Math.max(0,u*2.6));
 for(const item of state.emit){if(item.y<top||item.y>H)continue;const {x,y,r,paint,clip}=item;ctx.save();if(clip){ctx.beginPath();ctx.rect(clip.x,Math.max(top,clip.y),clip.w,Math.max(0,Math.min(H,clip.y+clip.h)-Math.max(top,clip.y)));ctx.clip();}
  ctx.globalAlpha=Math.min(.8,bloom*.62);const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(83,225,255,.7)');g.addColorStop(.3,'rgba(45,190,230,.26)');g.addColorStop(1,'rgba(0,30,45,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  ctx.globalAlpha=Math.min(1,awaken*(1-e)*1.35);paint(ctx);ctx.restore();}
 const navBloom=Math.sin(Math.PI*u)*this.P['birka.light']*.38;ctx.globalAlpha=navBloom;const g=ctx.createRadialGradient(W*.5,H*.90,0,W*.5,H*.90,W*.9);g.addColorStop(0,'rgba(72,210,245,.65)');g.addColorStop(1,'rgba(0,30,45,0)');ctx.fillStyle=g;ctx.fillRect(0,top,W,H-top);

 ctx.restore();
};
})();
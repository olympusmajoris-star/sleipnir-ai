/* Shared element authoring. Every added element keeps its own complete settings. */
(function(G){
  'use strict';
  const Tools=G.StudioPageTools;if(!Tools||Tools.elementsEnabled)return;
  const original=Tools.mount,clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const extras={brightness:1,contrast:1,saturation:1,hue:0,blur:0,flipX:false,flipY:false,locked:false,gradientAngle:90,gradientColors:['#081425','#267b9b'],fadeTop:0,fadeBottom:0};
  function background(asset){
    const solid=asset.kind==='color'||asset.kind==='gradient';
    return {...Tools.makeLayer(solid?'frame':'image',asset),...clone(extras),name:asset.name||'Background',elementType:'background',backgroundKind:asset.kind,
      x:195,y:422,width:390,height:844,fit:'cover',style:solid?'framed':'image',border:0,radius:0,fill:asset.color||'#081425',fillOpacity:solid?1:0,
      gradientColors:clone(asset.colors||extras.gradientColors),gradientAngle:asset.angle??90};
  }
  function debris(){return {...Tools.makeLayer('frame'),...clone(extras),name:'Debris',elementType:'debris',x:195,y:422,width:390,height:844,style:'image',border:0,fillOpacity:0,particles:clone(G.StudioParticles.defaults)};}
  Tools.backgroundLayer=background;
  Tools.mount=function(options){
    const {stage,media,getState,readOnly=false,arrange=()=>{}}=options;
    let host=null,alive=true,paused=false,lastTime=0,clock=0,frame=0,lastDocument=null,active=[];
    const particles=new Map(),assets=new Map(),gestures=new Map(),dialogs=new Set();let usedAssets=new Set();
    const doc=()=>getState().S,list=()=>Array.isArray(doc()?._studioLayers)?doc()._studioLayers:[];
    const base=original({...options,arrange:()=>{}}),api={...base};
    const selected=()=>list().find(l=>l.id===base.selectedId());
    const validDoc=captured=>alive&&!readOnly&&doc()===captured;
    const validLayer=(captured,l)=>validDoc(captured)&&list().includes(l);
    const change=(rebuild=false)=>{if(alive&&!readOnly)base.commit(rebuild);};
    function releaseAssets(keep=new Set()){
      for(const [url,n]of assets)if(!keep.has(url)){n.pause?.();n.removeAttribute('src');if(n.tagName==='VIDEO')n.load?.();assets.delete(url);}
    }
    function resolveAsset(asset){
      const resolved=G.AsgardRuntime?.resolveAsset?G.AsgardRuntime.resolveAsset(asset.url):asset.url;
      const url=G.SharedStudioMedia?.safeURL?.(resolved);if(!url)return null;usedAssets.add(url);
      let node=assets.get(url);if(!node){node=document.createElement(asset.kind==='video'?'video':'img');if(node.tagName==='VIDEO'){node.muted=true;node.loop=true;node.playsInline=true;node.preload='metadata';}node.src=url;assets.set(url,node);}
      if(node.tagName==='VIDEO'){if(paused||document.hidden)node.pause();else if(node.paused)node.play().catch(()=>{});return node.readyState>=2?node:null;}
      return node.complete&&node.naturalWidth?node:null;
    }
    function schedule(){if(alive&&!frame&&active.length)frame=requestAnimationFrame(tick);}
    function tick(now){
      frame=0;if(!alive)return;if(lastTime&&!paused&&!document.hidden)clock+=Math.min(.1,(now-lastTime)/1000);lastTime=now;usedAssets=new Set();
      for(const item of active){
        const l=item.layer,w=Math.max(1,l.width),h=Math.max(1,l.height),dpr=Math.min(G.devicePixelRatio||1,2);
        if(item.canvas.width!==Math.round(w*dpr)||item.canvas.height!==Math.round(h*dpr)){item.canvas.width=Math.round(w*dpr);item.canvas.height=Math.round(h*dpr);}
        const c=item.canvas.getContext('2d');if(!c)continue;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
        G.StudioParticles.render(c,l.particles||{},clock,w,h,resolveAsset,item.state);
      }
      releaseAssets(usedAssets);
      if(!paused&&!document.hidden)schedule();
    }
    function renderExtensions({layers}){
      if(!alive)return;
      if(lastDocument!==doc()){
        lastDocument=doc();clock=0;lastTime=0;gestures.clear();for(const item of particles.values())item.canvas.remove();particles.clear();releaseAssets();
      }
      const ids=new Set();active=[];
      for(const l of layers){
        const node=stage.querySelector('[data-layer="'+CSS.escape(l.id)+'"]'),surface=node?.querySelector('.spt-surface');if(!surface)continue;
        const e={...extras,...l};surface.style.filter=`brightness(${e.brightness}) contrast(${e.contrast}) saturate(${e.saturation}) hue-rotate(${e.hue}deg) blur(${e.blur}px)`;
        surface.style.transform=`scale(${e.flipX?-1:1},${e.flipY?-1:1})`;
        surface.style.maskImage=e.fadeTop||e.fadeBottom?`linear-gradient(to bottom,transparent 0%,black ${e.fadeTop}%,black ${100-e.fadeBottom}%,transparent 100%)`:'';
        if(l.backgroundKind==='gradient'){
          const colors=(Array.isArray(e.gradientColors)?e.gradientColors:extras.gradientColors).map(color=>{const hex=/^#[0-9a-f]{6}$/i.test(color)?color:'#081425',n=parseInt(hex.slice(1),16),a=Math.max(0,Math.min(1,l.fillOpacity??1));return `rgba(${n>>>16},${n>>>8&255},${n&255},${a})`;});
          surface.style.background=`linear-gradient(${e.gradientAngle}deg,${colors.join(',')})`;
        }
        if(l.elementType!=='debris'||!G.StudioParticles)continue;
        ids.add(l.id);let item=particles.get(l.id);
        if(!item){const canvas=el('canvas',null,'spt-particles');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';surface.prepend(canvas);item={canvas,state:G.StudioParticles.createState(),layer:l};particles.set(l.id,item);}
        else if(item.layer!==l){item.layer=l;item.state=G.StudioParticles.createState();}
        if(l.show!==false)active.push(item);
      }
      for(const [id,item]of particles)if(!ids.has(id)){item.canvas.remove();particles.delete(id);}
      if(!active.length){cancelAnimationFrame(frame);frame=0;lastTime=0;releaseAssets();}else schedule();
    }
    function chooseBackground(){
      if(!alive||readOnly||!media?.open)return;const captured=doc();
      media.open({purpose:'backgrounds',accept:'image/*,video/*',onSelect:asset=>{if(!validDoc(captured)||!asset)return;base.add('frame',[asset],(layer,a)=>Object.assign(layer,background(a),{id:layer.id}));}});
    }
    function addDebris(){
      if(!alive||readOnly||!G.StudioParticles||!media?.open)return;const captured=doc();
      media.open({multiple:true,accept:'image/*,video/*',onSelect:chosen=>{if(!validDoc(captured)||!Array.isArray(chosen)||!chosen.length)return;base.add('frame',[{}],layer=>{const value=debris();value.particles.assets=clone(chosen);value.particles.appearance='assets';Object.assign(layer,value,{id:layer.id});});}});
    }
    function chooseElement(){
      if(!alive||readOnly)return;const captured=doc(),previous=document.activeElement,d=el('dialog',null,'sm-dialog element-chooser'),head=el('header');head.append(el('h2','Add element'));const close=el('button','Close');close.type='button';head.append(close);d.append(head);d.setAttribute('aria-label','Add element');
      let finished=false;const finish=()=>{if(finished)return;finished=true;dialogs.delete(finish);d.close();d.remove();previous?.focus();};dialogs.add(finish);
      const grid=el('div',null,'element-choice-grid'),actions=[
        ['Backgrounds',chooseBackground,!!media?.open],
        ['Image or video',()=>media.open({multiple:true,onSelect:chosen=>{if(validDoc(captured))base.add('image',chosen);}}),!!media?.open],
        ['Debris',addDebris,!!G.StudioParticles&&!!media?.open],['Text',()=>base.add('text'),true],['Button',()=>base.add('button'),true],['Frame or panel',()=>base.add('frame'),true]
      ];
      for(const [name,action,enabled]of actions){const b=el('button',name);b.type='button';b.disabled=!enabled;b.onclick=()=>{finish();if(validDoc(captured))action();};grid.append(b);}d.append(grid);close.onclick=finish;d.oncancel=e=>{e.preventDefault();finish();};document.body.append(d);d.showModal();
    }
    function group(panel,name){const d=el('details',null,'pg-grp');d.open=true;d.dataset.studioGroup=name;d.append(el('summary',name));panel.append(d);return d;}
    function field(g,object,spec,onChange){
      const captured=doc(),layer=selected(),canEdit=()=>validLayer(captured,layer)&&(!layer.locked||spec.key==='locked');
      const row=el('div',null,'pg-row element-control'),label=el('label',spec.label),wrap=el('div',null,'element-control-input'),type=spec.type,input=el(type==='select'?'select':'input');input.setAttribute('aria-label',spec.label);input.dataset.control=spec.key;
      const put=value=>{if(!canEdit())return;object[spec.key]=value;onChange();};
      if(type==='select'){for(const [v,t]of spec.options||[]){const o=el('option',t);o.value=v;input.append(o);}input.value=object[spec.key]??spec.default;input.onchange=()=>put(input.value);}
      else if(type==='checkbox'){input.type='checkbox';input.checked=object[spec.key]??spec.default;input.onchange=()=>put(input.checked);}
      else if(type==='range'){
        input.type='range';Object.assign(input,{min:spec.min,max:spec.max,step:spec.step||1,value:object[spec.key]??spec.default});const exact=el('input');exact.type='number';exact.setAttribute('aria-label',spec.label+' exact value');Object.assign(exact,{min:spec.min,max:spec.max,step:spec.step||1,value:input.value});
        const update=value=>{if(value==='')return;const n=Number(value);if(!Number.isFinite(n))return;const v=Math.max(spec.min,Math.min(spec.max,n));input.value=exact.value=v;put(v);};input.oninput=()=>update(input.value);exact.onchange=()=>update(exact.value);wrap.append(exact);
      }else{input.type=type;input.value=object[spec.key]??spec.default??'';input.oninput=()=>put(input.value);}
      const reset=el('button','↺','element-reset');reset.type='button';reset.title='Reset '+spec.label;reset.setAttribute('aria-label','Reset '+spec.label);reset.onclick=()=>{if(!canEdit())return;object[spec.key]=clone(spec.default);onChange();if(host?.isConnected)api.panel(host);};
      wrap.prepend(input);row.append(label,wrap,reset);g.append(row);return row;
    }
    function resetLayer(l){
      const source={id:l.id,name:l.name,src:l.src,mediaKind:l.mediaKind};for(const k of ['scene','productMap','sourceRecord','sourceTable','panels','action'])if(l[k]!==undefined)source[k]=clone(l[k]);
      let reset;
      if(l.elementType==='background')reset=background({kind:l.backgroundKind||l.mediaKind||'image',url:l.src,name:l.name,color:l.fill,colors:clone(l.gradientColors),angle:l.gradientAngle});
      else if(l.elementType==='debris'&&G.StudioParticles){reset=debris();reset.particles.assets=clone(l.particles?.assets||[]);reset.particles.appearance=l.particles?.appearance||reset.particles.appearance;}
      else reset={...Tools.makeLayer(l.kind),...clone(extras)};
      for(const k of Object.keys(l))delete l[k];Object.assign(l,reset,source);change(true);
    }
    api.panel=function(panel){
      if(!alive||readOnly)return;host=panel;base.panel(panel);const context=panel.querySelector('.spt-context');if(!context)return;
      const actions=el('div',null,'sm-actions element-primary-actions');for(const [name,fn]of [['Backgrounds',chooseBackground],['Add element',chooseElement]]){const b=el('button',name);b.type='button';b.onclick=fn;b.disabled=name==='Backgrounds'&&!media?.open;actions.append(b);}context.prepend(actions);
      const l=selected();if(!l){arrange(panel,'design');return;}const captured=doc();
      const appearance=group(panel,'Appearance');
      for(const [key,label,min,max,step]of [['brightness','Brightness',0,3,.05],['contrast','Contrast',0,3,.05],['saturation','Color strength',0,3,.05],['hue','Hue',-180,180,1],['blur','Blur',0,40,.5],['fadeTop','Top edge fade',0,50,1],['fadeBottom','Bottom edge fade',0,50,1]])field(appearance,l,{key,label,type:'range',min,max,step,default:extras[key]},change);
      for(const key of ['flipX','flipY'])field(appearance,l,{key,label:key==='flipX'?'Flip horizontally':'Flip vertically',type:'checkbox',default:false},change);
      if(l.backgroundKind==='gradient'){
        const gradient=group(panel,'Gradient');l.gradientColors=clone(l.gradientColors||extras.gradientColors);
        l.gradientColors.forEach((value,i)=>{const box={color:value};field(gradient,box,{key:'color',label:'Color '+(i+1),type:'color',default:value},()=>{l.gradientColors[i]=box.color;change();});});
        field(gradient,l,{key:'gradientAngle',label:'Gradient direction',type:'range',min:0,max:360,step:1,default:90},change);
      }
      if(l.elementType==='debris'&&G.StudioParticles){
        l.particles=G.StudioParticles.normalize(l.particles);const groups=new Map();
        for(const s of G.StudioParticles.schema){
          if(s.when&&l.particles[s.when.key]!==s.when.value)continue;let g=groups.get(s.group);if(!g){g=group(panel,s.group);groups.set(s.group,g);}
          if(s.type==='assets'){
            const b=el('button','Choose debris artwork');b.type='button';b.disabled=!media?.open;b.onclick=()=>media?.open?.({multiple:true,onSelect:chosen=>{if(!validLayer(captured,l)||l.locked)return;l.particles[s.key]=chosen;l.particles.appearance='assets';change(true);}});g.append(b,el('p',(l.particles[s.key]?.length||0)+' selected pieces'));
          }else field(g,l.particles,s,()=>change(s.type==='select'));
        }
      }
      const manage=group(panel,'Lock & reset');field(manage,l,{key:'locked',label:'Lock this element',type:'checkbox',default:false},()=>change(true));
      const reset=el('button','Reset element settings');reset.type='button';reset.disabled=!!l.locked;reset.onclick=()=>{if(validLayer(captured,l)&&!l.locked)resetLayer(l);};manage.append(reset);
      if(l.locked)for(const g of panel.querySelectorAll('[data-studio-group]'))if(g!==manage)g.querySelectorAll('input,select,button,textarea').forEach(n=>n.disabled=true);
      arrange(panel,'design');base.sync();
    };
    function push(event){
      if(!alive||base.isEditing()||paused||document.hidden||!G.StudioParticles)return false;let pushed=false;
      for(const item of active){const l=item.layer;if(l.particles?.interactive===false)continue;const a=-(l.rotation||0)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=event.x-l.x,dy=event.y-l.y;
        let x=c*dx-s*dy+l.width/2,y=s*dx+c*dy+l.height/2,vx=c*event.dx-s*event.dy,vy=s*event.dx+c*event.dy;
        if(l.flipX){x=l.width-x;vx=-vx;}if(l.flipY){y=l.height-y;vy=-vy;}
        if(x<0||y<0||x>l.width||y>l.height)continue;
        pushed=G.StudioParticles.impulse(item.state,{x,y,dx:vx,dy:vy,time:clock})||pushed;
      }if(pushed)schedule();return pushed;
    }
    function point(event){const overlay=stage.querySelector('.spt-stage'),rect=overlay?.getBoundingClientRect();if(!rect?.width)return null;return {x:(event.clientX-rect.left)*390/rect.width,y:(event.clientY-rect.top)*844/rect.height};}
    const down=e=>{if(!alive||base.isEditing()||!active.length||e.button!==0)return;const p=point(e);if(p)gestures.set(e.pointerId,{...p,time:performance.now()});};
    const move=e=>{const before=gestures.get(e.pointerId);if(!before)return;const p=point(e),now=performance.now();if(!p||now-before.time<25)return;const dt=Math.max(.025,(now-before.time)/1000);push({...p,dx:(p.x-before.x)/dt,dy:(p.y-before.y)/dt});gestures.set(e.pointerId,{...p,time:now});};
    const up=e=>{move(e);gestures.delete(e.pointerId);};
    stage.addEventListener('pointerdown',down,true);document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true);
    const visibility=()=>api.pause(document.hidden);document.addEventListener('visibilitychange',visibility);
    api.chooseBackground=chooseBackground;api.chooseElement=chooseElement;api.addDebris=addDebris;api.currentLayer=selected;api.impulse=push;
    api.pause=value=>{paused=!!value;lastTime=0;base.pause(value);if(paused){gestures.clear();for(const n of assets.values())n.pause?.();}else schedule();};
    api.dispose=()=>{if(!alive)return;alive=false;cancelAnimationFrame(frame);for(const finish of [...dialogs])finish();releaseAssets();particles.clear();gestures.clear();stage.removeEventListener('pointerdown',down,true);document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);document.removeEventListener('visibilitychange',visibility);base.dispose();};
    base.setPanelRenderer(api.panel);base.setSyncListener(renderExtensions);base.sync();
    return api;
  };
  Tools.elementsEnabled=true;
})(window);

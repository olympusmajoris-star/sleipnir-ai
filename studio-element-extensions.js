/* Shared element authoring. Every added element keeps its own complete settings. */
(function(G){
  'use strict';
  const Tools=G.StudioPageTools;if(!Tools||Tools.elementsEnabled)return;
  const original=Tools.mount,clone=x=>x==null?x:JSON.parse(JSON.stringify(x));
  const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const extras={brightness:1,contrast:1,saturation:1,hue:0,blur:0,flipX:false,flipY:false,locked:false,gradientAngle:90,gradientColors:['#081425','#267b9b'],fadeTop:0,fadeBottom:0};
  // Layout metadata groups related settings without changing their inputs or save handlers.
  const fieldModules={brightness:'Light & focus',contrast:'Light & focus',blur:'Light & focus',saturation:'Color',hue:'Color',fadeTop:'Edge fades',fadeBottom:'Edge fades',flipX:'Flip',flipY:'Flip',gradientAngle:'Gradient',locked:'Lock & reset'};
  const particleModules={
    enabled:'Particle amount',count:'Particle amount',appearance:'Particle artwork',assets:'Particle artwork',lineThickness:'Particle artwork',
    sizeMin:'Particle size',sizeMax:'Particle size',sizeVariance:'Particle size',spacing:'Spacing',scatter:'Spacing',
    speedMin:'Speed',speedMax:'Speed',acceleration:'Speed',angle:'Direction',directionSpread:'Direction',gravity:'Direction',
    drift:'Drift',driftPeriod:'Drift',wobble:'Wobble',wobblePeriod:'Wobble',
    rotation:'Starting rotation',rotationSpread:'Starting rotation',spinMin:'Spin',spinMax:'Spin',
    depthMin:'Depth',depthMax:'Depth',parallax:'Depth',boundary:'Path edges',entryEdge:'Path edges',exitEdge:'Path edges',loop:'Playback',paused:'Playback',
    opacity:'Opacity',opacityVariance:'Opacity',fadeIn:'Fades',fadeOut:'Fades',tint:'Color & light',tintAmount:'Color & light',brightness:'Color & light',
    shadow:'Shadow appearance',shadowColor:'Shadow appearance',shadowBlur:'Shadow appearance',shadowX:'Shadow position',shadowY:'Shadow position',
    glow:'Glow',glowColor:'Glow',glowBlur:'Glow',interactive:'Push & flick',pushStrength:'Push & flick',pushRadius:'Push & flick',impulseDecay:'Push & flick',seed:'Variation'
  };
  const markControl=(row,key,module)=>{row.dataset.studioControlKey=key;row.dataset.studioModule=module;return row;};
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
    let host=null,alive=true,paused=false,lastTime=0,clock=0,frame=0,symbolFrame=0,lastDocument=null,active=[];
    const particles=new Map(),assets=new Map(),gestures=new Map(),dialogs=new Set();let usedAssets=new Set();
    const symbolViews=new Map(),symbolAssets=new Map(),symbolSelections=new Map();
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
        const decorate=G.StudioSymbols&&l.symbols?.length?(context,width,height)=>G.StudioSymbols.draw(context,l.symbols,width,height,src=>resolveAsset({url:src,kind:'image'})):undefined;
        G.StudioParticles.render(c,l.particles||{},clock,w,h,resolveAsset,item.state,decorate);
      }
      releaseAssets(usedAssets);
      if(!paused&&!document.hidden)schedule();
    }
    function symbolURL(src){return G.SharedStudioMedia?.safeURL?.(G.AsgardRuntime?.resolveAsset?G.AsgardRuntime.resolveAsset(src):src)||'';}
    function repaintSymbols(){
      if(!alive||symbolFrame)return;
      symbolFrame=requestAnimationFrame(()=>{symbolFrame=0;if(alive)for(const view of symbolViews.values())paintSymbols(view);});
    }
    function resolveSymbolAsset(src){
      const url=symbolURL(src);if(!url)return null;
      let image=symbolAssets.get(url);
      if(!image){image=document.createElement('img');image.onload=repaintSymbols;image.onerror=repaintSymbols;symbolAssets.set(url,image);image.src=url;}
      return image.complete&&image.naturalWidth?image:null;
    }
    function paintSymbols(view){
      if(!alive||!G.StudioSymbols||!list().includes(view.layer))return;
      const w=Math.max(1,view.surface.clientWidth||view.layer.width||1),h=Math.max(1,view.surface.clientHeight||view.layer.height||1),ids=new Set();
      for(const symbol of view.symbols){
        ids.add(symbol.id);let canvas=view.canvases.get(symbol.id);
        if(!canvas){canvas=el('canvas',null,'spt-symbol');canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;pointer-events:none;z-index:3';view.canvases.set(symbol.id,canvas);}
        const boxW=w*symbol.width/100,boxH=h*symbol.height/100,pad=symbol.look==='flat'?0:Math.ceil(Math.max(.5,Math.min(boxW,boxH)*(.012+symbol.relief*.024))*7);
        const fullW=boxW+pad*2,fullH=boxH+pad*2,dpr=Math.min(G.devicePixelRatio||1,2,2048/fullW,2048/fullH);
        canvas.style.left=symbol.x+'%';canvas.style.top=symbol.y+'%';canvas.style.width=fullW+'px';canvas.style.height=fullH+'px';
        canvas.style.transform=`translate(-50%,-50%) rotate(${symbol.rotation}deg) scale(${symbol.flipX?-1:1},${symbol.flipY?-1:1})`;
        canvas.style.opacity=symbol.opacity;canvas.style.mixBlendMode=symbol.blend;
        if(canvas.width!==Math.max(1,Math.round(fullW*dpr))||canvas.height!==Math.max(1,Math.round(fullH*dpr))){canvas.width=Math.max(1,Math.round(fullW*dpr));canvas.height=Math.max(1,Math.round(fullH*dpr));}
        view.surface.append(canvas);const c=canvas.getContext('2d');if(!c)continue;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,fullW,fullH);c.translate(pad,pad);
        // CSS supplies placement and blending against the parent's actual artwork.
        G.StudioSymbols.draw(c,[{...symbol,x:50,y:50,width:100,height:100,rotation:0,flipX:false,flipY:false,opacity:1,blend:'normal'}],boxW,boxH,resolveSymbolAsset);
      }
      for(const [id,canvas]of view.canvases)if(!ids.has(id)){canvas.remove();view.canvases.delete(id);}
    }
    function releaseSymbolAssets(keep=new Set()){
      for(const [url,image]of symbolAssets)if(!keep.has(url)){image.onload=image.onerror=null;image.removeAttribute('src');symbolAssets.delete(url);}
    }
    function clearSymbols(){
      cancelAnimationFrame(symbolFrame);symbolFrame=0;for(const view of symbolViews.values())for(const canvas of view.canvases.values())canvas.remove();symbolViews.clear();releaseSymbolAssets();
    }
    function renderSymbols(layer,surface,ids){
      if(layer.elementType==='debris'||layer.show===false||!G.StudioSymbols)return;
      const symbols=G.StudioSymbols.normalize(layer.symbols).filter(symbol=>symbol.show);if(!symbols.length)return;
      ids.add(layer.id);let view=symbolViews.get(layer.id);
      if(!view){view={canvases:new Map()};symbolViews.set(layer.id,view);}
      Object.assign(view,{layer,surface,symbols});paintSymbols(view);
    }
    function renderExtensions({layers}){
      if(!alive)return;
      if(lastDocument!==doc()){
        lastDocument=doc();clock=0;lastTime=0;gestures.clear();for(const item of particles.values())item.canvas.remove();particles.clear();releaseAssets();clearSymbols();symbolSelections.clear();
      }
      const ids=new Set(),symbolIds=new Set();active=[];
      for(const l of layers){
        const node=stage.querySelector('[data-layer="'+CSS.escape(l.id)+'"]'),surface=node?.querySelector('.spt-surface');if(!surface)continue;
        const e={...extras,...l};surface.style.filter=`brightness(${e.brightness}) contrast(${e.contrast}) saturate(${e.saturation}) hue-rotate(${e.hue}deg) blur(${e.blur}px)`;
        surface.style.transform=`scale(${e.flipX?-1:1},${e.flipY?-1:1})`;
        surface.style.maskImage=e.fadeTop||e.fadeBottom?`linear-gradient(to bottom,transparent 0%,black ${e.fadeTop}%,black ${100-e.fadeBottom}%,transparent 100%)`:'';
        if(l.backgroundKind==='gradient'){
          const colors=(Array.isArray(e.gradientColors)?e.gradientColors:extras.gradientColors).map(color=>{const hex=/^#[0-9a-f]{6}$/i.test(color)?color:'#081425',n=parseInt(hex.slice(1),16),a=Math.max(0,Math.min(1,l.fillOpacity??1));return `rgba(${n>>>16},${n>>>8&255},${n&255},${a})`;});
          surface.style.background=`linear-gradient(${e.gradientAngle}deg,${colors.join(',')})`;
        }
        renderSymbols(l,surface,symbolIds);
        if(l.elementType!=='debris'||!G.StudioParticles)continue;
        ids.add(l.id);let item=particles.get(l.id);
        if(!item){const canvas=el('canvas',null,'spt-particles');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';surface.prepend(canvas);item={canvas,state:G.StudioParticles.createState(),layer:l};particles.set(l.id,item);}
        else if(item.layer!==l){item.layer=l;item.state=G.StudioParticles.createState();}
        if(l.show!==false)active.push(item);
      }
      for(const [id,item]of particles)if(!ids.has(id)){item.canvas.remove();particles.delete(id);}
      for(const [id,view]of symbolViews)if(!symbolIds.has(id)){for(const canvas of view.canvases.values())canvas.remove();symbolViews.delete(id);}
      const keepSymbols=new Set();for(const view of symbolViews.values())for(const symbol of view.symbols)if(symbol.kind==='image')keepSymbols.add(symbolURL(symbol.src));releaseSymbolAssets(keepSymbols);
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
      const captured=doc(),layer=selected(),canEdit=()=>validLayer(captured,layer)&&(!layer.locked||spec.key==='locked')&&(!spec.canEdit||spec.canEdit());
      const row=el('div',null,'pg-row element-control'),label=el('label',spec.label),wrap=el('div',null,'element-control-input'),type=spec.type,input=el(type==='select'?'select':'input');input.setAttribute('aria-label',spec.label);input.dataset.control=spec.key;
      markControl(row,spec.controlKey||spec.key,spec.module||fieldModules[spec.key]||g.dataset.studioGroup||spec.label);
      const put=value=>{if(!canEdit())return;object[spec.key]=value;onChange();};
      if(type==='select'){for(const [v,t]of spec.options||[]){const o=el('option',t);o.value=v;input.append(o);}input.value=object[spec.key]??spec.default;input.onchange=()=>put(input.value);}
      else if(type==='checkbox'){input.type='checkbox';input.checked=object[spec.key]??spec.default;input.onchange=()=>put(input.checked);}
      else if(type==='range'){
        input.type='range';Object.assign(input,{min:spec.min,max:spec.max,step:spec.step||1,value:object[spec.key]??spec.default});const exact=el('input');exact.type='number';exact.setAttribute('aria-label',spec.label+' exact value');Object.assign(exact,{min:spec.min,max:spec.max,step:spec.step||1,value:input.value});
        const update=(value,commit=true)=>{
          if(!canEdit())return;
          const n=Number(value);
          if(value===''||!Number.isFinite(n)){if(commit)exact.value=input.value;return;}
          // Leave partial or out-of-range typing alone until the field is committed.
          if(!commit&&(n<spec.min||n>spec.max))return;
          input.value=Math.max(spec.min,Math.min(spec.max,n));
          if(commit)exact.value=input.value;
          put(Number(input.value));
        };
        input.oninput=()=>update(input.value);exact.oninput=()=>update(exact.value,false);exact.onchange=()=>update(exact.value,true);wrap.append(exact);
      }else{input.type=type;input.value=object[spec.key]??spec.default??'';input.oninput=()=>put(input.value);}
      const reset=el('button','↺','element-reset');reset.type='button';reset.title='Reset '+spec.label;reset.setAttribute('aria-label','Reset '+spec.label);reset.onclick=()=>{if(!canEdit())return;object[spec.key]=clone(spec.default);onChange();if(host?.isConnected)api.panel(host);};
      wrap.prepend(input);row.append(label,wrap,reset);g.append(row);return row;
    }
    const symbolList=layer=>G.StudioSymbols?.normalize(layer?.symbols)||[];
    const validSymbolOwner=(captured,layer)=>!!layer&&validLayer(captured,layer)&&!layer.locked&&selected()===layer;
    function writeSymbols(captured,layer,symbols,selection,rebuild=true){
      if(!G.StudioSymbols||!validSymbolOwner(captured,layer))return false;
      layer.symbols=G.StudioSymbols.normalize(symbols);symbolSelections.set(layer.id,selection||layer.symbols[0]?.id||'');change(rebuild);return true;
    }
    function chooseSymbolImage(replaceId=''){
      const captured=doc(),layer=selected();if(!G.StudioSymbols||!media?.open||!validSymbolOwner(captured,layer))return;
      if(!replaceId&&symbolList(layer).length>=32)return;
      media.open({accept:'image/*',multiple:false,onSelect:asset=>{
        if(!validSymbolOwner(captured,layer)||!asset?.url||(asset.kind&&asset.kind!=='image'))return;
        const symbols=symbolList(layer);let symbol;
        if(replaceId){const index=symbols.findIndex(value=>value.id===replaceId);if(index<0||symbolSelections.get(layer.id)!==replaceId)return;symbol=G.StudioSymbols.create({...symbols[index],kind:'image',src:asset.url,name:asset.name||symbols[index].name});symbols[index]=symbol;}
        else{if(symbols.length>=32)return;symbol=G.StudioSymbols.create({kind:'image',src:asset.url,name:asset.name||'Artwork'});symbols.push(symbol);}
        writeSymbols(captured,layer,symbols,symbol.id);
      }});
    }
    function addSymbolText(){
      const captured=doc(),layer=selected();if(!G.StudioSymbols||!validSymbolOwner(captured,layer))return;
      const symbols=symbolList(layer);if(symbols.length>=32)return;const symbol=G.StudioSymbols.create({kind:'text',name:'Text / rune',text:''});symbols.push(symbol);writeSymbols(captured,layer,symbols,symbol.id);
    }
    function symbolsPanel(panel,layer){
      const g=group(panel,'Symbols & artwork'),captured=doc(),symbols=symbolList(layer),available=!!G.StudioSymbols;
      const selection=markControl(el('div',null,'pg-row element-control'),'symbols.selection','Symbols'),actions=el('div',null,'sm-actions');
      const addAction=(label,action,disabled=false)=>{const b=el('button',label);b.type='button';b.disabled=disabled||layer.locked;b.onclick=action;actions.append(b);return b;};
      addAction('Add artwork',()=>chooseSymbolImage(),!available||!media?.open||symbols.length>=32);addAction('Add text / rune',addSymbolText,!available||symbols.length>=32);
      selection.append(actions);g.append(selection);
      if(!available){g.append(el('p','Symbol tools could not load. Reload this page to retry.','note'));return;}
      if(!symbols.length){g.append(el('p','Add your artwork or type a symbol. It stays attached to this element as it moves and turns.','note'));return;}
      let id=symbolSelections.get(layer.id);if(!symbols.some(symbol=>symbol.id===id))id=symbols[0].id;symbolSelections.set(layer.id,id);
      const choose=el('select');choose.setAttribute('aria-label','Choose attached symbol');for(const [index,symbol]of symbols.entries()){const option=el('option',(index+1)+'. '+(symbol.name||(symbol.kind==='text'?'Text / rune':'Artwork')));option.value=symbol.id;choose.append(option);}choose.value=id;
      choose.onchange=()=>{if(!validLayer(captured,layer)||selected()!==layer)return;symbolSelections.set(layer.id,choose.value);if(host?.isConnected)api.panel(host);};selection.prepend(choose);
      const current=symbols.find(symbol=>symbol.id===id),edited={...current};
      const canEdit=()=>validSymbolOwner(captured,layer)&&symbolSelections.get(layer.id)===id&&symbolList(layer).some(symbol=>symbol.id===id);
      const update=()=>{if(!canEdit())return;const latest=symbolList(layer),index=latest.findIndex(symbol=>symbol.id===id);latest[index]=G.StudioSymbols.create(edited);writeSymbols(captured,layer,latest,id,false);};
      addAction('Duplicate symbol',()=>{if(!canEdit())return;const latest=symbolList(layer);if(latest.length>=32)return;const copy=G.StudioSymbols.create({...latest.find(symbol=>symbol.id===id),id:undefined,name:edited.name+' copy'});latest.push(copy);writeSymbols(captured,layer,latest,copy.id);},symbols.length>=32);
      addAction('Remove symbol',()=>{if(canEdit())writeSymbols(captured,layer,symbolList(layer).filter(symbol=>symbol.id!==id),'');});
      if(current.kind==='image'){
        const artwork=markControl(el('div',null,'pg-row element-control'),'symbols.'+id+'.src','Artwork'),replace=el('button','Replace artwork');replace.type='button';replace.disabled=!media?.open||layer.locked;replace.onclick=()=>{if(canEdit())chooseSymbolImage(id);};artwork.append(replace,el('p',current.name));g.append(artwork);
      }
      const specs=[
        {key:'name',label:'Symbol name',type:'text',module:'Symbols'},
        {key:'show',label:'Show this symbol',type:'checkbox',module:'Symbols'},
        ...(current.kind==='text'?[{key:'text',label:'Text or rune',type:'text',module:'Artwork'},{key:'color',label:'Text color',type:'color',module:'Artwork'}]:[]),
        ...[['x','Across the object',-100,200,.5],['y','Down the object',-100,200,.5]].map(([key,label,min,max,step])=>({key,label,type:'range',min,max,step,module:'Position'})),
        ...[['width','Symbol width'],['height','Symbol height']].map(([key,label])=>({key,label,type:'range',min:1,max:200,step:.5,module:'Size'})),
        {key:'rotation',label:'Symbol rotation',type:'range',min:-180,max:180,step:1,module:'Rotation & flip'},
        {key:'flipX',label:'Flip symbol horizontally',type:'checkbox',module:'Rotation & flip'},
        {key:'flipY',label:'Flip symbol vertically',type:'checkbox',module:'Rotation & flip'},
        {key:'opacity',label:'Symbol opacity',type:'range',min:0,max:1,step:.01,module:'Surface appearance'},
        {key:'blend',label:'Blend with the object',type:'select',module:'Surface appearance',options:[['normal','Normal'],['multiply','Multiply'],['screen','Screen'],['overlay','Overlay']]},
        {key:'look',label:'Symbol appearance',type:'select',module:'Surface appearance',options:[['flat','Flat'],['carved','Carved'],['raised','Raised']]},
        {key:'relief',label:'Carved / raised strength',type:'range',min:0,max:1,step:.01,module:'Surface appearance'}
      ];
      for(const spec of specs)field(g,edited,{...spec,controlKey:'symbols.'+id+'.'+spec.key,default:G.StudioSymbols.defaults[spec.key],canEdit},update);
      g.append(el('p','Position and size are percentages of the object. Carved and raised add decorative light and shadow.','note'));
    }
    function resetLayer(l){
      const source={id:l.id,name:l.name,src:l.src,mediaKind:l.mediaKind};for(const k of ['scene','productMap','sourceRecord','sourceTable','panels','action','symbols'])if(l[k]!==undefined)source[k]=clone(l[k]);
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
        l.gradientColors.forEach((value,i)=>{const box={color:value};field(gradient,box,{key:'color',controlKey:'gradientColors.'+i,module:'Gradient',label:'Color '+(i+1),type:'color',default:value},()=>{l.gradientColors[i]=box.color;change();});});
        field(gradient,l,{key:'gradientAngle',label:'Gradient direction',type:'range',min:0,max:360,step:1,default:90},change);
      }
      if(l.elementType==='debris'&&G.StudioParticles){
        l.particles=G.StudioParticles.normalize(l.particles);const groups=new Map();
        for(const s of G.StudioParticles.schema){
          if(s.when&&l.particles[s.when.key]!==s.when.value)continue;let g=groups.get(s.group);if(!g){g=group(panel,s.group);groups.set(s.group,g);}
          if(s.type==='assets'){
            const row=markControl(el('div',null,'pg-row element-control'),'particles.'+s.key,particleModules[s.key]||s.group),b=el('button','Choose debris artwork');b.type='button';b.disabled=!media?.open;b.onclick=()=>media?.open?.({multiple:true,onSelect:chosen=>{if(!validLayer(captured,l)||l.locked)return;l.particles[s.key]=chosen;l.particles.appearance='assets';change(true);}});row.append(b,el('p',(l.particles[s.key]?.length||0)+' selected pieces'));g.append(row);
          }else field(g,l.particles,{...s,controlKey:'particles.'+s.key,module:particleModules[s.key]||s.group},()=>change(s.type==='select'));
        }
      }
      symbolsPanel(panel,l);
      const manage=group(panel,'Lock & reset');field(manage,l,{key:'locked',label:'Lock this element',type:'checkbox',default:false},()=>change(true));
      const reset=el('button','Reset element settings');reset.type='button';reset.disabled=!!l.locked;reset.onclick=()=>{if(validLayer(captured,l)&&!l.locked)resetLayer(l);};const resetRow=markControl(el('div',null,'pg-row element-control'),'element.reset','Lock & reset');resetRow.append(reset);manage.append(resetRow);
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
    api.chooseBackground=chooseBackground;api.chooseElement=chooseElement;api.addDebris=addDebris;api.addSymbolImage=chooseSymbolImage;api.addSymbolText=addSymbolText;api.currentLayer=selected;api.impulse=push;
    api.pause=value=>{paused=!!value;lastTime=0;base.pause(value);if(paused){gestures.clear();for(const n of assets.values())n.pause?.();}else schedule();};
    api.dispose=()=>{if(!alive)return;alive=false;cancelAnimationFrame(frame);for(const finish of [...dialogs])finish();releaseAssets();clearSymbols();symbolSelections.clear();particles.clear();gestures.clear();stage.removeEventListener('pointerdown',down,true);document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);document.removeEventListener('visibilitychange',visibility);base.dispose();};
    base.setPanelRenderer(api.panel);base.setSyncListener(renderExtensions);base.sync();
    return api;
  };
  Tools.elementsEnabled=true;
})(window);

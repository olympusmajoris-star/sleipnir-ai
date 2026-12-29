/* The same Backgrounds and Add element entry points on every StudioKit page. */
(() => {
  'use strict';
  const kit=window.StudioKit;if(!kit)return;
  const base=new URL('.',document.currentScript.src),cache=new Map(),drafts=new Map();let painter=null,strip=null;
  const stamp=(page,part)=>JSON.stringify([page,part]);
  function loadScript(file,exists){if(exists())return Promise.resolve();return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=new URL(file,base).href;s.onload=resolve;s.onerror=()=>reject(Error('Element tools could not load'));document.head.append(s);});}
  const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('studio-media.css?v=backgrounds-1203',base).href;document.head.append(style);
  const dependencies=Promise.all([
    loadScript('portable-layer-store.js',()=>window.PortableLayerStore),
    loadScript('studio-particles.js?v=symbols-1203b',()=>window.StudioParticles),
    loadScript('studio-symbols.js?v=symbols-1203b',()=>window.StudioSymbols),
    loadScript('studio-elements-canvas.js?v=symbols-1203b',()=>window.StudioElementsCanvas),
    loadScript('studio-media.js?v=backgrounds-1203',()=>window.SharedStudioMedia)
  ]).then(()=>loadScript('studio-page-tools.js?v=elements-1203',()=>window.StudioPageTools))
    .then(()=>loadScript('studio-element-extensions.js?v=layout-1203c',()=>window.StudioPageTools?.elementsEnabled))
    .then(()=>loadScript('portable-layer-surface.js?v=1203',()=>window.PortableLayerSurface))
    .then(()=>{painter=StudioElementsCanvas.create();return loadScript('studio-portable-layers.js?v=1203',()=>window.StudioPortableLayersMounted);});
  dependencies.catch(()=>kit.status?.('The element tools could not load. Reload this page to retry.'));
  const page=id=>kit.transitionRoute(id);
  function read(id,part){
    const key=stamp(page(id),part);if(drafts.has(key))return drafts.get(key);
    let entry=cache.get(key);if(!entry){entry={layers:[],loading:true};cache.set(key,entry);dependencies.then(()=>PortableLayerStore.read({page:page(id),part})).then(row=>{entry.layers=row.layers;entry.loading=false;}).catch(()=>{entry.loading=false;});}
    return entry.layers;
  }
  kit.setElementDraft=(target,layers)=>drafts.set(stamp(target.page,target.part||''),layers);
  kit.hasElementBackground=id=>!!painter&&read(id,'background').some(layer=>layer.show!==false);
  kit.drawElementBackground=(ctx,id,now)=>{const layers=read(id,'background');if(layers.length&&painter)painter.draw(ctx,layers,now,kit.W,kit.H);};
  kit.hasElementStripBackground=id=>read(id,'top-background').length>0;
  kit.elementStripSnapshot=(id,w,h,now)=>{
    const layers=read(id,'top-background');if(!layers.length||!painter)return null;
    strip||=document.createElement('canvas');const scale=2;if(strip.width!==Math.ceil(w*scale)||strip.height!==Math.ceil(h*scale)){strip.width=Math.ceil(w*scale);strip.height=Math.ceil(h*scale);}
    const c=strip.getContext('2d');c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,w,h);painter.draw(c,layers,now,w,h);return strip;
  };
  function openEditor(kind,part){
    const sc=kit.cur;if(!sc)return;
    const q=new URLSearchParams({page:page(sc.id),part:part||'',add:kind,embed:'1'});
    const title=document.getElementById('extTitle'),frame=document.getElementById('extFrame'),dialog=document.getElementById('extDlg');
    title.textContent=sc.title+' · '+(kind==='background'?'Backgrounds':'Add element & controls');frame.src=new URL('portable-layers.html?'+q,base).href;
    frame.title=title.textContent;kit.previewCovered=true;if(!dialog.open)dialog.showModal();
  }
  kit.openBackgrounds=()=>openEditor('background',kit.cur?.id==='sky'?'top-background':'background');
  kit.openElements=()=>openEditor('element','');
  dispatchEvent(new CustomEvent('studio:element-tools-ready'));
  function buttons(){
    const target=document.getElementById('pinBtns');if(!target||target.querySelector('[data-element-tool]'))return;
    for(const [label,fn]of [[kit.cur?.id==='ragnarok-home-draft'?'Choose background':'Backgrounds',kit.openBackgrounds],['Add element',kit.openElements]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.elementTool='1';b.onclick=fn;target.append(b);}
  }
  function invalidate(detail){if(!detail?.target)return;cache.delete(stamp(detail.target.page,detail.target.part||''));}
  let channel;try{channel=new BroadcastChannel('studio:portable-layers');channel.onmessage=e=>invalidate(e.data);}catch{}
  addEventListener('studio:portable-published',e=>invalidate(e.detail));
  addEventListener('studio:page-shown',buttons);
  addEventListener('message',e=>{if(e.origin===location.origin&&e.source===document.getElementById('extFrame')?.contentWindow&&e.data?.type==='studio:portable-back')document.getElementById('extDlg')?.close();});
  Promise.resolve(kit.ready).then(()=>{buttons();const host=document.getElementById('pinBtns');if(host)new MutationObserver(buttons).observe(host,{childList:true});});
  addEventListener('pagehide',()=>{painter?.dispose();channel?.close();},{once:true});
})();

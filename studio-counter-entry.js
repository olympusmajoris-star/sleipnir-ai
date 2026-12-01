/* The fast-casual counter editor is part of the real Studio, not a redirect or
   external website. The existing area navigation and page sidebar remain. */
(function(){
  'use strict';
  let frame=null,activeButton=null,bound=false;
  const path=new URL('fast-casual-editor/placement.html?v=2',location.href);
  function close(){
    const app=document.getElementById('app');
    if(!app||!app.classList.contains('counter-workspace-active'))return;
    frame?.remove();frame=null;
    app.classList.remove('counter-workspace-active');
    activeButton?.classList.remove('on');activeButton=null;
    if(window.StudioKit)window.StudioKit.previewCovered=false;
    window.dispatchEvent(new Event('resize'));
  }
  function bind(app){
    if(bound)return;bound=true;
    const style=document.createElement('style');
    style.textContent=`
      #app.counter-workspace-active>#stageWrap,#app.counter-workspace-active>#side{display:none}
      #studio-counter-pane{grid-column:2/-1;grid-row:2;min-width:0;min-height:0;width:100%;height:100%;border:0;background:#111821}
      #app.counter-workspace-active{grid-template-columns:210px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
      @media(max-width:820px){#studio-counter-pane{position:fixed;inset:0;z-index:50;width:100vw;height:100dvh}}
    `;
    document.head.appendChild(style);
    app.addEventListener('click',e=>{
      const button=e.target.closest?.('#areas button,#screens button');
      if(!button||!frame)return;
      if(button===activeButton)return;
      close();
    },true);
    window.addEventListener('hashchange',()=>{if(frame)close();});
  }
  function open(storeId){
    const app=document.getElementById('app');
    if(!app)return;
    bind(app);
    if(frame&&frame.isConnected){
      if(typeof storeId==='string'&&storeId){const u=new URL(path);u.searchParams.set('embed','1');u.searchParams.set('store',storeId);frame.src=u.href;}
      return;
    }
    const url=new URL(path);url.searchParams.set('embed','1');
    if(typeof storeId==='string'&&storeId)url.searchParams.set('store',storeId);
    frame=document.createElement('iframe');frame.id='studio-counter-pane';frame.title='Palm Coast fast-casual people placement editor';frame.src=url.href;
    app.classList.add('counter-workspace-active');app.appendChild(frame);
    activeButton=Array.from(document.querySelectorAll('#screens button')).find(b=>b.textContent.trim().startsWith('Fast casual'));
    activeButton?.classList.add('on');
    if(window.StudioKit)window.StudioKit.previewCovered=true;
  }
  window.SleipnirCounterWorkspace=Object.freeze({open,close});
})();

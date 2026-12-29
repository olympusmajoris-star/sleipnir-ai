/* Studio samples only. No image URLs, bytes or camera frames in design documents. */
(function(G) {
  'use strict';
  const raven = new Set(['dial','directory','messages']);
  const base = 'https://asgard-raven-design-studio.transparentmoth1.chatgpt.site/studio/';
  const privatePage = id => id === 'sky' ? base + 'native-page.html?page=asgard_original' :
    base + 'raven-full/index.html?edit=1#' + id;
  const active = () => !G.StudioKit?.componentInstance && !G.StudioKit?.viewOnly &&
    !/[?&](transition-frame|sky-editor-frame|elements-editor-frame|transitionEditor)(=|&|$)/.test(location.search);
  let user = null, generation = 0, enabled = true, samples = {}, control, failed = false;
  const waiting = new Set();
  function owner() {
    const session = G.StudioJobs?.current?.();
    return session?.user?.id && session.user.id === G.StudioTransferConfig?.owner &&
      session.expires_at > Date.now()/1000 ? session.user.id : null;
  }
  function checkOwner() {
    const id = owner();
    if (id !== user) {
      user = id; generation++; samples = {}; waiting.clear(); failed = false;
      updateControl();
    }
    return user;
  }
  function updateControl() {
    if(!control)return;
    control.textContent = !user ? 'Bike & tree · Connect' : failed ? 'Retry bike & tree' :
      enabled ? 'Bike & tree · On' : 'Bike & tree · Off';
    control.setAttribute('aria-pressed',String(!!user && enabled && !failed));
  }
  async function read(name) {
    if (!user || waiting.has(name) || samples[name]) return;
    const version = generation;
    waiting.add(name);
    try {
      const rows = await G.StudioJobs.request('/rest/v1/studio_preview_art?select=webp_base64&name=eq.sample-'+name+'&limit=1');
      if (!rows[0]?.webp_base64) throw Error('Sample unavailable');
      const picture = new Image();
      picture.src = 'data:image/webp;base64,'+rows[0].webp_base64;
      await picture.decode();
      if (!checkOwner() || version!==generation) return;
      samples[name] = picture;
      if(name==='bike' && enabled && G.StudioKit?.cur?.id==='dial' && G.StudioKit.staticGlassDemo(G.StudioKit.cur.P)) {
        G.StudioKit.cur.replay?.();
      }
    } catch {
      if(version===generation && name==='bike'){failed=true;updateControl();}
    }
  }
  function refresh() {
    if(!active() || !checkOwner())return;
    const id=G.StudioKit?.cur?.id;
    if (raven.has(id) && enabled) read('bike');
    if (id==='sky') for(const name of ['post','avatar','coffee','sunset','bike','market']) read(name);
  }
  function mount(sc,bar,K) {
    control=null;
    if(!active() || !(sc.id==='sky'||raven.has(sc.id)))return;
    function button(label,action,tip) {
      const b=document.createElement('button');
      b.type='button';b.textContent=label;b.title=tip;b.onclick=action;
      bar.appendChild(b);return b;
    }
    if(raven.has(sc.id)){
      control=button('', async()=>{
        if(!checkOwner()) {
          try{await G.StudioJobs.connect();}catch{K.status('The sample stays private. Open Private Raven to use your original Studio.');return;}
          enabled=true;
        } else if(failed){failed=false;waiting.delete('bike');enabled=true;}
        else enabled=!enabled;
        refresh();updateControl();
        if(enabled && samples.bike && sc===K.cur && K.staticGlassDemo(sc.P))sc.replay?.();
        K.status(enabled?'The sample shows behind the glass when the live camera is off.':'Sample off. Camera settings are unchanged.');
      },'Toggle your private camera example without changing the phone background.');
      updateControl();
    }
    button(sc.id==='sky'?'Private feed':'Private Raven',()=>G.open(privatePage(sc.id),'_blank','noopener,noreferrer'),
      'Open the original private Studio with your saved edits.');
    refresh();
  }
  function image(name) {return active() && checkOwner() ? samples[name] : null;}
  function scene(id,p){
    return enabled && raven.has(id) && ['camera','plain'].includes(p?.['bg.mode']) ? image('bike') : null;
  }
  G.AsgardStudioPreview={mount,image,scene};
  G.addEventListener('pageshow',refresh);
  G.addEventListener('pagehide',()=>{generation++;user=null;samples={};waiting.clear();});
  G.setInterval(()=>{if(!document.hidden && (user || G.StudioJobs?.current?.()))refresh();},1200);
})(window);

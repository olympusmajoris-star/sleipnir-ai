/* Studio-only live magnifier and field reference. View preferences live on this device. */
(function (host) {
  'use strict';
  const storageKey = 'sleipnir.studio.readingZoom.v1';
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const number = (value, fallback = 1) => Number.isFinite(Number(value)) ? Number(value) : fallback;
  const format = value => typeof value === 'number' ? Number(value.toFixed(4)).toString() : String(value ?? '');

  // Control-specific behavior that is not evident from its label or numeric range.
  const descriptions = {
    'cycle.iconShadowFloor':'Sets the weakest overnight icon shadow as a fraction of its daylight strength. Raise it to see the cast silhouette when the star is far behind the phone.',
    'cycle.offscreenShadows':'Controls the light responsible for cast shadows during the star’s return. Zero switches off those offscreen shadows.',
    'cycle.shadowFalloff':'Higher values fade the star’s shadows more quickly as its distance from the page increases.',
    'cycle.offscreenShadowLength':'Scales the distance the shadow reaches away from each icon after sunset.',
    'cycle.offscreenShadowSoftness':'Higher values blur the projected shadow edges more during the star’s offscreen return.',
    'preview.shadowSet':'Holds the preview shortly after sunset so you can examine shadows from the star on the far side.',
    'preview.shadowMid':'Holds the sky in the middle of the overnight return so you can inspect upward-pointing shadows.',
    'preview.shadowRise':'Holds the sky before sunrise, as shadows swing toward the opposite side of the page.',
    'preview.shadowReturn':'Returns the preview to your saved clock.', 'preview.shadowResume':'Restarts the moving sky preview.',
    'cycle.solarDepth':'Sets how far the star moves in depth relative to the phone. Depth affects lighting angle and distance.',
    'cycle.nightGasHue':'Higher values mix more of the chosen night color into the existing gas texture at night.',
    'cycle.dayGasHue':'Higher values mix more of the chosen daytime color into the sunlit gas texture.',
    'cycle.nightGasColor':'Picks the color the existing gas and dust take on at night. Use Night hue strength to set the amount.',
    'cycle.dayGasColor':'Picks a tint for sunlit gas and dust. Raise Day hue strength to see it.',
    'gas.density':'Raise density to make more of the gas texture visible. Zero clears the gas.',
    'gas.shear':'Stretches neighboring parts of the gas as it moves. Higher values pull the pattern farther apart.',
    'gas.turbulence':'Controls how strongly the gas curls and distorts within its overall spin.',
    'gas.turbulenceSpeed':'Sets how quickly those local curls evolve over time.',
    'gas.eddyScale':'Changes the size of the local swirls within the gas field.',
    'gas.spinRate':'Sets the rate of the entire gas field’s rotation. Use the direction control to reverse it.',
    'binary.balance':'Shifts the shared center of the two moons’ orbit. At the midpoint the moons travel equally far from it.',
    'binary.distance':'Sets the separation between the moons in their shared orbit, in fractions of the page width.',
    'binary.eccentricity':'At zero the mutual orbit is circular. Raising this stretches the orbit and changes the closest approach.',
    'binary.inclination':'Tilts the mutual orbit toward edge-on, making its projected path narrower.',
    'binary.period':'Real seconds for one mutual orbit. A longer period makes both moons orbit each other more slowly.',
    'binary.periodHours':'Simulated hours for one mutual orbit when it follows the day clock.',
    'clock.speed':'Sets the simulated hours that pass during playback. At 3600×, one real second advances the sky by one hour.',
    'preview.everything':'Runs the sky, gas, debris, surface spin and mutual orbits at accelerated preview speeds.',
    'preview.return':'Ends temporary playback and returns to the saved clock.',
    'preview.sceneRate':'Scales moving scene elements during the accelerated preview.',
    litSurfaceGain:'Brightens or dims the star-facing rock as the illuminated side moves. At 1× the surface uses its authored exposure.',
    shadowSurfaceGain:'Scales the shadowed rock independently. At zero the unlit rock is black. Emissive cracks have their own brightness.',
    surfaceBrightness:'Changes the overall exposure of the selected moon’s photograph before lighting is applied.',
    litCrackDetail:'Raises the visibility of the fracture markings on the lit side of the rotating surface.',
    litCrackColor:'Tints fracture markings on the sunlit side of this moon.',
    litCrackThreshold:'Selects how much of the actual fissure pattern appears on the lit side. Higher thresholds favor the strongest lines.',
    crackPower:'Controls light emitted by actual fissures. Raising it intensifies the glowing lines on the rotating surface.',
    crackThreshold:'Controls which lines in the fracture map glow. Lower values include more of the fine network.',
    crackSpread:'Sets how far the glow extends from each fissure when light on the surrounding rock is enabled.',
    crackSurfaceGlow:'Raises the local light reaching the rock around each glowing fissure. At zero the crack core supplies the visible glow.',
    earthshine:'Controls reflected light reaching the unlit rock. At zero the shadow receives no reflected fill light.',
    axisTilt:'Rotates the apparent spin axis in the plane of the screen.',
    axisLean:'Tilts the spin axis toward or away from the viewer, changing the visible path of the surface features.',
    spinRate:'Sets angular movement per real second when the real-time spin clock is selected.',
    spinSpeed:'Sets angular movement per simulated hour when the day clock drives surface spin.',
    castDarkness:'Raises the darkness of this icon’s projected shadow relative to the shared shadow setting.',
    castAngle:'Offsets this icon’s projected shadow from the direction directly away from the star.',
    castLength:'Multiplies the projected length for this icon as the star moves.',
    castSoftness:'Scales the blur of this icon’s projected shadow edges.',
    castOffset:'Moves the beginning of the cast shadow along its projected direction.',
    castWidth:'Adjusts the footprint of the cast silhouette perpendicular to its direction.',
    castOn:'Enables this icon’s projected silhouette on the background.',
    labelGap:'Moves the lettering farther below the icon as you increase the gap.',
    labelWidth:'Changes the available line width before a label wraps when wrapping is enabled.',
    labelScale:'Multiplies the shared lettering size for this icon.',
    labelX:'Moves the label horizontally relative to its icon. Negative values shift left and positive values shift right.'
  };

  function explain(s) {
    if (s.info) return s.info;
    const key = s.k || '', short = key.split('.').pop(), label = (s.label || key).toLowerCase();
    const exact = descriptions[key] || descriptions[short];
    if (exact) return exact;
    if (s.type === 'bool') return 'Switches “' + s.label + '” on or off for this selection.';
    if (s.type === 'color') return 'Sets the color of ' + label.replace(/ colou?r$/, '') + '. Use the swatch or enter the six-digit hex color.';
    if (s.type === 'select') return 'Choose the ' + label + ' used by this selection.';
    if (s.type === 'action') return 'Runs “' + s.label + '” for the current selection.';
    if (s.type === 'text') return 'Edits the text shown for this selection.';
    if (/opacity|visibility/.test(label)) return 'Lower values make this feature more transparent. Higher values make it more visible.';
    if (/duration|period|time per/.test(label)) return 'Sets the time taken by ' + label + '. Larger intervals make each change take longer.';
    if (/speed|rate/.test(label)) return 'Higher values increase how quickly ' + label + ' changes during playback.';
    if (/blur|softness|feather/.test(label)) return 'Lower values produce a sharper edge. Higher values spread the transition over a wider area.';
    if (/horizontal|position x|center x/.test(label)) return 'Smaller values place it farther left. Larger values move it right.';
    if (/vertical position|position y|center y/.test(label)) return 'Smaller values place it higher on the phone. Larger values move it down.';
    if (/angle|tilt|rotation|inclination/.test(label)) return 'Changes the orientation of ' + label + ' for this selection.';
    if (/count|density|number of/.test(label)) return 'Lower values reduce the amount shown. Higher values add more of this feature.';
    if (/width|size|radius|diameter|reach|spread|length/.test(label)) return 'Increasing this value extends ' + label + ' over a larger area.';
    if (/hue|tint|saturation/.test(label)) return 'Changes the color contribution of ' + label + ' to the selected element.';
    if (/brightness|strength|intensity|contrast|exposure|glow/.test(label)) return 'Lower values reduce ' + label + '. Raise the value for a stronger effect.';
    return 'Use the slider or number field to set ' + label + ' within the range below.';
  }

  function valueText(s, value) {
    if (s.type === 'bool') return value ? 'On' : 'Off';
    if (s.type === 'select') return String(s.opts?.find(option => String(option[0]) === String(value))?.[1] ?? value ?? '');
    return [format(value), s.unit || ''].filter(Boolean).join(' ');
  }

  function fieldMeta(s, values) {
    const parts = [];
    if (s.type !== 'action') parts.push('Current ' + valueText(s, values?.[s.k] ?? s.def));
    if (Number.isFinite(s.min) && Number.isFinite(s.max)) parts.push('Range ' + valueText(s, s.min) + ' to ' + valueText(s, s.max));
    if (s.def !== undefined && s.def !== null && s.type !== 'action') parts.push('Default ' + valueText(s, s.def));
    if (s.type === 'select') parts.push('Choices ' + (s.opts || []).map(opt => opt[1]).join(', '));
    return parts.join(' · ');
  }

  function getFields(context, screen) {
    if (context && Array.isArray(context.fields) && context.fields.length) return context.fields;
    if (!screen?.SPEC) return [];
    const pairs = context?.pairs || screen.ui?.node?.pairs || [[screen.ui?.group, screen.ui?.section]];
    return screen.SPEC.filter(s => pairs.some(pair => s.group === pair[0] && s.section === pair[1] && (!pair[2] || pair[2].includes(s.k))));
  }

  function frame(viewWidth, viewHeight, sceneWidth, sceneHeight, zoom, center) {
    const fit = Math.min(viewWidth / sceneWidth, viewHeight / sceneHeight);
    const scale = fit * zoom, w = sceneWidth * scale, h = sceneHeight * scale;
    const left = w <= viewWidth ? (viewWidth - w) / 2 : clamp(viewWidth / 2 - center.x * scale, viewWidth - w, 0);
    const top = h <= viewHeight ? (viewHeight - h) / 2 : clamp(viewHeight / 2 - center.y * scale, viewHeight - h, 0);
    return {left, top, width:w, height:h, scale};
  }

  function drawZoom(canvas, stage, width, height, sceneWidth, sceneHeight, zoom, center, pixelRatio) {
    const dpr = Math.min(2, pixelRatio || 1);
    const bw = Math.max(1,Math.round(width*dpr)), bh = Math.max(1,Math.round(height*dpr));
    if (canvas.width !== bw || canvas.height !== bh) { canvas.width = bw; canvas.height = bh; }
    const g = canvas.getContext('2d'), f = frame(width, height, sceneWidth, sceneHeight, zoom, center);
    g.setTransform(dpr,0,0,dpr,0,0); g.fillStyle='#05090c'; g.fillRect(0,0,width,height);
    g.drawImage(stage,f.left,f.top,f.width,f.height);
    return f;
  }

  function install(win, doc) {
    const work = doc.getElementById('workHead');
    if (!work || doc.getElementById('studio-view-tools')) return null;
    const create = (name, attrs = {}, value) => {
      const el = doc.createElement(name);
      Object.entries(attrs).forEach(([key, val])=>el.setAttribute(key,val));
      if (value !== undefined) el.textContent = value;
      return el;
    };
    const button = (text, fn, title) => {
      const b=create('button',{type:'button',title:title || text},text);b.addEventListener('click',fn);return b;
    };
    const tools = create('span',{id:'studio-view-tools','aria-label':'Viewing tools'});
    const zoomButton=button('Zoom',()=>toggle('zoom'),'Magnify the phone or enlarge editor text');
    const infoButton=button('Info',()=>toggle('info'),'Read about the selected item and its controls');
    tools.append(zoomButton,infoButton);
    work.insertBefore(tools,doc.getElementById('bTools') || null);
    const drawer = create('aside',{id:'studio-view-drawer','aria-label':'Studio inspector',hidden:''});
    doc.body.append(drawer);
    const header=create('header'),title=create('strong',{},'Studio inspector');
    const closeButton=button('Close',close,'Close viewing tools');
    header.append(title,closeButton);drawer.append(header);
    const modes=create('div',{'class':'svi-modes'});
    const zoomTab=button('Zoom',()=>open('zoom')),infoTab=button('Info',()=>open('info'));
    modes.append(zoomTab,infoTab);drawer.append(modes);
    const panel=create('div',{'class':'svi-body'});drawer.append(panel);
    let mode='',raf=0,state=null,ctxInfo=null,lastTrigger=null,textScale=1;
    let zoom=1, center={x:0,y:0}, follow=false, dragging=null;
    try { const saved=win.localStorage.getItem(storageKey);if(saved)textScale=clamp(number(saved),1,2); }catch{}
    function setText(scale) {
      textScale=clamp(number(scale),1,2);
      doc.documentElement.style.setProperty('--studio-reading-zoom',textScale);
      doc.documentElement.classList.toggle('studio-reading-large',textScale!==1);
      try{win.localStorage.setItem(storageKey,String(textScale));}catch{}
    }
    setText(textScale);
    const context = () => {
      const kit=win.StudioKit, current=kit?.inspectViewContext?.() || kit?.inspectorContext?.() || {};
      const screen=current.screen?.SPEC ? current.screen : kit?.cur;
      const subject=current.subjectLabel || current.subject || screen?.ui?.part || screen?.ui?.group || '';
      const adjustment=current.adjustmentLabel || current.section || screen?.ui?.node?.label || '';
      return {current,screen,subject,adjustment,fields:getFields(current,screen)};
    };
    function syncButtons() {
      for (const [el,name] of [[zoomButton,'zoom'],[zoomTab,'zoom'],[infoButton,'info'],[infoTab,'info']]) {
        el.setAttribute('aria-pressed',String(mode===name));
        if (el===zoomButton || el===infoButton) el.setAttribute('aria-controls',drawer.id);
      }
    }
    function stop() { if(raf)win.cancelAnimationFrame(raf);raf=0; }
    function close() {
      stop();mode='';state=null;drawer.hidden=true;syncButtons();lastTrigger?.focus?.();
    }
    function toggle(next) {
      lastTrigger=next==='zoom'?zoomButton:infoButton;
      if(mode===next)close();else open(next);
    }
    function open(next) {
      stop();mode=next;drawer.hidden=false;syncButtons();panel.replaceChildren();ctxInfo=context();
      if(mode==='info')showInfo();else showZoom();
      closeButton.focus?.({preventScroll:true});
    }
    function heading() {
      return Array.from(new Set([ctxInfo.current.objectLabel,ctxInfo.subject,ctxInfo.adjustment].filter(Boolean))).join(' › ') || ctxInfo.screen?.title || 'Current selection';
    }
    function showInfo() {
      state=null;title.textContent='Info';panel.replaceChildren();const h=create('h3',{},heading());panel.append(h);
      const fields=ctxInfo.fields;
      if (!fields.length) { panel.append(create('p',{},'Select an adjustment to read its controls.'));return; }
      const list=create('div',{'class':'svi-fields',tabindex:'0','aria-label':'Control explanations'});
      for(const spec of fields) {
        const section=create('section',{'data-info-key':spec.k});
        section.append(create('h4',{},spec.label),create('p',{},explain(spec)));
        const detail=fieldMeta(spec,ctxInfo.screen?.P);if(detail)section.append(create('small',{},detail));
        list.append(section);
      }
      panel.append(list);
    }
    function sceneDimensions() {
      return {w:win.StudioKit?.W || 402,h:win.StudioKit?.H || 874};
    }
    function targetBounds() {
      const live=ctxInfo, c=live?.current;
      if(!c)return null;
      const target=c.target || live.fields[0]?.target;
      if(target && live.screen?.bounds) {
        const [base,sub]=target.split(':');
        const b=live.screen.id==='ragnarok-home-draft'?live.screen.bounds(target):live.screen.bounds(base,sub);
        if(b && Number.isFinite(b.x) && Number.isFinite(b.s))return b;
      }
      return c.bounds && Number.isFinite(c.bounds.x) && Number.isFinite(c.bounds.s)?c.bounds:null;
    }
    function fit() {
      const {w,h}=sceneDimensions();zoom=1;center={x:w/2,y:h/2};follow=false;updateZoomControls();
    }
    function focus() {
      const bounds=targetBounds(),{w,h}=sceneDimensions();
      if(!bounds || !Number.isFinite(bounds.s) || !state || bounds.s<=0){fit();return;}
      const {clientWidth:vw,clientHeight:vh}=state.canvas;
      const fitScale=Math.min(vw/w,vh/h);
      zoom=clamp(Math.min(vw,vh)/(bounds.s*Math.max(.001,fitScale)),1,8);
      center={x:clamp(bounds.x+bounds.s/2,0,w),y:clamp(bounds.y+bounds.s/2,0,h)};
      follow=true;updateZoomControls();
    }
    function updateZoomControls() {
      if(!state)return;
      state.slider.value=String(zoom);state.zoomOut.value=Math.round(zoom*100)+'%';state.focusButton.setAttribute('aria-pressed',String(follow));
    }
    function move(dx,dy) {
      if(!state)return;
      const {w,h}=sceneDimensions(),vw=state.canvas.clientWidth,vh=state.canvas.clientHeight;
      const f=frame(vw,vh,w,h,zoom,center);
      const bound=(v,scene,area)=>scene<=area/f.scale?scene/2:clamp(v,area/(2*f.scale),scene-area/(2*f.scale));
      center.x=bound((vw/2-f.left-dx)/f.scale,w,vw);
      center.y=bound((vh/2-f.top-dy)/f.scale,h,vh);
      follow=false;updateZoomControls();
    }
    function range(label,min,max,step,value,change) {
      const wrap=create('label',{'class':'svi-range'}),caption=create('span',{},label),output=create('output');
      const input=create('input',{type:'range',min,max,step,'aria-label':label});input.value=value;
      input.addEventListener('input',()=>change(Number(input.value),output));
      wrap.append(caption,output,input);return {wrap,input,output};
    }
    function showZoom() {
      title.textContent='Zoom';const scene=create('canvas',{'class':'svi-preview',tabindex:'0','aria-label':'Magnified live phone preview. Drag to pan or use the arrow keys.'});
      const phone=range('Phone zoom',1,8,.05,zoom,(v)=>{zoom=v;follow=false;updateZoomControls();});
      const text=range('Editor text',1,2,.05,textScale,(v,out)=>{setText(v);out.value=Math.round(v*100)+'%';});
      text.output.value=Math.round(textScale*100)+'%';
      const actions=create('div',{'class':'svi-actions'});
      const fitButton=button('Fit page',fit),focusButton=button('Focus selection',focus),resetText=button('Reset text',()=>{setText(1);text.input.value='1';text.output.value='100%';});
      actions.append(fitButton,focusButton,resetText);
      panel.append(text.wrap,phone.wrap,actions,scene,create('small',{},'Drag the live preview or use the arrow keys to pan.'));
      state={canvas:scene,slider:phone.input,zoomOut:phone.output,focusButton};if(!center.x&&!center.y)fit();
      updateZoomControls();
      scene.addEventListener('pointerdown',e=>{if(e.button>0)return;dragging={id:e.pointerId,x:e.clientX,y:e.clientY};scene.setPointerCapture?.(e.pointerId);});
      scene.addEventListener('pointermove',e=>{if(dragging?.id!==e.pointerId)return;move(e.clientX-dragging.x,e.clientY-dragging.y);dragging.x=e.clientX;dragging.y=e.clientY;});
      const end=()=>{dragging=null;};scene.addEventListener('pointerup',end);scene.addEventListener('pointercancel',end);
      scene.addEventListener('keydown',e=>{const delta={ArrowLeft:[35,0],ArrowRight:[-35,0],ArrowUp:[0,35],ArrowDown:[0,-35]}[e.key];if(delta){e.preventDefault();move(...delta);}});
      function paint(){
        if(mode!=='zoom')return;
        const stage=doc.getElementById('stage'),{w,h}=sceneDimensions();
        if(stage?.width && scene.clientWidth && scene.clientHeight) {
          if(follow){const b=targetBounds();if(b){center.x=clamp(b.x+b.s/2,0,w);center.y=clamp(b.y+b.s/2,0,h);}}
          drawZoom(scene,stage,scene.clientWidth,scene.clientHeight,w,h,zoom,center,win.devicePixelRatio);
        }
        raf=win.requestAnimationFrame(paint);
      }
      raf=win.requestAnimationFrame(paint);
    }
    function refresh() {
      if(!mode)return;ctxInfo=context();if(mode==='info')showInfo();else if(follow)focus();
    }
    win.addEventListener('studio:inspect-context',refresh);
    win.addEventListener('studio:inspector-change',refresh);
    doc.addEventListener('keydown',e=>{if(mode && e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);
    // Reuse the existing per-field help button and its native toggle.
    doc.addEventListener('click',e=>{
      const info=e.target.closest?.('#controls .info');if(!info)return;
      const row=info.closest('.row'),key=row?.dataset.studioControlKey,c=context(),spec=c.screen?.SPEC?.find(s=>s.k===key),note=row?.querySelector('.note');
      if(spec && note)note.textContent=explain(spec)+' '+fieldMeta(spec,c.screen.P);
    },true);
    doc.addEventListener('change',e=>{if(mode==='info'&&e.target.closest?.('#controls'))refresh();});
    syncButtons();return {open,close,refresh};
  }

  const api={explain,fieldMeta,getFields,frame,drawZoom,install};
  if(typeof module==='object' && module.exports){module.exports=api;return;}
  const mount=()=>{
    if(host.document.documentElement.classList.contains('viewonly') || host.StudioKit?.componentInstance)return;
    if(install(host,host.document))return;
    const watch=new MutationObserver(()=>{if(host.document.getElementById('workHead')){watch.disconnect();install(host,host.document);}});
    watch.observe(host.document.body,{childList:true,subtree:true});
  };
  if(host.document.readyState==='loading')host.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})(typeof window==='undefined'?null:window);

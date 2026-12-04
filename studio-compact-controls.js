/* Compact rotary controls retain the original input, keyboard behavior and save handlers. */
(() => {
  'use strict';
  const knobs=new Map();let queued=false;
  const labelFor=input=>input.getAttribute('aria-label')||input.closest('.row')?.querySelector('.lab span')?.textContent||input.closest('.pg-row')?.querySelector('label')?.textContent||'';
  const layerModules={
    name:'Layer',show:'Layer',x:'Position',y:'Position',width:'Dimensions',height:'Dimensions',rotation:'Angle & opacity',opacity:'Angle & opacity',
    fit:'Fit & crop',cropX:'Fit & crop',cropY:'Fit & crop',blend:'Blending',rate:'Video playback',loop:'Video playback',
    panelMode:'Panel browsing',panelGap:'Panel browsing',style:'Surface',fill:'Surface',fillOpacity:'Surface',radius:'Surface',
    border:'Border',borderColor:'Border',material:'Border',
    shadow:'Shadow',shadowColor:'Shadow',shadowX:'Shadow',shadowY:'Shadow',shadowBlur:'Shadow',glow:'Glow',glowColor:'Glow',glowBlur:'Glow',
    text:'Text content',font:'Font & style',fontSize:'Font & style',fontWeight:'Font & style',textColor:'Font & style',italic:'Font & style',underline:'Font & style',textShadow:'Font & style',
    textAlign:'Spacing & alignment',letterSpacing:'Spacing & alignment',lineHeight:'Spacing & alignment',padding:'Spacing & alignment',
    motion:'Movement',distance:'Movement',rotationMotion:'Movement',period:'Timing',phase:'Timing'
  };
  // Module labels are presentation only. The original control keys and rows
  // remain the source of truth for values, rendering, undo and saving.
  const fields=groups=>Object.fromEntries(Object.entries(groups).flatMap(([title,keys])=>keys.split(' ').map(key=>[key,title])));
  const objectModules=fields({
    'Object & placement':'on x y size rot',
    'Icon tone & opacity':'surfaceBrightness surfaceContrast surfaceSaturation surfaceOpacity',
    'Icon tint':'surfaceTint surfaceTintAmount',
    'Symbol source':'symbolMode symbolText symbolPick symbolImage',
    'Symbol placement':'symbolX symbolY symbolSize symbolAngle',
    'Carving finish':'symbolLook symbolDepth symbolColor symbolOpacity',
    'Text & visibility':'labelText labelOn',
    'Lettering placement':'labelX labelGap labelScale labelWidth',
    'Font & weight':'labelFamily labelWeight',
    'Lettering color & finish':'labelColorSource labelColor labelOpacity labelShadowScale',
    'Rock surface':'rockAsset rockBrightness rockCyan',
    'Artwork position & size':'tileX tileY tileScale tileRotation',
    'Artwork on the rock':'tileSquash tileSlant tileRelief tileFollow',
    'Artwork appearance':'tileOpacity tileSaturation tileBrightness',
    'Shadow shape':'castOn castLength castWidth castAngle castOffset',
    'Shadow appearance':'castDarkness castSoftness'
  });
  const nodeModules=fields({'Rock appearance':'on art orb','Position & size':'x z size rot'});
  const debrisModules=fields({
    'Amount & size':'on count min max',
    'Travel & spin':'speed depth spin direction',
    'Debris field':'spread y opacity span',
    'Orbiting fragments':'orbit orbitRadius orbitSpeed orbitTilt'
  });
  const rockModules=fields({
    'Rock surface':'on asset brightness opacity',
    'Placement & angle':'x offsetY scale size rotation lean',
    'Rock motion':'drift driftSpeed turn motionSpeed motionPaused',
    'Rock name':'label labelX labelGap labelColor',
    'Symbol & placement':'layer rune.symbol rune.x rune.y',
    'Carving size & angle':'rune.size rune.height rune.angle rune.slant',
    'Carving detail':'rune.width rune.depth rune.roughness rune.follow',
    'Rune glow':'rune.color rune.intensity rune.spread rune.softness',
    'Breathing glow':'rune.pulse rune.pulseSpeed',
    'Original cracks':'cracks.intensity cracks.spread cracks.recolor cracks.color'
  });
  // Gaze and the four navigation stones use the same renderer controls with
  // different saved field names. Normalize labels only, never their values.
  const gazeFields={
    runeOn:'on',runeAsset:'asset',title:'label',runeX:'x',runeY:'offsetY',runeScale:'scale',runeRockSize:'size',
    runeRotation:'rotation',runeLean:'lean',runeBrightness:'brightness',runeOpacity:'opacity',
    runeDrift:'drift',runeDriftSpeed:'driftSpeed',runeTurn:'turn',motionSpeed:'motionSpeed',motionPaused:'motionPaused',
    titleX:'labelX',runeLabelGap:'labelGap',titleColor:'labelColor',runeLayer:'layer',runeSymbol:'rune.symbol',
    runeFaceX:'rune.x',runeFaceY:'rune.y',runeGlyphSize:'rune.size',runeAngle:'rune.angle',runeSlant:'rune.slant',
    runeHeight:'rune.height',runeWidth:'rune.width',runeDepth:'rune.depth',runeRoughness:'rune.roughness',runeFollow:'rune.follow',
    runeColor:'rune.color',runeIntensity:'rune.intensity',runeGlow:'rune.spread',runeSoftness:'rune.softness',
    runePulse:'rune.pulse',runePulseSpeed:'rune.pulseSpeed',runeCracks:'cracks.intensity',crackSpread:'cracks.spread',
    runeRecolor:'cracks.recolor',crackColor:'cracks.color'
  };
  const moonModules=fields({
    'Visibility & timing':'on guide rise set dayVisible',
    'Sky arc placement':'x y pathWidth pathHeight direction',
    'Orbital movement':'orbitRadius orbitIncline orbitPeriod orbitPhase orbitDirection',
    'Surface inspection':'inspect openCracks',
    'Surface & size':'surface size surfaceBrightness detail',
    'Surface color':'surfaceColor surfaceTint',
    'Independent side brightness':'litSurfaceGain shadowSurfaceGain',
    'Bright-side fracture detail':'litCrackDetail litCrackColor litCrackThreshold',
    'Axial orientation':'rotation axisTilt axisLean axisGuide',
    'Axial rotation speed':'spinMode spinRate spinSpeed spinDirection',
    'Dark face & exposure':'darkFace maxLitFraction darkFaceExposure',
    'Star-driven phase':'phaseMode phasePeriod phaseOffset phaseDepth phaseLightPower',
    'Manual crescent':'phase phaseAngle',
    'Natural curved terminator':'phaseSoftness phaseCurvature phaseRelief earthshine',
    'Light cast on page':'lightColor lightPower reach shadows',
    'Lunar halo':'glow glowReach',
    'Illuminated fissures':'crackPower crackTest crackOn crackColor crackThreshold',
    'Crack shape & light':'crackThickness crackSpread crackSurfaceGlow crackDarkOnly crackLight',
    'Crack pulse':'crackPulse crackPulseSpeed'
  });
  const sceneModules=fields({
    'Time simulation':'clock.mode clock.hour clock.speed',
    'Instant preview playback':'preview.play preview.pause preview.return',
    'Full-scene accelerated preview':'preview.everything preview.sceneRate',
    'Mutual orbit preset':'binary.preset binary.test binary.guide',
    'Center & sky travel':'binary.skyTravel binary.pathSource binary.syncVisibility binary.centerX binary.centerY',
    'Distance & orbit shape':'binary.distance binary.balance binary.eccentricity binary.inclination binary.axis',
    'Direction & timing':'binary.phase binary.direction binary.clock binary.period binary.periodHours',
    'Day-night transition':'cycle.on cycle.twilight',
    'Sun path & timing':'clock.solarPath clock.sunrise clock.sunset',
    'Visible arc geometry':'clock.solarWidth clock.solarHeight cycle.sunGuide',
    'Sun & twilight light':'cycle.sunColor cycle.twilightColor cycle.sunPower',
    'Night ambient':'cycle.nightColor cycle.nightAmbient',
    'Physical scene illumination':'cycle.dustLight cycle.nightDustVisibility cycle.objectLight cycle.objectDarkness',
    'Day gas hue':'cycle.dayGasColor cycle.dayGasHue',
    'Night gas hue':'cycle.nightGasColor cycle.nightGasHue cycle.moonTint cycle.offscreenStarLight',
    'Inspect the offscreen return':'preview.shadowSet preview.shadowMid preview.shadowRise preview.shadowResume preview.shadowReturn',
    'Overnight icon visibility':'cycle.iconShadowFloor',
    'Offscreen star shadows':'cycle.offscreenShadows cycle.shadowFalloff cycle.offscreenShadowSoftness cycle.offscreenShadowLength cycle.solarDepth',

    'Page atmosphere':'home.style home.illumination home.dustHeight home.dustCenter',
    'Title content & style':'home.brand home.brandText home.brandFont home.brandColor',
    'Title placement & finish':'home.brandX home.brandY home.brandRot home.brandOpacity home.brandShadow',
    'Logo appearance':'home.logoOn home.logoSize home.logoOpacity',
    'Logo placement':'home.logoX home.logoY home.logoRot',
    'Light source':'light.kind light.motion',
    'Star position':'home.starY light.x light.y',
    'Star size & light':'home.starSize star.diameter star.glow',
    'Ring arrangement':'ring.count ring.spacing ring.depthCurve',
    'Orbit motion':'ring.periodHours ring.direction',
    'Star clearance':'ring.transits',
    'Trailing fragments':'ring.trailsOn ring.trailDensity ring.trailLength ring.trailSpread ring.trailSize ring.trailOpacity',
    'Fine debris belt':'ring.beltOn ring.beltDensity ring.beltSize ring.beltOpacity',
    'Heat shape':'heat.strength heat.reach heat.vertical heat.core',
    'Heat motion':'heat.on heat.speed heat.detail',
    'Light atmosphere':'light.exposure light.saturation light.reach light.haze',
    'Rock lighting':'light.rockGlow light.rockShade',
    'Search appearance':'search.look search.mode search.motion',
    'Gaze interaction':'gaze.touchStyle gaze.triggerWidthScale gaze.heightScale gaze.rotation',
    'Search surface':'search.opacity search.round search.customFill search.fillColor',
    'Search edge & glow':'search.edgeColor search.edgeWidth search.glow search.rim',
    'Search text':'search.textColor search.hint search.font light.searchLabel',
    'Search position':'home.searchY search.x search.y search.offset',
    'Search dimensions':'home.searchWidth search.width search.height search.stretch',
    'Gas movement':'gaze.motion gaze.roll gaze.rollSpeed',
    'Gas edge shape':'gaze.curve gaze.feather gaze.irregularity gaze.wisps',
    'Side taper':'gaze.leftTaper gaze.rightTaper',
    'Opening':'gaze.voidColor gaze.skyReveal',
    'Gas rim':'gaze.rimColor gaze.rimStrength gaze.rimWidth',
    'Eye appearance':'gaze.eyesOn gaze.eyeOpacity gaze.eyeBrightness gaze.eyeBlur',
    'Eye placement & depth':'gaze.eyeX gaze.eyeY gaze.eyeSize gaze.eyeAspect gaze.eyeSpacing gaze.eyeDepth',
    'Eye color':'gaze.eyeTint gaze.eyeTintStrength',
    'Individual eye alignment':'gaze.eyeTilt gaze.leftEyeTilt gaze.rightEyeTilt gaze.leftEyeY gaze.rightEyeY',
    'Search prompt':'holo.prompt holo.promptOpacity holo.querySize holo.textColor',
    'Glass surface':'holo.glassColor holo.opacity holo.blur holo.veil',
    'Hologram glow':'holo.toolColor holo.glowColor holo.glow',
    'Results layout':'holo.top holo.queryGap holo.resultSize holo.resultsOffset holo.resultGap',
    'Motion & preview':'holo.arrival holo.stagger holo.previewNote',
    'Debris amount & size':'fragments.density fragments.minSize fragments.maxSize fragments.size',
    'Continuous rotation':'gas.spinOn gas.direction gas.spinRate',
    'Gas density':'gas.density',
    'Turbulence & shear':'gas.turbulence gas.eddyScale gas.turbulenceSpeed gas.shear',
    'Debris count & size':'pageDebris.on pageDebris.count pageDebris.minSize pageDebris.maxSize pageDebris.opacity',
    'Continuous flow':'pageDebris.move pageDebris.speed pageDebris.direction pageDebris.speedVariation pageDebris.wander',
    'Fragment spin':'pageDebris.spinSpeed pageDebris.spinDirection',
    'Depth & layering':'pageDebris.depth pageDebris.front pageDebris.edgeFade',
    'Keep title clear':'pageDebris.titleGap pageDebris.bottomGap pageDebris.protectHeader',
    'Debris motion':'fragments.motion fragments.followArms fragments.speed',
    'Field & depth':'fragments.depth fragments.opacity fragments.armMix fragments.spread',
    'Category artwork':'nodes.scale home.objectMaterial home.objectScale',
    'Category names':'nodes.labels nodes.font nodes.labelColor home.labelSize home.labelColor',
    'Shared font & color':'home.labelFamily home.labelWeight home.labelOpacity home.labelWrap home.labelWidth',
    'Text shadow':'home.labelShadowColor home.labelShadowOpacity home.labelShadowBlur home.labelShadowX home.labelShadowY',
    'Glass surface':'home.glassTint home.glassOpacity home.glassGloss',
    'Tile shape & artwork':'home.glassRadius home.glassBorder home.glassArtScale',
    'Object shadows':'home.remnantShadows home.objectShadow',
    'Dock placement':'dock.on dock.size dock.y',
    'Dock labels':'dock.labels dock.font',
    'Dock motion':'dock.motionSpeed dock.motionPaused',
    'Shadow shape':'gaze.shadowOn gaze.shadowLength gaze.shadowWidth gaze.shadowAngle gaze.shadowOffset',
    'Shadow appearance':'gaze.shadowDarkness gaze.shadowSoftness',
    'Font & style':'gaze.titleOn gaze.titleFont gaze.titleFamily gaze.titleWeight',
    'Lettering finish':'gaze.titleY gaze.titleOpacity gaze.titleShadow'
  });
  const orbitModules=fields({
    'Remnant appearance':'on art near far sizeMultiplier',
    'Orbit shape':'radius incline tilt phase',
    'Orbit motion':'spin periodMinutes previewRate',
    'Star clearance':'clearStar'
  });
  function ragnarokModule(control,topic){
    const moon=/^moon[12]\.(.+)$/.exec(control);if(moon)return moonModules[moon[1]]||topic;
    let match=/^object\.[^.]+\.(.+)$/.exec(control);if(match)return objectModules[match[1]]||topic;
    match=/^node\.[^.]+\.(.+)$/.exec(control);if(match)return nodeModules[match[1]]||topic;
    match=/^(?:dock|gaze)\.debris\.(.+)$/.exec(control);if(match)return debrisModules[match[1]]||topic;
    match=/^dock\.(?:home|swap|track|messages)\.(.+)$/.exec(control);if(match)return rockModules[match[1]]||topic;
    if(control.startsWith('gaze.')){const field=gazeFields[control.slice(5)];if(field)return rockModules[field]||topic;}
    match=/^orbit\.(?:outer|inner)\.(.+)$/.exec(control);if(match)return orbitModules[match[1]]||topic;
    return sceneModules[control]||topic;
  }
  function controlModule(control,topic='Controls',screen=''){
    if(control.startsWith('_studioLayers.')){
      const key=control.slice('_studioLayers.'.length);
      return key.startsWith('action.')?'Tap action':layerModules[key]||topic;
    }
    if(screen==='ragnarok-home-draft')return ragnarokModule(control,topic);
    if(/^op\./.test(control))return 'Hole strengths';
    if(/^look\.pulse/.test(control))return 'Pulse';
    if(/^look\.warm/.test(control)||control==='look.hues')return 'Color & warmth';
    if(/^look\./.test(control))return 'Appearance';
    if(/^mask\.thin/.test(control))return 'Thin disk';
    if(/^mask\.mid/.test(control))return 'Mid disk';
    if(/^size\.grow/.test(control))return 'Growth';
    if(/^size\.(base|min|max)$/.test(control))return 'Size range';
    const arc=/^rim\.(?:color|alpha)(\d+)$/.exec(control);if(arc)return 'Arc '+arc[1];
    return topic;
  }
  function moduleName(row,host){
    if(row.dataset.studioModule)return row.dataset.studioModule;
    const control=row.dataset.studioControlKey||row.querySelector('[data-control]')?.dataset.control||'';
    const topic=row.dataset.studioSection||host.dataset.studioSection||host.dataset.studioGroup||'Controls';
    const screen=row.dataset.studioScreen||host.dataset.studioScreen||window.StudioKit?.cur?.id||'';
    return controlModule(control,topic,screen);
  }
  if(typeof module==='object'&&module.exports){module.exports={controlModule};return;}
  function groupControls(host){
    const pending=Array.from(host.children).filter(row=>row.matches('.row,.pg-row'));
    if(!pending.length)return;
    const modules=new Map(Array.from(host.children).filter(node=>node.classList.contains('studio-control-module')).map(node=>[node.dataset.moduleTitle,node]));
    for(const row of pending){
      const title=moduleName(row,host);let module=modules.get(title);
      if(!module){
        module=document.createElement('section');module.className='studio-control-module';module.dataset.moduleTitle=title;module.setAttribute('aria-label',title);
        const heading=document.createElement('h3');heading.className='studio-module-title';heading.textContent=title;
        const fields=document.createElement('div');fields.className='studio-module-fields';module.append(heading,fields);
        host.insertBefore(module,row);modules.set(title,module);
      }
      // Reparent the original row: its listeners, save handlers and undo references stay intact.
      module.querySelector('.studio-module-fields').append(row);
    }
    for(const module of modules.values()){
      const count=module.querySelector('.studio-module-fields').children.length;
      module.dataset.controlCount=String(count);module.classList.toggle('studio-module-wide',count>6);
    }
  }
  function refresh(input,knob){
    const min=Number(input.min)||0,max=Number(input.max)||100,value=Number(input.value)||0,ratio=(value-min)/(max-min||1);
    knob.style.setProperty('--knob-angle',(-135+Math.max(0,Math.min(1,ratio))*270)+'deg');knob.setAttribute('aria-valuenow',String(value));knob.setAttribute('aria-valuemin',String(min));knob.setAttribute('aria-valuemax',String(max));knob.disabled=input.disabled;
  }
  function enhance(input){
    if(knobs.has(input)||!/(speed|spin|rotation|angle|hue|drift|turn|period|brightness|opacity|glow|scale|size|saturation|contrast|blur|fade|strength)/i.test(labelFor(input)))return;
    const knob=document.createElement('button');knob.type='button';knob.className='studio-knob';knob.setAttribute('role','slider');knob.setAttribute('aria-label',labelFor(input));knob.title=labelFor(input)+' · drag vertically; arrow keys for exact steps';
    knob.innerHTML='<span aria-hidden="true"></span>';
    const put=(value,commit)=>{
      const min=Number(input.min)||0,max=Number(input.max)||100,step=Number(input.step)||1;
      const next=Math.max(min,Math.min(max,Math.round((value-min)/step)*step+min));input.value=String(Number(next.toFixed(6)));input.dispatchEvent(new Event('input',{bubbles:true}));if(commit)input.dispatchEvent(new Event('change',{bubbles:true}));refresh(input,knob);
    };
    let drag=null;
    knob.onpointerdown=e=>{if(knob.disabled||e.button!==0)return;e.preventDefault();drag={id:e.pointerId,y:e.clientY,value:Number(input.value)};knob.setPointerCapture(e.pointerId);};
    knob.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const span=(Number(input.max)||100)-(Number(input.min)||0);put(drag.value+(drag.y-e.clientY)*span/(e.shiftKey?1800:180),false);};
    const finish=e=>{if(drag?.id!==e.pointerId)return;drag=null;input.dispatchEvent(new Event('change',{bubbles:true}));};knob.onpointerup=finish;knob.onpointercancel=finish;
    knob.onkeydown=e=>{const dir={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(!dir&&!['Home','End'].includes(e.key))return;e.preventDefault();put(e.key==='Home'?Number(input.min):e.key==='End'?Number(input.max):Number(input.value)+dir*(Number(input.step)||1),true);};
    input.classList.add('studio-knob-source');input.tabIndex=-1;input.setAttribute('aria-hidden','true');input.before(knob);knobs.set(input,knob);refresh(input,knob);
  }
  function sync(){queued=false;document.querySelectorAll('#controls .box,#panel .pg-grp').forEach(groupControls);document.querySelectorAll('#controls input[type=range],#panel input[type=range]').forEach(enhance);for(const [input,knob]of knobs){if(!input.isConnected){knobs.delete(input);continue;}refresh(input,knob);}}
  function schedule(){if(!queued){queued=true;requestAnimationFrame(sync);}}
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
  for(const event of ['input','change','click'])document.addEventListener(event,schedule);
  schedule();
})();

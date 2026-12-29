/* Navigation labels only. Saved screen IDs, control groups and design keys stay intact. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.StudioNavigation = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const screen = (id, label, screenId, groups = null, extra = {}) =>
    ({id, label, screen: screenId, groups, ...extra});
  const action = (id, label, name, extra = {}) => ({id, label, action: name, ...extra});
  const external = (id, label, url, extra = {}) => ({id, label, url, ...extra});
  const unavailable = (id, label) => ({id, label, unavailable: true, description: 'This editor has not been built yet.'});
  const component = (id, label, pages) => ({id, label, pages});
  const whole = (screenId, label = 'Whole page', extra = {}) => screen('whole-page', label, screenId, null, extra);
  const rocks = screenId => screen('rocks', 'Floating rocks', screenId, ['@rocks']);
  const backgrounds = screenId => action('backgrounds', 'Backgrounds', 'backgrounds', {screen: screenId});
  const elements = screenId => action('elements', 'Add element', 'elements', {screen: screenId});
  const ASGARD = 'sky', HOME = 'ragnarok-home-draft';

  const apps = [
    {id: 'asgard', label: 'Asgard', components: [
      component('home', 'Home / Feed', [
        whole(ASGARD, 'Whole Home / Feed', {defaultGroup: 'Tier 1 black hole', autoSection:'Size & artwork'}),
        screen('top-strip', 'Top space strip', ASGARD, ['Strip', 'Black hole evolution','Tier 1 black hole', 'Motion', 'Faces and names', 'Black-hole flight', 'Background'], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        screen('hole-evolution', 'Black hole evolution', ASGARD, ['Black hole evolution',...Array.from({length:6},(_,i)=>'Tier '+(i+1)+' black hole')], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        screen('feed', 'Feed', ASGARD, ['Post']),
        screen('post-cards', 'Post cards', ASGARD, ['Post cards']),
        screen('topics', 'Topics / categories', 'realms', null, {defaultGroup: 'Layout'}),
        screen('actions-sharing', 'Actions & sharing', ASGARD, ['Share']),
        screen('home-navigation', 'Home navigation', ASGARD, ['Bottom icons', '@rocks']),
        backgrounds(ASGARD), elements(ASGARD)
      ]),
      component('wayfinder', 'Wayfinder', [
        whole('way', 'Vegvisir dial', {defaultGroup: 'Stave'}),
        screen('dial', 'Dial & marker', 'way', ['Stave']),
        screen('labels', 'Labels & words', 'way', ['Labels']),
        screen('sky', 'Background', 'way', ['Sky', 'Background']),
        screen('motion', 'Spin & feel', 'way', ['Feel']),
        elements('way')
      ]),
      component('saga', 'Carve a Saga', [
        action('post', 'Post page', 'post'),
        screen('share', 'Share scene', ASGARD, ['Share']),
        external('shop-post', 'Shop the post', 'pages.html?page=shoppost')
      ]),
      component('raven', 'Raven', [
        screen('dial', 'Raven dial', 'dial', null, {defaultGroup: 'Ring'}),
        screen('directory', 'Messages sphere', 'directory', null, {defaultGroup: 'Sphere'}),
        action('cabin', 'Chat in the car', 'cabin'),
        action('scenes', 'Scene designer', 'scenes'),
        external('cloud-motion', 'Cloud motion & construction', 'studio-effects.html'),
        screen('messages', 'Old: messages list', 'messages', null, {defaultGroup: 'Messages'}),
        screen('conversation', 'Old: cloud chat', 'conversation', null, {defaultGroup: 'Message clouds'})
      ]),
      component('mead-hall', 'Mead Hall', [
        whole('groups', 'Whole Mead Hall', {defaultGroup: 'Stage'}),
        screen('stage', 'People & stage', 'groups', ['Stage', 'Spotlight', 'Header']),
        screen('thread', 'Conversation thread', 'groups', ['Thread', 'Input bar']),
        screen('artwork', 'Runes & lighting', 'groups', ['Rune mark', 'Light thread', 'Floor shadow']),
        elements('groups')
      ]),
      component('live-streams', 'Live Streams', [
        screen('appearance', 'Live appearance', ASGARD, ['Black hole evolution','Tier 1 black hole', 'Faces and names', 'Motion', 'Black-hole flight', 'Test people'], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        screen('hole-evolution', 'Black hole evolution', ASGARD, ['Black hole evolution',...Array.from({length:6},(_,i)=>'Tier '+(i+1)+' black hole')], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        screen('discovery', 'Live discovery strip', ASGARD, ['Strip','Black hole evolution','Tier 1 black hole','Motion','Faces and names'], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        unavailable('broadcast', 'Broadcast page')
      ]),
      component('profiles', 'Profiles', [
        screen('profile', 'Profile page', ASGARD, ['Profile page']),
        screen('posts', 'Profile post cards', ASGARD, ['Profile page', 'Post cards']),
        external('account-profile', 'Account profile', 'app-pages/?w=customer')
      ]),
      component('friends', 'Friends & Followers', [
        action('people', 'People', 'people', {screen: ASGARD}),
        screen('growth', 'Follower growth & appearance', ASGARD, ['Black hole evolution',...Array.from({length:6},(_,i)=>'Tier '+(i+1)+' black hole')], {defaultGroup:'Tier 1 black hole',autoSection:'Size & artwork'}),
        screen('names', 'Faces & names', ASGARD, ['Faces and names']),
        screen('directory', 'Raven directory', 'directory', null, {defaultGroup: 'Busts'})
      ]),
      component('birka', 'Birka', [
        screen('marketplace', 'Marketplace', ASGARD, ['Marketplace']),
        external('swap', 'Swap editor', 'pages.html?page=swap'),
        external('shop-post', 'Shop the post', 'pages.html?page=shoppost')
      ]),
      component('gjallarhorn', 'Gjallarhorn', [
        whole('horn', 'Whole Gjallarhorn', {defaultGroup: 'Northern lights'}),
        screen('heimdall', 'Heimdall', 'horn', ['Heimdall']),
        screen('space', 'Space & northern lights', 'horn', ['Space', 'Northern lights', 'Background']),
        screen('planet', 'Planet', 'horn', ['Planet']),
        elements('horn')
      ]),
      component('ads', 'Ads & Deals', [
        external('ads', 'Local ads', 'pages.html?page=ads'),
        external('deals', 'Deals', 'pages.html?page=deals'),
        external('shop-post', 'Shop the post', 'pages.html?page=shoppost')
      ]),
      component('navigation', 'Navigation', [
        rocks(ASGARD),
        screen('bottom-icons', 'Bottom navigation', ASGARD, ['Bottom icons', '@rocks']),
        action('transitions', 'Page transitions', 'transitions', {screen: ASGARD})
      ]),
      component('account', 'Account & Settings', [
        external('profile', 'Account profile', 'app-pages/?w=customer'),
        unavailable('signup', 'Sign-up & age gate'),
        unavailable('settings', 'Account settings'),
        unavailable('subscriptions', 'Subscriptions')
      ])
    ]},
    {id: 'sleipnir', label: 'Sleipnir', components: [
      component('home', 'Home', [
        whole(HOME, 'Home you are designing', {defaultGroup: 'Light source'}),
        screen('layout', 'Layout & camera', HOME, ['Camera']),
        screen('light-source', 'Light source & clock', HOME, ['Light source']),
        screen('celestial-markers', 'Holographic markers', HOME, ['Holographic markers'], {defaultGroup:'Holographic markers'}),
        screen('day-night', 'Day & night cycle', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Day & night preview','Solar path','Celestial illumination','Source']}}),
        screen('icon-shadows', 'Icon shadows', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Icon shadows']}}),
        screen('moon-orbits', 'Two-moon orbit presets', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Two-moon orbit presets']}}),
        screen('moon-1', 'Moon 1 · Europa', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Moon 1 · Path & orbit','Moon 1 · Surface & axis','Moon 1 · Star-lit crescent','Moon 1 · Light & glow','Moon 1 · Crack glow']}}),
        screen('moon-2', 'Moon 2 · Enceladus', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Moon 2 · Path & orbit','Moon 2 · Surface & axis','Moon 2 · Star-lit crescent','Moon 2 · Light & glow','Moon 2 · Crack glow']}}),
        screen('environment', 'Background & environment', HOME, ['Environment', 'Background']),
        screen('gas-motion', 'Gas & dust', HOME, ['Environment'], {defaultGroup: 'Environment', sections: {'Environment': ['Gas & dust motion','Cosmic dust','Spiral arms']}}),
        screen('debris', 'Debris & large fragments', HOME, ['Fragments']),
        screen('page-debris', 'Page debris', HOME, ['Fragments'], {defaultGroup: 'Fragments', sections: {'Fragments': ['Page debris flow']}}),
        screen('commerce', 'Category objects', HOME, ['Commerce']),
        screen('icon-lettering', 'Text under icons', HOME, ['Commerce'], {defaultGroup: 'Commerce', sections: {'Commerce': ['All category lettering', ...['Grocery','Fast Food','Restaurant','Retail','Convenience Store','Fast Casual','Pharmacy','Valhalla','Odin ID','Patch','P2P'].map(name=>name+' · Lettering')]}}),
        screen('search', 'Hamdils Gaze', HOME, ['Hamdils Gaze', 'Light source'], {defaultGroup: 'Hamdils Gaze', sections: {'Light source': ['Search', 'Gaze gas edges', 'Guardian eyes', 'Holographic search', 'Exit symbol']}}),
        screen('navigation', 'Bottom navigation', HOME, ['Bottom navigation', '@rocks']),
        action('backgrounds','Choose background','backgrounds',{screen:HOME}), elements(HOME),
        screen('original-home', 'Old: first Sleipnir home', 'home', null),
        external('launch', 'Launch screen', 'sleipnir-launch-preview.html')
      ]),
      component('odin', 'Odin', [
        external('voice', 'Voice & personality', 'odin-voice-studio.html')
      ]),
      component('stores', 'Stores', [
        action('grocery', 'Grocery', 'store:grocery'),
        action('retail', 'Retail', 'store:retail'),
        action('convenience', 'Convenience', 'store:convenience'),
        action('fast-food', 'Fast food', 'store:fast_food'),
        action('fast-casual', 'Fast casual', 'counter'),
        action('sit-down', 'Sit-down restaurants', 'dining')
      ]),
      component('commerce-3d', '3D Commerce', [
        external('engine-lab', 'Engine lab', 'engine-commerce-studio/index.html')
      ]),
      component('menus', 'Menus', [
        external('boards', 'Menu boards & books', 'store-directory.html?type=menus'),
        action('fast-food', 'Fast food menus', 'store:fast_food'),
        action('fast-casual', 'Fast casual menus', 'counter'),
        action('sit-down', 'Sit-down menus', 'dining')
      ]),
      component('aisles', 'Aisles & shelves', [
        external('builder', 'Aisle & shelf builder', 'grocery-aisle-builder.html'),
        action('grocery', 'Choose grocery store', 'store:grocery'),
        action('retail', 'Choose retail store', 'store:retail')
      ]),
      component('valhalla', 'Valhalla', [
        action('street', 'Street & storefronts', 'store:valhalla')
      ]),
      component('cart', 'Cart & checkout', [
        whole('cart', 'Whole cart & checkout', {defaultGroup: 'Board cart'})
      ]),
      component('orders', 'Orders & tracking', [
        external('tracking', 'Track order', 'pages.html?page=track')
      ]),
      component('valkyries', 'Valkyries', [
        external('home', 'Driver home / go online', 'app-pages/?w=home'),
        external('offers', 'Order offers', 'app-pages/?w=offers'),
        external('run', 'Pickup & drop-off', 'app-pages/?w=run'),
        external('freight', 'Load board', 'app-pages/?w=freight'),
        external('earnings', 'Earnings & cash-out', 'app-pages/?w=hub'),
        external('profile', 'Driver profile', 'app-pages/?w=hub'),
        external('signup', 'Become a Valkyrie', 'app-pages/?w=signup'),
        external('admin', 'Approve Valkyries', 'app-pages/?w=admin'),
        unavailable('find-driver', 'Find a driver')
      ]),
      component('business', 'Business', [
        action('valhalla', 'Valhalla store builder', 'store:valhalla'),
        external('catalog', 'Menu & catalog', 'store-directory.html?type=menus'),
        external('ads', 'Ads portal', 'pages.html?page=ads'),
        unavailable('signup', 'Owner sign-up'),
        unavailable('drive', 'Sleipnir Drive'),
        unavailable('payouts', 'Orders & payouts'),
        unavailable('placement', 'Shelf placement slots')
      ]),
      component('account', 'Account & Settings', [
        external('profile', 'Profile', 'app-pages/?w=customer'),
        unavailable('signup', 'Sign-up & age gate'),
        unavailable('figure', '3D figure & 360 builder'),
        unavailable('settings', 'Account settings'),
        unavailable('subscriptions', 'Subscriptions')
      ]),
      component('navigation', 'Navigation', [
        screen('home-navigation', 'Home navigation', HOME, ['Bottom navigation']),
        rocks('home'),
        action('transitions', 'Page transitions', 'transitions', {screen: HOME}),
        external('launch', 'Launch screen', 'sleipnir-launch-preview.html')
      ])
    ]}
  ];

  function getApp(id) { return apps.find(app => app.id === id) || null; }
  function getComponent(appId, componentId) {
    return getApp(appId)?.components.find(item => item.id === componentId) || null;
  }
  function getPage(appId, componentId, pageId) {
    return getComponent(appId, componentId)?.pages.find(page => page.id === pageId) || null;
  }
  function matches(rule, group) {
    return rule === '@rocks' ? group === 'Rock row' || / rock$/.test(group) : rule === group;
  }
  function visibleGroups(page, availableGroups) {
    const available = Array.isArray(availableGroups) ? availableGroups : [];
    if (page?.groups == null) return page?.screen==='sky'?available.filter(g=>g!=='Black holes'&&!/^Tier [2-6] black hole$/.test(g)):available.slice();
    return available.filter(group => page.groups.some(rule => matches(rule, group)));
  }
  function infer(screenId, group) {
    const candidates = [];
    for (const app of apps) for (const item of app.components) for (const page of item.pages) {
      if (page.screen === screenId && !page.action) candidates.push({app: app.id, component: item.id, page: page.id, item: page});
    }
    if (!candidates.length) return null;
    let found;
    if (group) {
      // A specific page wins over an overview, without changing the saved group key.
      // Catalog order gives a shared screen its canonical home. A secondary
      // shortcut (such as follower growth) must not steal Home's Black holes.
      found = candidates.find(entry => entry.item.groups?.some(rule => matches(rule, group)));
    }
    found ||= candidates.find(entry => entry.item.groups == null) || candidates[0];
    return {app: found.app, component: found.component, page: found.page};
  }
  const celestialSubjects = ['Day & night', 'Star', 'Icon shadows', 'Moon 1', 'Moon 2', 'Two-moon orbit', 'Gas & dust'];
  const celestialPages = new Set(['light-source', 'day-night']);
  const homeDefaults = {'whole-page':'Day & night', 'day-night':'Day & night', 'light-source':'Star',
    'celestial-markers':'Timing', 'moon-1':'Surface', 'moon-2':'Surface', 'moon-orbits':'Presets', 'gas-motion':'Motion', 'icon-shadows':'Overnight strength'};
  function homeSubjectName(group, section) {
    if (group === 'Light source') {
      if (section.startsWith('Moon 1 ·')) return 'Moon 1';
      if (section.startsWith('Moon 2 ·')) return 'Moon 2';
      if (section === 'Icon shadows') return 'Icon shadows';
      if (section === 'Two-moon orbit presets') return 'Two-moon orbit';
      if (['Day & night preview','Celestial clock','Celestial illumination'].includes(section)) return 'Day & night';
      if (section === 'Gas stretch') return 'Gas & dust';
      if (section === 'Black hole') return 'Black hole';
      if (/remnant|^Ring chunk|^Orbital debris/.test(section)) return 'Star rings';
      if (['Search','Gaze gas edges','Guardian eyes','Holographic search','Exit symbol'].includes(section)) return 'Hamdils Gaze';
      return 'Star';
    }
    if (group === 'Commerce') {
      if (section === 'General') return 'Category icons';
      if (section === 'All category lettering') return 'All lettering';
      return section.split(' · ')[0];
    }
    if (group === 'Bottom navigation') return section.split(' · ')[0];
    if (group === 'Environment') {
      if (['Gas & dust motion','Cosmic dust','Spiral arms'].includes(section)) return 'Gas & dust';
      if (section === 'Shadows') return 'Scene shadows';
      return 'Background';
    }
    if (group === 'Camera') return section === 'Homepage layout' || section === 'Perspective' ? 'Camera' : section;
    if (group === 'Fragments') return section === 'Small debris' ? 'Small debris' : section;
    if (group === 'Hamdils Gaze') return 'Hamdils Gaze';
    return group;
  }
  // A selected element owns its parts and adjustments. These assignments
  // reference the renderer's established keys, including duplicate shortcuts.
  const focusedHomeFields = {
    'moon-orbits': [
      ['Presets','Orbit preset','preset'],
      ['Distance & shape','Distance and balance','distance balance'],
      ['Distance & shape','Ellipse and axis','eccentricity inclination axis'],
      ['Speed & direction','Revolution speed','clock period periodHours'],
      ['Speed & direction','Direction and starting point','direction phase'],
      ['Sky path','Travel and visibility','skyTravel pathSource syncVisibility'],
      ['Sky path','Orbit center','centerX centerY'],
      ['Both moons','Master size, light and brightness','masterMoonSize masterMoonBrightness masterMoonGlow masterMoonLight masterMoonCracks'],
      ['Eclipses','Mutual moon shadows','mutualShadows'],
      ['Preview','Orbit test and paths','test guide']
    ],
    'moon': [
      ['Surface','Texture and size','surface size surfaceBrightness detail inspect'],
      ['Surface','Independent side brightness','litSurfaceGain shadowSurfaceGain'],
      ['Surface','Bright-side fractures','litCrackDetail litCrackColor litCrackThreshold'],
      ['Surface','Surface color','surfaceColor surfaceTint'],
      ['Spin & axis','Axis orientation','rotation axisTilt axisLean axisGuide'],
      ['Spin & axis','Spin speed and direction','spinMode spinRate spinSpeed spinDirection'],
      ['Sky path','Visibility and timing','on guide rise set dayVisible'],
      ['Sky path','Sky arc','x y pathWidth pathHeight direction'],
      ['Sky path','Orbit','orbitRadius orbitIncline orbitPeriod orbitPhase orbitDirection'],
      ['Star-lit crescent','Star-driven phase','phaseMode phasePeriod phaseOffset phaseDepth phaseLightPower'],
      ['Star-lit crescent','Dark face and reflected light','darkFace maxLitFraction darkFaceExposure earthshine'],
      ['Star-lit crescent','Crescent edge','phaseSoftness phaseCurvature phaseRelief'],
      ['Star-lit crescent','Manual phase','phase phaseAngle'],
      ['Moonlight','Light cast on page','lightColor lightPower reach shadows'],
      ['Moonlight','Halo','glow glowReach'],
      ['Crack glow','Fissure brightness and color','crackPower crackTest crackOn crackColor crackThreshold'],
      ['Crack glow','Glow on the dark side','crackThickness crackSpread crackSurfaceGlow crackDarkOnly crackLight'],
      ['Crack glow','Pulse','crackPulse crackPulseSpeed'],
      ['Crack glow','Open all crack controls','openCracks']
    ],
    'icon-shadows': [
      ['Overnight strength','Visibility and strength','home.remnantShadows shadow.on cycle.offscreenShadows cycle.iconShadowFloor cycle.allObjectShadows'],
      ['Distance & shape','Distance and orbit depth','cycle.shadowFalloff cycle.solarDepth'],
      ['Distance & shape','Length and softness','cycle.offscreenShadowLength cycle.offscreenShadowSoftness'],
      ['Preview','Offscreen positions','preview.shadowSet preview.shadowMid preview.shadowRise'],
      ['Preview','Playback','preview.shadowResume preview.shadowReturn']
    ],
    'gas-motion': [
      ['Motion','Spin speed and direction','gas.spinOn gas.direction gas.spinRate arms.speed'],
      ['Motion','Turbulence and shear','gas.turbulence gas.eddyScale gas.turbulenceSpeed gas.shear'],
      ['Density & texture','Cloud density','gas.density dust.strength dust.texture dust.warmth'],
      ['Density & texture','Spiral arms','arms.on arms.detail arms.strength'],
      ['Shape','Dust plane','dust.on dust.width dust.depth'],
      ['Shape','Arm stretch','arms.stretchX arms.stretchY'],
      ['Color','Day hue','cycle.dayGasColor cycle.dayGasHue'],
      ['Color','Night hue','cycle.nightGasColor cycle.nightGasHue cycle.moonTint'],
      ['Color','Gradual transition','cycle.dayGasTransition'],
      ['Color','Night brightness','cycle.nightGasBrightness']
    ]
  };
  function focusedHomeSubjects(page,specs,definitions) {
    const prefix=page.id==='moon-orbits'?'binary.':/^moon-[12]$/.test(page.id)?'moon'+page.id.slice(-1)+'.':'';
    const bySubject=new Map(),claimed=new Set();
    function add(label,topic,fields){
      if(!fields.length)return;
      const subject=bySubject.get(label)||{id:subjectId(label),label,pairs:[]};
      const pairs=new Map();
      for(const row of fields){
        const section=row.group+' / '+row.section;
        if(!pairs.has(section))pairs.set(section,[row.group,row.section,[],topic]);
        pairs.get(section)[2].push(row.k);claimed.add(row.k);
      }
      // One adjustment may use original controls from several renderer sections.
      const main=[...pairs.values()][0];main[4]=[...pairs.values()].map(p=>[p[0],p[1],p[2],topic]);
      subject.pairs.push(main);bySubject.set(label,subject);
    }
    const permitted=specs.filter(s=>page.sections?.[s.group]?.includes(s.section) ||
      (page.id==='gas-motion' && s.section==='Celestial illumination' && /^(cycle\.(dayGas|nightGas|moonTint))/.test(s.k)));
    for(const [label,topic,list] of definitions) {
      const ids=new Set(list.split(' ').map(s=>prefix+s));add(label,topic,permitted.filter(s=>ids.has(s.k)));
    }
    // Future renderer fields stay reachable as soon as they are registered.
    for(const section of new Set(permitted.filter(s=>!claimed.has(s.k)).map(s=>s.section))){
      add('More',section,permitted.filter(s=>s.section===section && !claimed.has(s.k)));
    }
    return [...bySubject.values()];
  }
  function subjectId(label){return label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');}
  function homeSubjects(page, specs) {
    if (page?.screen !== HOME || page.action || page.url) return [];
    if(page.id==='celestial-markers'){
      const g='Holographic markers';
      const subjects=[
        ['Timing',['Marker timing']],
        ['Appearance',['Marker appearance']],
        ['Placement',['Marker placement']],
        ['Outer chunks',['Outer chunk 1','Outer chunk 2','Outer chunk 3','Outer chunk 4']],
        ['Inner chunk',['Inner chunk']],
        ['Star & moons',['Star · Nidavellir','Moon 1 · Europa','Moon 2 · Enceladus']],
        ['Preview',['Preview']]
      ];
      return subjects.map(([label,sections])=>({id:subjectId(label),label,pairs:sections.filter(sec=>specs.some(r=>r.group===g&&r.section===sec)).map(sec=>[g,sec])})).filter(s=>s.pairs.length);
    }
    const focused = focusedHomeFields[/^moon-[12]$/.test(page.id)?'moon':page.id];
    if(focused)return focusedHomeSubjects(page,specs,focused);
    const available = new Map();
    const celestial = celestialPages.has(page.id);
    for (const {group,section} of specs) {
      let label=homeSubjectName(group,section);
      if(page.id==='whole-page' && ['Commerce','Bottom navigation','Camera','Fragments'].includes(group))label=group==='Commerce'?'Category icons':group;
      const allowed = (!page.groups || page.groups.some(rule=>matches(rule,group))) &&
        (!page.sections?.[group] || page.sections[group].includes(section));
      if (!allowed && !(celestial && celestialSubjects.includes(label))) continue;
      const entry = available.get(label) || {id:subjectId(label),label,pairs:[]};
      if (!entry.pairs.some(pair=>pair[0]===group && pair[1]===section)) entry.pairs.push([group,section]);
      available.set(label,entry);
    }
    // Keep the main lighting subjects together even when a page also offers
    // rings, heat effects, or other controls registered by the renderer.
    return [...new Set([...celestialSubjects, ...available.keys()])].filter(label=>available.has(label)).map(label=>available.get(label));
  }
  // Object picking uses the same registered fields and original persistence
  // keys as the left navigation, narrowed to the object that was actually hit.
  function pickedHomeContext(hit,specs) {
    if(!Array.isArray(hit) || hit.length<2)return null;
    const [group,section]=hit;
    if(!specs.some(row=>row.group===group && row.section===section))return null;
    const focus=(page,label,subjects)=>subjects.length?{page,label,subjects,hit:[group,section,...hit.slice(2,3)]}:null;
    const featured=(page,label)=>focus(page,label,homeSubjects(getPage('sleipnir','home',page),specs));
    if(group==='Holographic markers')return featured('celestial-markers',section);
    const moon=group==='Light source' && /^Moon ([12]) ·/.exec(section);
    if(moon)return featured('moon-'+moon[1],'Moon '+moon[1]);
    if((group==='Environment' && ['Gas & dust motion','Cosmic dust','Spiral arms'].includes(section)) || section==='Gas stretch')return featured('gas-motion','Gas & dust');
    if(section==='Icon shadows')return featured('icon-shadows','Icon shadows');
    if(section==='Two-moon orbit presets')return featured('moon-orbits','Two-moon orbit');
    let page='layout',label=section;
    let rows=specs.filter(row=>row.group===group && row.section===section);
    let describe=row=>[section,section];
    const particlePart=row=>{
      const key=row.k.split('.').pop();
      if(/^(on|homeOn|opacity|edgeFade)$/.test(key))return ['Visibility','Visibility and opacity'];
      if(/^(size|min|max|minSize|maxSize|count|density)$/.test(key))return ['Size & amount','Size and quantity'];
      if(/^orbit/.test(key))return ['Orbit','Orbit shape and speed'];
      if(/(gap|protect|span|spread|^y$|depth|front|armMix|followArms)/i.test(key))return ['Placement','Coverage and depth'];
      return ['Movement','Speed, direction and spin'];
    };
    if(group==='Commerce'){
      const icon=section.split(' · ')[0],lettering=section.endsWith(' · Lettering');
      label=icon+(lettering?' lettering':'');page=lettering?'icon-lettering':'commerce';
      rows=specs.filter(row=>row.group===group && (row.section===section || (!lettering && (row.section.startsWith(icon+' · ') || ['home.masterIconBrightness','home.nightIconBrightness','home.masterIconContrast','home.masterIconSaturation','home.masterIconOpacity','home.objectScale'].includes(row.k)))));
      describe=row=>{
        const key=row.k.split('.').pop();
        if(row.section==='General')return ['All icons','Master icon controls'];
        if(row.section.endsWith(' · Icon surface'))return ['Surface','Material and brightness'];
        if(row.section.endsWith(' · Symbol & carving')){
          const topic=/^symbol(Mode|Text|Image|Pick)$/.test(key)?'Symbol source':
            /^symbol(X|Y|Size|Angle)$/.test(key)?'Symbol placement':'Symbol appearance';
          return ['Symbol & carving',topic];
        }
        if(key.startsWith('label')){
          const topic=/^(labelText|labelOn)$/.test(key)?'Text and visibility':
            /^(labelX|labelGap|labelWidth)$/.test(key)?'Position':
            /^(labelColor|labelOpacity|labelShadow)/.test(key)?'Color and shadow':'Font and size';
          return [lettering?topic:'Lettering',topic];
        }
        if(key.startsWith('cast'))return ['Shadow',/Darkness|Softness/.test(key)?'Darkness and softness':'Shape and direction'];
        if(key.startsWith('tile'))return ['Artwork',/Brightness|Saturation|Opacity/.test(key)?'Appearance':/Relief|Follow|Squash|Slant/.test(key)?'Surface relief':'Position and size'];
        if(key.startsWith('rock'))return ['Surface','Debris rock material'];
        return ['Placement','Size, position and rotation'];
      };
    }else if(group==='Environment' && section==='Deep space' || group==='Background'){
      page='environment';label='Background';
      rows=specs.filter(row=>row.group==='Background' || row.group==='Environment' && ['Deep space','Taper into space'].includes(row.section));
      describe=row=>[row.group==='Background'?'Backdrop':row.section==='Deep space'?'Background image':'Fade into space',row.section];
    }else if(group==='Bottom navigation' && section==='Passing & orbiting debris'){
      page='navigation';label='Dock debris';describe=particlePart;
    }else if(group==='Bottom navigation'){
      page='navigation';label=section.split(' · ')[0];
      rows=specs.filter(row=>row.group===group && (row.section===label || row.section.startsWith(label+' · ')));
      describe=row=>[row.section===label?'Appearance':row.section.slice(label.length+3),row.section];
    }else if(group==='Camera' && section==='Homepage layout'){
      label='Sleipnir title';rows=specs.filter(row=>row.group===group && row.k.startsWith('home.brand'));
      describe=row=>[/[XY]$|Rot$/.test(row.k)?'Placement':'Lettering',/[XY]$|Rot$/.test(row.k)?'Position and rotation':'Text and appearance'];
    }else if(group==='Light source' && section==='Source'){
      page='light-source';label='Star';
      rows=specs.filter(row=>row.group===group && ['Source','Solar path','Lighting','Heat refraction'].includes(row.section));
      describe=row=>[row.section,row.section];
    }else if(group==='Hamdils Gaze' && section==='Debris'){
      page='search';label='Hamdils Gaze debris';describe=particlePart;
    }else if(group==='Hamdils Gaze' && section==='Lettering'){
      page='search';label='Hamdils Gaze lettering';
      describe=row=>[/Font|Weight|Family/.test(row.k)?'Font and size':/Offset|titleY/.test(row.k)?'Placement':'Appearance',section];
    }else if(group==='Hamdils Gaze' || group==='Light source' && section==='Search'){
      page='search';label='Hamdils Gaze';
      rows=specs.filter(row=>row.group==='Hamdils Gaze' || row.group==='Light source'&&['Search','Gaze gas edges','Guardian eyes','Holographic search','Exit symbol'].includes(row.section));
      describe=row=>[row.section,row.section];
    }else if(group==='Fragments'){page=section==='Page debris flow'?'page-debris':'debris';
      describe=particlePart;
    }else if(group==='Environment')page='environment';
    else if(group==='Light source')page='light-source';
    const subjects=new Map();
    for(const row of rows){
      const [part,topic]=describe(row);
      let subject=subjects.get(part);
      if(!subject){subject={id:subjectId(part),label:part,pairs:[]};subjects.set(part,subject);}
      let pair=subject.pairs.find(p=>p[0]===row.group && p[1]===row.section && p[3]===topic);
      if(!pair){pair=[row.group,row.section,[],topic];subject.pairs.push(pair);}
      pair[2].push(row.k);
    }
    if(label==='Background'){
      const gas=homeSubjects(getPage('sleipnir','home','gas-motion'),specs);
      const pairs=gas.flatMap(part=>part.pairs);
      if(pairs.length)subjects.set('Gas & dust',{id:'gas-dust',label:'Gas & dust',pairs});
    }
    const ordered=[...subjects.values()];
    if(group==='Commerce'&&subjects.has('All icons')){const master=subjects.get('All icons');ordered.splice(ordered.indexOf(master),1);ordered.unshift(master);}
    return focus(page,label,ordered);
  }
  function defaultHomeSubject(page, subjects) {
    return subjects.find(s=>s.label===homeDefaults[page?.id]) || subjects[0];
  }
  const labels = {
    Strip: 'Top strip',
    Background: 'Camera & backdrop',
    'Rock row': 'Rock navigation',
    'Bottom icons': 'Bottom navigation',
    'Faces and names': 'Faces & names'
  };
  function labelForGroup(group) { return labels[group] || group; }
  return {apps, getApp, getComponent, getPage, infer, visibleGroups, labelForGroup, homeSubjects, defaultHomeSubject, pickedHomeContext};
});

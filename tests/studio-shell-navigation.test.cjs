const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {createContext, runInContext} = require('node:vm');
const navigation = require('../studio-navigation.js');

// Exercise the actual shell routing functions without a browser, renderer,
// network or design store. Design values are frozen and any save is an error.
const source = readFileSync(join(__dirname, '..', 'studio-kit-1119.js'), 'utf8');
const routing = source.slice(source.indexOf('// Navigation is UI state only.'), source.indexOf('function buildControls()'));
const show = source.slice(source.indexOf('K.show = async function'), source.indexOf('K.go ='));
const startup = source.slice(source.indexOf('  let want = (location.hash'), source.indexOf('  last = performance.now();', source.indexOf('  let want = (location.hash')));

function element(tag = 'div') {
  const classes = new Set();
  const node = {
    tag, children: [], style: {}, dataset: {}, attributes: {}, textContent: '',
    classList: {
      add: name => classes.add(name),
      toggle(name, value) { if (value) classes.add(name); else classes.delete(name); },
      contains: name => classes.has(name)
    },
    append(...items) { node.children.push(...items); },
    appendChild(item) { node.children.push(item); return item; },
    replaceChildren(...items) { node.children = items; },
    setAttribute(name, value) { node.attributes[name] = value; },
    querySelectorAll(tagName) { return node.children.filter(child => child.tag === tagName); },
    click() { return node.onclick?.(); }
  };
  Object.defineProperty(node, 'innerHTML', {
    get() { return ''; },
    set(html) { node.children = Array.from(html.matchAll(/<span\b/g), () => element('span')); }
  });
  return node;
}

function screen(id, groups) {
  const SPEC = Object.entries(groups).flatMap(([group, sections]) => sections.map(section => ({group, section, target: group, k: group + '.' + section})));
  return {
    id, title: id, crumb: id, loaded: true, loadedFrom: 'shared studio',
    docId: 'saved-' + id, SPEC, P: Object.freeze({savedValue: 'unchanged'}),
    ui: {group: SPEC[0].group, section: SPEC[0].section, last: {}}, toolbar: []
  };
}

function actualHomeScreen() {
  let actual;
  const context={Image:class {},URLSearchParams,Math,Map,Date,Promise,Uint8ClampedArray,
    performance:{now:()=>0},fetch:async()=>({ok:false}),
    document:{createElement:()=>({getContext:()=>({}),style:{},setAttribute(){}})},
    window:{matchMedia:()=>({matches:false}),StudioKit:{clamp:(n,min,max)=>Math.max(min,Math.min(n,max)),screen(def){
      const SPEC=[];def.spec((group,section,target,k,label,type,value,opts)=>SPEC.push({group,section,target,k,label,type,def:value,...opts}));
      actual={...screen(def.id,{'Light source':['Day & night preview']}),SPEC,toolbar:def.toolbar};return actual;
    }}}
  };
  runInContext(readFileSync(join(__dirname,'../ragnarok-home-draft.js'),'utf8'),createContext(context));return actual;
}

function harness(url = 'https://studio.example/sleipnir-studio-1120.html') {
  let currentURL = new URL(url);
  const location = {};
  for (const key of ['href', 'search', 'hash', 'pathname']) Object.defineProperty(location, key, {
    get: () => currentURL[key],
    set: value => { if (key === 'href') currentURL = new URL(value, currentURL); else currentURL[key] = value; }
  });
  const elements = new Map();
  const $ = id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
  const values = new Map(), writes = [], events = new Map(), calls = [], history = [];
  const screens = {
    sky: screen('sky', {
      Strip: ['Size'], 'Black holes': ['Look', 'Who gets what', 'Size'], Motion: ['Drift'],
      'Faces and names': ['Face'], 'Black-hole flight': ['Trip'], Post: ['Page'],
      'Post cards': ['Card'], Share: ['Play'], 'Profile page': ['Who'], Marketplace: ['Header'],
      Background: ['Mode'], 'Rock row': ['Saved looks'], 'Birka rock': ['Carving']
    }),
    'ragnarok-home-draft': screen('ragnarok-home-draft', {
      Camera: ['Homepage layout'], 'Light source': ['Celestial clock', 'Search'],
      Environment: ['Deep space'], Fragments: ['Small debris'], Commerce: ['General'],
      'Bottom navigation': ['Dock'], 'Hamdils Gaze': ['Rock'], Background: ['Mode']
    }),
    home: screen('home', {Top: ['Size'], Background: ['Mode']}),
    dial: screen('dial', {Ring: ['Light bands'], Background: ['Mode']})
  };
  const K = {screens, order: Object.keys(screens), status: text => calls.push({type:'status', text}), isMobile:false};
  const window = {
    StudioNavigation: navigation,
    addEventListener(name, listener) { if (!events.has(name)) events.set(name, []); events.get(name).push(listener); },
    dispatchEvent(event) { for (const listener of events.get(event.type) || []) listener(event); },
    RavenWindshieldWorkspace: {open: () => calls.push({type:'action', action:'cabin'})},
    RavenScenesWorkspace: {open: () => calls.push({type:'action', action:'scenes'})},
    AsgardPostWorkspace: {open: () => calls.push({type:'action', action:'post'})}
  };
  const context = createContext({
    K, window, location, URL, URLSearchParams, $, document:{createElement: element},
    history: Object.fromEntries(['pushState','replaceState'].map(method => [method, (_state, _title, value) => {
      history.push({method, url:String(value)}); currentURL = new URL(value, currentURL);
    }])),
    localGet: key => values.get(key),
    localSet: (key, value) => { assert.ok(key.startsWith('navigation.'), 'navigation must not write a saved design'); values.set(key, structuredClone(value)); writes.push(key); },
    cur: screens['ragnarok-home-draft'], area:null, hover:null, hoverUntil:0, pickMode:false, activeTarget:()=>null, sectionTarget:()=>null,
    groups: () => [...new Set(context.cur.SPEC.map(spec => spec.group))],
    areaOf: id => id === 'sky' || id === 'dial' ? 'Asgard' : 'Home',
    SHARED_PART: 'Rocks & background', isShared: group => group === 'Background' || group === 'Rock row' || / rock$/.test(group),
    buildLegacyScreens: () => calls.push({type:'legacy'}),
    buildControls: () => calls.push({type:'controls', pairs: structuredClone(context.cur.ui.node?.pairs || [])}),
    layout() {}, requestAnimationFrame() {}, updUndo() {}, ensureCamera() {},
    status: text => K.status(text), load: () => { throw Error('Test screens should already be loaded'); },
    save: () => { throw Error('Navigation must never save a design'); },
    store: type => () => calls.push({type:'store', value:type}),
    ext: (label, target) => () => calls.push({type:'external', label, target}),
    CustomEvent: class { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }
  });
  runInContext("'use strict';\n" + routing + '\n' + show + '\n' +
    'async function startNavigation(first) {\n' + startup + '\n}\n' +
    'globalThis.shellTest = {chooseNavigation, chooseComponent, alignNavigation, navigationFromURL, openSection, inspectHomeHit, parts, startNavigation, selection:()=>navSelection};', context);
  const actualShow = K.show;
  K.show = async (id, options) => { calls.push({type:'show', id, options:structuredClone(options)}); return actualShow(id, options); };
  return {context, api:context.shellTest, K, elements, events, calls, history, writes, location,
    selection: () => structuredClone(context.shellTest.selection()),
    emit: name => window.dispatchEvent({type:name})};
}

const choose = (h, app, component, page, options) => h.api.chooseNavigation({app, component, page}, options);

test('the current Home is selected with original settings untouched and an explicit navigation URL', async () => {
  const h = harness();
  await choose(h, 'sleipnir', 'home', 'whole-page');
  assert.equal(h.K.cur.id, 'ragnarok-home-draft');
  assert.equal(h.K.cur.ui.part, 'Light source');
  const call = h.calls.find(call => call.type === 'show');
  assert.equal(call.options.navigationPick, true);
  assert.equal(call.options.group, 'Light source');
  assert.equal(new URL(h.location.href).searchParams.get('nav'), 'sleipnir/home/whole-page');
  assert.equal(h.location.hash, '#ragnarok-home-draft');
  assert.ok(h.writes.every(key => key.startsWith('navigation.')));
  for (const sc of Object.values(h.K.screens)) assert.equal(sc.P.savedValue, 'unchanged');
});

test('Asgard top strip filters elements, opens one topic, and switches sections on the same sky screen', async () => {
  const h = harness();
  await choose(h, 'asgard', 'home', 'top-strip');
  assert.equal(h.K.cur.id, 'sky');
  assert.deepEqual([...h.api.parts()], ['Strip','Black holes','Motion','Faces and names','Black-hole flight','Background']);
  assert.equal(h.K.cur.ui.part, 'Black holes');
  h.api.openSection('Black holes', 'Size');
  assert.equal(h.K.cur.ui.choosing, false);
  assert.deepEqual(structuredClone(h.K.cur.ui.node.pairs), [['Black holes','Size']]);
  await choose(h, 'asgard', 'home', 'feed');
  assert.equal(h.K.cur.id, 'sky');
  assert.equal(h.K.cur.ui.part, 'Post');
  assert.deepEqual([...h.api.parts()], ['Post']);
  assert.deepEqual(h.selection(), {app:'asgard',component:'home',page:'feed'});
});

test('shared sky components preserve profile/marketplace group keys and return to the matching Home section', async () => {
  const h = harness();
  await choose(h, 'asgard', 'profiles', 'profile');
  assert.equal(h.K.cur.ui.part, 'Profile page');
  assert.deepEqual(h.selection(), {app:'asgard',component:'profiles',page:'profile'});
  await choose(h, 'asgard', 'birka', 'marketplace');
  assert.equal(h.K.cur.ui.part, 'Marketplace');
  h.api.openSection('Strip', 'Size');
  assert.equal(h.K.cur.ui.part, 'Strip');
  assert.deepEqual(h.selection(), {app:'asgard',component:'home',page:'top-strip'});
  await choose(h, 'sleipnir', 'home', 'original-home');
  assert.equal(h.K.cur.id, 'home');
  assert.deepEqual(h.selection(), {app:'sleipnir',component:'home',page:'original-home'});
});

test('browser history does not reopen external workspaces that own their hash routes', async () => {
  const h = harness();
  for (const [component, page] of [['raven','cabin'],['raven','scenes'],['saga','post']]) {
    await choose(h, 'asgard', component, page, {fromPop:true});
    assert.equal(h.calls.filter(call => call.type === 'action').length, 0);
    assert.equal(h.history.length, 0);
  }
  await choose(h, 'asgard', 'raven', 'cabin');
  assert.deepEqual(h.calls.filter(call => call.type === 'action').map(call => call.action), ['cabin']);
});

test('an element deep link waits for tools and ignores a stale request after same-screen navigation', async () => {
  const h = harness();
  await choose(h, 'asgard', 'home', 'backgrounds');
  assert.equal(h.calls.filter(call => call.type === 'tool').length, 0);
  h.K.openBackgrounds = () => h.calls.push({type:'tool', action:'backgrounds'});
  h.emit('studio:element-tools-ready');
  assert.deepEqual(h.calls.filter(call => call.type === 'tool').map(call => call.action), ['backgrounds']);
  await choose(h, 'asgard', 'home', 'elements');
  await choose(h, 'asgard', 'home', 'top-strip');
  h.K.openElements = () => h.calls.push({type:'tool', action:'elements'});
  h.emit('studio:element-tools-ready');
  assert.deepEqual(h.calls.filter(call => call.type === 'tool').map(call => call.action), ['backgrounds']);
});

test('a late screen load cannot run its old action against a newly selected page', async () => {
  const h = harness();
  const actualShow = h.K.show;
  let release, markStarted;
  const started = new Promise(resolve => { markStarted = resolve; });
  h.K.openBackgrounds = () => h.calls.push({type:'tool', action:'backgrounds'});
  h.K.show = async (id, options) => {
    await actualShow(id, options);
    if (options.navigation?.page === 'backgrounds') await new Promise(resolve => { release = resolve; markStarted(); });
  };
  const earlier = choose(h, 'asgard', 'home', 'backgrounds');
  await started;
  await choose(h, 'sleipnir', 'home', 'debris');
  release();
  await earlier;
  assert.equal(h.K.cur.id, 'ragnarok-home-draft');
  assert.deepEqual(h.selection(), {app:'sleipnir',component:'home',page:'debris'});
  assert.equal(h.calls.filter(call => call.type === 'tool').length, 0);
});

test('legacy Home bookmarks open the current draft while explicit originals and native captures remain original', async () => {
  const normal = harness('https://studio.example/sleipnir-studio-1120.html#home');
  await normal.api.startNavigation('ragnarok-home-draft');
  assert.equal(normal.K.cur.id, 'ragnarok-home-draft');
  const original = harness('https://studio.example/sleipnir-studio-1120.html?nav=sleipnir%2Fhome%2Foriginal-home#home');
  await original.api.startNavigation('ragnarok-home-draft');
  assert.equal(original.K.cur.id, 'home');
  for (const flag of ['transition-frame','sky-editor-frame','elements-editor-frame','transitionEditor','workshopFocus','to']) {
    const capture = harness('https://studio.example/sleipnir-studio-1120.html?' + flag + '=1#home');
    await capture.api.startNavigation('ragnarok-home-draft');
    assert.equal(capture.K.cur.id, 'home', flag);
  }
});

test('the selected orbit has five exact subject tabs, a dismissible #4 chooser and exclusive #5 fields', async()=>{
  const h=harness();h.K.screens['ragnarok-home-draft']=actualHomeScreen();
  await choose(h,'sleipnir','home','moon-orbits');
  const tabLabels=()=>h.elements.get('tabs').children.map(b=>b.textContent);
  assert.deepEqual(tabLabels(),['Presets','Distance & shape','Speed & direction','Sky path','Preview']);
  assert.equal(h.elements.get('homePreviewBtns').children.length,0,'global actions live inside the tools menu');
  const speed=()=>h.elements.get('tabs').children.find(b=>b.textContent==='Speed & direction').click();
  const choices=()=>h.elements.get('chips').children.filter(b=>b.tag==='button');
  speed();assert.equal(h.K.cur.ui.homePopup,true);
  assert.deepEqual(choices().map(x=>x.textContent),['Revolution speed','Direction and starting point']);
  choices()[0].click();assert.equal(h.K.cur.ui.homePopup,false);assert.equal(h.K.cur.ui.choosing,false);
  assert.deepEqual(structuredClone(h.K.cur.ui.node.pairs[0][2]),['binary.clock','binary.period','binary.periodHours']);
  const url=new URL(h.location.href);assert.equal(url.searchParams.get('subject'),'speed-direction');assert.equal(url.searchParams.get('adjust'),'Revolution speed');
  const fresh=harness(url.href);fresh.K.screens['ragnarok-home-draft']=actualHomeScreen();await fresh.api.startNavigation('ragnarok-home-draft');
  assert.equal(fresh.K.cur.ui.choosing,false);assert.deepEqual(structuredClone(fresh.K.cur.ui.node.pairs[0][2]),['binary.clock','binary.period','binary.periodHours']);
  speed();h.elements.get('chips').children[0].children.at(-1).click();assert.equal(h.K.cur.ui.choosing,false);assert.equal(h.K.cur.ui.homeAdjustment,'Revolution speed');
  assert.ok(h.writes.every(key=>key.startsWith('navigation.')));
});
test('focused Moon, gas and icon shadow pages show related parts and retain every original field',async()=>{
  const h=harness(),home=actualHomeScreen();h.K.screens['ragnarok-home-draft']=home;
  for(const id of ['moon-1','moon-2','gas-motion','icon-shadows','moon-orbits']){
    await choose(h,'sleipnir','home',id);
    const page=navigation.getPage('sleipnir','home',id);
    const subjects=navigation.homeSubjects(page,home.SPEC);
    const keys=new Set(subjects.flatMap(s=>s.pairs.flatMap(p=>p[4].flatMap(original=>original[2]))));
    for(const row of home.SPEC.filter(row=>page.sections?.[row.group]?.includes(row.section)))assert.ok(keys.has(row.k),id+' missing '+row.k);
    const labels=h.elements.get('tabs').children.map(b=>b.textContent);
    assert.ok(!labels.includes('Choose background'));
    if(id.startsWith('moon-') && id!=='moon-orbits')assert.deepEqual(labels,['Surface','Spin & axis','Sky path','Star-lit crescent','Moonlight','Crack glow']);
    if(id==='icon-shadows')assert.deepEqual(labels,['Overnight strength','Distance & shape','Preview']);
  }
});

test('direct Home picks replace the open orbit inspector and restore the exact picked object',async()=>{
  const h=harness(),home=actualHomeScreen();h.K.screens[home.id]=home;
  await choose(h,'sleipnir','home','moon-orbits');
  const tabs=()=>h.elements.get('tabs').children.map(b=>b.textContent);
  function clickHit(group,section){
    assert.ok(h.api.inspectHomeHit([group,section]),group+' '+section);
    assert.equal(h.K.cur.ui.homePopup,false);
    assert.equal(h.K.cur.ui.choosing,false);
    assert.ok(!tabs().includes('Presets'),'previous orbit tabs cleared');
    return h.K.inspectViewContext();
  }
  let ctx=clickHit('Commerce','Grocery · 3D object');
  assert.equal(h.selection().page,'commerce');assert.equal(ctx.objectLabel,'Grocery');
  assert.ok(tabs().includes('Shadow') && tabs().includes('Lettering') && tabs().includes('Surface'));
  assert.ok(ctx.fields.every(s=>s.k.startsWith('object.grocery.')));assert.equal(ctx.target,'node:grocery');
  ctx=clickHit('Commerce','Grocery · Lettering');
  assert.equal(h.selection().page,'icon-lettering');assert.ok(!tabs().includes('Shadow'));
  assert.ok(ctx.fields.every(s=>s.k.startsWith('object.grocery.label')));
  assert.equal(ctx.objectLabel,'Grocery lettering');
  const reload=harness(h.location.href);reload.K.screens[home.id]=actualHomeScreen();await reload.api.startNavigation(home.id);
  assert.deepEqual(structuredClone(reload.K.cur.ui.homePick.hit),['Commerce','Grocery · Lettering']);
  assert.equal(reload.K.inspectViewContext().target,'node:grocery');
  ctx=clickHit('Environment','Deep space');
  assert.equal(h.selection().page,'environment');assert.ok(tabs().includes('Gas & dust'));assert.equal(ctx.objectLabel,'Background');
  ctx=clickHit('Environment','Gas & dust motion');
  assert.equal(h.selection().page,'gas-motion');assert.equal(ctx.objectLabel,'Gas & dust');
  assert.ok(tabs().includes('Motion') && !tabs().includes('Lettering'));
  ctx=clickHit('Light source','Moon 2 · Surface & axis');
  assert.equal(h.selection().page,'moon-2');assert.equal(ctx.objectLabel,'Moon 2');
  assert.ok(tabs().includes('Crack glow') && !tabs().includes('Motion'));
  assert.ok(ctx.fields.length && ctx.fields.every(s=>s.k.startsWith('moon2.')));
  assert.ok(h.writes.every(key=>key.startsWith('navigation.')));
});

test('ordinary pointer taps inspect the current Home object, dragging and clean preview retain page gestures',async()=>{
  const h=harness(),home=actualHomeScreen();h.K.screens[home.id]=home;
  await choose(h,'sleipnir','home','moon-orbits');
  const events={},gestures=[];
  const stage={setPointerCapture(){},addEventListener(name,cb){events[name]=cb;}};
  let hit=['Commerce','Grocery · 3D object'];
  home.pick=()=>hit;
  home.pointer=Object.fromEntries(['down','move','up','cancel'].map(name=>[name,()=>gestures.push(name)]));
  Object.assign(h.context,{stage,showHL:true,toLocal:e=>({x:e.clientX,y:e.clientY})});
  runInContext(source.slice(source.indexOf('  let homeTap=null;'),source.indexOf("  window.addEventListener('deviceorientation'")),h.context);
  const send=(name,x,y)=>events['pointer'+name]({pointerId:4,clientX:x,clientY:y,preventDefault(){}});
  send('down',110,350);send('up',110,350);
  assert.deepEqual(gestures,['down','cancel']);
  assert.equal(h.K.inspectViewContext().objectLabel,'Grocery');
  hit=['Light source','Moon 2 · Surface & axis'];
  send('down',125,60);send('move',135,80);send('up',135,80);
  assert.deepEqual(gestures.slice(-3),['down','move','up']);
  assert.equal(h.K.inspectViewContext().objectLabel,'Grocery','drag does not change object selection');
  send('down',125,60);send('up',125,60);assert.equal(h.K.inspectViewContext().objectLabel,'Moon 2');
  h.context.showHL=false;hit=['Environment','Deep space'];
  send('down',350,580);send('up',350,580);
  assert.deepEqual(gestures.slice(-2),['down','up']);assert.equal(h.K.inspectViewContext().objectLabel,'Moon 2');
});

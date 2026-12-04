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
        whole(ASGARD, 'Whole Home / Feed', {defaultGroup: 'Black holes'}),
        screen('top-strip', 'Top space strip', ASGARD, ['Strip', 'Black holes', 'Motion', 'Faces and names', 'Black-hole flight', 'Background'], {defaultGroup: 'Black holes'}),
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
        screen('messages', 'Messages', 'messages', null, {defaultGroup: 'Messages'}),
        screen('directory', 'Sphere & black holes', 'directory', null, {defaultGroup: 'Sphere'}),
        screen('conversation', 'Conversation', 'conversation', null, {defaultGroup: 'Message clouds'}),
        action('cabin', 'Cabin designer', 'cabin'),
        action('scenes', 'Scene designer', 'scenes'),
        external('cloud-motion', 'Cloud motion & construction', 'studio-effects.html')
      ]),
      component('mead-hall', 'Mead Hall', [
        whole('groups', 'Whole Mead Hall', {defaultGroup: 'Stage'}),
        screen('stage', 'People & stage', 'groups', ['Stage', 'Spotlight', 'Header']),
        screen('thread', 'Conversation thread', 'groups', ['Thread', 'Input bar']),
        screen('artwork', 'Runes & lighting', 'groups', ['Rune mark', 'Light thread', 'Floor shadow']),
        elements('groups')
      ]),
      component('live-streams', 'Live Streams', [
        screen('appearance', 'Live appearance', ASGARD, ['Black holes', 'Faces and names', 'Motion', 'Black-hole flight', 'Test people'], {defaultGroup: 'Black holes'}),
        screen('discovery', 'Live discovery strip', ASGARD, ['Strip', 'Black holes', 'Motion', 'Faces and names']),
        unavailable('broadcast', 'Broadcast page')
      ]),
      component('profiles', 'Profiles', [
        screen('profile', 'Profile page', ASGARD, ['Profile page']),
        screen('posts', 'Profile post cards', ASGARD, ['Profile page', 'Post cards']),
        external('account-profile', 'Account profile', 'app-pages/?w=customer')
      ]),
      component('friends', 'Friends & Followers', [
        action('people', 'People', 'people', {screen: ASGARD}),
        screen('growth', 'Follower growth & appearance', ASGARD, ['Black holes'], {sections: {'Black holes': ['Who gets what', 'Size']}}),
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
        screen('day-night', 'Day & night cycle', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Day & night preview','Solar path','Celestial illumination','Source']}}),
        screen('moon-orbits', 'Two-moon orbit presets', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Two-moon orbit presets']}}),
        screen('moon-1', 'Moon 1 · Europa', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Moon 1 · Path & orbit','Moon 1 · Surface & axis','Moon 1 · Star-lit crescent','Moon 1 · Light & glow','Moon 1 · Crack glow']}}),
        screen('moon-2', 'Moon 2 · Enceladus', HOME, ['Light source'], {defaultGroup:'Light source',sections:{'Light source':['Moon 2 · Path & orbit','Moon 2 · Surface & axis','Moon 2 · Star-lit crescent','Moon 2 · Light & glow','Moon 2 · Crack glow']}}),
        screen('environment', 'Background & environment', HOME, ['Environment', 'Background']),
        screen('gas-motion', 'Gas & dust', HOME, ['Environment'], {defaultGroup: 'Environment', sections: {'Environment': ['Gas & dust motion','Cosmic dust','Spiral arms']}}),
        screen('debris', 'Debris & large fragments', HOME, ['Fragments']),
        screen('page-debris', 'Page debris', HOME, ['Fragments'], {defaultGroup: 'Fragments', sections: {'Fragments': ['Page debris flow']}}),
        screen('commerce', 'Category objects', HOME, ['Commerce']),
        screen('icon-lettering', 'Text under icons', HOME, ['Commerce'], {defaultGroup: 'Commerce', sections: {'Commerce': ['All category lettering', ...['Grocery','Fast Food','Restaurant','Retail','Convenience Store','Fast Casual','Pharmacy','Valhalla','Odin ID','Live Shop','P2P'].map(name=>name+' · Lettering')]}}),
        screen('search', 'Hamdils Gaze', HOME, ['Hamdils Gaze', 'Light source'], {defaultGroup: 'Hamdils Gaze', sections: {'Light source': ['Search', 'Gaze gas edges', 'Guardian eyes', 'Holographic search', 'Exit symbol']}}),
        screen('navigation', 'Bottom navigation', HOME, ['Bottom navigation', '@rocks']),
        action('backgrounds','Choose background','backgrounds',{screen:HOME}), elements(HOME),
        screen('original-home', 'Original Sleipnir Home', 'home', null),
        external('launch', 'Launch screen', 'sleipnir-launch-preview.html')
      ]),
      component('stores', 'Stores', [
        action('grocery', 'Grocery', 'store:grocery'),
        action('retail', 'Retail', 'store:retail'),
        action('convenience', 'Convenience', 'store:convenience'),
        action('fast-food', 'Fast food', 'store:fast_food'),
        action('fast-casual', 'Fast casual', 'counter'),
        action('sit-down', 'Sit-down restaurants', 'dining')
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
    if (page?.groups == null) return available.slice();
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
  const labels = {
    Strip: 'Top strip',
    Background: 'Camera & backdrop',
    'Rock row': 'Rock navigation',
    'Bottom icons': 'Bottom navigation',
    'Faces and names': 'Faces & names'
  };
  function labelForGroup(group) { return labels[group] || group; }
  return {apps, getApp, getComponent, getPage, infer, visibleGroups, labelForGroup};
});

const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const navigation = require('../studio-navigation.js');

test('every catalog selection resolves uniquely and has an honest destination', () => {
  assert.deepEqual(navigation.apps.map(app => app.id), ['asgard', 'sleipnir']);
  for (const app of navigation.apps) {
    assert.equal(navigation.getApp(app.id), app);
    assert.equal(new Set(app.components.map(item => item.id)).size, app.components.length);
    for (const item of app.components) {
      assert.equal(navigation.getComponent(app.id, item.id), item);
      assert.ok(item.pages.length, item.label);
      assert.equal(new Set(item.pages.map(page => page.id)).size, item.pages.length);
      for (const page of item.pages) {
        assert.equal(navigation.getPage(app.id, item.id, page.id), page);
        assert.ok(page.label && (page.screen || page.action || page.url || page.unavailable), page.id);
        if (page.unavailable) {
          assert.ok(page.description);
          assert.equal(Boolean(page.screen || page.action || page.url), false);
        }
        if (page.url) assert.equal(/^(?:[a-z]+:|\/\/)/i.test(page.url), false, 'only existing relative destinations');
      }
    }
  }
  assert.equal(navigation.getApp('missing'), null);
  assert.equal(navigation.getComponent('missing', 'home'), null);
  assert.equal(navigation.getPage('asgard', 'home', 'missing'), null);
});

test('Sleipnir Home opens the current draft and keeps the original Home selectable', () => {
  const home = navigation.getComponent('sleipnir', 'home');
  assert.equal(home.pages[0].screen, 'ragnarok-home-draft');
  assert.equal(home.pages[0].defaultGroup, 'Light source');
  assert.equal(navigation.getPage('sleipnir', 'home', 'original-home').screen, 'home');
  assert.deepEqual(navigation.infer('ragnarok-home-draft'), {app:'sleipnir',component:'home',page:'whole-page'});
  assert.deepEqual(navigation.infer('home'), {app:'sleipnir',component:'home',page:'original-home'});
});

test('all draft Home groups remain reachable without changing renderer keys', () => {
  const actual = ['Camera', 'Light source', 'Environment', 'Fragments', 'Commerce', 'Bottom navigation', 'Hamdils Gaze'];
  const home = navigation.getComponent('sleipnir', 'home');
  const reachable = new Set(home.pages.filter(page => page.screen === 'ragnarok-home-draft' && Array.isArray(page.groups))
    .flatMap(page => navigation.visibleGroups(page, actual)));
  assert.deepEqual([...reachable].sort(), [...actual].sort());
  assert.deepEqual(navigation.infer('ragnarok-home-draft', 'Fragments'), {app:'sleipnir',component:'home',page:'debris'});
  assert.deepEqual(navigation.infer('ragnarok-home-draft', 'Hamdils Gaze'), {app:'sleipnir',component:'home',page:'search'});
});

test('Asgard shared scenes infer the appropriate component and preserve exact group names', () => {
  assert.deepEqual(navigation.infer('sky'), {app:'asgard',component:'home',page:'whole-page'});
  assert.deepEqual(navigation.infer('sky', 'Strip'), {app:'asgard',component:'home',page:'top-strip'});
  assert.deepEqual(navigation.infer('sky', 'Black holes'), {app:'asgard',component:'home',page:'top-strip'});
  assert.deepEqual(navigation.infer('sky', 'Profile page'), {app:'asgard',component:'profiles',page:'profile'});
  assert.deepEqual(navigation.infer('sky', 'Marketplace'), {app:'asgard',component:'birka',page:'marketplace'});
  assert.deepEqual(navigation.infer('sky', 'Share'), {app:'asgard',component:'home',page:'actions-sharing'});
  assert.deepEqual(navigation.infer('sky', 'Post cards'), {app:'asgard',component:'home',page:'post-cards'});
  assert.equal(navigation.infer('future-screen'), null);
});

test('every registered standalone screen has a catalog home', () => {
  const expected = {
    way: ['asgard', 'wayfinder'], horn: ['asgard', 'gjallarhorn'],
    dial: ['asgard', 'raven'], messages: ['asgard', 'raven'],
    directory: ['asgard', 'raven'], conversation: ['asgard', 'raven'],
    groups: ['asgard', 'mead-hall'], realms: ['asgard', 'home'],
    cart: ['sleipnir', 'cart']
  };
  for (const [screen, [app, component]] of Object.entries(expected)) {
    const found = navigation.infer(screen);
    assert.equal(found.app, app, screen);
    assert.equal(found.component, component, screen);
    assert.equal(navigation.getPage(found.app, found.component, found.page).screen, screen);
  }
});

test('rock navigation matches only rock groups; backgrounds remain independently selectable', () => {
  const available = ['Background', 'Rock row', 'Birka rock', 'Raven rock', 'Post', 'Rocky effect'];
  const rocks = navigation.getPage('asgard', 'navigation', 'rocks');
  assert.deepEqual(navigation.visibleGroups(rocks, available), ['Rock row', 'Birka rock', 'Raven rock']);
  const top = navigation.getPage('asgard', 'home', 'top-strip');
  assert.deepEqual(navigation.visibleGroups(top, available), ['Background']);
  assert.deepEqual(navigation.visibleGroups({groups:['post']}, available), []);
  assert.equal(navigation.labelForGroup('Background'), 'Camera & backdrop');
  assert.equal(navigation.labelForGroup('Birka rock'), 'Birka rock');
  assert.deepEqual(available, ['Background', 'Rock row', 'Birka rock', 'Raven rock', 'Post', 'Rocky effect']);
});

test('whole-page selections keep newly added groups reachable without catalog changes', () => {
  const page = navigation.getPage('asgard', 'home', 'whole-page');
  const available = ['Black holes', 'Symbols & artwork', 'Future saved element'];
  const result = navigation.visibleGroups(page, available);
  assert.deepEqual(result, available);
  assert.notEqual(result, available);
  result.push('local view item');
  assert.equal(available.length, 3);
});

test('the same catalog loads in a browser without CommonJS or DOM access', () => {
  const context = {window:{}};
  runInNewContext(readFileSync(join(__dirname, '..', 'studio-navigation.js'), 'utf8'), context);
  assert.equal(context.window.StudioNavigation.getPage('sleipnir', 'home', 'whole-page').screen, 'ragnarok-home-draft');
  assert.equal(context.window.StudioNavigation.getPage('asgard', 'live-streams', 'broadcast').unavailable, true);
});

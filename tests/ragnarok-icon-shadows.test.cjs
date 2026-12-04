const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const width = 402;
const height = 874;
const epoch = Date.UTC(2026, 11, 4) / 3600000;
const grocery = {id: 'grocery'};

function canvasContext() {
  const draws = [];
  return {
    draws,
    save() {}, restore() {}, clearRect() {}, translate() {}, rotate() {},
    fillRect() {}, scale() {}, beginPath() {}, arc() {}, fill() {}, clip() {},
    drawImage(image) {
      draws.push({image, opacity: this.globalAlpha, blend: this.globalCompositeOperation});
    },
    createLinearGradient() { return {addColorStop() {}}; }
  };
}

function setup() {
  const source = fs.readFileSync(path.join(__dirname, '../ragnarok-home-draft.js'), 'utf8');
  const registration = 'window.RagnarokHomeDraft=sc;';
  const exports = ['sc', 'M', 'clockHours', 'starPosition', 'celestialState', 'categoryShadowProjection',
    'drawRemnantShadows', 'previewOffscreenShadows', 'previewReturn'];
  const context = {
    Image: class {constructor() { this.naturalWidth = 256; this.naturalHeight = 256; }},
    URLSearchParams, Math, Map, Date, Promise, Uint8ClampedArray,
    performance: {now: () => 0}, fetch: async () => ({ok: false}),
    document: {createElement() {
      const graphics = canvasContext();
      return {width: 0, height: 0, getContext: () => graphics, style: {}, setAttribute() {}};
    }},
    window: {matchMedia: () => ({matches: false}), StudioKit: {
      clamp: (v, min, max) => Math.min(max, Math.max(min, v)),
      screen(def) {
        const P = {};
        def.spec((group, section, target, key, label, type, value) => { P[key] = value; });
        return {...def, P};
      }
    }}
  };
  vm.runInNewContext(source.replace(registration,
    registration + 'window.test = {' + exports.join(',') + '};'), context);
  const api = context.window.test;
  const settings = api.sc.P;
  Object.assign(settings, {
    'home.objectMaterial': 'originalTiles', 'light.x': .4944376174144558,
    'home.starY': .1445738030099039, 'home.starSize': .29,
    'object.grocery.x': .14497387111566276, 'object.grocery.y': .4313871528022917,
    'object.grocery.size': 80, 'clock.mode': 'fixed', 'clock.hour': 10,
  });
  return {api, settings};
}

function sourceAt(api, hour) {
  return api.celestialState(width, height, hour % 24, epoch + hour).shadowSun;
}

function projectionAt(api, source) {
  return api.categoryShadowProjection(grocery, source, width, height);
}

function assertDirection(projection, source) {
  const {P, angle} = projection;
  const dx = P.x - source.x, dy = P.y - source.y;
  const r = Math.hypot(dx, dy);
  assert.ok(Math.cos(angle) * dx / r + Math.sin(angle) * dy / r > .999999);
}

test('all overnight icon shadows follow the star through sunset, midnight and sunrise', () => {
  const {api} = setup();
  let previous;
  for (let minute = 18 * 60; minute <= 30 * 60; minute++) {
    const source = sourceAt(api, minute / 60);
    const p = projectionAt(api, source);
    assert.equal(source.id, 'sun');
    assert.ok(p.opacity > 0);
    assertDirection(p, source);
    // Comparing unit vectors also handles the positive-pi/negative-pi crossing.
    if (previous) assert.ok(Math.cos(p.angle - previous.angle) > .995);
    previous = p;
  }
  const sunset = projectionAt(api, sourceAt(api, 18));
  const midnight = projectionAt(api, sourceAt(api, 24));
  const sunrise = projectionAt(api, sourceAt(api, 30));
  assert.ok(Math.cos(sunset.angle) < 0, 'setting star at the right casts left');
  assert.ok(Math.sin(midnight.angle) < 0, 'star below the phone casts upward');
  assert.ok(Math.cos(sunrise.angle) > 0, 'rising star at the left casts right');
});

test('night floor controls the visible icon projection and respects light and individual off switches', () => {
  const {api, settings} = setup();
  assert.equal(settings['cycle.iconShadowFloor'], .57);
  const day = projectionAt(api, sourceAt(api, 12)).opacity;
  const defaultNight = projectionAt(api, sourceAt(api, 24)).opacity;
  assert.ok(defaultNight >= .57 * day - 1e-8 && defaultNight < day);
  settings['cycle.iconShadowFloor'] = 0;
  const lowNight = projectionAt(api, sourceAt(api, 24)).opacity;
  settings['cycle.iconShadowFloor'] = .82;
  const highNight = projectionAt(api, sourceAt(api, 24)).opacity;
  assert.ok(lowNight < defaultNight && defaultNight < highNight);
  assert.equal(projectionAt(api, sourceAt(api, 12)).opacity, day);
  settings['cycle.offscreenShadows'] = 0;
  const disabledSource = sourceAt(api, 24);
  assert.equal(disabledSource.iconStrength, 0);
  assert.equal(projectionAt(api, disabledSource)?.opacity || 0, 0);
  settings['object.grocery.castOn'] = false;
  assert.equal(projectionAt(api, sourceAt(api, 12)), null);
});

test('the category renderer paints a shadow outside the sky in current and legacy modes', () => {
  const {api, settings} = setup();
  for (const key of Object.keys(settings)) {
    if (/^object\.[^.]+\.on$/.test(key)) settings[key] = false;
  }
  settings['object.grocery.on'] = true;
  for (const cycleEnabled of [true, false]) {
    settings['cycle.on'] = cycleEnabled;
    for (const hour of [19, 0, 4]) {
      settings['clock.hour'] = hour;
      const source = cycleEnabled ? sourceAt(api, hour) : api.starPosition(width, height);
      assert.ok(source.x < 0 || source.x > width || source.y > height);
      const target = canvasContext();
      api.drawRemnantShadows(target, source, width, height);
      assert.ok(target.draws.some(draw => draw.opacity > 0),
        'projected icon must actually be painted at ' + hour + 'h with cycle=' + cycleEnabled);
    }
  }
  settings['clock.solarPath'] = false;
  settings['cycle.on'] = true;
  const staticSource = sourceAt(api, 12);
  assert.equal(staticSource.x, width * settings['light.x']);
  assert.equal(staticSource.y, height * settings['home.starY']);
  assertDirection(projectionAt(api, staticSource), staticSource);
});

test('offscreen inspection holds each chosen time and returns to exactly the saved design', () => {
  const {api, settings} = setup();
  const saved = JSON.stringify(settings);
  for (const hour of [19, 0, 4]) {
    api.previewOffscreenShadows(hour);
    assert.equal(api.clockHours(), hour);
    api.sc.update(.08, 1000);
    api.sc.update(.08, 4200);
    assert.equal(api.clockHours(), hour);
    assert.equal(JSON.stringify(settings), saved);
    const source = sourceAt(api, hour);
    assertDirection(projectionAt(api, source), source);
  }
  api.previewReturn();
  assert.equal(api.clockHours(), 10);
  assert.equal(JSON.stringify(settings), saved);
});

'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const S = require('../studio-symbols.js');

function context() {
  const calls = [], stack = [];
  const ctx = {
    calls, globalAlpha: .4, globalCompositeOperation: 'multiply', filter: 'contrast(1.2)',
    font: '12px sans-serif', fillStyle: '#123456', textAlign: 'left', textBaseline: 'top',
    save() { stack.push({ globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation, filter: this.filter, font: this.font, fillStyle: this.fillStyle, textAlign: this.textAlign, textBaseline: this.textBaseline }); calls.push(['save']); },
    restore() { Object.assign(this, stack.pop()); calls.push(['restore']); },
    translate(...values) { calls.push(['translate', ...values]); },
    rotate(...values) { calls.push(['rotate', ...values]); },
    scale(...values) { calls.push(['scale', ...values]); },
    drawImage(...values) { calls.push(['image', ...values, { alpha: this.globalAlpha, composite: this.globalCompositeOperation, filter: this.filter }]); },
    measureText(value) { return { width: Array.from(value).length * 50, actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 20 }; },
    fillText(...values) { calls.push(['text', ...values, { alpha: this.globalAlpha, composite: this.globalCompositeOperation, filter: this.filter, font: this.font, color: this.fillStyle }]); }
  };
  return ctx;
}

test('normalize rejects hostile source schemes and strips unknown fields without mutation', () => {
  const hostile = ['javascript:alert(1)', 'java\nscript:alert(1)', 'file:///tmp/secret', 'data:image/svg+xml,<svg/>', 'blob:https://example.test/id', '//example.test/a.png', '\\example.test\\a.png', 'https://user:password@example.test/a.png'];
  const raw = Object.freeze(hostile.map((src, index) => Object.freeze({ id: 's-' + index, src, onclick: 'evil()' })));
  const before = JSON.stringify(raw), normalized = S.normalize(raw);
  assert.ok(normalized.every(symbol => symbol.src === '' && !Object.hasOwn(symbol, 'onclick')));
  assert.equal(JSON.stringify(raw), before);
  for (const src of ['https://example.test/art.png', 'http://example.test/art.png', 'art/my rune.webp', '/assets/rune.png']) assert.equal(S.normalize([{ src }])[0].src, src);
  assert.ok(Object.isFrozen(S.defaults));
});

test('normalization bounds workload and fields, with stable distinct identifiers', () => {
  const raw = [{ id: 'same', x: -900, y: 900, width: 0, height: 900, rotation: 900, opacity: 9, relief: -1, color: 'red;url(evil)', blend: 'copy', look: 'evil' }, { id: 'same' }, {}];
  const n = S.normalize(raw);
  assert.deepEqual([n[0].x, n[0].y, n[0].width, n[0].height, n[0].rotation, n[0].opacity, n[0].relief], [-100, 200, 1, 200, 180, 1, 0]);
  assert.equal(n[0].color, '#ffffff'); assert.equal(n[0].blend, 'normal'); assert.equal(n[0].look, 'flat');
  assert.deepEqual(n, S.normalize(raw)); assert.equal(new Set(n.map(s => s.id)).size, 3);
  assert.equal(S.normalize(Array.from({ length: 100 }, () => ({}))).length, 32);
  assert.deepEqual(S.normalize(null), []);
  const created = S.create({ kind: 'text', text: 'ᚨ' });
  assert.equal(S.normalize([created])[0].id, created.id);
  assert.notEqual(S.create().id, S.create().id);
  assert.equal(S.create({ id: 'existing' }).id, 'existing');
});

test('image placement contains aspect ratio and composes with the parent transform and alpha', () => {
  const ctx = context(), image = { width: 400, height: 100 };
  let received;
  const painted = S.draw(ctx, [{ src: 'art/rune.png', x: 75, y: 25, width: 50, height: 50, rotation: 90, flipX: true, opacity: .5, blend: 'overlay' }], 200, 100, (src, descriptor) => { received = [src, descriptor]; return image; });
  assert.equal(painted, 1);
  assert.equal(received[0], 'art/rune.png'); assert.equal(received[1].url, received[0]);
  assert.ok(ctx.calls.some(call => call[0] === 'translate' && call[1] === 150 && call[2] === 25));
  assert.ok(ctx.calls.some(call => call[0] === 'rotate' && call[1] === Math.PI / 2));
  assert.ok(ctx.calls.some(call => call[0] === 'scale' && call[1] === -1 && call[2] === 1));
  const draw = ctx.calls.find(call => call[0] === 'image');
  assert.deepEqual(draw.slice(2, 6), [-50, -12.5, 100, 25]);
  assert.equal(draw[6].alpha, .2); assert.equal(draw[6].composite, 'overlay');
  assert.equal(ctx.globalAlpha, .4); assert.equal(ctx.globalCompositeOperation, 'multiply'); assert.equal(ctx.filter, 'contrast(1.2)');
});

test('normal blend preserves parent compositing and unresolved artwork never becomes a substitute', () => {
  const ctx = context(); let loads = 0;
  const image = { naturalWidth: 20, naturalHeight: 20, complete: true };
  assert.equal(S.draw(ctx, [{ src: 'rune.png' }, { src: 'rune.png' }, { src: 'waiting.png' }, { kind: 'text', text: '' }], 100, 100, src => { loads++; return src === 'rune.png' ? { image, ready: true } : { image, ready: false }; }), 2);
  assert.equal(loads, 2);
  assert.ok(ctx.calls.filter(call => call[0] === 'image').every(call => call[6].composite === 'multiply'));
  assert.equal(ctx.calls.some(call => call[0] === 'text'), false);
});

test('text fits inside both dimensions and keeps its explicit color', () => {
  const ctx = context();
  assert.equal(S.draw(ctx, [{ kind: 'text', text: 'AB\nCD', width: 50, height: 25, color: '#AABBCC' }], 100, 100), 1);
  const scales = ctx.calls.filter(call => call[0] === 'scale');
  assert.equal(scales[1][1], 25 / 210);
  const lines = ctx.calls.filter(call => call[0] === 'text');
  assert.equal(lines.length, 2); assert.deepEqual(lines.map(call => call[1]), ['AB', 'CD']);
  assert.ok(lines.every(call => call[4].color === '#aabbcc'));
  assert.equal(ctx.font, '12px sans-serif'); assert.equal(ctx.fillStyle, '#123456');
});

test('decorative relief preserves previous filters and restores context even if media drawing fails', () => {
  for (const look of ['carved', 'raised']) {
    const ctx = context();
    S.draw(ctx, [{ kind: 'text', text: 'ᚨ', look, relief: 1 }], 100, 100);
    const draw = ctx.calls.find(call => call[0] === 'text');
    assert.ok(draw[4].filter.startsWith('contrast(1.2) drop-shadow('));
    assert.equal((draw[4].filter.match(/drop-shadow/g) || []).length, 2);
    assert.equal(ctx.filter, 'contrast(1.2)'); assert.equal(ctx.globalAlpha, .4);
  }
  const ctx = context(); ctx.drawImage = () => { throw Error('Frame unavailable'); };
  assert.equal(S.draw(ctx, [{ src: 'rune.png', opacity: .5, blend: 'screen' }], 100, 100, () => ({ width: 10, height: 10 })), 0);
  assert.equal(ctx.globalAlpha, .4); assert.equal(ctx.globalCompositeOperation, 'multiply');
  assert.equal(ctx.calls.filter(call => call[0] === 'save').length, ctx.calls.filter(call => call[0] === 'restore').length);
});

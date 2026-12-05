/* Attached artwork and text. Carved/raised are decorative light-and-shadow looks. */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.StudioSymbols = api;
})(typeof window === 'undefined' ? globalThis : window, function (root) {
  'use strict';
  const MAX_SYMBOLS = 32, DEG = Math.PI / 180;
  const defaults = Object.freeze({
    id: '', name: 'Symbol', kind: 'image', src: '', text: '', show: true,
    x: 50, y: 50, width: 25, height: 25, rotation: 0, flipX: false, flipY: false,
    opacity: 1, color: '#ffffff', blend: 'normal', look: 'flat', relief: .5
  });
  let serial = 0;
  const number = (value, fallback, min, max) => {
    if (value === null || value === '' || typeof value === 'boolean') return fallback;
    const n = Number(value);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const bool = (value, fallback) => typeof value === 'boolean' ? value : fallback;
  const text = (value, fallback, max) => typeof value === 'string' ? Array.from(value).slice(0, max).join('') : fallback;
  const id = value => typeof value === 'string' && /^[a-z0-9._:-]{1,120}$/i.test(value) ? value : '';
  function safeSource(value) {
    if (typeof value !== 'string') return '';
    const source = value.trim();
    if (!source || source.length > 8192 || /[\x00-\x1f\x7f\\]/.test(source) || /^\/\//.test(source)) return '';
    try {
      const url = new URL(source, 'https://studio-symbols.invalid/');
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
      return source;
    } catch { return ''; }
  }
  function item(input, fallbackId) {
    const raw = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
    return {
      id: id(raw.id) || fallbackId,
      name: text(raw.name, defaults.name, 120),
      kind: raw.kind === 'text' ? 'text' : 'image',
      src: safeSource(raw.src),
      text: text(raw.text, defaults.text, 1024),
      show: bool(raw.show, defaults.show),
      x: number(raw.x, defaults.x, -100, 200), y: number(raw.y, defaults.y, -100, 200),
      width: number(raw.width, defaults.width, 1, 200), height: number(raw.height, defaults.height, 1, 200),
      rotation: number(raw.rotation, defaults.rotation, -180, 180),
      flipX: bool(raw.flipX, defaults.flipX), flipY: bool(raw.flipY, defaults.flipY),
      opacity: number(raw.opacity, defaults.opacity, 0, 1),
      color: typeof raw.color === 'string' && /^#(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})$/i.test(raw.color) ? raw.color.toLowerCase() : defaults.color,
      blend: ['normal', 'multiply', 'screen', 'overlay'].includes(raw.blend) ? raw.blend : defaults.blend,
      look: ['flat', 'carved', 'raised'].includes(raw.look) ? raw.look : defaults.look,
      relief: number(raw.relief, defaults.relief, 0, 1)
    };
  }
  function normalize(input) {
    if (!Array.isArray(input)) return [];
    const result = [], used = new Set();
    for (let i = 0; i < input.length && result.length < MAX_SYMBOLS; i++) {
      const raw = input[i];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const symbol = item(raw, 'symbol-' + (i + 1));
      const base = symbol.id;
      for (let suffix = 2; used.has(symbol.id); suffix++) symbol.id = base.slice(0, 110) + '-' + suffix;
      used.add(symbol.id); result.push(symbol);
    }
    return result;
  }
  function create(input = {}) {
    let fresh;
    try { fresh = root.crypto?.randomUUID?.(); } catch { /* A local counter remains available. */ }
    fresh ||= Date.now().toString(36) + '-' + (++serial).toString(36);
    return item(input, 'symbol-' + fresh);
  }
  function dimensions(value) {
    if (!value || value.ready === false || value.complete === false || (typeof value.readyState === 'number' && value.readyState < 2)) return null;
    const width = Number(value.videoWidth || value.naturalWidth || value.width);
    const height = Number(value.videoHeight || value.naturalHeight || value.height);
    return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0 ? { width, height } : null;
  }
  function decoration(ctx, symbol, width, height) {
    if (symbol.look === 'flat' || !symbol.relief) return;
    const distance = Math.max(.5, Math.min(width, height) * (.012 + symbol.relief * .024));
    const blur = distance * .55, light = .45 * symbol.relief, dark = .75 * symbol.relief;
    const direction = symbol.look === 'raised' ? 1 : -1;
    const previous = typeof ctx.filter === 'string' && ctx.filter !== 'none' ? ctx.filter + ' ' : '';
    ctx.filter = previous +
      `drop-shadow(${-direction * distance}px ${-direction * distance}px ${blur}px rgba(255,255,255,${light})) ` +
      `drop-shadow(${direction * distance}px ${direction * distance}px ${blur}px rgba(0,0,0,${dark}))`;
  }
  function drawText(ctx, symbol, width, height) {
    if (!symbol.text.trim() || typeof ctx.fillText !== 'function') return false;
    const lines = symbol.text.replace(/\r\n?/g, '\n').split('\n');
    ctx.font = '600 100px serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = symbol.color;
    const metrics = lines.map(line => ctx.measureText(line));
    const measuredWidth = Math.max(1, ...metrics.map(m => Number(m.width) || 0));
    const ascent = Math.max(1, ...metrics.map(m => Number.isFinite(m.actualBoundingBoxAscent) ? m.actualBoundingBoxAscent : 85));
    const descent = Math.max(0, ...metrics.map(m => Number.isFinite(m.actualBoundingBoxDescent) ? m.actualBoundingBoxDescent : 15));
    const lineHeight = Math.max(120, ascent + descent), measuredHeight = (lines.length - 1) * lineHeight + ascent + descent;
    const scale = Math.min(width / measuredWidth, height / Math.max(1, measuredHeight));
    ctx.scale(scale, scale);
    const baseline = -measuredHeight / 2 + ascent;
    lines.forEach((line, index) => ctx.fillText(line, 0, baseline + index * lineHeight));
    return true;
  }
  /* Coordinates are percentages of a parent's top-left coordinate system. The
     host owns loading; resolver(src, descriptor) returns an image/video/canvas,
     or {image|element|source, ready}. No URLs are fetched by this module. */
  function draw(ctx, input, width, height, resolveAsset) {
    width = Number(width); height = Number(height);
    if (!ctx || typeof ctx.save !== 'function' || typeof ctx.restore !== 'function' || !(width > 0) || !(height > 0) || !Number.isFinite(width) || !Number.isFinite(height)) return 0;
    const sources = new Map(); let painted = 0;
    for (const symbol of normalize(input)) {
      if (!symbol.show || !symbol.opacity) continue;
      let source, size;
      if (symbol.kind === 'image') {
        if (!symbol.src || typeof resolveAsset !== 'function') continue;
        if (!sources.has(symbol.src)) {
          let resolved = null;
          try { resolved = resolveAsset(symbol.src, { url: symbol.src, kind: 'image', name: symbol.name }); } catch { /* Host can report loading failures. */ }
          const candidate = resolved?.ready === false ? null : resolved?.image || resolved?.element || resolved?.source || resolved;
          sources.set(symbol.src, dimensions(candidate) ? candidate : null);
        }
        source = sources.get(symbol.src); if (!source) continue;
        size = dimensions(source);
      } else if (!symbol.text.trim()) continue;
      const boxWidth = width * symbol.width / 100, boxHeight = height * symbol.height / 100;
      ctx.save();
      try {
        ctx.translate(width * symbol.x / 100, height * symbol.y / 100);
        ctx.rotate(symbol.rotation * DEG); ctx.scale(symbol.flipX ? -1 : 1, symbol.flipY ? -1 : 1);
        ctx.globalAlpha *= symbol.opacity;
        if (symbol.blend !== 'normal') ctx.globalCompositeOperation = symbol.blend;
        decoration(ctx, symbol, boxWidth, boxHeight);
        if (source) {
          const scale = Math.min(boxWidth / size.width, boxHeight / size.height), w = size.width * scale, h = size.height * scale;
          ctx.drawImage(source, -w / 2, -h / 2, w, h); painted++;
        } else if (drawText(ctx, symbol, boxWidth, boxHeight)) painted++;
      } catch { /* A media frame may become unavailable between sizing and drawing. */ }
      finally { ctx.restore(); }
    }
    return painted;
  }
  return Object.freeze({ MAX_SYMBOLS, defaults, normalize, create, draw });
});


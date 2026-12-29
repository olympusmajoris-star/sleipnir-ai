/* =====================================================================
   REALMS — Asgard realm picker. Screen module for studio-kit-1119.
   Basic controls only (layout, colors, sizes, empty icon/banner slots,
   transition). Realm names/subs are read live from public.social_realms.
   Icon and banner slots stay empty until an image is set in the table
   (icon_url / banner_url). Look and transitions are for chat to design.
   ===================================================================== */
(() => {
'use strict';
const K = window.StudioKit;
const { clamp, rgba } = K;
let P = {};
const ST = { t: 0, sel: 0, from: 0, switchAt: -10, realms: [], loaded: false, err: '' };
let G = { cards: [], subs: [] };

async function load() {
  const C = window.StudioTransferConfig || {};
  try {
    const r = await fetch(C.url + '/rest/v1/social_realms?select=slug,name,sort,parent_slug,icon_url,banner_url,is_active&order=sort.asc', { headers: { apikey: C.key, Authorization: 'Bearer ' + C.key } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    ST.realms = (await r.json()).filter(x => x.is_active !== false); ST.loaded = true; ST.err = '';
  } catch (e) { ST.err = String(e.message || e); }
}
const tops = () => ST.realms.filter(r => !r.parent_slug);
const subsOf = slug => ST.realms.filter(r => r.parent_slug === slug);

const imgs = {};
function img(url) {
  if (!url) return null; let i = imgs[url];
  if (!i) { i = imgs[url] = new Image(); i.crossOrigin = 'anonymous'; i.src = url; }
  return i.complete && i.naturalWidth ? i : null;
}
function slot(ctx, x, y, w, h, url, rad, col) {
  const im = img(url);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, rad); ctx.clip();
  if (im) { const s = Math.max(w / im.naturalWidth, h / im.naturalHeight); ctx.drawImage(im, x + (w - im.naturalWidth * s) / 2, y + (h - im.naturalHeight * s) / 2, im.naturalWidth * s, im.naturalHeight * s); ctx.restore(); return; }
  ctx.restore();
  ctx.save(); ctx.strokeStyle = rgba(col, .45); ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x + .5, y + .5, w - 1, h - 1, rad); ctx.stroke(); ctx.restore();
}
function text(ctx, s, x, y, size, weight, color, align, maxW) {
  ctx.font = `${weight} ${size}px Roboto`; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  let t = s; if (maxW) while (t.length > 1 && ctx.measureText(t).width > maxW) t = t.slice(0, -1);
  ctx.fillText(t === s ? t : t.slice(0, -1) + '…', x, y);
}

const sc = K.screen({
  id: 'realms', title: 'Realms', docId: 'asgard_realms',
  crumb: 'Asgard › Realms <small>· picker, sub-realms</small>',
  docMeta: { widget: 'Asgard', part: 'Realms', source: 'public.social_realms' },
  startGroup: 'Layout', startSection: 'Cards',
  spec(def) {
    def('Layout', 'Cards', 'cards', 'cd.cols', 'Columns', 'int', 2, { min: 1, max: 4, step: 1 });
    def('Layout', 'Cards', 'cards', 'cd.h', 'Card height', 'num', 86, { min: 40, max: 220, step: 1, unit: 'px' });
    def('Layout', 'Cards', 'cards', 'cd.gap', 'Gap', 'num', 10, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Layout', 'Cards', 'cards', 'cd.radius', 'Corner radius', 'num', 14, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Layout', 'Cards', 'cards', 'cd.top', 'Top of grid', 'num', .16, { min: .05, max: .5, step: .005 });
    def('Layout', 'Cards', 'cards', 'cd.side', 'Side margin', 'num', 16, { min: 0, max: 60, step: 1, unit: 'px' });
    def('Layout', 'Slots', 'slots', 'sl.icon', 'Icon slot size', 'num', 44, { min: 0, max: 120, step: 1, unit: 'px' });
    def('Layout', 'Slots', 'slots', 'sl.banner', 'Banner slot on chosen realm', 'num', 70, { min: 0, max: 200, step: 1, unit: 'px' });
    def('Layout', 'Slots', 'slots', 'sl.showSlots', 'Show empty slot outlines', 'bool', true);
    def('Layout', 'Sub-realms', 'subs', 'sb.on', 'Show sub-realms of chosen realm', 'bool', true);
    def('Layout', 'Sub-realms', 'subs', 'sb.h', 'Chip height', 'num', 28, { min: 16, max: 60, step: 1, unit: 'px' });
    def('Layout', 'Sub-realms', 'subs', 'sb.gap', 'Chip gap', 'num', 8, { min: 0, max: 24, step: 1, unit: 'px' });
    def('Layout', 'Sub-realms', 'subs', 'sb.size', 'Chip text size', 'num', 12, { min: 8, max: 22, step: .5, unit: 'px' });
    def('Layout', 'Sub-realms', 'subs', 'sb.gapTop', 'Space above chips', 'num', 14, { min: 0, max: 60, step: 1, unit: 'px' });
    def('Color', 'Cards', 'cards', 'co.card', 'Card color', 'color', '#10151F');
    def('Color', 'Cards', 'cards', 'co.cardSel', 'Chosen card color', 'color', '#1A2230');
    def('Color', 'Cards', 'cards', 'co.border', 'Card border', 'color', '#F2CF86');
    def('Color', 'Cards', 'cards', 'co.borderA', 'Border strength', 'num', .35, { min: 0, max: 1, step: .01 });
    def('Color', 'Cards', 'cards', 'co.borderSelA', 'Chosen border strength', 'num', 1, { min: 0, max: 1, step: .01 });
    def('Color', 'Text', 'text', 'co.text', 'Text color', 'color', '#FFE6AA');
    def('Color', 'Text', 'text', 'co.chip', 'Chip color', 'color', '#0B0F17');
    def('Color', 'Text', 'text', 'co.chipText', 'Chip text color', 'color', '#F2CF86');
    def('Color', 'Sky', 'sky', 'sk.inner', 'Centre color', 'color', '#1A2230');
    def('Color', 'Sky', 'sky', 'sk.outer', 'Edge color', 'color', '#000000');
    def('Text', 'Words', 'text', 'tx.title', 'Page title', 'text', 'REALMS');
    def('Text', 'Words', 'text', 'tx.sub', 'Line under title', 'text', 'Pick what you follow');
    def('Text', 'Words', 'text', 'tx.titleSize', 'Title size', 'num', 22, { min: 10, max: 50, step: .5, unit: 'px' });
    def('Text', 'Words', 'text', 'tx.nameSize', 'Realm name size', 'num', 14, { min: 8, max: 28, step: .5, unit: 'px' });
    def('Text', 'Words', 'text', 'tx.subSize', 'Line under title size', 'num', 12, { min: 8, max: 24, step: .5, unit: 'px' });
    def('Feel', 'Switch', 'cards', 'fl.kind', 'Switch realm effect', 'select', 'fade', { opts: [['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide']] });
    def('Feel', 'Switch', 'cards', 'fl.time', 'Switch time', 'num', .35, { min: .05, max: 2, step: .05, unit: 's' });
  },
  toolbar: [
    { label: 'Reload realms', title: 'Read realms from the database again', onclick: () => load() },
    { label: 'Next realm', title: 'Choose the next realm', onclick: () => choose((ST.sel + 1) % Math.max(1, tops().length)) },
  ],
  onShow() { P = sc.P; ST.t = 0; if (!ST.loaded) load(); },
  update(dt) { P = sc.P; ST.t += dt; },
  draw(ctx, now, studio) {
    P = sc.P; const W = K.W, H = K.H, T = tops();
    const g = ctx.createRadialGradient(W / 2, H * .35, 0, W / 2, H * .35, 1.1 * Math.min(W, H)); g.addColorStop(0, P['sk.inner']); g.addColorStop(1, P['sk.outer']); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    G = { cards: [], subs: [], title: { x: W * .1, y: H * .06, w: W * .8, h: 50 } };
    text(ctx, P['tx.title'], W / 2, H * .075, P['tx.titleSize'], 900, P['co.text'], 'center');
    text(ctx, P['tx.sub'], W / 2, H * .075 + P['tx.titleSize'] + 6, P['tx.subSize'], 500, rgba(P['co.text'], .6), 'center');
    if (!T.length) { text(ctx, ST.err ? 'Could not load realms: ' + ST.err : 'Loading realms…', W / 2, H / 2, 13, 500, rgba(P['co.text'], .6), 'center', W * .9); if (studio) K.hl(ctx, now); return; }
    const cols = Math.round(P['cd.cols']), gap = P['cd.gap'], side = P['cd.side'], cw = (W - side * 2 - gap * (cols - 1)) / cols, ch = P['cd.h'], top = H * P['cd.top'];
    const k = clamp((ST.t - ST.switchAt) / Math.max(.01, P['fl.time']), 0, 1), kind = P['fl.kind'];
    T.forEach((r, i) => {
      const x = side + (i % cols) * (cw + gap), y = top + Math.floor(i / cols) * (ch + gap), isSel = i === ST.sel;
      G.cards.push({ x, y, w: cw, h: ch, i });
      let a = 1; if (kind === 'fade') a = isSel ? .55 + .45 * k : (i === ST.from ? 1 - .45 * k : 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.beginPath(); ctx.roundRect(x, y, cw, ch, P['cd.radius']); ctx.fillStyle = isSel ? P['co.cardSel'] : P['co.card']; ctx.fill();
      ctx.strokeStyle = rgba(P['co.border'], isSel ? P['co.borderSelA'] : P['co.borderA']); ctx.lineWidth = isSel ? 2 : 1; ctx.stroke();
      const is = Math.min(P['sl.icon'], ch - 16);
      if (is > 0 && (P['sl.showSlots'] || r.icon_url)) slot(ctx, x + 10, y + (ch - is) / 2, is, is, r.icon_url, Math.min(10, is / 4), P['co.border']);
      text(ctx, r.name, x + 10 + (is > 0 ? is + 10 : 0), y + ch / 2, P['tx.nameSize'], isSel ? 800 : 600, P['co.text'], 'left', cw - 20 - (is > 0 ? is + 10 : 0));
      ctx.restore();
    });
    const last = G.cards[G.cards.length - 1], below = last.y + ch + gap;
    const cur = T[ST.sel];
    if (cur) {
      let y = below + P['sb.gapTop'];
      if (P['sl.banner'] > 0 && (P['sl.showSlots'] || cur.banner_url)) { slot(ctx, side, y, W - side * 2, P['sl.banner'], cur.banner_url, P['cd.radius'], P['co.border']); G.banner = { x: side, y, w: W - side * 2, h: P['sl.banner'] }; y += P['sl.banner'] + P['sb.gapTop']; } else G.banner = null;
      if (P['sb.on']) {
        const subs = subsOf(cur.slug); let x = side; const h = P['sb.h'];
        const off = kind === 'slide' ? (1 - k) * 40 : 0, al = kind === 'fade' ? .4 + .6 * k : 1;
        ctx.save(); ctx.globalAlpha = al;
        for (const s of subs) {
          ctx.font = `600 ${P['sb.size']}px Roboto`; const w = ctx.measureText(s.name).width + 22;
          if (x + w > W - side) { x = side; y += h + P['sb.gap']; }
          ctx.beginPath(); ctx.roundRect(x + off, y, w, h, h / 2); ctx.fillStyle = P['co.chip']; ctx.fill(); ctx.strokeStyle = rgba(P['co.border'], .4); ctx.lineWidth = 1; ctx.stroke();
          text(ctx, s.name, x + off + 11, y + h / 2, P['sb.size'], 600, P['co.chipText'], 'left');
          G.subs.push({ x: x + off, y, w, h }); x += w + P['sb.gap'];
        }
        ctx.restore();
      }
    }
    if (studio) K.hl(ctx, now);
  },
  highlight(ctx, base, sub, H1) {
    const box = (b, pad = 3, r = 8) => () => { ctx.beginPath(); ctx.roundRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, r); };
    if (base === 'cards') G.cards.forEach(b => H1(box(b)));
    else if (base === 'subs') G.subs.forEach(b => H1(box(b, 2, b.h / 2)));
    else if (base === 'slots' && G.banner) H1(box(G.banner));
    else if (base === 'text' && G.title) H1(box(G.title, 4, 6));
    else H1(() => { ctx.beginPath(); ctx.rect(4, 4, K.W - 8, K.H - 8); });
  },
  bounds(base) {
    const W = K.W, H = K.H, sq = (x, y, s) => ({ x: x - s / 2, y: y - s / 2, s });
    if (base === 'text' && G.title) return sq(W / 2, G.title.y + G.title.h / 2, W * .9);
    return sq(W / 2, H / 2, W);
  },
  pick(p) {
    const hit = b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
    if (G.title && hit(G.title)) return ['Text', 'Words'];
    if (G.banner && hit(G.banner)) return ['Layout', 'Slots'];
    if (G.subs.some(hit)) return ['Layout', 'Sub-realms'];
    if (G.cards.some(hit)) return ['Layout', 'Cards'];
    return ['Color', 'Sky'];
  },
  pointer: {
    down(p) { ST.down = { x: p.x, y: p.y }; },
    move() {},
    up(p) {
      if (!ST.down || Math.hypot(p.x - ST.down.x, p.y - ST.down.y) > 8) return;
      const c = G.cards.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
      if (c) choose(c.i);
    },
    cancel() {},
  },
});
function choose(i) { if (i === ST.sel) return; ST.from = ST.sel; ST.sel = i; ST.switchAt = ST.t; }
sc.ST = ST;
})();

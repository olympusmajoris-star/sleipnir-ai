/* =====================================================================
   CART & CHECKOUT (fast food) — studio-kit-1119 screen, 2026-11-29.
   Every default is the live app as synced from FlutterFlow on 2026-11-29:
   - StoreDetail2 page (black scaffold, no SafeArea): IconButton cart 40px,
     PRIMARY #4B39EF, radius 8, shopping_cart 28 white, align -0.85 / 0.8;
     CartMiniBar 'strip' 150x60 at 0.75 / 0.86; CartMiniBar 'total' 90x28
     at -0.85 / 0.93.
   - McDonaldsComboPanel drive-thru board: top bar Back/Home/Stores/Cart/Menu
     (#11151A), board render + live menu text, bottom bar
     "Board n / N · Pinch to zoom" (#101820, 48px).
   - Cart page: AppBar "My Cart" + SleipnirCart.  Checkout: SleipnirCheckout.
   One design for every fast-food store. Saves to studio_designs id
   'cart_fast_food' (values that differ from the live app).
   ===================================================================== */
(() => {
'use strict';
const K = window.StudioKit; if (!K) return;
const SB = window.StudioTransferConfig;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TACO = '5ed16fbc-7c88-434b-82e2-aa2ab0513ac9';
const STYLES = {"5ed16fbc-7c88-434b-82e2-aa2ab0513ac9":["Taco Bell","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/taco-bell-board-bcbbf2c74c612fbe.png",[0.153,0.179,0.841,0.814],"#FDF7F0","#231330","#642489","#FFFFFF","#A77BCB",false],"2b145836-6d20-43dc-b01e-373c88c5aead":["McDonald's","",[0.0,0.1,1.0,1.0],"#111B27","#FFFFFF","#FFC72C","#191919","#DA291C",true],"69a53984-05ee-47a8-ae1d-282c65033dec":["Chick-fil-A","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261120/chick-fil-a-board-v6-876ad3a9ffab1d5c.png",[0.101,0.14,0.892,0.755],"#FFFDFC","#4A1B22","#C41230","#FFFFFF","#E8D3AF",false],"ba38967a-45b0-49b4-9830-5e5bdc2ba04b":["Wendy's","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261120/wendys-board-v6-8b8a75ccd374ef73.png",[0.106,0.155,0.894,0.782],"#FFF9EF","#30211B","#C8172B","#FFFFFF","#3E8FA7",false],"e878a96d-a744-4d2a-a16f-67b97fb5183d":["Popeyes","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261120/popeyes-board-v6-def4c2cb38005342.png",[0.11,0.168,0.89,0.778],"#FFF3E3","#3B2414","#A83C00","#FFFFFF","#EF7C00",false],"b1da9e55-f933-470a-a863-21ad27492166":["Zaxby's","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/zaxbys-board-0b2489dcdc02405e.png",[0.1,0.19,0.889,0.819],"#FFF6E8","#13243D","#AD001F","#FFFFFF","#13243D",false],"f8f2c007-4e73-4f82-ab36-72c1026de112":["Culver's","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/culvers-board-54c361ea21c3b58a.png",[0.09,0.195,0.899,0.876],"#F9FCFF","#152842","#004A98","#FFFFFF","#6CC4E8",false],"c7c44238-b870-4bad-a293-d399eb334672":["Burger King","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/burger-king-board-91647c5c4c713064.png",[0.084,0.218,0.914,0.932],"#F5EBDC","#502314","#D62300","#FFFFFF","#FFAA00",false],"6097455d-e5f2-4758-aeff-5575c34c44c4":["Dunkin'","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/dunkin-board-2647b76ce9e25d77.png",[0.084,0.217,0.905,0.917],"#FFF8F0","#542C1D","#B81968","#FFFFFF","#FF671F",false],"1b11c0ec-87a2-4ec7-8a9d-e8f1a83f0057":["Starbucks","https://afnihsdxtisneuyehatw.supabase.co/storage/v1/object/public/menu-images/drive-through/20261119/starbucks-board-0bd29a328683c02e.png",[0.1,0.182,0.9,0.947],"#F5F1E8","#183D30","#006241","#FFFFFF","#CBA258",false]};
const STORE_OPTS = Object.keys(STYLES).map(id => [id, STYLES[id][0]]).sort((a, b) => a[0] === TACO ? -1 : b[0] === TACO ? 1 : a[1].localeCompare(b[1]));
const SAFE_TOP = 59, SAFE_BOTTOM = 34;
const ICON_OK = {};
const FONT = 'Roboto, "Segoe UI", system-ui, sans-serif';
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600;700;800;900&display=swap'; document.head.appendChild(l);
  const m = document.createElement('link'); m.rel = 'stylesheet'; m.href = 'https://fonts.googleapis.com/icon?family=Material+Icons|Material+Icons+Outlined|Material+Icons+Round'; document.head.appendChild(m);
  const ready = () => { if (document.fonts) ['Material Icons', 'Material Icons Outlined', 'Material Icons Round'].forEach(f => document.fonts.load(`24px "${f}"`, 'home').then(fs => { if (fs && fs.length) ICON_OK[f] = true; }).catch(() => {})); };
  m.onload = ready; setTimeout(ready, 1500); setTimeout(ready, 5000); }

let P = {};
const ST = { view: 'board', lastNode: '', scroll: { bag: 0, checkout: 0, sheet: 0 }, drag: null, down: null, history: [] };
let G = { hits: [], rects: {} };

/* ---------- data ---------- */
const imgs = {};
function img(url) { if (!url) return null; let i = imgs[url]; if (!i) { i = new Image(); i.crossOrigin = 'anonymous'; i.src = url; imgs[url] = i; } return i; }
const data = {};
async function rest(path) { const r = await fetch(SB.url + '/rest/v1/' + path, { headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key } }); if (!r.ok) throw Error('HTTP ' + r.status); return r.json(); }
const clock = v => { if (v == null) return null; const p = String(v).split(':'); if (p.length < 2) return null; const h = +p[0], m = +p[1]; return isFinite(h) && isFinite(m) ? h * 60 + m : null; };
function servingNow(f, u, uw) { if (f == null && u == null) return true; const d = new Date(), mins = d.getHours() * 60 + d.getMinutes(), wk = d.getDay() === 0 || d.getDay() === 6, end = wk ? (uw ?? u) : u; if (f != null && mins < f) return false; if (end != null && mins >= end) return false; return true; }
const num = v => { if (v == null || v === '') return null; const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[$,]/g, '')); return isFinite(n) ? n : null; };
function styleOf(id) {
  const s = STYLES[id] || ['Menu', '', [0, .1, 1, 1], '#171717', '#FFFFFF', '#FFC72C', '#000000', '#333333', false];
  return { name: s[0], image: s[1], content: s[2], paper: s[3], ink: s[4], accent: s[5], onAccent: s[6], secondary: s[7], preserve: s[8] };
}
function loadStore(id) {
  if (data[id]) return data[id];
  const d = data[id] = { loading: true, style: styleOf(id), spreads: [], items: [], fams: [], sample: [] };
  (async () => {
    try {
      const [cats, dps, prods, sizes] = await Promise.all([
        rest(`store_categories?store_id=eq.${id}&select=category,sort_order,show_on_menu,panel&order=sort_order`),
        rest(`dayparts?store_id=eq.${id}&select=name,starts,ends,ends_weekend,sort_order&order=sort_order`),
        rest(`products?store_id=eq.${id}&select=id,name,full_name,category,price,sort_order,image_url,available_from,available_until,available_until_weekend&limit=3000`),
        rest(`product_size_prices?store_id=eq.${id}&select=product_id,small_price,medium_price,large_price,size_count&size_count=gt.0`)]);
      let fallback = 'allday', found = null;
      for (const r of dps) { const n = (r.name || '').trim(); if (!n) continue; const f = clock(r.starts), u = clock(r.ends), uw = clock(r.ends_weekend); if (f == null && u == null) { fallback = n; continue; } if (servingNow(f, u, uw)) { found = n; break; } }
      const daypart = found || fallback; d.daypart = daypart;
      const [board, meta] = await Promise.all([
        rest(`store_drive_thru_board?store_id=eq.${id}&daypart=eq.${encodeURIComponent(daypart)}&select=item_number,variant_letter,family_name,variant_name,image_url,sandwich_price,small_price,medium_price,large_price,sandwich_product_id,small_product_id,medium_product_id,large_product_id,display_name`).catch(() => []),
        rest(`combo_meta?store_id=eq.${id}&daypart=eq.${encodeURIComponent(daypart)}&select=item_number,alacarte_label`).catch(() => [])]);
      if (d.style.preserve) { const pan = await rest(`store_board_panels?store_id=eq.${id}&daypart=eq.${encodeURIComponent(daypart)}&select=image_url,panel_no&order=panel_no`).catch(() => []); d.panelImages = [...new Set(pan.map(p => p.image_url).filter(Boolean))]; }
      const hidden = new Set(cats.filter(c => c.show_on_menu === false).map(c => (c.category || '').trim()));
      const conf = cats.filter(c => c.show_on_menu !== false && (c.category || '').trim()).sort((a, b) => ((a.panel ?? 9999) - (b.panel ?? 9999)) || ((a.sort_order ?? 9999) - (b.sort_order ?? 9999)));
      const order = [...new Set(conf.map(c => c.category.trim()))];
      const sz = {}; for (const s of sizes) sz[s.product_id] = { s: num(s.small_price), m: num(s.medium_price), l: num(s.large_price) };
      const items = [];
      for (const p of prods) {
        const name = (p.name || '').trim(), cat = (p.category || '').trim(); if (!p.id || !name || !cat || hidden.has(cat)) continue;
        if (!servingNow(clock(p.available_from), clock(p.available_until), clock(p.available_until_weekend))) continue;
        const s = sz[p.id]; const hasSizes = !!s && [s.s, s.m, s.l].some(v => v != null);
        items.push({ id: p.id, name, full: (p.full_name || '').trim(), cat, price: num(p.price), sort: p.sort_order ?? 9999, img: (p.image_url || '').trim(), sizes: hasSizes ? s : null });
      }
      items.sort((a, b) => { const ai = order.indexOf(a.cat), bi = order.indexOf(b.cat), ca = ai < 0 ? 9999 : ai, cb = bi < 0 ? 9999 : bi; if (ca === 9999 && cb === 9999 && a.cat !== b.cat) return a.cat < b.cat ? -1 : 1; return (ca - cb) || (a.sort - b.sort) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0); });
      const rows = board.filter(r => r.item_number != null).map(r => ({ n: +r.item_number, v: (r.variant_letter || '').trim().toLowerCase(), fam: (r.family_name || '').trim(), vname: (r.variant_name || '').trim(), disp: (r.display_name || '').trim(), img: (r.image_url || '').trim(), sp: num(r.sandwich_price), smp: num(r.small_price), mp: num(r.medium_price), lp: num(r.large_price), sid: (r.sandwich_product_id || '').trim(), smid: (r.small_product_id || '').trim(), mid: (r.medium_product_id || '').trim(), lid: (r.large_product_id || '').trim() }))
        .sort((a, b) => (a.n - b.n) || (a.v < b.v ? -1 : a.v > b.v ? 1 : 0));
      const fams = [];
      for (const r of rows) { const last = fams[fams.length - 1]; if (last && last.n === r.n) { last.rows.push(r); if (!last.img && r.img) last.img = r.img; continue; } fams.push({ n: r.n, name: r.fam, img: r.img, rows: [r] }); }
      const label = {}; for (const m of meta) label[m.item_number] = m.alacarte_label;
      d.items = items; d.fams = fams; d.label = label;
      d.comboTitle = daypart === 'allday' ? 'Combo Meals' : daypart[0].toUpperCase() + daypart.slice(1) + ' Meals';
      d.spreads = buildSpreads(d, fams, items);
      // Sample bag: the store's own items, photos first, as a customer would add them.
      const pool = [];
      fams.forEach(f => { const r = f.rows[0]; const price = r.mp ?? r.smp ?? r.sp; if (price != null) pool.push({ name: r.disp || f.name, detail: r.mp != null ? 'Medium' : '', img: f.img || r.img, unit: price }); });
      items.forEach(i => { const price = i.sizes ? (i.sizes.m ?? i.sizes.s ?? i.sizes.l) : i.price; if (price != null && price > 0) pool.push({ name: i.name, detail: i.sizes ? 'Medium' : '', img: i.img, unit: price }); });
      pool.sort((a, b) => (b.img ? 1 : 0) - (a.img ? 1 : 0));
      const pick = []; for (let i = 0; i < pool.length && pick.length < 12; i += Math.max(1, Math.floor(pool.length / 12))) pick.push(pool[i]);
      d.sample = pick.map((p, i) => Object.assign({}, p, { qty: i === 1 ? 2 : 1 }));
    } catch (e) { d.error = e.message; }
    d.loading = false;
  })();
  return d;
}
function buildSpreads(d, fams, items) {
  const represented = new Set(); fams.forEach(f => f.rows.forEach(r => [r.sid, r.smid, r.mid, r.lid].forEach(id => id && represented.add(id))));
  const grouped = new Map();
  for (const it of items) { if (represented.has(it.id)) continue; if (!grouped.has(it.cat)) grouped.set(it.cat, []); grouped.get(it.cat).push(it); }
  const primary = []; let batch = [], cost = 0;
  for (const f of fams) { const next = 2 + f.rows.length; if (batch.length && cost + next > 22) { primary.push({ title: d.comboTitle, fams: batch, items: [] }); batch = []; cost = 0; } batch.push(f); cost += next; }
  if (batch.length) primary.push({ title: d.comboTitle, fams: batch, items: [] });
  if (!primary.length && grouped.size) { const cat = grouped.keys().next().value, its = grouped.get(cat); grouped.delete(cat); for (let i = 0; i < its.length; i += 6) primary.push({ title: cat, fams: [], items: its.slice(i, i + 6) }); }
  const extras = [];
  if (!fams.length && primary.length === 1) { let n = primary[0].items.length; while (n < 6 && grouped.size) { const cat = grouped.keys().next().value, its = grouped.get(cat); if (n + its.length > 7) break; grouped.delete(cat); extras.push({ title: cat, fams: [], items: its }); n += its.length; } }
  const prio = c => { c = c.toLowerCase(); if (c.includes('side') || c.includes('fries')) return 0; if (c.includes('drink') || c === 'beverages') return 1; if (c.includes('dessert') || c.includes('sweet') || c.includes('custard')) return 2; if (c.includes('kids') || c.includes('happy meal')) return 3; if (c.includes('salad')) return 4; return 5; };
  const cats = [...grouped.keys()], orig = cats.slice(); cats.sort((a, b) => (prio(a) - prio(b)) || (orig.indexOf(a) - orig.indexOf(b)));
  const sections = [];
  for (let off = 0; ; off += 6) { let found = false; for (const c of cats) { const its = grouped.get(c); if (off >= its.length) continue; found = true; sections.push({ title: c, fams: [], items: its.slice(off, off + 6) }); } if (!found) break; }
  let cursor = 0; const take = () => { const col = []; let w = 0; while (cursor < sections.length && col.length < 4) { const s = sections[cursor], next = s.items.length + 3; if (col.length && w + next > 29) break; col.push(s); cursor++; w += next; } return col; };
  const spreads = []; for (const p of primary) spreads.push({ left: [p, ...extras], right: take(), primary: true });
  while (cursor < sections.length) spreads.push({ left: take(), right: take(), primary: false });
  return spreads;
}

/* ---------- spec: every default is the live app ---------- */
const ICONS = [['shopping_cart', 'Cart'], ['shopping_bag', 'Bag'], ['local_mall', 'Shopping bag'], ['shopping_basket', 'Basket'], ['takeout_dining', 'Takeout box'], ['receipt_long', 'Receipt']];
const TAPS = [['page', 'Opens the bag page'], ['sheet', 'Slides the bag up over the board'], ['checkout', 'Goes straight to checkout'], ['none', 'Does nothing']];
// "Use each store's colors" swaps these colors for the store's own board colors.
const ROLE = { 'cb.fill': 'accent', 'cb.iconColor': 'onAccent', 'cb.badgeFill': 'secondary', 'tt.border': 'accent', 'tt.color': 'accent', 'th.border': 'accent', 'bx.fill': 'accent', 'bx.text': 'onAccent', 'bf.btn': 'accent', 'bf.btnText': 'onAccent', 'br.price': 'accent', 'bq.edit': 'accent', 'cc.accent': 'accent', 'po.fill': 'accent', 'po.text': 'onAccent', 'bs.btn': 'accent', 'bs.btnText': 'onAccent' };
const sc = K.screen({
  id: 'cart', title: 'Cart & checkout', docId: 'cart_fast_food', area: 'Shopping',
  crumb: 'Sleipnir › Shopping › Cart & checkout <small>· fast food · StoreDetail2 + CartMiniBar + SleipnirCart + SleipnirCheckout</small>',
  docMeta: { widget: 'StoreDetail2 cart pieces, McDonaldsComboPanel bars, SleipnirCart, SleipnirCheckout', part: 'Fast food cart & checkout', scope: 'fast_food', source: 'FlutterFlow sync 2026-11-29' },
  startGroup: 'Board cart', startSection: 'Cart button',
  spec(def) {
    const at = { min: -1, max: 1, step: .01, info: 'Same as FlutterFlow alignment: -1 = left/top edge, 0 = center, 1 = right/bottom edge. You can also drag it on the phone.' };
    def('Board cart', 'Layout', 'layout', 'ly.mode', 'How the cart pieces sit', 'select', 'separate', { opts: [['separate', 'Separate pieces (live app)'], ['bar', 'Joined in one bar']], info: 'Separate = each piece where you put it. One bar = button, thumbnails, total (and checkout button) together in one strip.' });
    def('Board cart', 'Layout', 'layout', 'bar.place', 'Bar position', 'select', 'bottom', { opts: [['bottom', 'Above the board bar'], ['over', 'Covering the board bar'], ['top', 'Under the top bar']], hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.order', 'Order left → right', 'select', 'cart-thumbs-total', { opts: [['cart-thumbs-total', 'Cart · thumbnails · total'], ['thumbs-total-cart', 'Thumbnails · total · cart'], ['total-thumbs-cart', 'Total · thumbnails · cart'], ['cart-total-thumbs', 'Cart · total · thumbnails']], hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.h', 'Bar height', 'num', 64, { min: 36, max: 120, step: 1, unit: 'px', hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.color', 'Bar color', 'color', '#101820', { hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.alpha', 'Bar opacity', 'num', 1, { min: 0, max: 1, step: .01, hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.radius', 'Bar corner roundness', 'num', 0, { min: 0, max: 40, step: 1, unit: 'px', hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.margin', 'Bar side gap', 'num', 0, { min: 0, max: 40, step: 1, unit: 'px', hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.line', 'Bar edge line', 'color', '#2A3440', { hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.lineW', 'Bar edge line width', 'num', 0, { min: 0, max: 4, step: .5, unit: 'px', hideIf: p => p['ly.mode'] !== 'bar' });
    def('Board cart', 'Layout', 'layout', 'bar.hideEmpty', 'Hide bar when the bag is empty', 'bool', false, { hideIf: p => p['ly.mode'] !== 'bar' });

    def('Board cart', 'Cart button', 'btn', 'cb.show', 'Show cart button', 'bool', true);
    def('Board cart', 'Cart button', 'btn', 'cb.x', 'Left ↔ right', 'num', -0.85, at);
    def('Board cart', 'Cart button', 'btn', 'cb.y', 'Top ↕ bottom', 'num', 0.8, at);
    def('Board cart', 'Cart button', 'btn', 'cb.size', 'Size', 'num', 40, { min: 24, max: 90, step: 1, unit: 'px' });
    def('Board cart', 'Cart button', 'btn', 'cb.radius', 'Corner roundness', 'num', 8, { min: 0, max: 45, step: 1, unit: 'px', info: 'Half the size = a circle.' });
    def('Board cart', 'Cart button', 'btn', 'cb.fill', 'Color', 'color', '#4B39EF');
    def('Board cart', 'Cart button', 'btn', 'cb.alpha', 'Color opacity', 'num', 1, { min: 0, max: 1, step: .01 });
    def('Board cart', 'Cart button', 'btn', 'cb.icon', 'Icon', 'select', 'shopping_cart', { opts: ICONS });
    def('Board cart', 'Cart button', 'btn', 'cb.iconSize', 'Icon size', 'num', 28, { min: 12, max: 60, step: 1, unit: 'px' });
    def('Board cart', 'Cart button', 'btn', 'cb.iconColor', 'Icon color', 'color', '#FFFFFF');
    def('Board cart', 'Cart button', 'btn', 'cb.label', 'Word beside the icon', 'text', '', { info: 'Empty = icon only (live app). Example: Bag' });
    def('Board cart', 'Cart button', 'btn', 'cb.labelSize', 'Word size', 'num', 14, { min: 8, max: 28, step: .5, unit: 'px' });
    def('Board cart', 'Cart button', 'btn', 'cb.border', 'Outline color', 'color', '#FFC72C');
    def('Board cart', 'Cart button', 'btn', 'cb.borderW', 'Outline width', 'num', 0, { min: 0, max: 5, step: .5, unit: 'px' });
    def('Board cart', 'Cart button', 'btn', 'cb.shadow', 'Shadow', 'num', 0, { min: 0, max: 30, step: 1, unit: 'px' });
    def('Board cart', 'Cart button', 'btn', 'cb.badge', 'Item count bubble', 'bool', false);
    def('Board cart', 'Cart button', 'btn', 'cb.badgeFill', 'Bubble color', 'color', '#FFC72C');
    def('Board cart', 'Cart button', 'btn', 'cb.badgeText', 'Bubble number color', 'color', '#000000');
    def('Board cart', 'Cart button', 'btn', 'cb.hideEmpty', 'Hide when the bag is empty', 'bool', false);
    def('Board cart', 'Cart button', 'btn', 'cb.tap', 'Tapping it', 'select', 'page', { opts: TAPS });

    def('Board cart', 'Total', 'total', 'tt.show', 'Show total', 'bool', true);
    def('Board cart', 'Total', 'total', 'tt.x', 'Left ↔ right', 'num', -0.85, at);
    def('Board cart', 'Total', 'total', 'tt.y', 'Top ↕ bottom', 'num', 0.93, at);
    def('Board cart', 'Total', 'total', 'tt.w', 'Box width', 'num', 90, { min: 40, max: 260, step: 1, unit: 'px' });
    def('Board cart', 'Total', 'total', 'tt.h', 'Box height', 'num', 28, { min: 16, max: 80, step: 1, unit: 'px' });
    def('Board cart', 'Total', 'total', 'tt.fill', 'Background', 'color', '#000000');
    def('Board cart', 'Total', 'total', 'tt.alpha', 'Background opacity', 'num', .72, { min: 0, max: 1, step: .01 });
    def('Board cart', 'Total', 'total', 'tt.border', 'Outline color', 'color', '#FFC72C');
    def('Board cart', 'Total', 'total', 'tt.borderW', 'Outline width', 'num', 1, { min: 0, max: 5, step: .5, unit: 'px' });
    def('Board cart', 'Total', 'total', 'tt.radius', 'Corner roundness', 'num', 10, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Board cart', 'Total', 'total', 'tt.color', 'Number color', 'color', '#FFC72C');
    def('Board cart', 'Total', 'total', 'tt.size', 'Number size', 'num', 15, { min: 8, max: 36, step: .5, unit: 'px' });
    def('Board cart', 'Total', 'total', 'tt.weight', 'Number weight', 'select', 700, { opts: [[400, 'Regular'], [600, 'Semi-bold'], [700, 'Bold'], [900, 'Black']] });
    def('Board cart', 'Total', 'total', 'tt.prefix', 'Word before the total', 'text', '', { info: 'Empty = just the price (live app). Example: Total' });
    def('Board cart', 'Total', 'total', 'tt.count', 'Show item count', 'bool', false);
    def('Board cart', 'Total', 'total', 'tt.tap', 'Tapping it', 'select', 'none', { opts: TAPS });

    def('Board cart', 'Item thumbnails', 'thumbs', 'th.show', 'Show item thumbnails', 'bool', true);
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.x', 'Left ↔ right', 'num', 0.75, at);
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.y', 'Top ↕ bottom', 'num', 0.86, at);
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.w', 'Strip width', 'num', 150, { min: 40, max: 400, step: 1, unit: 'px', info: 'Thumbnails past the width scroll sideways.' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.h', 'Strip height', 'num', 60, { min: 28, max: 120, step: 1, unit: 'px' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.tile', 'Thumbnail size', 'num', 52, { min: 20, max: 110, step: 1, unit: 'px' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.gap', 'Gap between', 'num', 10, { min: 0, max: 30, step: 1, unit: 'px' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.radius', 'Corner roundness', 'num', 8, { min: 0, max: 55, step: 1, unit: 'px' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.fill', 'Tile background', 'color', '#000000');
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.alpha', 'Tile background opacity', 'num', .7, { min: 0, max: 1, step: .01 });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.border', 'Outline color', 'color', '#FFC72C');
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.borderA', 'Outline opacity', 'num', .85, { min: 0, max: 1, step: .01 });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.borderW', 'Outline width', 'num', 1, { min: 0, max: 5, step: .5, unit: 'px' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.badge', 'Quantity tag (x2)', 'bool', true);
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.max', 'Most thumbnails shown', 'int', 0, { min: 0, max: 12, step: 1, info: '0 = all of them. More than this shows +N.' });
    def('Board cart', 'Item thumbnails', 'thumbs', 'th.tap', 'Tapping one', 'select', 'edit', { opts: [['edit', 'Opens that item (qty / remove)'], ['page', 'Opens the bag page'], ['sheet', 'Slides the bag up'], ['none', 'Does nothing']] });

    def('Board cart', 'Checkout button', 'chk', 'bx.show', 'Show a checkout button', 'bool', false, { info: 'Not in the live app. A direct Checkout button on the board.' });
    def('Board cart', 'Checkout button', 'chk', 'bx.label', 'Words', 'text', 'Checkout');
    def('Board cart', 'Checkout button', 'chk', 'bx.x', 'Left ↔ right', 'num', 0.85, at);
    def('Board cart', 'Checkout button', 'chk', 'bx.y', 'Top ↕ bottom', 'num', 0.93, at);
    def('Board cart', 'Checkout button', 'chk', 'bx.w', 'Width', 'num', 110, { min: 50, max: 300, step: 1, unit: 'px' });
    def('Board cart', 'Checkout button', 'chk', 'bx.h', 'Height', 'num', 40, { min: 24, max: 80, step: 1, unit: 'px' });
    def('Board cart', 'Checkout button', 'chk', 'bx.r', 'Corner roundness', 'num', 10, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Board cart', 'Checkout button', 'chk', 'bx.fill', 'Color', 'color', '#FFC72C');
    def('Board cart', 'Checkout button', 'chk', 'bx.text', 'Word color', 'color', '#000000');
    def('Board cart', 'Checkout button', 'chk', 'bx.size', 'Word size', 'num', 15, { min: 8, max: 28, step: .5, unit: 'px' });
    def('Board cart', 'Checkout button', 'chk', 'bx.total', 'Put the total on it', 'bool', false);

    def('Board cart', 'Top bar', 'topbar', 'nv.show', 'Show top bar', 'bool', true);
    def('Board cart', 'Top bar', 'topbar', 'nv.bg', 'Background', 'color', '#11151A');
    def('Board cart', 'Top bar', 'topbar', 'nv.color', 'Icon & word color', 'color', '#FFFFFF');
    def('Board cart', 'Top bar', 'topbar', 'nv.icon', 'Icon size', 'num', 21, { min: 12, max: 36, step: 1, unit: 'px' });
    def('Board cart', 'Top bar', 'topbar', 'nv.size', 'Word size', 'num', 13, { min: 8, max: 24, step: .5, unit: 'px' });
    def('Board cart', 'Top bar', 'topbar', 'nv.back', 'Back', 'bool', true);
    def('Board cart', 'Top bar', 'topbar', 'nv.home', 'Home', 'bool', true);
    def('Board cart', 'Top bar', 'topbar', 'nv.stores', 'Stores', 'bool', true);
    def('Board cart', 'Top bar', 'topbar', 'nv.cart', 'Cart', 'bool', true);
    def('Board cart', 'Top bar', 'topbar', 'nv.menu', 'Menu', 'bool', true);

    def('Board cart', 'Board bar', 'boardbar', 'bb.show', 'Show board bar', 'bool', true);
    def('Board cart', 'Board bar', 'boardbar', 'bb.h', 'Height', 'num', 48, { min: 28, max: 90, step: 1, unit: 'px' });
    def('Board cart', 'Board bar', 'boardbar', 'bb.bg', 'Background', 'color', '#101820');
    def('Board cart', 'Board bar', 'boardbar', 'bb.color', 'Word & arrow color', 'color', '#FFFFFF');
    def('Board cart', 'Board bar', 'boardbar', 'bb.size', 'Word size', 'num', 12, { min: 8, max: 22, step: .5, unit: 'px' });
    def('Board cart', 'Board bar', 'boardbar', 'bb.text', 'Words', 'text', 'Board {n} / {total} · Pinch to zoom', { info: '{n} = this board, {total} = number of boards.' });
    def('Board cart', 'Board bar', 'boardbar', 'bb.arrows', 'Arrows', 'bool', true);

    def('Bag page', 'Page', 'bag.page', 'bp.bg', 'Page color', 'color', '#F1F4F8');
    def('Bag page', 'Page', 'bag.page', 'bp.barBg', 'Top bar color', 'color', '#F1F4F8');
    def('Bag page', 'Page', 'bag.page', 'bp.title', 'Title', 'text', 'My Cart');
    def('Bag page', 'Page', 'bag.page', 'bp.titleSize', 'Title size', 'num', 20, { min: 12, max: 34, step: .5, unit: 'px' });
    def('Bag page', 'Page', 'bag.page', 'bp.titleColor', 'Title color', 'color', '#14181B');
    def('Bag page', 'Page', 'bag.page', 'bp.backColor', 'Back arrow color', 'color', '#14181B');
    def('Bag page', 'Page', 'bag.page', 'bp.empty', 'Empty message', 'text', 'Your bag is empty');
    def('Bag page', 'Item rows', 'bag.rows', 'br.card', 'Card color', 'color', '#141414');
    def('Bag page', 'Item rows', 'bag.rows', 'br.radius', 'Card roundness', 'num', 10, { min: 0, max: 30, step: 1, unit: 'px' });
    def('Bag page', 'Item rows', 'bag.rows', 'br.border', 'Card outline', 'color', '#FFFFFF');
    def('Bag page', 'Item rows', 'bag.rows', 'br.borderA', 'Card outline opacity', 'num', .14, { min: 0, max: 1, step: .01 });
    def('Bag page', 'Item rows', 'bag.rows', 'br.img', 'Photo size', 'num', 64, { min: 0, max: 120, step: 1, unit: 'px' });
    def('Bag page', 'Item rows', 'bag.rows', 'br.name', 'Name color', 'color', '#FFFFFF');
    def('Bag page', 'Item rows', 'bag.rows', 'br.nameSize', 'Name size', 'num', 15, { min: 10, max: 24, step: .5, unit: 'px' });
    def('Bag page', 'Item rows', 'bag.rows', 'br.detail', 'Details color', 'color', '#9A9A9A');
    def('Bag page', 'Item rows', 'bag.rows', 'br.price', 'Price color', 'color', '#FFC72C');
    def('Bag page', 'Item rows', 'bag.rows', 'br.gap', 'Gap between cards', 'num', 10, { min: 0, max: 30, step: 1, unit: 'px' });
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.border', 'Plus / minus outline', 'color', '#FFFFFF');
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.borderA', 'Outline opacity', 'num', .3, { min: 0, max: 1, step: .01 });
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.size', 'Plus / minus size', 'num', 32, { min: 20, max: 56, step: 1, unit: 'px' });
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.edit', 'Edit color', 'color', '#FFC72C');
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.trash', 'Trash color', 'color', '#FFFFFF');
    def('Bag page', 'Quantity & edit', 'bag.qty', 'bq.trashA', 'Trash opacity', 'num', .55, { min: 0, max: 1, step: .01 });
    def('Bag page', 'Footer', 'bag.footer', 'bf.label', 'Subtotal word color', 'color', '#9A9A9A');
    def('Bag page', 'Footer', 'bag.footer', 'bf.total', 'Subtotal color', 'color', '#FFFFFF');
    def('Bag page', 'Footer', 'bag.footer', 'bf.totalSize', 'Subtotal size', 'num', 17, { min: 10, max: 30, step: .5, unit: 'px' });
    def('Bag page', 'Footer', 'bag.footer', 'bf.btn', 'Button color', 'color', '#FFC72C');
    def('Bag page', 'Footer', 'bag.footer', 'bf.btnText', 'Button word color', 'color', '#000000');
    def('Bag page', 'Footer', 'bag.footer', 'bf.btnLabel', 'Button words', 'text', 'Checkout');
    def('Bag page', 'Footer', 'bag.footer', 'bf.btnH', 'Button height', 'num', 44, { min: 30, max: 80, step: 1, unit: 'px' });
    def('Bag page', 'Footer', 'bag.footer', 'bf.btnR', 'Button roundness', 'num', 8, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Bag page', 'Footer', 'bag.footer', 'bf.bg', 'Footer background', 'color', '#F1F4F8');
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.h', 'Sheet height', 'num', .62, { min: .3, max: .95, step: .01, info: 'Part of the screen it covers. Used when a tap is set to "Slides the bag up".' });
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.bg', 'Sheet color', 'color', '#17171A');
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.radius', 'Top corner roundness', 'num', 18, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.dim', 'Darken the board behind', 'num', .45, { min: 0, max: .9, step: .01 });
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.title', 'Title', 'text', 'Your bag');
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.titleColor', 'Title color', 'color', '#FFFFFF');
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.btn', 'Checkout button color', 'color', '#FFC72C');
    def('Bag page', 'Slide-up bag', 'bag.sheet', 'bs.btnText', 'Checkout word color', 'color', '#000000');

    def('Checkout', 'Page', 'ck.page', 'ck.bg', 'Page color', 'color', '#11151C');
    def('Checkout', 'Page', 'ck.page', 'ck.title', 'Title', 'text', 'Checkout');
    def('Checkout', 'Page', 'ck.page', 'ck.titleSize', 'Title size', 'num', 20, { min: 12, max: 34, step: .5, unit: 'px' });
    def('Checkout', 'Page', 'ck.page', 'ck.titleColor', 'Title color', 'color', '#FFFFFF');
    def('Checkout', 'Page', 'ck.page', 'ck.head', 'Section heading color', 'color', '#FFFFFF');
    def('Checkout', 'Page', 'ck.page', 'ck.headSize', 'Section heading size', 'num', 16, { min: 10, max: 26, step: .5, unit: 'px' });
    def('Checkout', 'Cards', 'ck.cards', 'cc.card', 'Card color', 'color', '#202630');
    def('Checkout', 'Cards', 'ck.cards', 'cc.radius', 'Card roundness', 'num', 12, { min: 0, max: 30, step: 1, unit: 'px' });
    def('Checkout', 'Cards', 'ck.cards', 'cc.text', 'Text color', 'color', '#FFFFFF');
    def('Checkout', 'Cards', 'ck.cards', 'cc.muted', 'Small text color', 'color', '#B8C0CB');
    def('Checkout', 'Cards', 'ck.cards', 'cc.accent', 'Accent color (picks, icons, total)', 'color', '#FFC72C');
    def('Checkout', 'Sections shown', 'ck.sections', 'cs.map', 'Drop-off map', 'bool', true);
    def('Checkout', 'Sections shown', 'ck.sections', 'cs.handoff', 'Hand-off', 'bool', true);
    def('Checkout', 'Sections shown', 'ck.sections', 'cs.subs', 'If something is out of stock', 'bool', true);
    def('Checkout', 'Sections shown', 'ck.sections', 'cs.tip', 'Tip your Valkyrie', 'bool', true);
    def('Checkout', 'Place order', 'ck.place', 'po.fill', 'Button color', 'color', '#FFC72C');
    def('Checkout', 'Place order', 'ck.place', 'po.text', 'Button word color', 'color', '#000000');
    def('Checkout', 'Place order', 'ck.place', 'po.label', 'Button words', 'text', 'Place order');
    def('Checkout', 'Place order', 'ck.place', 'po.h', 'Button height', 'num', 52, { min: 30, max: 80, step: 1, unit: 'px' });
    def('Checkout', 'Place order', 'ck.place', 'po.r', 'Button roundness', 'num', 12, { min: 0, max: 40, step: 1, unit: 'px' });
    def('Checkout', 'Place order', 'ck.place', 'po.barBg', 'Bottom bar color', 'color', '#202630');
    def('Checkout', 'Place order', 'ck.place', 'po.note', 'Test-order note', 'bool', true);

    def('Look', 'Store colors', 'store', 'sc.store', "Use each store's own colors", 'bool', false, { info: 'On = buttons, outlines and prices take each store\'s board colors (Taco Bell purple, Wendy\'s red…). Off = the colors you set here for every store.' });
    def('Preview', 'Store & bag', 'store', 'pv.store', 'Preview store', 'select', TACO, { opts: STORE_OPTS, info: 'Only changes what you look at. The design is the same for every fast-food store.' });
    def('Preview', 'Store & bag', 'store', 'pv.bag', 'Items in the sample bag', 'int', 2, { min: 0, max: 12, step: 1 });
    def('Preview', 'Store & bag', 'store', 'pv.board', 'Board shown', 'int', 1, { min: 1, max: 9, step: 1 });
    def('Preview', 'Store & bag', 'store', 'pv.view', 'Screen shown', 'select', 'auto', { opts: [['auto', 'Follows what you edit'], ['board', 'Board'], ['bag', 'Bag page'], ['sheet', 'Slide-up bag'], ['checkout', 'Checkout']] });
  },
  onShow() { P = sc.P; loadStore(P['pv.store']); },
  onSet(k) { if (k === 'pv.store') { loadStore(sc.P[k]); ST.scroll = { bag: 0, checkout: 0, sheet: 0 }; } if (k === 'pv.view' && sc.P[k] !== 'auto') ST.view = sc.P[k]; },
  update() { P = sc.P; },
  draw(ctx, now, studio) {
    P = sc.P; sc.ty = 0; G = { hits: [], rects: {} };
    syncView();
    const d = loadStore(P['pv.store']);
    const W = K.W, H = K.H;
    ctx.save();
    if (ST.view === 'bag') drawBag(ctx, d, W, H);
    else if (ST.view === 'checkout') drawCheckout(ctx, d, W, H);
    else { drawBoardScreen(ctx, d, W, H); if (ST.view === 'sheet') drawSheet(ctx, d, W, H); }
    ctx.restore();
    if (studio) K.hl(ctx, now);
  },
  highlight(ctx, base, sub, H1) {
    const r = G.rects[base];
    const box = (b, pad = 3, rad = 8) => () => { ctx.beginPath(); ctx.roundRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, rad); };
    if (Array.isArray(r)) r.forEach(b => H1(box(b))); else if (r) H1(box(r)); else H1(() => { ctx.beginPath(); ctx.rect(4, 4, K.W - 8, K.H - 8); });
  },
  bounds(base) {
    const W = K.W, H = K.H; let r = G.rects[base]; if (Array.isArray(r)) r = unite(r);
    if (!r) return { x: 0, y: (H - W) / 2, s: W };
    const s = clamp(Math.max(r.w, r.h) * 1.8, 120, Math.max(W, H)); return { x: r.x + r.w / 2 - s / 2, y: r.y + r.h / 2 - s / 2, s };
  },
  pick(p) { const h = hitAt(p); return h ? h.sec : ['Preview', 'Store & bag']; },
  pointer: {
    down(p) {
      ST.down = { x: p.x, y: p.y, t: performance.now() };
      const h = hitAt(p);
      if (h && h.drag && P['ly.mode'] !== 'bar' && ST.view === 'board') ST.drag = { key: h.drag, ox: p.x - h.r.x, oy: p.y - h.r.y, w: h.r.w, hgt: h.r.h, moved: false };
      else if (ST.view !== 'board') ST.drag = { scroll: ST.view, y: p.y, start: ST.scroll[ST.view] || 0, moved: false };
    },
    move(p) {
      const dr = ST.drag; if (!dr || !ST.down) return;
      if (Math.hypot(p.x - ST.down.x, p.y - ST.down.y) > 5) dr.moved = true;
      if (!dr.moved) return;
      if (dr.scroll) { ST.scroll[dr.scroll] = Math.max(0, dr.start - (p.y - dr.y)); return; }
      const W = K.W, H = K.H, x = clamp(p.x - dr.ox, 0, W - dr.w), y = clamp(p.y - dr.oy, 0, H - dr.hgt);
      const ax = W - dr.w > 0 ? x / (W - dr.w) * 2 - 1 : 0, ay = H - dr.hgt > 0 ? y / (H - dr.hgt) * 2 - 1 : 0;
      K.setVal(dr.key + '.x', +ax.toFixed(3)); K.setVal(dr.key + '.y', +ay.toFixed(3));
    },
    up(p) {
      const dr = ST.drag, dn = ST.down; ST.drag = null; ST.down = null;
      if (dr && dr.moved) { if (!dr.scroll) K.commit(); return; }
      if (!dn) return;
      const h = hitAt(p); if (!h) return;
      if (h.sec) { K.openSectionOf(sc, h.sec[0], h.sec[1]); ST.lastNode = sc.ui.group + '|' + sc.ui.section; }
      if (h.go) go(h.go);
    },
    cancel() { ST.drag = null; ST.down = null; },
  },
});
// The page draws its own full screen; never ask for the camera.
sc.DEF['bg.mode'] = 'plain'; sc.P['bg.mode'] = 'plain'; const bgm = sc.SPEC.find(s => s.k === 'bg.mode'); if (bgm) bgm.def = 'plain';
window.addEventListener('wheel', e => {
  if (K.cur !== sc || ST.view === 'board' || e.target?.id !== 'stage') return;
  e.preventDefault(); ST.scroll[ST.view] = Math.max(0, (ST.scroll[ST.view] || 0) + e.deltaY * .6);
}, { passive: false, capture: true });

const VIEW_OF = { 'Board cart': 'board', 'Bag page': 'bag', 'Checkout': 'checkout' };
function syncView() {
  if (P['pv.view'] && P['pv.view'] !== 'auto') { if (!ST.manual) ST.view = P['pv.view']; ST.manual = true; return; }
  ST.manual = false;
  const node = sc.ui.group + '|' + sc.ui.section;
  if (node === ST.lastNode) return; ST.lastNode = node;
  let v = VIEW_OF[sc.ui.group]; if (!v) return;
  if (sc.ui.group === 'Bag page' && sc.ui.section === 'Slide-up bag') v = 'sheet';
  ST.view = v;
}
function go(where) {
  if (where === 'none') return;
  if (where === 'back') { ST.view = ST.history.pop() || 'board'; return; }
  if (ST.view !== where) ST.history.push(ST.view);
  ST.view = where === 'page' ? 'bag' : where;
  ST.scroll[ST.view] = 0;
}
function hitAt(p) { for (let i = G.hits.length - 1; i >= 0; i--) { const h = G.hits[i], r = h.r; if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) return h; } return null; }
function hit(r, sec, extra) { G.hits.push(Object.assign({ r, sec }, extra || {})); }
function unite(list) { const x = Math.min(...list.map(r => r.x)), y = Math.min(...list.map(r => r.y)), x2 = Math.max(...list.map(r => r.x + r.w)), y2 = Math.max(...list.map(r => r.y + r.h)); return { x, y, w: x2 - x, h: y2 - y }; }

/* ---------- drawing helpers ---------- */
function C(key) { const role = ROLE[key]; if (role && P['sc.store']) return loadStore(P['pv.store']).style[role]; return P[key]; }
function rgba(hex, a) { const h = String(hex || '#000000').replace('#', ''); const n = parseInt(h.slice(0, 6), 16) || 0; return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1)})`; }
const font = (w, s) => `${w} ${s}px ${FONT}`;
function text(ctx, s, x, y, size, color, weight = 400, align = 'left', base = 'middle') { ctx.font = font(weight, size); ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = base; ctx.fillText(s, x, y); }
function icon(ctx, name, x, y, size, color, family = 'Material Icons') { if (!ICON_OK[family]) return; ctx.font = `${size}px "${family}"`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, x, y); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
function contain(ctx, im, x, y, w, h) { if (!im || !im.complete || !im.naturalWidth || w <= 0 || h <= 0) return false; const s = Math.min(w / im.naturalWidth, h / im.naturalHeight), dw = im.naturalWidth * s, dh = im.naturalHeight * s; ctx.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); return true; }
function fill(ctx, im, x, y, w, h) { if (!im || !im.complete || !im.naturalWidth) return false; ctx.drawImage(im, x, y, w, h); return true; }
function wrap(ctx, s, maxW) { const words = String(s).split(/\s+/).filter(Boolean), lines = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t; } if (cur) lines.push(cur); return lines.length ? lines : ['']; }
const money = v => '$' + (v ?? 0).toFixed(2);
const fmt = v => v == null ? '--' : v.toFixed(2);
function bagLines(d) { return (d.sample || []).slice(0, P['pv.bag']); }
function bagCount(d) { return bagLines(d).reduce((a, l) => a + l.qty, 0); }
function bagTotal(d) { return bagLines(d).reduce((a, l) => a + l.unit * l.qty, 0); }
function shortName(s) { const t = s.trim(); if (!t) return '?'; const parts = t.split(/\s+/); if (parts.length === 1) return parts[0].slice(0, 4); return parts.map(p => p[0].toUpperCase()).join('').slice(0, 3); }
// FlutterFlow Align(x, y) of a w×h box inside the full page.
const alignBox = (ax, ay, w, h) => ({ x: (ax + 1) / 2 * (K.W - w), y: (ay + 1) / 2 * (K.H - h), w, h });

/* ---------- the board screen (StoreDetail2 + McDonaldsComboPanel) ---------- */
function drawBoardScreen(ctx, d, W, H) {
  ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
  const navH = P['nv.show'] ? SAFE_TOP + Math.max(48, 14 + P['nv.icon'] + 3 + P['nv.size'] * 1.15) : 0;
  if (P['nv.show']) drawNav(ctx, W, navH);
  const bodyTop = navH, bodyH = H - navH - SAFE_BOTTOM, bbH = P['bb.show'] ? P['bb.h'] : 0, sceneH = bodyH - bbH;
  const st = d.style;
  const spreads = d.spreads || [], total = d.style.preserve ? Math.max(1, (d.panelImages || []).length) : spreads.length, idx = clamp((P['pv.board'] | 0) - 1, 0, Math.max(0, total - 1));
  ctx.save(); ctx.beginPath(); ctx.rect(0, bodyTop, W, sceneH); ctx.clip();
  if (d.loading) text(ctx, 'Loading ' + st.name + '…', W / 2, bodyTop + sceneH / 2, 14, '#FFFFFF', 500, 'center');
  else if (d.error) text(ctx, 'Menu unavailable (' + d.error + ')', W / 2, bodyTop + sceneH / 2, 12, '#FFFFFF', 500, 'center');
  else if (st.preserve) { const u = (d.panelImages || [])[idx]; if (!contain(ctx, img(u), 0, bodyTop, W, sceneH)) text(ctx, st.name + ' board', W / 2, bodyTop + sceneH / 2, 14, '#FFFFFF', 500, 'center'); }
  else if (!spreads.length) text(ctx, 'This store has no menu items available yet.', W / 2, bodyTop + sceneH / 2, 14, st.ink, 500, 'center');
  else {
    if (st.image) { if (!fill(ctx, img(st.image), 0, bodyTop, W, sceneH)) { ctx.fillStyle = st.secondary; ctx.fillRect(0, bodyTop, W, sceneH); } const c = st.content; drawSurface(ctx, c[0] * W, bodyTop + c[1] * sceneH, (c[2] - c[0]) * W, (c[3] - c[1]) * sceneH, spreads[idx], st, d); }
    else { ctx.fillStyle = '#151C24'; ctx.fillRect(0, bodyTop, W, sceneH); text(ctx, st.name, W / 2, bodyTop + 24, 22, st.accent, 900, 'center'); drawSurface(ctx, 8, bodyTop + 50, W - 16, sceneH - 58, spreads[idx], st, d); }
  }
  ctx.restore();
  hit({ x: 0, y: bodyTop, w: W, h: sceneH }, ['Preview', 'Store & bag']);
  if (bbH) drawBoardBar(ctx, 0, bodyTop + sceneH, W, bbH, idx + 1, total);
  G.board = { top: bodyTop, sceneH, bbTop: bodyTop + sceneH, bbH, navH };
  drawCartPieces(ctx, d, W, H);
}
function drawNav(ctx, W, navH) {
  ctx.fillStyle = P['nv.bg']; ctx.fillRect(0, 0, W, navH);
  const btns = [['back', 'arrow_back', 'Back', 'Material Icons'], ['home', 'home', 'Home', 'Material Icons Outlined'], ['stores', 'storefront', 'Stores', 'Material Icons Outlined'], ['cart', 'shopping_bag', 'Cart', 'Material Icons Outlined'], ['menu', 'restaurant_menu', 'Menu', 'Material Icons']].filter(b => P['nv.' + b[0]]);
  const bw = W / Math.max(1, btns.length), top = SAFE_TOP + 7, rects = [];
  btns.forEach((b, i) => {
    const cx = bw * i + bw / 2;
    icon(ctx, b[1], cx, top + P['nv.icon'] / 2, P['nv.icon'], P['nv.color'], b[3]);
    text(ctx, b[2], cx, top + P['nv.icon'] + 3 + P['nv.size'] * .58, P['nv.size'], P['nv.color'], 500, 'center');
    const r = { x: bw * i, y: SAFE_TOP, w: bw, h: navH - SAFE_TOP }; rects.push(r);
    hit(r, ['Board cart', 'Top bar'], b[0] === 'cart' ? { go: 'page' } : null);
  });
  G.rects.topbar = { x: 0, y: SAFE_TOP, w: W, h: navH - SAFE_TOP };
}
function drawBoardBar(ctx, x, y, w, h, n, total) {
  ctx.fillStyle = P['bb.bg']; ctx.fillRect(x, y, w, h);
  const c = P['bb.color'];
  if (P['bb.arrows']) { icon(ctx, 'chevron_left', x + 24, y + h / 2, 24, n > 1 ? c : rgba(c, .3)); icon(ctx, 'chevron_right', x + w - 24, y + h / 2, 24, n < total ? c : rgba(c, .3)); }
  text(ctx, String(P['bb.text']).replace('{n}', n).replace('{total}', total), x + w / 2, y + h / 2, P['bb.size'], c, 400, 'center');
  G.rects.boardbar = { x, y, w, h }; hit(G.rects.boardbar, ['Board cart', 'Board bar']);
}

/* board surface: same layout rules as _driveBoardSurface in the live widget */
function drawSurface(ctx, rx, ry, rw, rh, spread, st, d) {
  if (!spread || rw <= 0 || rh <= 0) return;
  const CW = 940, CH = CW * rh / rw, s = rw / CW;
  ctx.save(); ctx.translate(rx, ry); ctx.scale(s, s);
  const iw = CW - 16, ih = CH - 16, hasR = spread.right.length > 0, gap = hasR ? 15 : 0;
  const lf = spread.primary ? 59 : 50, rf = spread.primary ? 41 : 50, lw = hasR ? (iw - gap) * lf / (lf + rf) : iw;
  column(ctx, 8, 8, lw, ih, spread.left, st, spread.primary, d);
  if (hasR) { ctx.fillStyle = '#161C22'; ctx.fillRect(8 + lw, 8, gap, ih); column(ctx, 8 + lw + gap, 8, iw - lw - gap, ih, spread.right, st, false, d); }
  ctx.restore();
}
function column(ctx, x, y, w, h, sections, st, primary, d) {
  if (!sections.length) return;
  ctx.fillStyle = st.paper; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(st.secondary, .7); ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  const flex = sections.map(s => s.fams.length ? 24 : s.items.length + 3), sum = flex.reduce((a, b) => a + b, 0);
  let cy = y + 3; const innerH = h - 6;
  sections.forEach((s, i) => { const sh = innerH * flex[i] / sum; section(ctx, x + 3, cy, w - 6, sh, s, st, primary, d); cy += sh; });
}
function section(ctx, x, y, w, h, sec, st, primary, d) {
  ctx.fillStyle = st.accent; ctx.fillRect(x, y, w, 5);
  const tsz = primary ? 39 : 34; ctx.font = font(800, tsz); const tl = wrap(ctx, sec.title, w - 24);
  tl.forEach((l, i) => text(ctx, l, x + 12, y + 5 + 9 + tsz * 1.08 * (i + .5), tsz, st.accent, 800));
  const top = y + 5 + 9 + tl.length * tsz * 1.08 + 9, bottom = y + h - 8, ah = bottom - top;
  if (ah <= 4) return;
  if (sec.fams.length) { const fl = sec.fams.map(f => 2 + f.rows.length), sum = fl.reduce((a, b) => a + b, 0); let cy = top; sec.fams.forEach((f, i) => { const fh = ah * fl[i] / sum; comboRow(ctx, x + 12, cy, w - 24, fh, f, st, d); cy += fh; }); }
  else { const n = sec.items.length; let cy = top; sec.items.forEach(it => { const ih = ah / n; if (primary) primaryItem(ctx, x + 12, cy, w - 24, ih, it, st); else smallItem(ctx, x + 12, cy, w - 24, ih, it, st); cy += ih; }); }
}
function priceChoices(r) { return [['Sand', r.sp, r.sid], ['Sm', r.smp, r.smid], ['Med', r.mp, r.mid], ['Lg', r.lp, r.lid]].filter(c => c[1] != null && c[1] >= 0 && c[2]); }
function comboRow(ctx, x, y, w, h, f, st, d) {
  ctx.fillStyle = rgba(st.accent, .65); ctx.fillRect(x, y + h - 2, w, 2);
  const ix = x + 8, iy = y + 12, iw = w - 16, ih = h - 24; if (ih <= 2) return;
  const pw = f.img ? iw * .34 : 0; if (pw) contain(ctx, img(f.img), ix + iw - pw, iy + 4, pw, ih - 8);
  const tw = iw - pw - 7; if (tw <= 10) return;
  ctx.font = font(800, 37); const head = wrap(ctx, `${f.n}  ${f.name}`, tw);
  const lab = (d.label[f.n] || 'Sandwich only').toLowerCase();
  let nat = head.length * 37 * 1.08 + 8; const vl = [];
  f.rows.forEach(r => { let v = null; if (f.rows.length > 1) { ctx.font = font(800, 24); v = wrap(ctx, `${r.v.toUpperCase()}  ${r.vname || r.disp}`, tw); nat += 5 + v.length * 24 * 1.08 + 3; } vl.push(v); nat += 23 * 1.08 + 27 * 1.08; });
  const sc_ = Math.min(1, ih / nat); ctx.save(); ctx.translate(ix, iy + (ih - nat * sc_) / 2); ctx.scale(sc_, sc_);
  let cy = 0; head.forEach(l => { text(ctx, l, 0, cy + 37 * .54, 37, st.ink, 800); cy += 37 * 1.08; }); cy += 8;
  f.rows.forEach((r, i) => {
    if (vl[i]) { cy += 5; vl[i].forEach(l => { text(ctx, l, 0, cy + 24 * .54, 24, st.ink, 800); cy += 24 * 1.08; }); cy += 3; }
    const ch = priceChoices(r);
    if (!ch.length) { text(ctx, 'Currently unavailable', 0, cy + 24 * .54, 24, st.ink, 500); cy += 50; return; }
    const cw = tw / ch.length;
    ch.forEach((c, k) => { const cx = k * cw; text(ctx, c[0] === 'Sand' && !lab.includes('sandwich') ? 'Item' : c[0], cx, cy + 23 * .54, 23, st.ink, 500); ctx.font = font(800, 27); const p = '$' + fmt(c[1]), pw2 = ctx.measureText(p).width, s2 = Math.min(1, (cw - 10) / pw2); ctx.save(); ctx.translate(cx, cy + 23 * 1.08 + 27 * .54); ctx.scale(s2, s2); text(ctx, p, 0, 0, 27, st.accent, 800); ctx.restore(); });
    cy += 23 * 1.08 + 27 * 1.08;
  });
  ctx.restore();
}
function itemPrices(it) { const v = it.sizes ? [['Sm', it.sizes.s], ['Med', it.sizes.m], ['Lg', it.sizes.l]] : [['', it.price]]; return v.filter(e => e[1] != null && e[1] >= 0).map(e => (e[0] ? e[0] + ' ' : '') + '$' + fmt(e[1])); }
function block(ctx, it, size1, gapPx, size2, width) { ctx.font = font(800, size1); const nl = wrap(ctx, it.full || it.name, width); ctx.font = font(800, size2); const pr = itemPrices(it); const rows = []; let row = [], rw = 0; (pr.length ? pr : ['See options']).forEach(p => { const pw = ctx.measureText(p).width; if (row.length && rw + 10 + pw > width) { rows.push(row); row = []; rw = 0; } rw += (row.length ? 10 : 0) + pw; row.push(p); }); if (row.length) rows.push(row); return { nl, rows, h: nl.length * size1 * 1.08 + gapPx + rows.length * size2 * 1.08 + (rows.length - 1) * 3 }; }
function drawBlock(ctx, b, size1, gapPx, size2, st, noPrice) { let cy = 0; b.nl.forEach(l => { text(ctx, l, 0, cy + size1 * .54, size1, st.ink, 800); cy += size1 * 1.08; }); cy += gapPx; ctx.font = font(800, size2); b.rows.forEach(r => { let cx = 0; r.forEach(p => { text(ctx, p, cx, cy + size2 * .54, size2, noPrice ? st.ink : st.accent, 800); cx += ctx.measureText(p).width + 10; }); cy += size2 * 1.08 + 3; }); }
function primaryItem(ctx, x, y, w, h, it, st) {
  ctx.fillStyle = rgba(st.accent, .65); ctx.fillRect(x, y + h - 2, w, 2);
  const ix = x + 8, iy = y + 10, iw = w - 16, ih = h - 20; if (ih <= 2) return;
  const lw = it.img ? iw * .65 : iw; if (it.img) contain(ctx, img(it.img), ix + lw, iy, iw - lw, ih);
  const b = block(ctx, it, 37, 12, 30, 310), s = Math.min(1, lw / 310, ih / b.h);
  ctx.save(); ctx.translate(ix, iy + (ih - b.h * s) / 2); ctx.scale(s, s); drawBlock(ctx, b, 37, 12, 30, st, !itemPrices(it).length); ctx.restore();
}
function smallItem(ctx, x, y, w, h, it, st) {
  ctx.fillStyle = rgba(st.ink, .15); ctx.fillRect(x, y + h - 1, w, 1);
  const iy = y + 5, ih = h - 10; if (ih <= 2) return;
  const b = block(ctx, it, 27, 3, 25, 310), s = Math.min(1, w / 310, ih / b.h);
  ctx.save(); ctx.translate(x, iy + (ih - b.h * s) / 2); ctx.scale(s, s); drawBlock(ctx, b, 27, 3, 25, st, !itemPrices(it).length); ctx.restore();
}

/* ---------- cart pieces on the board (StoreDetail2 overlays) ---------- */
function drawCartPieces(ctx, d, W, H) {
  const count = bagCount(d), lines = bagLines(d);
  if (P['ly.mode'] === 'bar') { drawCartBar(ctx, d, W, H, count, lines); return; }
  if (P['th.show'] && lines.length) { const r = alignBox(P['th.x'], P['th.y'], P['th.w'], P['th.h']); drawThumbs(ctx, r, lines); G.rects.thumbs = r; hit(r, ['Board cart', 'Item thumbnails'], { drag: 'th', go: P['th.tap'] === 'edit' ? 'none' : P['th.tap'] }); }
  if (P['tt.show'] && count) { const r = alignBox(P['tt.x'], P['tt.y'], P['tt.w'], P['tt.h']); drawTotal(ctx, r, d, count); G.rects.total = r; hit(r, ['Board cart', 'Total'], { drag: 'tt', go: P['tt.tap'] }); }
  if (P['bx.show'] && count) { const r = alignBox(P['bx.x'], P['bx.y'], P['bx.w'], P['bx.h']); drawCheckoutBtn(ctx, r, d); G.rects.chk = r; hit(r, ['Board cart', 'Checkout button'], { drag: 'bx', go: 'checkout' }); }
  if (P['cb.show'] && !(P['cb.hideEmpty'] && !count)) { const bw = btnWidth(ctx), r = alignBox(P['cb.x'], P['cb.y'], bw, P['cb.size']); drawCartBtn(ctx, r, count); G.rects.btn = r; hit(r, ['Board cart', 'Cart button'], { drag: 'cb', go: P['cb.tap'] }); }
}
function btnWidth(ctx) { const s = P['cb.size']; if (!P['cb.label']) return s; ctx.font = font(700, P['cb.labelSize']); return Math.max(s, P['cb.iconSize'] + 6 + ctx.measureText(P['cb.label']).width + s * .5); }
function drawCartBtn(ctx, r, count) {
  ctx.save();
  if (P['cb.shadow'] > 0) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = P['cb.shadow']; ctx.shadowOffsetY = P['cb.shadow'] / 4; }
  ctx.fillStyle = rgba(C('cb.fill'), P['cb.alpha']); rr(ctx, r.x, r.y, r.w, r.h, P['cb.radius']); ctx.fill(); ctx.restore();
  if (P['cb.borderW'] > 0) { ctx.lineWidth = P['cb.borderW']; ctx.strokeStyle = P['cb.border']; rr(ctx, r.x + P['cb.borderW'] / 2, r.y + P['cb.borderW'] / 2, r.w - P['cb.borderW'], r.h - P['cb.borderW'], P['cb.radius']); ctx.stroke(); }
  if (P['cb.label']) { const ic = P['cb.iconSize']; ctx.font = font(700, P['cb.labelSize']); const lw = ctx.measureText(P['cb.label']).width, tw = ic + 6 + lw, x0 = r.x + (r.w - tw) / 2; icon(ctx, P['cb.icon'], x0 + ic / 2, r.y + r.h / 2, ic, C('cb.iconColor')); text(ctx, P['cb.label'], x0 + ic + 6, r.y + r.h / 2, P['cb.labelSize'], C('cb.iconColor'), 700); }
  else icon(ctx, P['cb.icon'], r.x + r.w / 2, r.y + r.h / 2, P['cb.iconSize'], C('cb.iconColor'));
  if (P['cb.badge'] && count) { const bs = Math.max(16, P['cb.size'] * .42), bx = r.x + r.w - bs * .6, by = r.y - bs * .35; ctx.fillStyle = C('cb.badgeFill'); ctx.beginPath(); ctx.arc(bx + bs / 2, by + bs / 2, bs / 2, 0, Math.PI * 2); ctx.fill(); text(ctx, String(count), bx + bs / 2, by + bs / 2 + .5, bs * .62, P['cb.badgeText'], 800, 'center'); }
}
function drawTotal(ctx, r, d, count) {
  const label = (P['tt.prefix'] ? P['tt.prefix'] + ' ' : '') + money(bagTotal(d)) + (P['tt.count'] ? ` · ${count} item${count === 1 ? '' : 's'}` : '');
  ctx.font = font(P['tt.weight'], P['tt.size']); const tw = ctx.measureText(label).width;
  const pw = Math.min(r.w, tw + 16), ph = Math.min(r.h, P['tt.size'] * 1.2 + 6), px = r.x + (r.w - pw) / 2, py = r.y + (r.h - ph) / 2;
  ctx.fillStyle = rgba(P['tt.fill'], P['tt.alpha']); rr(ctx, px, py, pw, ph, P['tt.radius']); ctx.fill();
  if (P['tt.borderW'] > 0) { ctx.lineWidth = P['tt.borderW']; ctx.strokeStyle = C('tt.border'); rr(ctx, px + P['tt.borderW'] / 2, py + P['tt.borderW'] / 2, pw - P['tt.borderW'], ph - P['tt.borderW'], P['tt.radius']); ctx.stroke(); }
  const s = Math.min(1, (pw - 16) / Math.max(1, tw), (ph - 6) / (P['tt.size'] * 1.2));
  ctx.save(); ctx.translate(px + pw / 2, py + ph / 2); ctx.scale(s, s); text(ctx, label, 0, 0, P['tt.size'], C('tt.color'), P['tt.weight'], 'center'); ctx.restore();
}
function drawCheckoutBtn(ctx, r, d) { ctx.fillStyle = C('bx.fill'); rr(ctx, r.x, r.y, r.w, r.h, P['bx.r']); ctx.fill(); const label = P['bx.label'] + (P['bx.total'] ? '  ' + money(bagTotal(d)) : ''); ctx.font = font(800, P['bx.size']); const s = Math.min(1, (r.w - 12) / Math.max(1, ctx.measureText(label).width)); ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.scale(s, s); text(ctx, label, 0, 0, P['bx.size'], C('bx.text'), 800, 'center'); ctx.restore(); }
function drawThumbs(ctx, r, lines) {
  const side = Math.min(P['th.tile'], r.h), gap = P['th.gap'], max = P['th.max'] | 0, shown = max > 0 ? lines.slice(0, max) : lines, extra = lines.length - shown.length;
  ctx.save(); ctx.beginPath(); ctx.rect(r.x - 4, r.y - 4, r.w + 8, r.h + 8); ctx.clip();
  let x = r.x + 4; const y = r.y + (r.h - side) / 2;
  shown.forEach(l => {
    ctx.fillStyle = rgba(P['th.fill'], P['th.alpha']); rr(ctx, x, y, side, side, P['th.radius']); ctx.fill();
    ctx.save(); rr(ctx, x, y, side, side, P['th.radius']); ctx.clip(); if (!contain(ctx, img(l.img), x + 2, y + 2, side - 4, side - 4)) text(ctx, shortName(l.name), x + side / 2, y + side / 2, Math.max(9, side * .23), '#FFFFFF', 700, 'center'); ctx.restore();
    if (P['th.borderW'] > 0) { ctx.lineWidth = P['th.borderW']; ctx.strokeStyle = rgba(C('th.border'), P['th.borderA']); rr(ctx, x + P['th.borderW'] / 2, y + P['th.borderW'] / 2, side - P['th.borderW'], side - P['th.borderW'], P['th.radius']); ctx.stroke(); }
    if (P['th.badge'] && l.qty > 1) { const t = 'x' + l.qty; ctx.font = font(800, 9); const bw = ctx.measureText(t).width + 8; ctx.fillStyle = C('th.border'); rr(ctx, x - 3, y + side - 11, bw, 14, 8); ctx.fill(); text(ctx, t, x - 3 + bw / 2, y + side - 4, 9, '#000000', 800, 'center'); }
    x += side + gap;
  });
  if (extra > 0) { ctx.fillStyle = rgba(P['th.fill'], P['th.alpha']); rr(ctx, x, y, side, side, P['th.radius']); ctx.fill(); text(ctx, '+' + extra, x + side / 2, y + side / 2, Math.max(10, side * .3), '#FFFFFF', 800, 'center'); }
  ctx.restore();
}
function drawCartBar(ctx, d, W, H, count, lines) {
  if (P['bar.hideEmpty'] && !count) return;
  const b = G.board, h = P['bar.h'], m = P['bar.margin'];
  let y = P['bar.place'] === 'top' ? b.navH + m : P['bar.place'] === 'over' ? b.bbTop + b.bbH - h : b.bbTop - h - m;
  const r = { x: m, y, w: W - m * 2, h };
  ctx.fillStyle = rgba(P['bar.color'], P['bar.alpha']); rr(ctx, r.x, r.y, r.w, r.h, P['bar.radius']); ctx.fill();
  if (P['bar.lineW'] > 0) { ctx.lineWidth = P['bar.lineW']; ctx.strokeStyle = P['bar.line']; rr(ctx, r.x + P['bar.lineW'] / 2, r.y + P['bar.lineW'] / 2, r.w - P['bar.lineW'], r.h - P['bar.lineW'], P['bar.radius']); ctx.stroke(); }
  G.rects.layout = r; hit(r, ['Board cart', 'Layout']);
  const pad = 10, order = P['bar.order'].split('-');
  const bw = P['cb.show'] ? btnWidth(ctx) : 0, bh = Math.min(P['cb.size'], h - 8);
  const tw = P['tt.show'] && count ? P['tt.w'] : 0, th = Math.min(P['tt.h'], h - 8);
  const cw = P['bx.show'] && count ? P['bx.w'] : 0, ch = Math.min(P['bx.h'], h - 8);
  const fixed = bw + tw + cw + pad * 2 + 10 * ([bw, tw, cw].filter(Boolean).length + (P['th.show'] ? 1 : 0) - 1);
  const thumbsW = P['th.show'] ? Math.max(0, r.w - fixed) : 0;
  let x = r.x + pad; const cy = r.y + h / 2;
  const place = { cart: () => { if (!bw) return; const rc = { x, y: cy - bh / 2, w: bw, h: bh }; drawCartBtn(ctx, rc, count); G.rects.btn = rc; hit(rc, ['Board cart', 'Cart button'], { go: P['cb.tap'] }); x += bw + 10; },
    thumbs: () => { if (!P['th.show']) return; const rc = { x: x - 4, y: r.y + 4, w: thumbsW, h: h - 8 }; if (lines.length) drawThumbs(ctx, rc, lines); G.rects.thumbs = rc; hit(rc, ['Board cart', 'Item thumbnails'], { go: P['th.tap'] === 'edit' ? 'none' : P['th.tap'] }); x += thumbsW + 10; },
    total: () => { if (!tw) return; const rc = { x, y: cy - th / 2, w: tw, h: th }; drawTotal(ctx, rc, d, count); G.rects.total = rc; hit(rc, ['Board cart', 'Total'], { go: P['tt.tap'] }); x += tw + 10; } };
  order.forEach(k => place[k] && place[k]());
  if (cw) { const rc = { x: r.x + r.w - pad - cw, y: cy - ch / 2, w: cw, h: ch }; if (order[order.length - 1] !== 'cart' || !bw) { drawCheckoutBtn(ctx, rc, d); G.rects.chk = rc; hit(rc, ['Board cart', 'Checkout button'], { go: 'checkout' }); } else { const rc2 = { x: x, y: cy - ch / 2, w: cw, h: ch }; drawCheckoutBtn(ctx, rc2, d); G.rects.chk = rc2; hit(rc2, ['Board cart', 'Checkout button'], { go: 'checkout' }); } }
}

/* ---------- bag rows (SleipnirCart.buildLine) ---------- */
function bagRow(ctx, l, x, y, w, measureOnly) {
  const imgS = l.img ? P['br.img'] : 0, tx = x + 10 + (imgS ? imgS + 10 : 0);
  ctx.font = font(800, 15); const pt = money(l.unit * l.qty), pw = ctx.measureText(pt).width;
  const tw = w - (tx - x) - 10 - 8 - pw;
  ctx.font = font(800, P['br.nameSize']); const nl = wrap(ctx, l.name, tw).slice(0, 2);
  const textH = nl.length * P['br.nameSize'] * 1.15 + (l.detail ? 2 + 12 * 1.25 : 0);
  const topH = Math.max(imgS, textH), h = 10 + topH + 8 + P['bq.size'] + 8;
  if (measureOnly) return h;
  ctx.fillStyle = P['br.card']; rr(ctx, x, y, w, h, P['br.radius']); ctx.fill();
  ctx.lineWidth = .8; ctx.strokeStyle = rgba(P['br.border'], P['br.borderA']); rr(ctx, x + .4, y + .4, w - .8, h - .8, P['br.radius']); ctx.stroke();
  if (imgS) contain(ctx, img(l.img), x + 10, y + 10, imgS, imgS);
  let cy = y + 10; nl.forEach(t => { text(ctx, t, tx, cy + P['br.nameSize'] * .58, P['br.nameSize'], P['br.name'], 800); cy += P['br.nameSize'] * 1.15; });
  if (l.detail) text(ctx, l.detail, tx, cy + 2 + 8, 12, P['br.detail'], 600);
  text(ctx, pt, x + w - 10, y + 10 + 9, 15, C('br.price'), 800, 'right');
  const sy = y + 10 + topH + 8, s = P['bq.size'];
  const step = (bx, ic) => { ctx.lineWidth = .8; ctx.strokeStyle = rgba(P['bq.border'], P['bq.borderA']); rr(ctx, bx + .4, sy + .4, s - .8, s - .8, 6); ctx.stroke(); icon(ctx, ic, bx + s / 2, sy + s / 2, s * .5, '#FFFFFF'); };
  step(x + 10, 'remove'); text(ctx, String(l.qty), x + 10 + s + 17, sy + s / 2, 15, '#FFFFFF', 800, 'center'); step(x + 10 + s + 34, 'add');
  icon(ctx, 'delete_outline', x + w - 10 - 10, sy + s / 2, 20, rgba(P['bq.trash'], P['bq.trashA']));
  text(ctx, 'Edit', x + w - 10 - 26 - 10, sy + s / 2, 13, C('bq.edit'), 800, 'right');
  return h;
}

/* ---------- Bag page (Cart page + SleipnirCart) ---------- */
function drawBag(ctx, d, W, H) {
  ctx.fillStyle = P['bp.bg']; ctx.fillRect(0, 0, W, H);
  const barTop = SAFE_TOP, barH = 56;
  const lines = bagLines(d), count = bagCount(d), sub = bagTotal(d);
  const footH = 10 + 20 + 10 + P['bf.btnH'] + 12, footY = H - SAFE_BOTTOM - footH;
  // list
  ctx.save(); ctx.beginPath(); ctx.rect(0, barTop + barH, W, footY - barTop - barH); ctx.clip();
  if (!lines.length) text(ctx, P['bp.empty'], W / 2, (barTop + barH + footY) / 2, 14, '#9A9A9A', 400, 'center');
  else { let total = 10; lines.forEach(l => total += bagRow(ctx, l, 10, 0, W - 20, true) + P['br.gap']); const maxS = Math.max(0, total + 4 - (footY - barTop - barH)); ST.scroll.bag = Math.min(ST.scroll.bag, maxS);
    let y = barTop + barH + 10 - ST.scroll.bag; const rows = []; lines.forEach(l => { const h = bagRow(ctx, l, 10, y, W - 20); rows.push({ x: 10, y, w: W - 20, h }); y += h + P['br.gap']; }); G.rects['bag.rows'] = rows; G.rects['bag.qty'] = rows.map(r => ({ x: r.x + 6, y: r.y + r.h - P['bq.size'] - 12, w: r.w - 12, h: P['bq.size'] + 8 })); rows.forEach(r => hit(r, ['Bag page', 'Item rows'])); }
  ctx.restore();
  // app bar
  ctx.fillStyle = P['bp.barBg']; ctx.fillRect(0, 0, W, barTop + barH);
  icon(ctx, 'arrow_back', 8 + 20, barTop + barH / 2, 24, P['bp.backColor'], 'Material Icons Round');
  text(ctx, P['bp.title'], W / 2, barTop + barH / 2, P['bp.titleSize'], P['bp.titleColor'], 600, 'center');
  G.rects['bag.page'] = { x: 0, y: barTop, w: W, h: barH }; hit(G.rects['bag.page'], ['Bag page', 'Page']); hit({ x: 0, y: barTop, w: 56, h: barH }, ['Bag page', 'Page'], { go: 'back' });
  // footer
  ctx.fillStyle = P['bf.bg']; ctx.fillRect(0, footY, W, H - footY);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(0, footY, W, .8);
  text(ctx, lines.length ? `Subtotal  (${count} items)` : 'Subtotal', 12, footY + 10 + 10, 13, P['bf.label'], 700);
  text(ctx, money(sub), W - 12, footY + 10 + 10, P['bf.totalSize'], P['bf.total'], 800, 'right');
  const br = { x: 12, y: footY + 40, w: W - 24, h: P['bf.btnH'] };
  ctx.fillStyle = lines.length ? C('bf.btn') : 'rgba(255,255,255,.12)'; rr(ctx, br.x, br.y, br.w, br.h, P['bf.btnR']); ctx.fill();
  text(ctx, P['bf.btnLabel'], W / 2, br.y + br.h / 2, 15, lines.length ? C('bf.btnText') : 'rgba(255,255,255,.55)', 800, 'center');
  G.rects['bag.footer'] = { x: 0, y: footY, w: W, h: footH }; hit(G.rects['bag.footer'], ['Bag page', 'Footer']); hit(br, ['Bag page', 'Footer'], lines.length ? { go: 'checkout' } : null);
}

/* ---------- slide-up bag (new option) ---------- */
function drawSheet(ctx, d, W, H) {
  ctx.fillStyle = `rgba(0,0,0,${P['bs.dim']})`; ctx.fillRect(0, 0, W, H);
  G.hits = []; hit({ x: 0, y: 0, w: W, h: H }, ['Bag page', 'Slide-up bag'], { go: 'back' });
  const sh = H * P['bs.h'], y0 = H - sh, rad = P['bs.radius'];
  ctx.fillStyle = P['bs.bg']; ctx.beginPath(); ctx.roundRect(0, y0, W, sh, [rad, rad, 0, 0]); ctx.fill();
  const r = { x: 0, y: y0, w: W, h: sh }; G.rects['bag.sheet'] = r; hit(r, ['Bag page', 'Slide-up bag']);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(ctx, W / 2 - 20, y0 + 8, 40, 4, 2); ctx.fill();
  text(ctx, P['bs.title'], 16, y0 + 34, 18, P['bs.titleColor'], 800);
  const lines = bagLines(d), footH = 12 + P['bf.btnH'] + 12 + SAFE_BOTTOM, listTop = y0 + 54, listBot = H - footH;
  ctx.save(); ctx.beginPath(); ctx.rect(0, listTop, W, listBot - listTop); ctx.clip();
  if (!lines.length) text(ctx, P['bp.empty'], W / 2, (listTop + listBot) / 2, 14, '#9A9A9A', 400, 'center');
  else { let total = 0; lines.forEach(l => total += bagRow(ctx, l, 10, 0, W - 20, true) + P['br.gap']); ST.scroll.sheet = Math.min(ST.scroll.sheet, Math.max(0, total - (listBot - listTop))); let y = listTop - ST.scroll.sheet; const rows = []; lines.forEach(l => { const h = bagRow(ctx, l, 10, y, W - 20); rows.push({ x: 10, y, w: W - 20, h }); y += h + P['br.gap']; }); rows.forEach(rw => hit(rw, ['Bag page', 'Item rows'])); }
  ctx.restore();
  const br = { x: 12, y: listBot + 12, w: W - 24, h: P['bf.btnH'] };
  ctx.fillStyle = lines.length ? C('bs.btn') : 'rgba(255,255,255,.12)'; rr(ctx, br.x, br.y, br.w, br.h, P['bf.btnR']); ctx.fill();
  text(ctx, P['bf.btnLabel'] + (lines.length ? '  ·  ' + money(bagTotal(d)) : ''), W / 2, br.y + br.h / 2, 15, lines.length ? C('bs.btnText') : 'rgba(255,255,255,.55)', 800, 'center');
  hit(br, ['Bag page', 'Slide-up bag'], lines.length ? { go: 'checkout' } : null);
}

/* ---------- Checkout (SleipnirCheckout) ---------- */
function drawCheckout(ctx, d, W, H) {
  ctx.fillStyle = P['ck.bg']; ctx.fillRect(0, 0, W, H);
  const lines = bagLines(d), count = bagCount(d), sub = bagTotal(d), fee = 3.99, tipPct = 15, tip = Math.round(sub * tipPct) / 100, total = sub + fee + tip;
  const headTop = SAFE_TOP, headH = 60, barH = 10 + P['po.h'] + (P['po.note'] ? 6 + 14 : 0) + 12, barY = H - SAFE_BOTTOM - barH;
  const card = P['cc.card'], rad = P['cc.radius'], tx = P['cc.text'], mu = P['cc.muted'], ac = C('cc.accent');
  ctx.save(); ctx.beginPath(); ctx.rect(0, headTop + headH, W, barY - headTop - headH); ctx.clip();
  let y = headTop + headH - ST.scroll.checkout; const x = 14, w = W - 28; const cards = [], choices = [];
  const head = t => { y += 20; ctx.font = font(800, P['ck.headSize']); wrap(ctx, t, w - 4).forEach(l => { text(ctx, l, x + 2, y + P['ck.headSize'] * .6, P['ck.headSize'], P['ck.head'], 800); y += P['ck.headSize'] * 1.25; }); y += 8; };
  const box = (h, fillC = card) => { ctx.fillStyle = fillC; rr(ctx, x, y, w, h, rad); ctx.fill(); const r = { x, y, w, h }; cards.push(r); return r; };
  head('Your order');
  if (lines.length) { const h = 12 + 20 + lines.length * 22 + 12; box(h); icon(ctx, 'restaurant', x + 12 + 9, y + 12 + 10, 18, ac); text(ctx, d.style.name, x + 12 + 26, y + 12 + 10, 15, tx, 800); text(ctx, money(sub), x + w - 12, y + 12 + 10, 14, tx, 700, 'right'); let ly = y + 12 + 20 + 6; lines.forEach(l => { text(ctx, l.qty + 'x', x + 12, ly + 8, 13, mu, 400); ctx.font = font(400, 13); const nm = l.detail ? `${l.name} (${l.detail})` : l.name, nw = w - 24 - 30 - 70; let s2 = nm; while (ctx.measureText(s2).width > nw && s2.length > 4) s2 = s2.slice(0, -2); if (s2 !== nm) s2 = s2.trim() + '…'; text(ctx, s2, x + 12 + 30, ly + 8, 13, rgba(tx, .7), 400); text(ctx, money(l.unit * l.qty), x + w - 12, ly + 8, 13, mu, 400, 'right'); ly += 22; }); y += h + 10; }
  if (P['cs.map']) {
    head('Where should your Valkyrie bring it?');
    ctx.fillStyle = card; rr(ctx, x, y, w, 46, 12); ctx.fill(); icon(ctx, 'search', x + 24, y + 23, 20, mu); text(ctx, 'Search an address', x + 44, y + 23, 15, mu, 400); y += 46 + 10;
    const m = { x, y, w, h: 270 }; ctx.save(); rr(ctx, m.x, m.y, m.w, m.h, 12); ctx.clip(); ctx.fillStyle = '#E8E4DC'; ctx.fillRect(m.x, m.y, m.w, m.h); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(m.x, m.y + i * 48); ctx.lineTo(m.x + m.w, m.y + i * 48 - 30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(m.x + i * 70, m.y); ctx.lineTo(m.x + i * 70 - 40, m.y + m.h); ctx.stroke(); } ctx.fillStyle = '#B9D3B0'; ctx.fillRect(m.x + 30, m.y + 160, 90, 60); ctx.strokeStyle = ac; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(m.x + 80, m.y + 80); ctx.lineTo(m.x + 190, m.y + 150); ctx.lineTo(m.x + 270, m.y + 200); ctx.stroke(); ctx.fillStyle = ac; ctx.beginPath(); ctx.arc(m.x + 80, m.y + 80, 19, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.stroke(); icon(ctx, 'restaurant', m.x + 80, m.y + 80, 20, '#000000'); icon(ctx, 'location_on', m.x + 270, m.y + 180, 46, '#FF4D4D'); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(m.x + 6, m.y + m.h - 16, 92, 12); text(ctx, '© OpenStreetMap', m.x + 9, m.y + m.h - 10, 9, '#222', 400); ctx.restore(); y += 270 + 8;
    ctx.strokeStyle = ac; ctx.lineWidth = 1; ctx.font = font(700, 13); const bl = 'Use my location', bw = ctx.measureText(bl).width + 28; rr(ctx, x, y, bw, 34, 17); ctx.stroke(); text(ctx, bl, x + bw / 2, y + 17, 13, ac, 700, 'center'); text(ctx, 'or tap the map to drop your pin', x + bw + 10, y + 17, 12, mu, 400); y += 34 + 10;
  }
  const tile = (title, subT, on) => { const h = 58; ctx.fillStyle = on ? rgba(ac, .14) : card; rr(ctx, x, y, w, h, 10); ctx.fill(); ctx.lineWidth = on ? 1.6 : 1; ctx.strokeStyle = on ? ac : 'rgba(255,255,255,.24)'; rr(ctx, x, y, w, h, 10); ctx.stroke(); icon(ctx, on ? 'radio_button_checked' : 'radio_button_unchecked', x + 12 + 10, y + h / 2, 20, on ? ac : mu); text(ctx, title, x + 42, y + 20, 14, tx, 700); text(ctx, subT, x + 42, y + 39, 12, mu, 400); choices.push({ x, y, w, h }); y += h + 8; };
  if (P['cs.handoff']) { head('Hand-off'); tile('Hand it to me', 'Your Valkyrie meets you at the door.', true); tile('Leave it at my door', 'Your Valkyrie leaves it and sends you a photo.', false); }
  if (P['cs.subs']) { head('If something is out of stock'); tile('Pick the closest match', 'Your Valkyrie picks the closest thing.', false); tile('Remove it and refund me', 'You only pay for what you get.', false); tile('Message me first', 'Your Valkyrie asks you before swapping.', false); text(ctx, 'Pick one to place your order.', x + 2, y + 6, 12, mu, 400); y += 16; }
  if (P['cs.tip']) { head('Tip your Valkyrie'); let cx = x; [['No tip', 0], ['15%', 15], ['20%', 20], ['25%', 25], ['Custom', -1]].forEach(([l, p]) => { ctx.font = font(800, 14); const cw = ctx.measureText(l).width + 32; if (cx + cw > x + w) { cx = x; y += 46; } const on = p === tipPct; ctx.fillStyle = on ? ac : card; rr(ctx, cx, y, cw, 38, 22); ctx.fill(); text(ctx, l, cx + cw / 2, y + 19, 14, on ? (P['sc.store'] ? loadStore(P['pv.store']).style.onAccent : '#000000') : '#FFFFFF', 800, 'center'); choices.push({ x: cx, y, w: cw, h: 38 }); cx += cw + 8; }); y += 38 + 8; text(ctx, '100% of your tip goes to your Valkyrie.', x, y + 6, 12, mu, 400); y += 16; }
  head('Summary');
  { const h = 14 + 26 * 3 + 18 + 30 + 14; box(h); let ry = y + 14 + 13; const row = (l, v, bold) => { text(ctx, l, x + 14, ry, bold ? 17 : 14, tx, bold ? 800 : 500); text(ctx, v, x + w - 14, ry, bold ? 17 : 14, bold ? ac : tx, bold ? 800 : 600, 'right'); ry += 26; }; row(`Items (${count})`, money(sub)); text(ctx, 'Delivery fee', x + 14, ry, 14, tx, 500); ctx.font = font(500, 14); icon(ctx, 'keyboard_arrow_down', x + 14 + ctx.measureText('Delivery fee').width + 12, ry, 20, ac); text(ctx, money(fee) + '+', x + w - 14, ry, 14, tx, 600, 'right'); ry += 26; row('Tip', money(tip)); ctx.fillStyle = 'rgba(255,255,255,.24)'; ctx.fillRect(x + 14, ry - 4, w - 28, 1); ry += 14; row('Total', money(total), true); y += h; }
  y += 18;
  const contentH = y + ST.scroll.checkout - (headTop + headH); ST.scroll.checkout = Math.min(ST.scroll.checkout, Math.max(0, contentH - (barY - headTop - headH)));
  ctx.restore();
  G.rects['ck.cards'] = cards; cards.forEach(r => hit(r, ['Checkout', 'Cards'])); G.rects['ck.choices'] = choices;
  // header
  ctx.fillStyle = P['ck.bg']; ctx.fillRect(0, 0, W, headTop + headH);
  icon(ctx, 'arrow_back_ios_new', 6 + 24, headTop + headH / 2, 22, '#FFFFFF'); text(ctx, P['ck.title'], 6 + 48 + 4, headTop + headH / 2, P['ck.titleSize'], P['ck.titleColor'], 800);
  G.rects['ck.page'] = { x: 0, y: headTop, w: W, h: headH }; hit(G.rects['ck.page'], ['Checkout', 'Page']); hit({ x: 0, y: headTop, w: 56, h: headH }, ['Checkout', 'Page'], { go: 'back' });
  G.rects['ck.sections'] = { x: 0, y: headTop + headH, w: W, h: barY - headTop - headH };
  // bottom bar
  ctx.fillStyle = P['po.barBg']; ctx.fillRect(0, barY, W, H - barY); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(0, barY, W, 1);
  const pb = { x: 14, y: barY + 10, w: W - 28, h: P['po.h'] }; ctx.fillStyle = C('po.fill'); rr(ctx, pb.x, pb.y, pb.w, pb.h, P['po.r']); ctx.fill();
  text(ctx, P['po.label'] + '  -  ' + money(total), W / 2, pb.y + pb.h / 2, 16, C('po.text'), 800, 'center');
  if (P['po.note']) text(ctx, 'Test order - no card is charged yet.', W / 2, pb.y + pb.h + 6 + 7, 11, mu, 400, 'center');
  G.rects['ck.place'] = { x: 0, y: barY, w: W, h: H - barY }; hit(G.rects['ck.place'], ['Checkout', 'Place order']);
}

sc.ST = ST; sc.G = () => G; sc.storeData = id => loadStore(id || P['pv.store']);
})();

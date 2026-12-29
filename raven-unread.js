/* Raven's missed conversations. The front bodies and turntable frames come from
   the same HoloWorker assets used by Studio's People and Rolodex screens. */
(() => {
  'use strict';
  const images = new Map();
  const crops = new Map();
  const spinning = new Set();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let tick = 0;

  function node(tag, className) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    return element;
  }

  function loadImage(url) {
    if (!images.has(url)) {
      const pending = new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.decoding = 'async';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Unavailable figure'));
        img.src = url;
      });
      images.set(url, pending);
      pending.catch(() => images.delete(url));
    }
    return images.get(url);
  }

  function positive(value, fallback = 1) {
    return Number.isFinite(+value) && +value > 0 ? Math.floor(+value) : fallback;
  }

  function frameRect(sheet, index) {
    return [(index % sheet.cols) * sheet.w, Math.floor(index / sheet.cols) * sheet.h];
  }

  // Multiple Studio assets have transparent margins. Clip those margins around
  // the actual whole body so the feet meet the same baseline in every view.
  function crop(sheet, indexes) {
    const key = [sheet.img.src, sheet.cols, sheet.rows, ...indexes].join('|');
    if (crops.has(key)) return crops.get(key);
    const scan = node('canvas');
    scan.width = 72;
    scan.height = 144;
    const ctx = scan.getContext('2d', {willReadFrequently:true});
    let left = scan.width, top = scan.height, right = -1, bottom = -1;
    try {
      for (const index of indexes) {
        const [x, y] = frameRect(sheet, index);
        ctx.clearRect(0, 0, scan.width, scan.height);
        ctx.drawImage(sheet.img, x, y, sheet.w, sheet.h, 0, 0, scan.width, scan.height);
        const pixels = ctx.getImageData(0, 0, scan.width, scan.height).data;
        for (let cy = 0; cy < scan.height; cy++) {
          for (let cx = 0; cx < scan.width; cx++) {
            if (pixels[(cy * scan.width + cx) * 4 + 3] <= 32) continue;
            left = Math.min(cx, left);
            top = Math.min(cy, top);
            right = Math.max(cx, right);
            bottom = Math.max(cy, bottom);
          }
        }
      }
    } catch (_) {
      // A sheet without readable alpha can still be drawn at its original size.
      right = -1;
    }
    let box = [0, 0, sheet.w, sheet.h];
    if (right >= left && bottom >= top) {
      const x = Math.max(0, Math.floor((left - 2) * sheet.w / scan.width));
      const y = Math.max(0, Math.floor((top - 2) * sheet.h / scan.height));
      const endX = Math.min(sheet.w, Math.ceil((right + 3) * sheet.w / scan.width));
      const endY = Math.min(sheet.h, Math.ceil((bottom + 3) * sheet.h / scan.height));
      box = [x, y, endX - x, endY - y];
    }
    crops.set(key, box);
    return box;
  }

  async function sheet(url, count, cols, rows, firstFrame) {
    const img = await loadImage(url);
    cols = positive(cols, count);
    rows = positive(rows, Math.ceil(count / cols));
    const w = Math.floor(img.naturalWidth / cols);
    const h = Math.floor(img.naturalHeight / rows);
    if (!w || !h || rows * cols < count) throw new Error('Invalid figure frames');
    return {img, cols, rows, w, h, count, firstFrame};
  }

  function animate(now) {
    tick = 0;
    if (reducedMotion.matches || document.hidden) return;
    for (const fig of spinning) fig.turn(now);
    if (spinning.size) tick = requestAnimationFrame(animate);
  }
  function playbackChanged() {
    if (tick) cancelAnimationFrame(tick);
    tick = 0;
    if (document.hidden) return;
    for (const figure of spinning) figure.showFront();
    if (!reducedMotion.matches && spinning.size) tick = requestAnimationFrame(animate);
  }
  reducedMotion.addEventListener('change', playbackChanged);
  document.addEventListener('visibilitychange', playbackChanged);

  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      target.inView = isIntersecting;
      target.syncMotion();
    }
  }) : null;

  class PersonFigure extends HTMLElement {
    connectedCallback() {
      if (!this.person) return;
      if (!this.initialized) {
        this.initialized = true;
        this.canvas = node('canvas', 'rv-person-canvas');
        this.append(this.canvas);
        this.initAssets();
      }
      if (observer) observer.observe(this);
      else this.inView = true;
      this.syncMotion();
    }
    disconnectedCallback() {
      if (observer) observer.unobserve(this);
      this.inView = false;
      spinning.delete(this);
    }
    async initAssets() {
      const p = this.person;
      const frontFrames = positive(p.frontUrl ? p.frontFrames : p.profileFrames);
      const frontIndex = Math.min(frontFrames - 1, Math.max(0,
        Number.isInteger(p.frontFrame) ? p.frontFrame : Math.floor(frontFrames / 2)));
      const frontUrl = p.frontUrl || p.profileUrl;
      if (frontUrl) {
        try {
          this.front = await sheet(frontUrl, frontFrames, p.frontUrl ? p.frontColumns : p.profileColumns,
            p.frontUrl ? p.frontRows : p.profileRows, frontIndex);
          this.front.box = crop(this.front, [frontIndex]);
          this.showFront();
        } catch (_) { this.front = null; }
      }
      if (this.allowSpin && p.canSpin === true && p.spinUrl && positive(p.spinFrames) > 1) {
        try {
          const count = positive(p.spinFrames);
          this.spin = await sheet(p.spinUrl, count, p.spinColumns, p.spinRows, 0);
          this.spin.box = crop(this.spin, [0, Math.floor(count/4), Math.floor(count/2), Math.floor(3*count/4)]);
          if (!this.front) this.showFront();
          this.syncMotion();
        } catch (_) { this.spin = null; }
      }
      if (!this.front && !this.spin) {
        this.dataset.unavailable = 'true';
        const missing = node('span','rv-figure-fallback');
        missing.textContent = p.name || '';
        this.replaceChildren(missing);
      }
    }
    syncMotion() {
      if (!this.spin || !this.inView || !this.isConnected) {
        spinning.delete(this);
        return;
      }
      spinning.add(this);
      if (!reducedMotion.matches && !document.hidden && !tick) tick = requestAnimationFrame(animate);
    }
    showFront() {
      const still = this.front || this.spin;
      if (still) this.draw(still, still.firstFrame);
    }
    turn(now) {
      const index = Math.floor(now / 7500 * this.spin.count) % this.spin.count;
      this.draw(this.spin, index);
    }
    draw(asset, index) {
      if (this.lastAsset === asset && this.lastIndex === index) return;
      const [fx, fy] = frameRect(asset, index);
      const [x, y, w, h] = asset.box;
      const scale = Math.min(1, 640 / h);
      const dw = Math.max(1, Math.round(w * scale));
      const dh = Math.max(1, Math.round(h * scale));
      if (this.canvas.width !== dw || this.canvas.height !== dh) {
        this.canvas.width = dw;
        this.canvas.height = dh;
      }
      const ctx = this.canvas.getContext('2d');
      ctx.clearRect(0, 0, dw, dh);
      ctx.drawImage(asset.img, fx+x, fy+y, w, h, 0, 0, dw, dh);
      this.lastAsset = asset;
      this.lastIndex = index;
      this.dataset.ready = 'true';
    }
  }

  if (!customElements.get('raven-person-figure')) customElements.define('raven-person-figure', PersonFigure);

  function createFigure(person, {allowSpin = false} = {}) {
    const el = node('raven-person-figure', 'rv-person');
    el.person = person || {};
    el.allowSpin = allowSpin;
    el.setAttribute('aria-hidden', 'true');
    return el;
  }

  function mount(host, {people = {}, threads = [], openThread} = {}) {
    const root = node('div', 'rv-unread');
    const live = node('span', 'rv-unread-sr');
    live.setAttribute('role', 'status');
    live.setAttribute('aria-live', 'polite');
    root.append(live);
    for (const dir of ['groups','direct']) {
      const lane = node('section', 'rv-unread-lane');
      lane.dataset.lane = dir;
      lane.setAttribute('aria-label', dir === 'groups' ? 'Unread group messages' : 'Unread direct messages');
      root.append(lane);
    }
    host.append(root);
    let alive = true;
    let stopClickUntil = 0;
    const sequences = new Map();
    const buttons = new Map();
    let gestures = null;
    let frontIds = {};

    function figuresFor(thread) {
      const peopleInThread = (thread.memberIds || []).map(id => people[id]).filter(Boolean);
      return thread.kind === 'direct' ? peopleInThread.slice(0,1) : peopleInThread;
    }

    function makeButton(thread) {
      const button = node('button', 'rv-unread-person');
      button.type = 'button';
      button.dataset.threadId = thread.id;
      const title = thread.name || 'Conversation';
      const allMembers = figuresFor(thread);
      const groupNames = thread.kind === 'direct' ? '' : allMembers.map(p => p.name).filter(Boolean).join(', ');
      const label = [title, groupNames, thread.unreadCount + ' unread'].filter(Boolean).join(', ');
      button.setAttribute('aria-label', label);
      button.title = label;
      const cluster = node('span', 'rv-unread-cluster');
      const withArt = allMembers.filter(p => p.frontUrl || p.profileUrl);
      const members = withArt.length ? withArt : allMembers.slice(0, 1);
      const middle = (members.length - 1) / 2;
      members.forEach((person, i) => {
        const fig = createFigure(person);
        const depth = Math.abs(middle - i);
        fig.style.setProperty('--member-center', ((i+0.5)/members.length*100)+'%');
        fig.style.setProperty('--member-width', Math.min(100, (members.length>1?145:100) / members.length)+'%');
        fig.style.setProperty('--member-height', Math.max(72,100-depth*10)+'%');
        fig.style.zIndex = String(1+Math.round((middle-depth)*2));
        cluster.append(fig);
      });
      const caption = node('span', 'rv-unread-caption');
      caption.textContent = title;
      button.append(cluster, caption);
      button.addEventListener('click', ev => {
        if (ev.detail && performance.now() < stopClickUntil) return;
        if (typeof openThread === 'function') openThread(thread);
      });
      return button;
    }

    function renderLane(lane) {
      const side = lane.dataset.lane;
      const items = sequences.get(side) || [];
      const front = Math.max(0, items.findIndex(t => t.id === frontIds[side]));
      frontIds[side] = items[front] && items[front].id;
      const count = Math.min(4, items.length);
      const visible = new Set();
      for (let rank = 0; rank < count; rank++) {
        const thread = items[(front+rank)%items.length];
        visible.add(thread.id);
        let button = buttons.get(thread.id);
        if (!button) {
          button = makeButton(thread);
          buttons.set(thread.id,button);
        }
        if (button.parentNode !== lane) lane.append(button);
        const small = rank/(Math.max(count,3)-1);
        const direct = side === 'direct';
        const center = direct ? 20 : 73;
        const outer = direct ? 87 : 18;
        const position = rank === 0 ? center : center + (outer-center) * (count === 2 ? 0.78 : small);
        button.style.setProperty('--spot-x', position+'%');
        button.style.setProperty('--spot-feet', (rank===0 ? 0 : 12+24*small)+'%');
        button.style.setProperty('--spot-height', (rank===0?100:79-30*small)+'%');
        button.style.setProperty('--spot-width', ((thread.kind==='direct'?47:58)*(rank===0?1:0.8-small*0.17))+'%');
        button.style.zIndex = String(count-rank);
        button.dataset.front = String(rank===0);
      }
      for (const b of [...lane.children]) {
        if (b.matches('button') && !visible.has(b.dataset.threadId)) b.remove();
      }
      lane.hidden = !count;
    }

    function cycle(lane, step) {
      const side = lane.dataset.lane;
      const list = sequences.get(side);
      if (!list || list.length < 2) return;
      const old = list.findIndex(t=>t.id===frontIds[side]);
      const next = list[(old+step+list.length)%list.length];
      frontIds[side] = next.id;
      renderLane(lane);
      live.textContent = (next.name || 'Conversation') + ' is at the front';
    }

    for (const lane of root.querySelectorAll('.rv-unread-lane')) {
      lane.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0) return;
        stopClickUntil=0;
        gestures = {id:e.pointerId, lane, x:e.clientX, y:e.clientY, horizontal:false};
      });
      lane.addEventListener('pointermove', e => {
        if (!gestures || gestures.id !== e.pointerId || gestures.lane !== lane) return;
        const dx = e.clientX-gestures.x, dy=e.clientY-gestures.y;
        if (!gestures.horizontal && Math.abs(dx)>9 && Math.abs(dx)>Math.abs(dy)*1.25) {
          gestures.horizontal = true;
          lane.setPointerCapture(e.pointerId);
        }
      });
      lane.addEventListener('pointerup', e => {
        if (!gestures || gestures.id !== e.pointerId || gestures.lane !== lane) return;
        const dx=e.clientX-gestures.x, dy=e.clientY-gestures.y;
        const isSwipe = Math.abs(dx)>=24 && Math.abs(dx)>Math.abs(dy)*1.2;
        if (isSwipe || gestures.horizontal) stopClickUntil=performance.now()+380;
        if (isSwipe) {
          const outward = lane.dataset.lane==='direct' ? dx>0 : dx<0;
          cycle(lane,outward ? 1 : -1);
        }
        gestures=null;
      });
      lane.addEventListener('pointercancel', () => {gestures=null;});
      lane.addEventListener('lostpointercapture', e => {
        if (e.target === lane && gestures && gestures.id === e.pointerId) gestures=null;
      });
      lane.addEventListener('keydown', e => {
        if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const outward = lane.dataset.lane==='direct' ? e.key==='ArrowRight' : e.key==='ArrowLeft';
        cycle(lane,outward ? 1 : -1);
        const front = lane.querySelector('[data-front="true"]');
        if (front) front.focus();
      });
    }

    function update(next) {
      if (!alive) return;
      people = next.people || people;
      threads = next.threads || threads;
      // Preserve each line's current front across refresh/read; rebuilding also
      // refreshes labels and functions when the underlying thread object changes.
      for (const button of buttons.values()) button.remove();
      buttons.clear();
      const unread=threads.filter(t=>t && t.unreadCount>0);
      sequences.set('groups',unread.filter(t=>t.kind!=='direct'));
      sequences.set('direct',unread.filter(t=>t.kind==='direct'));
      for (const lane of root.querySelectorAll('.rv-unread-lane')) renderLane(lane);
      root.hidden=!unread.length;
    }

    update({people,threads});
    return {update,destroy() {alive=false; root.remove(); buttons.clear(); sequences.clear();}};
  }

  window.RavenUnread = {createFigure, mount};
})();

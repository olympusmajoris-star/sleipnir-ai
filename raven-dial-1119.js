/* =====================================================================
   RAVEN DIAL — screen module for studio-kit-1119.
   Faithful canvas port of the dial in the AsgardRaven custom widget
   (FlutterFlow export 2026-11-19; dial code identical to v60):
   _RvDialOverlayState, _RvDialMetrics, _RvTropicalGlassPainter,
   _RvDialRingPainter, _RvDialPointerPainter, _RvOptionPainter.
   Every number those painters use is a control. Defaults = the Dart.
   ===================================================================== */
(() => {
'use strict';
const K = window.StudioKit;
const { TAU, D2R, clamp, ease, wrap, rgb, rgba, mix, WHITE, scaleOf, blur, arc } = K;
let P = {};
const shapeMotion = [];
function motionSettings(i) {
  const keys = ['spinOn','period','dir','start','axis','axisX','axisY','axisZ','response','tilt','yaw','roll'];
  return Object.fromEntries(keys.map(k => [k, P['s' + i + '.' + k]]));
}
function motionState(i) { return shapeMotion[i] || (shapeMotion[i] = window.RavenMotion.create(motionSettings(i))); }
// The 4 glass shapes
const SHAPES = [
  { tab: 'Messages', kind: 'Sphere', pos: [-1.5, -204], color: '#169EFF', period: 22, start: 11.459, icon: .84, iconY: 0 },
  { tab: 'People', kind: 'Triangle', pos: [128, -157.5], color: '#887CFF', period: 24, start: -14.324, icon: .78, iconY: .065 },
  { tab: 'Calls', kind: 'Cube', pos: [109.5, 189.5], color: '#45DACA', period: 20, start: 20.054, icon: .84, iconY: 0 },
  { tab: 'Groups', kind: 'Hexagon', pos: [-126.5, 147.5], color: '#FFAC78', period: 23, start: -8.594, icon: .84, iconY: 0 },
];

const ST = { own: {}, angle: 0, hi: 0, ready: true, armed: false, confirmed: false, grab: false, insideTap: false, didTurn: false, active: null, prevA: null, travel: 0, drift: 0, origin: { x: 0, y: 0 }, grabAngle: 0, grabMode: 0, wasReady: false, idle: true, spin: 0, amb: 0, wob: 0, lastDetent: 0, closing: false, rise: { v: 0, mode: 'fwd', t0: performance.now(), from: 1 }, turn: { on: false, from: 0, to: 0, t0: 0 }, chose: null, dis: -1, disStay: false };
let G = { ty: 0 };
const touch = { x: 0, y: 0, tx: 0, ty: 0, press: 0 };
const layers = {};
function layer(name,draw) {
  const item=layers[name]||(layers[name]={canvas:document.createElement('canvas'),frame:-1});
  const scale=Math.min(2,window.devicePixelRatio||1),w=Math.round(K.W*scale),h=Math.round(K.H*scale);
  if(item.canvas.width!==w||item.canvas.height!==h){item.canvas.width=w;item.canvas.height=h;item.frame=-1;}
  if(item.frame!==K.frameId()){
    const x=item.canvas.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,w,h);x.setTransform(scale,0,0,scale,0,0);x.filter='none';x.globalAlpha=1;
    draw(x);item.frame=K.frameId();
  }
  return item.canvas;
}
function annulus(c, inner, outer) { const p = new Path2D(); p.arc(c.x, c.y, outer, 0, TAU); p.moveTo(c.x + inner, c.y); p.arc(c.x, c.y, inner, 0, TAU); return p; }
/* ---------- geometry ---------- */
const appFrame = () => P['app.frame'] && window.StudioAppCurrent ? window.StudioAppCurrent.frame : null;
function metrics() {
  const F = appFrame(), W = K.W, H = F ? F.h : K.H, Y = F ? F.y : 0;
  const glassTop = Y + H * P['glass.top'];
  const glassBottom = Math.max(glassTop + 1, Y + H - 8);
  const available = Math.max(1, glassBottom - glassTop - 32);
  const unit = clamp(Math.min((W - 38) / 340, available / 505), .1, 1.25);
  const minY = glassTop + 250 * unit + 8, maxY = glassBottom - 248 * unit - 8;
  const mid = (glassTop + glassBottom) / 2;
  const cy = (maxY < minY ? mid : clamp(mid, minY, maxY)) + P['dial.y'] * unit;
  const cx = W / 2 + P['dial.x'] * unit;
  const m = { unit, glassTop: F ? Y + H * P['app.glassTop'] : glassTop, glassBottom: F ? Y + H : glassBottom, glassLeft: P['glass.side'], glassRight: W - P['glass.side'], cx, cy, radius: P['dial.size'] * unit, thickness: P['dial.thickness'] * unit };
  m.st = SHAPES.map((_, i) => ({ x: cx + P['s' + i + '.x'] * unit, y: cy + P['s' + i + '.y'] * unit, size: P['s' + i + '.size'] * unit }));
  m.angles = SHAPES.map((_, i) => Math.atan2(P['s' + i + '.y'], P['s' + i + '.x']));
  return m;
}
function live(i) { return P['stop' + i + '.on'] !== false; }
function liveList() { const l = [0, 1, 2, 3].filter(live); return l.length ? l : [0]; }
function nearest(m, a) { let best = liveList()[0], dist = Infinity; liveList().forEach(i => { const d = Math.abs(wrap(a - m.angles[i])); if (d < dist) { dist = d; best = i; } }); return best; }
function restAngle(m) { return m.angles[ST.hi] + (ST.rest ? P['rest.offset'] * D2R : 0); }
function alignment(m, a, i) { const d = Math.abs(wrap(a - m.angles[i])); const t = clamp(1 - d / (P['feel.alignZone'] * D2R), 0, 1); return t * t * (3 - 2 * t); }
function headingColor(m, a) {
  const L = liveList().slice().sort((p, q) => ((m.angles[p] % TAU) + TAU) % TAU - ((m.angles[q] % TAU) + TAU) % TAU), n = L.length;
  if (n < 2) return rgb(P['s' + L[0] + '.color']);
  for (let j = 0; j < n; j++) {
    const i = L[j], nx = L[(j + 1) % n];
    const span = ((m.angles[nx] - m.angles[i]) % TAU + TAU) % TAU || TAU;
    const travel = ((a - m.angles[i]) % TAU + TAU) % TAU;
    if (travel <= span) { const f = travel / span, t = f * f * (3 - 2 * f); return mix(P['s' + i + '.color'], P['s' + nx + '.color'], t); }
  }
  return rgb(P['s' + nearest(m, a) + '.color']);
}
function ringPoint(c, lx, ly, a) { return { x: c.x + lx * Math.cos(a) - ly * Math.sin(a), y: c.y + lx * Math.sin(a) + ly * Math.cos(a) }; }
function pose() {
  if (!P['wobble.on']) return [1, 0, 0, 1];
  const w = ST.wob;
  const ax = P['wobble.x'] * D2R * Math.sin(w * .50), ay = P['wobble.y'] * D2R * Math.cos(w * .385), az = P['wobble.z'] * D2R * Math.sin(w * .25);
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
  return [cy * cz, cx * sz + sx * sy * cz, -cy * sz, cx * cz - sx * sy * sz]; // a,b,c,d of Rx·Ry·Rz
}


/* ---------- glass panel (_RvTropicalGlassPainter) ---------- */
// Two families of light filaments intersect exactly at the luminous points.
// Draw to the clipped glass layer, behind all text, symbols and controls.
function projectLight(ctx,m,phase) {
  const amount=P['glass.mesh'];
  if(amount<=0)return;
  const f=window.RavenGlass.projection(phase,Math.max(0,ST.dis),P['glass.afterglow']);
  if(f.light<=0)return;
  const r=m.radius*f.radius, color=P['glass.lightColor'];
  if(r<=0)return;
  ctx.save();ctx.translate(m.cx,m.cy);ctx.transform(...pose(),0,0);
  ctx.globalAlpha*=amount*f.light;
  ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.clip();
  const ink=ctx.createRadialGradient(0,0,0,0,0,r);
  for(const [k,a] of [[0,0],[.33,0],[.53,.28],[.86,.76],[1,1]])ink.addColorStop(k,rgba(color,a));
  const step=r/P['glass.density'],pitch=step*.48;
  ctx.beginPath();
  const limit=Math.ceil(1.15*r/(2*pitch));
  for(let i=-limit;i<=limit;i++)for(const sign of [-1,1]){
    const y=i*pitch*2;
    ctx.moveTo(-r,y-sign*r*.48);ctx.lineTo(r,y+sign*r*.48);
  }
  ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha*=.72;ctx.lineWidth=.68;ctx.stroke();ctx.restore();
  ctx.fillStyle=ink;
  for(let j=-Math.ceil(r/pitch);j<=r/pitch;j++){
    for(let i=-Math.ceil(r/step);i<=r/step;i++){
      if((i+j)%2)continue;
      const x=i*step,y=j*pitch,d2=x*x+y*y;
      if(d2>r*r||d2<.11*r*r)continue;
      // Stable phases keep the nodes on their intersections during a drag.
      const k=.5+.5*Math.sin(i*7.14+j*3.38+ST.amb*1.32);
      const size=.82+k*k*1.65;
      ctx.fillRect(x-size/2,y-size/2,size,size);
      if(k>.81)ctx.fillRect(x-2.6,y-.3,5.2,.6);
    }
  }
  if(f.flash>0){
    ctx.globalAlpha*=f.flash;ctx.strokeStyle=color;
    ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.lineWidth=2.4;ctx.stroke();
    ctx.lineWidth=9;ctx.globalAlpha*=.16;ctx.stroke();
  }
  ctx.restore();
}

/* ---------- glass panel (_RvTropicalGlassPainter) ---------- */
function drawGlass(ctx, m, t, entrance) {
  if (!P['glass.on']) return;
  if((P['bg.mode']!=='camera'||P['glass.liveEffects']||K.staticGlassDemo?.(P))&&entrance.progress>=1)window.RavenGlass.surface(ctx, m, P, entrance, touch);
  const L = m.glassLeft, T = m.glassTop, R = m.glassRight, B = m.glassBottom, w = R - L;
  const pale = P['ring.pale'], blue = P['ring.blue'], e = P['glass.edge'];
  const h=B-T, radius=Math.min(P['glass.round'],w/2,h/2), fullBleed=L===0&&R===K.W&&(B===K.H||appFrame())&&radius===0;
  if (w<=0||h<=0) return;
  ctx.save();ctx.beginPath();ctx.roundRect(L,T,w,h,radius);ctx.clip();
  // Shading stays inside the pane. Full-bleed glass has only an exposed
  // top edge; the sides and bottom meet the phone viewport.
  const gradient=(x0,y0,x1,y1,stops)=>{
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    stops.forEach(([k,color,a])=>g.addColorStop(k,rgba(color,a*(entrance.progress<1?Math.max(.75,t):t))));
    return g;
  };
  if(P['bg.mode']==='camera'&&((!P['glass.liveEffects']&&!K.staticGlassDemo?.(P))||entrance.progress<1)){
    const tint=P['glass.tintStrength'], color=P['glass.tint'];
    ctx.fillStyle=gradient(L,T,R,T+h*.46,[[0,color,tint*1.4],[.24,color,tint*.56],[.48,color,tint*.19],[.9,color,tint*.46],[1,color,tint*.74]]);
    ctx.fillRect(L,T,w,h);
  }
  const edge=e*P['glass.glint'];
  const bevelDepth=fullBleed?8:22;
  ctx.fillStyle=gradient(L,T,L,T+bevelDepth,[[0,'#FFFFFF',edge*.47],[.12,'#153B49',edge*.24],[.32,pale,edge*.16],[1,pale,0]]);
  ctx.fillRect(L,T,w,bevelDepth);
  ctx.fillStyle=gradient(L,T,R,T+h*.32,[[0,pale,0],[.16,pale,.012],[.23,pale,.049],[.234,pale,.016],[.39,pale,0],[.77,pale,0],[.91,pale,.027],[1,pale,0]]);
  ctx.fillRect(L,T,w,h);
  ctx.strokeStyle=gradient(L,T,R,T+30,[[0,pale,edge*.9],[.17,'#FFFFFF',edge],[.45,pale,edge*.38],[.64,blue,edge*.62],[.90,'#FFFFFF',edge*.9],[1,pale,edge*.55]]);
  ctx.lineWidth=P['glass.width']*(fullBleed?1.65:3.1);
  if(fullBleed){ctx.beginPath();ctx.moveTo(L,T+.7);ctx.lineTo(R,T+.7);ctx.stroke();}
  else {ctx.beginPath();ctx.roundRect(L,T,w,h,radius);ctx.stroke();ctx.strokeStyle=gradient(L,T,L,B,[[0,pale,edge*.18],[.23,blue,edge*.02],[.76,blue,edge*.025],[1,pale,edge*.11]]);ctx.lineWidth=7;ctx.stroke();}
  const a=L+Math.min(radius+4,w*.1),b=L+w*P['glass.shineLen'];
  if(b>a){
    const shine=P['glass.shine'];
    ctx.lineWidth=1.2;ctx.strokeStyle=gradient(a,T,b,T,[[0,'#FFFFFF',0],[.26,'#FFFFFF',shine],[.61,pale,shine*.79],[1,pale,0]]);
    ctx.beginPath();ctx.moveTo(a,T+1.1);ctx.lineTo(b,T+1.1);ctx.stroke();
  }
  if(entrance.progress<1&&entrance.progress>0){
    ctx.save();ctx.globalAlpha=clamp(.9*P['glass.sweep'],0,1)*(1-window.RavenGlass.ease((entrance.progress-.86)/.14,'smooth'));ctx.strokeStyle='#dff8ff';ctx.lineWidth=2;
    ctx.shadowColor='#a2e5ff';ctx.shadowBlur=4;
    ctx.beginPath();ctx.moveTo(L,T+1);ctx.lineTo(R,T+1);ctx.stroke();ctx.restore();
  }
  if(P['app.grid']&&P['glass.project']&&G.dialEntry?.alpha>0){
    const de=G.dialEntry;
    ctx.translate(de.x-entrance.x,de.y-entrance.y);
    ctx.globalAlpha*=clamp(de.alpha,0,1);
    ctx.save();ctx.translate(m.cx,m.cy);ctx.rotate(de.rotation);ctx.scale(de.scale,de.scale);ctx.translate(-m.cx,-m.cy);
    const signal=de.style==='sideTurn'?window.RavenGlass.connection(de.progress):null;
    if(signal||de.style==='blueprint'||de.style==='instant'||de.progress===1)projectLight(ctx,m,signal?signal.field:de.progress);
    ctx.restore();
    ctx.globalAlpha*=signal?signal.text:clamp(de.progress*2,0,1);
    const peak=signal?signal.pulse*P['dial.entry.connection']:0;
    // Light from the projected ring and the four symbols falls on the pane.
    const halo=(x,y,r,color,opacity)=>{
      if(r<=0)return;
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,rgba(color,opacity*t));g.addColorStop(1,rgba(color,0));
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    };
    for(const [i,spot] of m.st.entries())if(live(i))halo(spot.x,spot.y,spot.size*.93,pale,.075+.23*peak);
    const r=m.radius, ring=ctx.createRadialGradient(m.cx,m.cy,r*.72,m.cx,m.cy,r*1.3);
    ring.addColorStop(0,rgba(blue,0));ring.addColorStop(.47,rgba(blue,(.17+.24*peak)*t));ring.addColorStop(1,rgba(blue,0));
    ctx.fillStyle=ring;ctx.fillRect(m.cx-1.3*r,m.cy-1.3*r,2.6*r,2.6*r);
  }
  ctx.restore();
}

/* ---------- ring (_RvDialRingPainter) ---------- */
// Per-ring motion (studio addition 1120). 'follow' = the Dart behaviour:
// the ring moves with the main idle spin and with your finger.
const RING_MOTION = ['band1', 'band2', 'band3', 'ticks', 'contours', 'inner'];
function ringPhase(m, k, phase) {
  const mode = P[k + '.mode'] || 'follow';
  if (mode === 'follow') return phase;
  const ref = P[k + '.turnWith'] ? ST.angle : (m.angles[0] || 0);
  return ref + (mode === 'own' ? (ST.own[k] || 0) : 0);
}
function bandList(m, phase) {
  const u = m.thickness / 32, out = [];
  for (let k = 0; k < 3; k++) out.push({ index:k, rr: m.radius + (k - 1) * P['bands.gap'] * u, start: ringPhase(m, 'band' + (k + 1), phase) + P['bands.start' + (k + 1)] * D2R, sweep: P['bands.len' + (k + 1)] * D2R });
  return out;
}
function drawInnerCircle(ctx, c, m, phase, u, t) {
  if (!P['inner.on'] || t <= 0) return;
  const rr = m.radius - P['inner.inset'] * u; if (rr <= 1) return;
  const n = Math.max(3, Math.round(P['inner.count'])), step = TAU / n, a0 = ringPhase(m, 'inner', phase);
  const alpha = P['inner.opacity'] * t, col = P['inner.color'];
  const pass = (glow, a) => {
    if (a <= 0) return;
    ctx.save(); if (glow > 0) blur(ctx, glow * u);
    if (P['inner.style'] === 'dashes') {
      const len = step * clamp(P['inner.dashLen'], .02, .98);
      ctx.lineWidth = Math.max(.1, P['inner.width'] * u); ctx.lineCap = P['inner.round'] ? 'round' : 'butt'; ctx.strokeStyle = rgba(col, a);
      ctx.beginPath(); for (let i = 0; i < n; i++) { const s = a0 + i * step - len / 2; ctx.moveTo(c.x + Math.cos(s) * rr, c.y + Math.sin(s) * rr); ctx.arc(c.x, c.y, rr, s, s + len); } ctx.stroke();
    } else {
      const d = Math.max(.1, P['inner.dot'] * u); ctx.fillStyle = rgba(col, a);
      ctx.beginPath(); for (let i = 0; i < n; i++) { const s = a0 + i * step, x = c.x + Math.cos(s) * rr, y = c.y + Math.sin(s) * rr; ctx.moveTo(x + d, y); ctx.arc(x, y, d, 0, TAU); } ctx.fill();
    }
    ctx.restore();
  };
  pass(P['inner.glow'], alpha * P['inner.glowStrength']);
  pass(0, alpha);
}
function sideTurn(ctx,x,y,extent,index,icon=false) {
  const entry=G.dialEntry;
  if(entry.style!=='sideTurn'||entry.progress>=1)return;
  const pose=window.RavenGlass.sidePose(P,entry.progress,index,icon);
  // All rings, stops and badges are parts of the same incoming disk.
  // Project them about one common axis and give them identical travel.
  const center=G.entranceAxis??x, distance=G.entranceDistance??(K.W-x+extent*.18+12);
  ctx.translate(center+distance*pose.travel,y);
  ctx.scale(pose.face,1);ctx.translate(-center,-y);
  ctx.globalAlpha*=pose.alpha;
  return pose;
}
function drawRing(ctx, m, reveal) {
  const u = m.thickness / 32, t = ease(clamp(reveal, 0, 1)); if (t <= 0) return;
  const c = { x: m.cx, y: m.cy }, radius = m.radius;
  const phase = ST.angle + ST.spin;
  const rear = { x: c.x + P['depth.x'] * u, y: c.y + P['depth.y'] * u };
  const blue = P['ring.blue'], pale = P['ring.pale'];
  const A = (p, r, s, sw, w, col, a, glow) => arc(ctx, p, r, s, sw * t, w * u, col, a * t, (glow || 0) * u);
  if (P['contours.on']) for (const d of [-1, 1]) {
    ctx.save();sideTurn(ctx,c.x,c.y,radius,d<0?0:2);
    const rr = radius + d * P['contours.offset'] * u, gap = P['contours.backGap'] * D2R;
    A(rear, rr, ringPhase(m, 'contours', phase) + gap / 2, TAU - gap, P['contours.backWidth'], blue, P['contours.backOpacity']);
    A(c, rr, 0, TAU, P['contours.frontWidth'], blue, P['contours.frontOpacity']);
    ctx.restore();
  }
  const bands = bandList(m, phase);
  for (const b of bands) {
    const { rr, start, sweep } = b;
    ctx.save();
    const yaw=sideTurn(ctx,c.x,c.y,radius,b.index);
    const rail=yaw?{x:rear.x+4*u*yaw.depth/yaw.face,y:rear.y}:rear;
    if (P['bands.on']) {
      A(c, rr, start, sweep, P['bands.width'], blue, P['bands.glowOpacity'], P['bands.glow']);
      A(c, rr, start, sweep, P['bands.bodyWidth'], blue, P['bands.bodyOpacity']);
    }
    if (P['edges.on']) {
      A(c, rr - P['edges.offset'] * u, start, sweep, P['edges.innerWidth'], pale, P['edges.innerOpacity']);
      A(c, rr + P['edges.offset'] * u, start, sweep, P['edges.outerWidth'], blue, P['edges.outerOpacity']);
    }
    if (P['streak.on']) A(c, rr, start + P['streak.offset'] * D2R, sweep * P['streak.len'], P['streak.width'], P['streak.color'], P['streak.opacity']);
    if (P['depth.on']) A(rail, rr, start, sweep, P['depth.railWidth'], blue, P['depth.railOpacity']);
    if (P['depth.on'] && P['depth.links'] && P['depth.linkWidth'] > 0) {
      ctx.save(); ctx.lineWidth = P['depth.linkWidth'] * u; ctx.strokeStyle = rgba(pale, P['depth.linkOpacity'] * t);
      for (const a of [start, start + sweep]) { const vx = Math.cos(a), vy = Math.sin(a); ctx.beginPath(); ctx.moveTo(c.x + vx * rr, c.y + vy * rr); ctx.lineTo(rail.x + vx * rr, rail.y + vy * rr); ctx.stroke(); }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.save();sideTurn(ctx,c.x,c.y,radius,0);
  if (P['bearing.on']) A(c, radius - P['bearing.inset'] * u, 0, TAU, P['bearing.width'], blue, P['bearing.opacity']);
  drawInnerCircle(ctx, c, m, phase, u, t);
  ctx.restore();ctx.save();sideTurn(ctx,c.x,c.y,radius,2);
  if (P['ticks.on']) {
    const n = Math.max(1, Math.round(P['ticks.count'])), every = Math.max(1, Math.round(P['ticks.majorEvery'])), rr = radius + P['ticks.offset'] * u;
    const tp = ringPhase(m, 'ticks', P['ticks.turn'] ? phase : 0);
    ctx.save();
    for (let i = 0; i < n; i++) {
      const a = tp + i * TAU / n, vx = Math.cos(a), vy = Math.sin(a), major = i % every === 0;
      const len = (major ? P['ticks.majorLen'] : P['ticks.minorLen']) * u, w = (major ? P['ticks.majorWidth'] : P['ticks.minorWidth']) * u;
      if (w <= 0 || len <= 0) continue;
      ctx.lineWidth = w; ctx.strokeStyle = rgba(major ? pale : blue, (major ? P['ticks.majorOpacity'] : P['ticks.minorOpacity']) * t);
      ctx.beginPath(); ctx.moveTo(c.x + vx * rr, c.y + vy * rr); ctx.lineTo(c.x + vx * (rr - len), c.y + vy * (rr - len)); ctx.stroke();
    }
    ctx.restore();
  }
  if (P['markers.on']) for (let i = 0; i < 4; i++) {
    if (!live(i)) continue;
    const a = m.angles[i], e = alignment(m, ST.angle, i), half = P['markers.len'] * D2R / 2;
    A(c, radius - P['markers.inset'] * u, a - half, half * 2, P['markers.width'], P['s' + i + '.color'], P['markers.base'] + P['markers.boost'] * e);
  }
  if (P['grab.on'] && (ST.grab || P['grab.show'])) { const half = P['grab.len'] * D2R / 2; A(c, radius + P['grab.offset'] * u, phase - half, half * 2, P['grab.width'], pale, P['grab.opacity']); }
  if(touch.press>.001&&P['feel.touchLight']>0){const a=Math.atan2(touch.y*K.H,touch.x*K.W);A(c,radius,a-.16,.32,P['feel.touchWidth'],pale,touch.press*P['feel.touchLight'],P['feel.touchGlow']);}
  ctx.restore();G.bands = bands; G.phase = phase; G.rear = rear;
}

/* ---------- pointer (_RvDialPointerPainter) ---------- */
function groovePaths(m) {
  const c = { x: m.cx, y: m.cy }, th = m.thickness, inner = m.radius - th / 2, outer = m.radius + th / 2, rail = th * .075, a0 = ST.angle;
  const slots = [];
  for (const sign of [-1, 1]) {
    const a = { x: inner + rail, y: sign * th * P['grooves.spread'] }, b = { x: outer - rail, y: sign * th * P['grooves.tip'] };
    const dx = b.x - a.x, dy = b.y - a.y, dl = Math.hypot(dx, dy) || 1, k = th * P['grooves.slot'];
    const nx = -dy / dl * k, ny = dx / dl * k;
    const pts = [[a.x + nx, a.y + ny], [b.x + nx, b.y + ny], [b.x - nx, b.y - ny], [a.x - nx, a.y - ny]].map(p => ringPoint(c, p[0], p[1], a0));
    slots.push(pts);
  }
  return { slots, clip: annulus(c, inner + rail, outer - rail) };
}
function drawPointer(ctx, m) {
  const c = { x: m.cx, y: m.cy }, th = m.thickness, inner = m.radius - th / 2, outer = m.radius + th / 2, rail = th * .075, a0 = ST.angle;
  if (P['grooves.on']) {
    const gp = groovePaths(m);
    ctx.save(); ctx.clip(gp.clip, 'evenodd'); ctx.fillStyle = rgba(P['grooves.color'], P['grooves.opacity']);
    for (const s of gp.slots) { ctx.beginPath(); s.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  if (P['arrow.on']) {
    const s = P['arrow.size'];
    const pts = [ringPoint(c, inner + rail * 2, -th * s, a0), ringPoint(c, outer - rail * 1.5, 0, a0), ringPoint(c, inner + rail * 2, th * s, a0)];
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = P['arrow.width']; ctx.strokeStyle = rgba(P['arrow.color'], P['arrow.opacity']);
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.lineTo(pts[1].x, pts[1].y); ctx.lineTo(pts[2].x, pts[2].y); ctx.stroke(); ctx.restore();
    G.arrow = pts;
  }
  if (P['pticks.on']) {
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      if (!live(i)) continue;
      const al = alignment(m, a0, i), half = P['pticks.len'] * D2R / 2;
      ctx.lineWidth = P['pticks.width'] + al * P['pticks.widthBoost']; ctx.strokeStyle = rgba(P['ring.blue'], P['pticks.opacity'] + al * P['pticks.boost']);
      ctx.beginPath(); ctx.arc(c.x, c.y, outer + th * P['pticks.offset'], m.angles[i] - half, m.angles[i] + half); ctx.stroke();
    }
    ctx.restore();
  }
  const marker = ringPoint(c, inner - th * P['dot.inset'], 0, a0), dot = th * P['dot.size'];
  G.marker = marker; G.dot = dot;
  if (P['dot.on'] && dot > 0) {
    const level = alignment(m, a0, nearest(m, a0));
    const heading = P['dot.colorMode'] === 'fixed' ? rgb(P['dot.color']) : headingColor(m, a0);
    ctx.save(); blur(ctx, dot * P['dot.glow']); ctx.fillStyle = rgba(heading, P['dot.glowBase'] + P['dot.glowBoost'] * level);
    ctx.beginPath(); ctx.arc(marker.x, marker.y, dot, 0, TAU); ctx.fill(); ctx.restore();
    const gx = marker.x - dot * .2, gy = marker.y - dot * .3, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, dot * 1.35);
    g.addColorStop(0, rgba(WHITE, .90)); g.addColorStop(.34, rgba(mix(heading, WHITE, .5), .98)); g.addColorStop(1, rgba(heading, .98));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(marker.x, marker.y, dot, 0, TAU); ctx.fill();
  }
}

/* ---------- center text ---------- */
function drawText(ctx, m, rv) {
  const u = m.unit, op = clamp((rv - P['text.fade']) / Math.max(.01, 1 - P['text.fade']), 0, 1);
  let y = m.cy + P['text.y'] * u; const cx = m.cx; G.text = {};
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const line = (key, txt, size, weight, color, alpha, spacing, shadow) => {
    ctx.font = `${weight} ${size}px Roboto`; try { ctx.letterSpacing = spacing + 'px'; } catch (e) {}
    const w = ctx.measureText(txt).width, h = size * 1.171875;
    G.text[key] = { x: cx - w / 2 - 2, y, w: w + 4, h };
    if (op > 0 && alpha > 0) {
      ctx.save();
      if (shadow) { ctx.shadowColor = rgba(shadow.color, op); ctx.shadowBlur = 2 * (shadow.blur * .57735 + .5) * scaleOf(ctx); }
      ctx.fillStyle = rgba(color, alpha * op); ctx.fillText(txt, cx, y + size * .927734); ctx.restore();
    }
    y += h;
  };
  if (P['raven.on']) { line('raven', P['raven.text'], P['raven.size'] * u, P['raven.weight'], P['raven.color'], P['raven.opacity'], P['raven.spacing']); y += P['text.gap1'] * u; }
  const glow = P['title.glowOn'] && P['title.glowBlur'] > 0 ? { color: P['title.glowShape'] ? P['s' + ST.hi + '.color'] : P['title.glowColor'], blur: P['title.glowBlur'] } : null;
  line('title', ST.rest ? P['rest.title'] : P['stop' + ST.hi + '.name'], P['title.size'] * u, P['title.weight'], P['title.color'], 1, P['title.spacing'], glow);
  y += P['text.gap2'] * u;
  if (P['hint.on']) line('hint', ST.confirmed ? P['hint.done'] : ST.rest ? P['hint.rest'] : (ST.ready ? P['hint.ready'] : P['hint.turning']), P['hint.size'] * u, P['hint.weight'], P['hint.color'], 1, 0);
  ctx.restore();
}

/* ---------- glass shapes (_RvOptionPainter) ---------- */
const VERTS = [
  null,
  [[0, -.47, 0], ...[0, 1, 2].map(i => [.48 * Math.cos(Math.PI / 6 + i * TAU / 3), .33, .48 * Math.sin(Math.PI / 6 + i * TAU / 3)])],
  [[-.305, -.305, -.305], [.305, -.305, -.305], [.305, .305, -.305], [-.305, .305, -.305], [-.305, -.305, .305], [.305, -.305, .305], [.305, .305, .305], [-.305, .305, .305]],
  [...[-.30, .30].flatMap(z => [0, 1, 2, 3, 4, 5].map(i => [.40 * Math.cos(i * Math.PI / 3), .40 * Math.sin(i * Math.PI / 3), z]))],
];
const FACES = [null, [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]], [[0, 5, 4, 3, 2, 1], [6, 7, 8, 9, 10, 11], ...[0, 1, 2, 3, 4, 5].map(i => [i, (i + 1) % 6, (i + 1) % 6 + 6, i + 6])]];
function iconPaths(i) {
  const P2 = () => new Path2D(), circ = (x, y, r) => { const p = P2(); p.arc(x, y, r, 0, TAU); return p; };
  if (i === 0) { const p = P2(); p.moveTo(-.15, -.12); p.lineTo(.15, -.12); p.quadraticCurveTo(.17, -.12, .17, -.10); p.lineTo(.17, .085); p.quadraticCurveTo(.17, .105, .15, .105); p.lineTo(-.065, .105); p.lineTo(-.17, .18); p.lineTo(-.17, -.10); p.quadraticCurveTo(-.17, -.12, -.15, -.12); p.closePath(); return [p]; }
  if (i === 1) { const a = P2(); a.moveTo(-.16, .11); a.quadraticCurveTo(-.16, -.005, -.055, -.005); a.quadraticCurveTo(.055, -.005, .055, .11); a.closePath(); const b = P2(); b.moveTo(.065, .015); b.quadraticCurveTo(.18, -.002, .18, .11); b.lineTo(.095, .11); return [circ(-.055, -.095, .052), circ(.105, -.07, .042), a, b]; }
  if (i === 2) { const p = P2(); p.moveTo(-.15, -.17); p.lineTo(-.075, -.185); p.lineTo(-.025, -.065); p.lineTo(-.08, -.02); p.quadraticCurveTo(-.035, .06, .05, .10); p.lineTo(.105, .04); p.lineTo(.205, .09); p.lineTo(.195, .17); p.quadraticCurveTo(.17, .215, .09, .195); p.quadraticCurveTo(-.15, .13, -.19, -.075); p.quadraticCurveTo(-.21, -.145, -.15, -.17); p.closePath(); return [p]; }
  const a = P2(); a.moveTo(-.095, .14); a.quadraticCurveTo(-.095, .005, 0, .005); a.quadraticCurveTo(.095, .005, .095, .14); a.closePath();
  const l = P2(); l.moveTo(-.13, .035); l.quadraticCurveTo(-.225, .02, -.225, .13); l.lineTo(-.13, .13);
  const r = P2(); r.moveTo(.13, .035); r.quadraticCurveTo(.225, .02, .225, .13); r.lineTo(.13, .13);
  return [circ(0, -.105, .055), circ(-.145, -.06, .038), circ(.145, -.06, .038), a, l, r];
}
const ICONS = [0, 1, 2, 3].map(iconPaths);
ICONS.tag = (() => { const p = new Path2D(); p.moveTo(-.21, 0); p.lineTo(-.085, -.135); p.lineTo(.19, -.135); p.lineTo(.19, .135); p.lineTo(-.085, .135); p.closePath(); const h = new Path2D(); h.arc(-.075, 0, .034, 0, TAU); const s = new Path2D(); s.moveTo(.035, -.07); s.lineTo(.035, .07); s.moveTo(.085, -.045); s.quadraticCurveTo(.035, -.075, .005, -.04); s.quadraticCurveTo(-.01, -.01, .04, 0); s.quadraticCurveTo(.09, .012, .072, .045); s.quadraticCurveTo(.045, .075, -.005, .05); return [p, h, s]; })();
const ICON_KEYS = { chat: 0, people: 1, phone: 2, group: 3, tag: 'tag' };
function iconOf(i) { const k = P['stop' + i + '.icon']; return k === 'none' ? [] : ICONS[k in ICON_KEYS ? ICON_KEYS[k] : i]; }
function hull(pts) {
  const s = pts.slice().sort((a, b) => a.x === b.x ? a.y - b.y : a.x - b.x);
  const cr = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const lo = [], up = [];
  for (const p of s) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of s.slice().reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}
function polyPath(pts) { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)); p.closePath(); return p; }
function drawIcon(ctx, i, ox, oy, size, e, color) {
  const S = k => P['s' + i + '.' + k];
  if (!S('iconOn')) return;
  ctx.save();
  ctx.translate(ox + size / 2 + S('iconX') * size, oy + size / 2 + S('iconY') * size);
  const k = size * S('iconSize'); ctx.scale(k, k);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const lw = S('iconLine');
  for (const p of iconOf(i)) {
    ctx.lineWidth = .043 * lw; ctx.strokeStyle = rgba(mix(color, '#25465C', .58), .80); ctx.stroke(p);
    if (S('iconGlow') > 0) { ctx.save(); ctx.lineWidth = .035 * lw; ctx.strokeStyle = rgba(color, Math.min(1, .75 * S('iconGlow'))); blur(ctx, .045 * S('iconGlow')); ctx.stroke(p); ctx.restore(); }
    ctx.lineWidth = .027 * lw; ctx.strokeStyle = rgba(S('iconCore'), .98); ctx.stroke(p);
  }
  ctx.restore();
}
function drawShape(ctx, i, ox, oy, size, e, phase) {
  const S = k => P['s' + i + '.' + k];
  e = clamp(e, 0, 1); const color = rgb(S('color')), boost = S('glowBoost');
  const state = motionState(i), settings = motionSettings(i);
  const rot = v => window.RavenMotion.rotate(state, settings, v);
  const proj = v => { const p = rot(v), per = 4 / (4 - p[2]), sc = size * .94; return { x: ox + size / 2 + p[0] * sc * per, y: oy + size / 2 + p[1] * sc * per, z: p[2] }; };
  if (i === 0) {
    const c = { x: ox + size / 2, y: oy + size / 2 }, r = size * S('r');
    ctx.save(); ctx.lineWidth = S('glowWidth') * (3 + e * boost) / 3; ctx.strokeStyle = rgba(color, S('glowOpacity')); blur(ctx, S('glowBlur') + 2 * e * boost);
    ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); ctx.restore();
    const gx = c.x - r * .30, gy = c.y - r * .39, g = ctx.createRadialGradient(gx, gy, 0, gx, gy, r * 1.42), f = S('fill');
    g.addColorStop(0, rgba('#7BCBFF', .16 * f)); g.addColorStop(.28, rgba(color, .09 * f)); g.addColorStop(.72, rgba('#0344B8', .06 * f)); g.addColorStop(1, rgba(color, .18 * f));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.fill();
    const seams = front => {
      if (!S('seams')) return;
      for (const off of [0, Math.PI * .57]) {
        ctx.beginPath(); let started = false;
        for (let k = 0; k <= 96; k++) {
          const a = k * TAU / 96, rr = S('r');
          const p = proj([rr * Math.cos(a) * Math.cos(off), rr * Math.sin(a), rr * Math.cos(a) * Math.sin(off)]);
          if ((p.z >= 0) === front) { if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y); } else started = false;
        }
        ctx.lineWidth = front ? .85 : .6; ctx.strokeStyle = rgba(mix(color, WHITE, .45), front ? .25 : .17); ctx.stroke();
      }
    };
    seams(false); drawIcon(ctx, i, ox, oy, size, e, color); seams(true);
    const lg = ctx.createLinearGradient(c.x - r, c.y - r, c.x + r, c.y + r), ed = S('edge');
    lg.addColorStop(0, rgba('#F0FFFF', ed)); lg.addColorStop(.6, rgba(color, .83 * ed)); lg.addColorStop(1, rgba('#C8F8FF', ed));
    ctx.save(); ctx.lineWidth = 1.8 + e * .5; ctx.strokeStyle = lg; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); ctx.restore();
    if (S('arc')) { ctx.save(); ctx.lineWidth = 2.3; ctx.lineCap = 'round'; ctx.strokeStyle = rgba(WHITE, .48); ctx.beginPath(); ctx.arc(c.x, c.y, r * .94, -Math.PI * .91, -Math.PI * .91 + Math.PI * .55); ctx.stroke(); ctx.restore(); }
    if (S('glint')) { const gl = { x: c.x + rot([0,0,1])[0] * r * .18 - r * .30, y: c.y - r * .49 }; ctx.save(); ctx.fillStyle = rgba(WHITE, .23); blur(ctx, r * .08); ctx.beginPath(); ctx.ellipse(gl.x, gl.y, r * .20, r * .08, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    return;
  }
  const pale = mix(color, WHITE, .72), deep = mix(color, '#1D314A', .40);
  const sw = S('w'), sh = S('h'), sd = S('d');
  const verts = VERTS[i].map(v => [v[0] * sw, v[1] * sh, v[2] * sd]);
  const pts = verts.map(proj);
  const hp = hull(pts), hullP = polyPath(hp);
  const xs = hp.map(p => p.x), ys = hp.map(p => p.y), bx = Math.min(...xs), by = Math.min(...ys), bw = Math.max(...xs) - bx, bh = Math.max(...ys) - by;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = S('glowWidth') + e * 1.4 * boost; ctx.strokeStyle = rgba(color, S('glowOpacity') + e * .20 * boost); blur(ctx, S('glowBlur') + 2 * e * boost); ctx.stroke(hullP); ctx.restore();
  const f = S('fill');
  let g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  g.addColorStop(0, rgba(pale, .09 * f)); g.addColorStop(.29, rgba(color, .14 * f)); g.addColorStop(.70, rgba(deep, .08 * f)); g.addColorStop(1, rgba(color, .045 * f));
  ctx.fillStyle = g; ctx.fill(hullP);
  const facets = [];
  for (const face of FACES[i]) {
    const a = verts[face[0]], b = verts[face[1]], d = verts[face[2]];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = face.reduce((s, k) => s + verts[k][0], 0) / face.length, cy = face.reduce((s, k) => s + verts[k][1], 0) / face.length, cz = face.reduce((s, k) => s + verts[k][2], 0) / face.length;
    if (nx * cx + ny * cy + nz * cz < 0) { nx = -nx; ny = -ny; nz = -nz; }
    const len = Math.hypot(nx, ny, nz) || 1, n = rot([nx / len, ny / len, nz / len]);
    const light = clamp(.5 + .5 * (-.35 * n[0] - .65 * n[1] + .67 * n[2]), 0, 1);
    facets.push({ path: polyPath(face.map(k => pts[k])), depth: face.reduce((s, k) => s + pts[k].z, 0) / face.length, facing: n[2], light });
  }
  facets.sort((a, b) => a.depth - b.depth);
  for (const fc of facets) {
    g = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    g.addColorStop(0, rgba(pale, (.025 + .045 * fc.light) * f)); g.addColorStop(.46, rgba(color, .045 * f)); g.addColorStop(1, rgba(deep, .055 * f));
    ctx.fillStyle = g; ctx.fill(fc.path);
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = fc.facing > 0 ? 1.25 : .75; ctx.strokeStyle = rgba(fc.facing > 0 ? pale : color, (fc.facing > 0 ? .80 * S('edge') : .46 * S('backEdge'))); ctx.stroke(fc.path); ctx.restore();
  }
  if (S('inner') > 0) {
    const ccx = bx + bw / 2, ccy = by + bh / 2;
    ctx.save(); ctx.translate(ccx, ccy); ctx.scale(.89, .89); ctx.translate(-ccx, -ccy); ctx.lineWidth = .65 / .89; ctx.strokeStyle = rgba(pale, .45 * S('inner')); ctx.stroke(hullP); ctx.restore();
  }
  drawIcon(ctx, i, ox, oy, size, e, color);
  for (const fc of facets.filter(x => x.facing > 0)) {
    if (S('shine') > 0) {
      ctx.save(); ctx.clip(fc.path);
      ctx.beginPath(); ctx.moveTo(bx - bw * .1, by + bh * .10); ctx.lineTo(bx + bw * 1.1, by - bh * .02); ctx.lineTo(bx + bw * 1.1, by + bh * .055); ctx.lineTo(bx - bw * .1, by + bh * .20); ctx.closePath();
      ctx.fillStyle = rgba(pale, (.11 + .10 * fc.light) * S('shine')); ctx.fill(); ctx.restore();
    }
    g = ctx.createLinearGradient(bx, by, bx + bw, by + bh); const ed = S('edge');
    g.addColorStop(0, rgba(WHITE, .91 * ed)); g.addColorStop(.57, rgba(color, .83 * ed)); g.addColorStop(1, rgba(pale, .94 * ed));
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineWidth = 1.5 + e * .4; ctx.strokeStyle = g; ctx.stroke(fc.path); ctx.restore();
  }
}
// Rotation advances only in update, never in the stage or close-up draw pass.
function shapePhase(i) { return motionState(i); }



/* ---------- interaction (port of _RvDialOverlayState) ---------- */
function toRing(m, p) { const ps = G.pose || [1, 0, 0, 1], [a, b, c, d] = ps, det = a * d - b * c || 1, dx = p.x - m.cx, dy = p.y - m.cy; return { x: m.cx + (d * dx - c * dy) / det, y: m.cy + (-b * dx + a * dy) / det }; }
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function insideWheel(m, p) { return dist(p, { x: m.cx, y: m.cy }) < m.radius - m.thickness / 2; }
function vib(ms) { if (P['feel.haptic']) K.vibrate(ms); }
function unRise(p) {
  const e = G.dialEntry || { x: 0, y: 0, scale: 1, rotation: 0 }, m = metrics();
  const dx = p.x - e.x - m.cx, dy = p.y - e.y - m.cy, a = -(e.rotation || 0), s = Math.max(.001, e.scale);
  return { x: m.cx + (dx * Math.cos(a) - dy * Math.sin(a)) / s, y: m.cy + (dx * Math.sin(a) + dy * Math.cos(a)) / s };
}
// A stop is selected by the dial's actual pointer angle, never by tapping
// its icon. The center only confirms a settled, visibly lined-up stop.
function centerSelection(m) {
  if (ST.turn.on || ST.grab) return null;
  const i = nearest(m, ST.angle);
  const aligned = Math.abs(wrap(ST.angle - m.angles[i])) <= P['feel.alignZone'] * D2R;
  return live(i) && aligned && (ST.ready || ST.rest) ? i : null;
}
function pDown(p0, ev) {
  P = sc.P; const m = metrics(), raw = unRise(p0);
  if (ST.rise.mode === 'closed') { replay(); return; }
  if (ST.closing || ST.dis>=0 || ST.active != null || sc.isEntering()) return;
  const loc = toRing(m, raw), d = dist(loc, { x: m.cx, y: m.cy });
  const onMat = Math.abs(d - m.radius) <= m.thickness / 2;
  if (!onMat && !(centerSelection(m) !== null && insideWheel(m, loc))) return;
  ST.active = ev.pointerId; ST.origin = loc; ST.drift = 0; ST.insideTap = !onMat;
  touch.tx=(raw.x-m.cx)/K.W;touch.ty=(raw.y-m.cy)/K.H;
  if (!onMat) return;
  ST.wasReady = ST.ready && !ST.turn.on; ST.grabAngle = ST.angle; ST.grabMode = ST.hi; ST.armed = false; ST.turn.on = false;
  ST.prevA = Math.atan2(loc.y - m.cy, loc.x - m.cx); ST.travel = 0;
  ST._spinInteractive=true; ST.idle = false; ST.grab = true; ST.confirmed = false; ST.didTurn = false; ST.ready = false; ST.chose = null; ST.wasRest = ST.rest;
}
function pMove(p0, ev) {
  P = sc.P; if (ST.closing || ev.pointerId !== ST.active) return;
  const m = metrics(), loc = toRing(m, unRise(p0)); ST.drift = Math.max(ST.drift, dist(loc, ST.origin));
  const raw=unRise(p0);touch.tx=(raw.x-m.cx)/K.W;touch.ty=(raw.y-m.cy)/K.H;
  if (!ST.grab) return;
  const dx = loc.x - m.cx, dy = loc.y - m.cy;
  if (Math.abs(Math.hypot(dx, dy) - m.radius) > m.thickness / 2 + P['feel.grabMargin'] * m.unit) { ST.prevA = null; return; }
  const a = Math.atan2(dy, dx), prev = ST.prevA; ST.prevA = a; if (prev == null) return;
  const delta = wrap(a - prev); ST.travel += Math.abs(delta); ST.angle += delta;
  ST.didTurn = ST.travel >= P['feel.turnStart'] * D2R;
  if (ST.didTurn) { ST.rest = false; const next = nearest(m, ST.angle); if (next !== ST.hi) { const now = Date.now(); if (now - ST.lastDetent >= P['feel.detentGap']) { ST.lastDetent = now; vib(8); } ST.hi = next; } }
}
function pUp(p0, ev) {
  P = sc.P;
  if (ST.closing || ev.pointerId !== ST.active) return;
  const m = metrics(), loc = toRing(m, unRise(p0));
  const wasRing = ST.grab, turned = ST.didTurn;
  const confirm = ST.insideTap && centerSelection(m) !== null && insideWheel(m, loc) && Math.max(ST.drift, dist(loc, ST.origin)) <= P['feel.tapTolerance'];
  ST.active = null; ST.prevA = null; ST.grab = false; ST.insideTap = false; ST.didTurn = false;
  if (wasRing) { if (turned) snap(m); else { ST.angle = ST.grabAngle; ST.hi = ST.grabMode; ST.ready = ST.wasReady; ST.rest = ST.wasRest; } return; }
  if (confirm) {
    const selected = centerSelection(m);
    if (selected !== null) { ST.hi = selected; ST.angle += wrap(m.angles[selected] - ST.angle); ST.rest = false; ST.ready = true; doConfirm(); }
  }
}
function pCancel(p0, ev) { if (ev.pointerId !== ST.active) return; const wasRing = ST.grab; ST.active = null; ST.prevA = null; ST.grab = false; ST.insideTap = false; ST.didTurn = false; if (wasRing) { ST.rest = ST.wasRest; ST.angle = ST.grabAngle; ST.hi = ST.grabMode; ST.ready = ST.wasReady; } }
function snap(m) {
  if (ST.closing) return; ST.turn.on = false;
  const mode = nearest(m, ST.angle), from = ST.angle, to = ST.angle + wrap(m.angles[mode] - ST.angle), immediate = Math.abs(to - from) < .0001;
  ST.hi = mode; ST.rest = false; ST.ready = immediate; ST.armed = !immediate;
  if (immediate) ST.angle = to; else ST.turn = { on: true, from, to, t0: performance.now() };
}
function doConfirm() {
  if (ST.rest || !ST.ready || ST.turn.on || ST.closing || ST.dis>=0 || sc.isEntering()) return;
  vib(15); ST.confirmed = true; ST.chose = P['stop' + ST.hi + '.name']; ST.closing=true; ST.disStay=false; ST.navStarted=false;
  ST.nextPage=P['stop'+ST.hi+'.page'];
  if(P['dis.on'])ST.dis=0;else finishExit();
}
function finishExit() {
  if(ST.disStay){ST.dis=-1;replay();return;}
  if(ST.navStarted)return;ST.navStarted=true;
  if(ST.nextPage==='none'){ST.disStay=true;ST.dis=-1;replay();return;}
  if(K.screens[ST.nextPage])K.show(ST.nextPage);
  else K.status(ST.chose+' selected. That destination is not connected in this Studio. Press Replay to return to the dial.');
}
function drawDismantleLines(ctx, m, p) {
  const alpha = Math.sin(Math.PI * p) * P['dis.alpha'], sep = K.smooth(p) * P['dis.spread'] * m.unit; if (alpha <= 0) return;
  ctx.save(); ctx.lineWidth = P['dis.width']; ctx.strokeStyle = rgba(P['dis.color'], alpha);
  for (let j = 0; j < 3; j++) {
    const cx = m.cx, cy = m.cy + (j - 1) * sep, r = Math.max(1, m.radius + (j - 1) * P['dis.ringGap'] * m.unit), start = p * 1.4 + j, sweep = TAU * (1 - K.smooth((p - .28) / .72));
    ctx.beginPath(); ctx.arc(cx, cy, r, start, start + sweep); ctx.stroke();
    const n = Math.round(P['dis.ticks']); ctx.beginPath();
    for (let i = 0; i < n; i++) { if (i / n > 1 - p) continue; const a = i * TAU / n + p * .6, vx = Math.cos(a), vy = Math.sin(a); ctx.moveTo(cx + vx * (r - 5), cy + vy * (r - 5)); ctx.lineTo(cx + vx * (r + 5), cy + vy * (r + 5)); }
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    if (!live(i)) continue;
    const s = m.st[i], r = s.size * (1 - K.smooth(p)) * .44; if (r <= 0) continue;
    ctx.strokeStyle = rgba(P['dis.color'], alpha); ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba(P['dis.pull'], alpha * .4); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + (m.cx - s.x) * (1 - p), s.y + (m.cy - s.y) * (1 - p)); ctx.stroke();
  }
  ctx.restore();
}
function replay() { P = sc.P; const m = metrics(); G.entering=true; sc._flick=null; ST._spinInteractive=false; ST.didTurn=false; ST.loopWait=0; ST.rise = { v: 0, mode: 'fwd', t0: performance.now(), from: 1, elapsed: 0, started: false }; ST.dis=-1;ST.morph=false;ST.morphWaiting=false;ST.navStarted=false;ST.closing = false; ST.idle = true; ST.confirmed = false; ST.ready = true; ST.armed = false; ST.turn.on = false; ST.grab = false; ST.active = null; ST.rest = !!P['rest.on']; if (ST.rest || !live(ST.hi)) ST.hi = live(+P['rest.from']) ? +P['rest.from'] : liveList()[0]; ST.ready = !ST.rest; ST.angle = restAngle(m); ST.chose = null; touch.press=0; }
function closeDial() { if (ST.rise.mode === 'closed') { replay(); return; } const a=entranceState(performance.now()); ST.closing = true; ST.rise = { v: 1, mode: 'rev', t0: performance.now(), from: 1, entrance:a }; }

function entranceSpan() {
  const glassEnd=window.RavenGlass.delay(P,'glass')+window.RavenGlass.duration(P,'glass');
  const dialEnd=P['dial.entry.style']==='follow'?0:window.RavenGlass.delay(P,'dial')+window.RavenGlass.duration(P,'dial');
  return Math.max(P['dial.entry.style']==='sideTurn'?0:P['anim.rise'],glassEnd,dialEnd,1);
}
function entranceState(now) {
  const span = entranceSpan();
  const elapsed = P['anim.hold'] && !K.asgardRavenPreview ? P['anim.at'] * span : P['dial.entry.style']==='sideTurn' ? (ST.rise.mode==='done'?span:ST.rise.elapsed||0) : Math.max(0, now - ST.rise.t0);
  const closing = ST.rise.mode === 'rev' || ST.rise.mode === 'closed';
  const close = closing ? ST.rise.v : null;
  const rv = close == null ? clamp(elapsed / Math.max(1,P['anim.rise']),0,1) : close;
  const bounds=metrics();
  const optics=appFrame()?{...P,'glass.travel':bounds.glassBottom-bounds.glassTop+4}:P;
  const glass = window.RavenGlass.entry(optics,'glass',elapsed,K.W,K.H,close==null?null:close*(ST.rise.entrance?.glass.progress??1));
  const dial = P['dial.entry.style'] === 'follow' ? { ...glass, style:'follow', progress:Math.min(glass.progress,rv), trace:rv } : window.RavenGlass.entry(P,'dial',elapsed,K.W,K.H,close==null?null:close*(ST.rise.entrance?.dial.progress??1));
  if (dial.style !== 'follow') dial.y += P['glass.finalY'];
  // Keep glass.finalY as the original shared offset. A glass-only move is
  // independent even when the dial follows the glass during the entrance.
  glass.x += P['glass.x'];
  glass.y += P['glass.y'];
  dial.rotation = (1-dial.t) * P['dial.entry.turn'] * D2R;
  return { glass, dial, rv };
}
function applyEntrance(ctx,e,m) {
  ctx.translate(e.x,e.y);ctx.translate(m.cx,m.cy);ctx.rotate(e.rotation||0);ctx.scale(e.scale,e.scale);ctx.translate(-m.cx,-m.cy);
  ctx.globalAlpha *= e.alpha;
  const light=e.style==='follow'?1:1+(P['dial.entry.brightness']-1)*(1-e.t);
  ctx.filter = `brightness(${light}) blur(${e.blur*scaleOf(ctx)}px)`;
}
function entranceClip(ctx,e,box,m,part) {
  if (e.scan<1) {
    const direction=P[part+'.entry.direction'],w=box.r-box.l,h=box.b-box.t;ctx.beginPath();
    if(direction==='left')ctx.rect(box.l,box.t,w*e.scan,h);
    else if(direction==='right')ctx.rect(box.r-w*e.scan,box.t,w*e.scan,h);
    else if(direction==='top')ctx.rect(box.l,box.t,w,h*e.scan);
    else ctx.rect(box.l,box.b-h*e.scan,w,h*e.scan);
    ctx.clip();
  }
  if (e.segments!=null && e.segments<1) {
    const n=Math.max(4,Math.round(P['dial.entry.segments'])),radius=Math.hypot(K.W,K.H),path=new Path2D();
    for(let i=0;i<n;i++){const amount=clamp(e.segments*n-i,0,1);if(amount<=0)continue;const a=-Math.PI/2+i*TAU/n;path.moveTo(m.cx,m.cy);path.arc(m.cx,m.cy,radius,a,a+TAU/n*amount);path.closePath();}ctx.clip(path);
  }
}
// Construction uses the same projected vertices, shape proportions and ring
// arcs as the finished controls. It never replaces the camera with a backdrop.
function traceLine(ctx,points,amount) {
  if(amount<=0||points.length<2)return;
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
  let remain=lengths.reduce((a,b)=>a+b,0)*clamp(amount,0,1);ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(let i=0;i<lengths.length&&remain>0;i++){const t=Math.min(1,remain/Math.max(.0001,lengths[i])),a=points[i],b=points[i+1];ctx.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);remain-=lengths[i];}ctx.stroke();
}
function circlePoints(cx,cy,r,start=0,sweep=TAU) {return Array.from({length:73},(_,i)=>({x:cx+Math.cos(start+sweep*i/72)*r,y:cy+Math.sin(start+sweep*i/72)*r}));}
function drawBlueprint(ctx,m,progress) {
  const form=window.RavenGlass.formation(P,progress),fade=1-form.color;
  if(progress<=0||fade<=0)return;
  if(P['build.glow']>0&&P['build.glowStrength']>0){ctx.save();ctx.globalAlpha*=P['build.glowStrength'];blur(ctx,P['build.glow']);blueprintPass(ctx,m,progress,form,fade,P['build.width']*2);ctx.restore();}
  blueprintPass(ctx,m,progress,form,fade,P['build.width']);
}
function blueprintPass(ctx,m,progress,form,fade,lineWidth) {
  ctx.save();ctx.globalAlpha*=fade;ctx.strokeStyle=P['build.color'];ctx.lineWidth=lineWidth;ctx.lineCap='round';ctx.lineJoin='round';
  const u=m.thickness/32,spread=P['build.spread']*m.unit*(1-form.assemble),bands=bandList(m,ST.angle+ST.spin);
  if(P['build.guides']&&form.guides>0){
    ctx.save();ctx.globalAlpha*=form.guides*P['build.guideStrength'];ctx.lineWidth=.55;
    traceLine(ctx,[{x:m.cx-m.radius-35,y:m.cy},{x:m.cx+m.radius+35,y:m.cy}],form.trace);
    traceLine(ctx,[{x:m.cx,y:m.cy-m.radius-35},{x:m.cx,y:m.cy+m.radius+35}],form.trace);
    traceLine(ctx,circlePoints(m.cx,m.cy,m.radius+m.thickness),form.trace);
    ctx.restore();
  }
  const ps=G.pose||[1,0,0,1];ctx.save();ctx.translate(m.cx,m.cy);ctx.transform(...ps,0,0);ctx.translate(-m.cx,-m.cy);
  bands.forEach((b,j)=>{
    const cy=m.cy+(j-1)*spread;
    for(const edge of [-1,1])traceLine(ctx,circlePoints(m.cx,cy,b.rr+edge*P['bands.width']*u/2,b.start,b.sweep),form.trace);
    for(const a of [b.start,b.start+b.sweep])traceLine(ctx,[{x:m.cx+Math.cos(a)*(b.rr-P['bands.width']*u/2),y:cy+Math.sin(a)*(b.rr-P['bands.width']*u/2)},{x:m.cx+Math.cos(a)*(b.rr+P['bands.width']*u/2),y:cy+Math.sin(a)*(b.rr+P['bands.width']*u/2)}],form.trace);
  });ctx.restore();
  for(let i=0;i<4;i++){
    if(!live(i))continue;
    const f=window.RavenGlass.formation(P,progress,i+1),s=m.st[i],S=k=>P['s'+i+'.'+k],sep=P['build.spread']/100*(1-f.assemble),rot=v=>window.RavenMotion.rotate(motionState(i),motionSettings(i),v);
    const project=v=>{const r=rot(v),perspective=4/(4-r[2]);return{x:s.x+r[0]*s.size*.94*perspective,y:s.y+r[1]*s.size*.94*perspective};};
    if(i===0){
      const r=s.size*S('r');traceLine(ctx,circlePoints(s.x,s.y,r),f.trace);
      for(const off of [0,Math.PI*.57])traceLine(ctx,Array.from({length:97},(_,k)=>{const a=k*TAU/96,rr=S('r');return project([rr*Math.cos(a)*Math.cos(off),rr*Math.sin(a),rr*Math.cos(a)*Math.sin(off)+sep*.25]);}),f.trace);
    }else{
      const vs=VERTS[i].map(v=>[v[0]*S('w'),v[1]*S('h'),v[2]*S('d')]);
      for(let j=0;j<FACES[i].length;j++){
        const face=FACES[i][j],center=[0,1,2].map(a=>face.reduce((sum,k)=>sum+vs[k][a],0)/face.length);
        const points=face.map(k=>project(vs[k].map((v,a)=>v+center[a]*sep*2)));points.push(points[0]);traceLine(ctx,points,clamp(f.trace*1.18-j*.025,0,1));
      }
    }
    if(S('iconOn')&&f.trace>.65){ctx.save();ctx.globalAlpha*=clamp((f.trace-.65)/.35,0,1);ctx.translate(s.x+S('iconX')*s.size,s.y+S('iconY')*s.size);ctx.scale(s.size*S('iconSize'),s.size*S('iconSize'));ctx.lineWidth=.027*S('iconLine');for(const icon of iconOf(i))ctx.stroke(icon);ctx.restore();}
  }
  ctx.restore();
}
function drawDialContents(ctx,m,reveal,buildProgress) {
  const ps=pose();G.pose=ps;
  G.entranceAxis=m.cx;
  G.entranceDistance=K.W-m.cx+Math.max(m.radius+m.thickness,...m.st.map(s=>Math.abs(s.x-m.cx)+s.size/2))*Math.cos(P['dial.entry.edgeAngle']*D2R)+14;
  const color=buildProgress==null?1:window.RavenGlass.formation(P,buildProgress).color;
  if(buildProgress!=null)drawBlueprint(ctx,m,buildProgress);
  ctx.save();ctx.globalAlpha*=color;
  ctx.save();ctx.translate(m.cx,m.cy);ctx.transform(...ps,0,0);ctx.translate(-m.cx,-m.cy);drawRing(ctx,m,reveal);ctx.restore();
  ctx.save();
  if(G.dialEntry.style==='sideTurn')ctx.globalAlpha*=window.RavenGlass.connection(G.dialEntry.progress).text;
  drawPointer(ctx,m);drawText(ctx,m,reveal);ctx.restore();
  for(let i=0;i<4;i++){
    if(!live(i))continue;
    const s=m.st[i],e=alignment(m,ST.angle,i)*(ST.confirmed?1:.7);
    ctx.save();sideTurn(ctx,s.x,s.y,s.size,i,true);
    drawShape(ctx,i,s.x-s.size/2,s.y-s.size/2,s.size,e,shapePhase(i));
    ctx.restore();
  }
  drawBadges(ctx,m);
  ctx.restore();
}
const LOOP_SECTIONS = new Set(['Construction', 'Dial entrance', 'Glass entrance', 'Rise & close', 'Entrance preview']);
/* ---------- module ---------- */
/* ---------- dial stops (module scope) ---------- */
const STOP_DEF = [
  { name: 'Messages', page: 'directory', icon: 'chat', count: 4, on: true },
  { name: 'Mead Hall', page: 'groups', icon: 'group', count: 2, on: true },
  { name: 'Deals', page: 'deals', icon: 'tag', count: 3, on: true },
  { name: 'Calls', page: 'calls', icon: 'phone', count: 0, on: false },
];
const ICON_OPTS = [['chat', 'Message bubble'], ['group', 'Group of people'], ['people', 'Two people'], ['tag', 'Price tag'], ['phone', 'Phone'], ['none', 'No icon']];
function pageOpts() { const ids = new Set(['messages', 'directory', 'conversation', 'groups', 'deals', 'calls']); Object.keys(K.screens || {}).forEach(id => ids.add(id)); return [['none', 'Stay on the dial'], ...[...ids].map(id => [id, (K.screens[id] && K.screens[id].title ? K.screens[id].title : id) + (K.screens[id] ? '' : ' (not built yet)')])]; }
function syncAngles() { for (let i = 0; i < 4; i++) { const x = P['s' + i + '.x'], y = P['s' + i + '.y']; if (x == null || y == null) continue; P['stop' + i + '.angle'] = Math.round(Math.atan2(x, -y) / D2R * 2) / 2; } }
function drawBadges(ctx, m) {
  for (let i = 0; i < 4; i++) {
    if (!live(i) || !P['stop' + i + '.badge']) continue;
    const previewCount = i === 0 && P['stop0.page'] === 'messages' ? sc.messageBadge?.() : null;
    const n = previewCount ?? Math.round(P['stop' + i + '.count']); if (!(n > 0)) continue;
    const s = m.st[i], txt = n > P['badge.max'] ? P['badge.max'] + '+' : String(n), r = P['badge.size'] * m.unit, x = s.x + P['badge.x'] * s.size, y = s.y + P['badge.y'] * s.size;
    ctx.save(); sideTurn(ctx,s.x,s.y,s.size,i,true); ctx.font = `${P['badge.weight']} ${r * 1.15}px Roboto`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = Math.max(r * 2, ctx.measureText(txt).width + r * .9);
    if (P['badge.fillOn']) { if (P['badge.glow'] > 0) { ctx.shadowColor = P['badge.fill']; ctx.shadowBlur = P['badge.glow']; } ctx.fillStyle = P['badge.fill']; ctx.beginPath(); ctx.roundRect(x - w / 2, y - r, w, r * 2, r); ctx.fill(); ctx.shadowBlur = 0; }
    else if (P['badge.glow'] > 0) { ctx.shadowColor = P['badge.fill']; ctx.shadowBlur = P['badge.glow']; }
    ctx.fillStyle = P['badge.text']; ctx.fillText(txt, x, y + r * .05); ctx.restore();
  }
}
const sc = K.screen({
  id: 'dial', title: 'Raven dial', docId: 'raven_dial',
  crumb: 'Asgard › Raven page › Raven dial <small>· AsgardRaven Dart</small>',
  docMeta: { widget: 'AsgardRaven', part: 'Raven dial', source: 'FlutterFlow export 2026-11-19 (dial identical to v60)' },
  startGroup: 'Ring', startSection: 'Light bands',
  spec(define) {
    const optics={"glass.y":-0.5,"glass.sweep":1.25,"glass.density":13,"glass.afterglow":0.67,"glass.bevel":28.5,"glass.dispersion":0.85,"glass.glare":0.78,"glass.glareSoftness":12.5,"glass.glareWidth":0.57,"glass.glareAngle":-12,"glass.glareMotion":0.22};
    const def=(g,s,t,k,label,type,value,opts)=>define(g,s,t,k,label,type,optics[k]??value,opts);
// Dial overall
def('Dial', 'Size & place', 'ring.all', 'dial.size', 'Dial size', 'num', 139.5, { min: 60, max: 230, step: .5, unit: 'px', dart: 'radius = 139.5 * unit' });
def('Dial', 'Size & place', 'ring.all', 'dial.thickness', 'Ring thickness', 'num', 32, { min: 8, max: 80, step: .5, unit: 'px', dart: 'thickness = 32 * unit', info: 'Width of the turnable ring. Everything on the ring scales with it.' });
def('Dial', 'Size & place', 'dial', 'dial.x', 'Left / right', 'num', -3.5, { min: -160, max: 160, step: .5, unit: 'px', dart: 'center.dx = width/2 - 3.5*unit' });
def('Dial', 'Size & place', 'dial', 'dial.y', 'Up / down', 'num', 0, { min: -300, max: 300, step: 1, unit: 'px' });
def('Dial', 'App layout', 'dial', 'app.frame', 'Show the app\'s top bar and buttons area', 'bool', false);
def('Dial', 'App layout', 'glass', 'app.glassTop', 'Where the glass starts in the app', 'num', .30, { min: 0, max: .8, step: .005, unit: 'from top' });
def('Dial', 'App layout', 'dial', 'app.grid', 'Light grid inside the ring', 'bool', !!window.StudioAppCurrent);
def('Dial', 'Glass panel', 'glass', 'glass.on', 'Glass panel', 'bool', true);
def('Dial', 'Glass panel', 'glass', 'glass.top', 'How high the glass reaches', 'num', .25, { min: 0, max: .8, step: .005, unit: 'from top', dart: 'glassTop = height * .25', info: 'Smaller values raise the top edge. This changes the settled panel height.' });
def('Dial','Glass panel','glass','glass.x','Glass left / right','num',0,{min:-300,max:300,step:.5,unit:'px'});
def('Dial','Glass panel','glass','glass.y','Glass up / down','num',0,{min:-300,max:300,step:.5,unit:'px'});
def('Dial', 'Glass panel', 'glass', 'glass.project', 'Projected light', 'bool', true);
def('Dial', 'Glass panel', 'glass', 'glass.glint', 'Glass edge glow', 'num', 1, { min:0, max:2, step:.05, unit:'×' });
def('Dial', 'Glass panel', 'glass', 'glass.sweep', 'Light sweep on arrival', 'num', 1, { min:0, max:2, step:.05, unit:'×' });
def('Dial', 'Glass panel', 'glass', 'glass.lightColor', 'Projection light color', 'color', '#57E9FF');
def('Dial', 'Glass panel', 'glass', 'glass.mesh', 'Projected lines and points', 'num', .92, { min:0, max:1, step:.01 });
def('Dial', 'Glass panel', 'glass', 'glass.density', 'Line density', 'int', 9, { min:4, max:18, step:1 });
def('Dial', 'Glass panel', 'glass', 'glass.afterglow', 'Light remaining after arrival', 'num', .37, { min:0, max:1, step:.01 });
def('Dial', 'Glass panel', 'glass', 'glass.finalY', 'Settled vertical offset', 'num', 0, { min: -300, max: 300, step: 1, unit: 'px' });
def('Dial', 'Glass panel', 'glass', 'glass.side', 'Side margin', 'num', 10, { min: 0, max: 60, step: 1, unit: 'px' });
def('Dial', 'Glass panel', 'glass', 'glass.round', 'Corner roundness', 'num', 16, { min: 0, max: 80, step: 1, unit: 'px' });
def('Dial', 'Glass panel', 'glass', 'glass.width', 'Edge line width', 'num', .7, { min: .1, max: 4, step: .05, unit: 'px' });
def('Dial', 'Glass panel', 'glass', 'glass.edge', 'Edge brightness', 'num', 1, { min: 0, max: 3, step: .05, unit: '×' });
def('Dial', 'Glass panel', 'glass.shine', 'glass.shine', 'Top reflection', 'num', 1, { min: 0, max: 3, step: .05, unit: '×' });
def('Dial', 'Glass panel', 'glass.shine', 'glass.shineLen', 'Reflection length', 'num', .43, { min: .05, max: 1, step: .01, unit: 'of width' });
def('Dial', 'Glass material', 'glass', 'glass.liveEffects', 'Apply glass effects over live camera', 'bool', true);
def('Dial', 'Glass material', 'glass', 'glass.tint', 'Tint color', 'color', '#9BDFF5');
def('Dial', 'Glass material', 'glass', 'glass.tintStrength', 'Tint / glass opacity', 'num', .025, { min: 0, max: 1, step: .005, info: 'Zero is clear. Middle values tint the live view. One makes the glass fully opaque in your chosen color; reflections stay visible on its surface.' });
def('Dial', 'Glass material', 'glass', 'glass.frost', 'Frosting / softness', 'num', 0, { min: 0, max: 20, step: .1, unit: 'px', info: 'Zero keeps the surroundings sharp. Higher values soften only what is behind the glass.' });
def('Dial', 'Glass material', 'glass', 'glass.magnify', 'Glass magnification', 'num', 1.012, { min:1, max:1.12, step:.002, unit:'×', info:'A slight optical enlargement of the view behind the pane only. The top stays untouched.' });
def('Dial', 'Glass material', 'glass', 'glass.refract', 'Edge bending strength', 'num', .35, { min: 0, max: 3, step: .05, info: 'Displaces the actual camera image along the bevel.' });
def('Dial', 'Glass material', 'glass', 'glass.bevel', 'Bevel width', 'num', 10, { min: 1, max: 40, step: .5, unit: 'px' });
def('Dial', 'Glass material', 'glass', 'glass.dispersion', 'Edge color separation', 'num', .35, { min: 0, max: 3, step: .05, unit: 'px' });
def('Dial', 'Glass reflections', 'glass', 'glass.glare', 'Surroundings glare', 'num', .10, { min: 0, max: 1, step: .01, info: 'A softened reflection sampled from the live camera, so it changes as the surroundings change.' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareSoftness', 'Glare softness', 'num', 8, { min: 0, max: 40, step: .5, unit: 'px' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareAngle', 'Reflection angle', 'num', -28, { min: -180, max: 180, step: 1, unit: '°' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareWidth', 'Reflection width', 'num', .30, { min: .05, max: 1.5, step: .01, unit: 'of width' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareX', 'Reflection left / right', 'num', 0, { min: -1, max: 1, step: .01, unit: 'of width' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareY', 'Reflection up / down', 'num', 0, { min: -1, max: 1, step: .01, unit: 'of height' });
def('Dial', 'Glass reflections', 'glass', 'glass.glareMotion', 'Reflection follows touch', 'num', .1, { min: 0, max: .5, step: .01, info: 'Subtle movement of the simulated reflection while the dial is being touched.' });
for (const part of ['glass', 'dial']) {
  const section = part === 'glass' ? 'Glass entrance' : 'Dial entrance', prefix = part + '.entry.';
  const opts = part === 'glass' ? [['slide','Slide into place'],['materialize','Materialize'],['scan','Scan into view'],['instant','Appear instantly']] : [['blueprint','Construct outlines, then color'],['follow','Arrive with glass'],['slide','Slide into place'],['materialize','Materialize from light'],['grow','Grow out of glass'],['scan','Scanning reveal'],['trace','Draw the ring in light'],['segments','Assemble in segments'],['instant','Appear instantly']];
  if(part==='dial')opts.unshift(['sideTurn','From right · turn and light up']);
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'style', 'Arrival style', 'select', part === 'glass' ? 'slide' : window.StudioAppCurrent ? 'sideTurn' : 'blueprint', { opts, info: 'Press Replay to see your entrance. These settings also play when this page opens.' });
  if(part==='dial'){
    def('Dial',section,'dial','dial.entry.sideTime','Slide and turn time','int',1420,{min:300,max:4000,step:10,unit:'ms'});
    def('Dial',section,'dial','dial.entry.gap','Delay between rings','num',.12,{min:0,max:.20,step:.005,unit:'of entrance',info:'The whole disk slides in first, then its bands rotate in order. This adds room between the turns.'});
    def('Dial',section,'dial','dial.entry.edgeAngle','Starting angle','num',86,{min:0,max:89,step:1,unit:'°'});
    def('Dial',section,'dial','dial.entry.connection','Glow when connected','num',1,{min:0,max:2,step:.05,unit:'×'});
  }
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'direction', part==='glass'?'Arrives from':'Slide or scan only · direction', 'select', 'bottom', { opts: [['bottom','Bottom'],['top','Top'],['left','Left'],['right','Right']] });
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'distance', 'Travel distance', 'num', 1, { min: 0, max: 2, step: .01, unit: 'screens' });
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'duration', part==='glass'?'Arrival time':'Other styles · arrival time', 'int', part === 'glass' ? 0 : 2600, { min: 0, max: 8000, step: 10, unit: 'ms', info: 'Zero uses the quick 480 ms glass pop-up with the sideways entrance; other styles use Rise & close timing. The sideways turn has its own timing above.' });
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'delay', 'Delay before arrival', 'int', 0, { min: 0, max: 6000, step: 10, unit: 'ms' });
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'ease', 'Movement feel', 'select', 'out', { opts: [['out','Smooth settle'],['soft','Gentle landing'],['smooth','Ease in and out'],['linear','Constant speed']] });
  def('Dial', section, part === 'glass' ? 'glass' : 'dial', prefix + 'softness', 'Materializing softness', 'num', 14, { min: 0, max: 40, step: .5, unit: 'px' });
}
def('Dial', 'Dial entrance', 'dial', 'dial.entry.waitGlass', 'Start after glass settles', 'bool', true);
def('Dial', 'Dial entrance', 'dial', 'dial.entry.manualSpin', 'Manual spin after glow', 'bool', true, {info:'The dial stays ready for your finger after the connection flash. Turn off to allow your existing idle motor settings.'});
def('Dial', 'Dial entrance', 'dial', 'dial.entry.startScale', 'Starting size when growing', 'num', .05, { min: .01, max: 1, step: .01, unit: '×' });
def('Dial', 'Dial entrance', 'dial', 'dial.entry.turn', 'Turn while arriving', 'num', 0, { min: -720, max: 720, step: 5, unit: '°' });
def('Dial', 'Dial entrance', 'dial', 'dial.entry.brightness', 'Arrival light intensity', 'num', 1, { min: .2, max: 4, step: .05, unit: '×' });
def('Dial', 'Dial entrance', 'dial', 'dial.entry.segments', 'Assembly segments', 'int', 16, { min: 4, max: 48, step: 1 });
def('Dial', 'Construction', 'dial', 'build.loop', 'Replay on a loop while you edit', 'bool', true, { info: 'While you are on Construction, Dial entrance, Glass entrance, Rise & close or Entrance preview, the entrance keeps replaying so you see every change. Studio only.' });
def('Dial', 'Construction', 'dial', 'build.loopPause', 'Pause between replays', 'num', 1.2, { min: 0, max: 6, step: .1, unit: 's' });
def('Dial', 'Construction', 'dial', 'build.color', 'Construction line color', 'color', '#BCEBFF');
def('Dial', 'Construction', 'dial', 'build.glow', 'Line glow spread', 'num', 0, { min: 0, max: 20, step: .1, unit: 'px', info: 'Soft glow around the construction lines. 0 = no glow (as it was).' });
def('Dial', 'Construction', 'dial', 'build.glowStrength', 'Line glow strength', 'num', .8, { min: 0, max: 1, step: .01 });
def('Dial', 'Construction', 'dial', 'build.width', 'Construction line thickness', 'num', .8, { min: .2, max: 3, step: .05, unit: 'px' });
def('Dial', 'Construction', 'dial', 'build.spread', 'Distance parts assemble from', 'num', 42, { min: 0, max: 160, step: 1, unit: 'px' });
def('Dial', 'Construction', 'dial', 'build.colorAt', 'Color begins after', 'num', .72, { min: .4, max: .95, step: .01, unit: 'of entrance', info: 'All outlines finish assembling before the existing colors fill in. The remaining time controls the color fade.' });
def('Dial', 'Construction', 'dial', 'build.stagger', 'Delay between shapes', 'num', .035, { min: 0, max: .12, step: .005, unit: 'of entrance' });
def('Dial', 'Construction', 'dial', 'build.guides', 'Show construction guides', 'bool', true);
def('Dial', 'Construction', 'dial', 'build.guideStrength', 'Guide brightness', 'num', .28, { min: 0, max: 1, step: .01 });
def('Dial', 'Entrance preview', 'dial', 'anim.hold', 'Hold entrance at a moment', 'bool', false);
def('Dial', 'Entrance preview', 'dial', 'anim.at', 'Entrance moment', 'num', .5, { min: 0, max: 1, step: .005 });
def('Dial', 'Rise & close', 'dial', 'anim.rise', 'Rise-in time', 'int', 1600, { min: 100, max: 6000, step: 10, unit: 'ms', info: 'Press Replay to see it.' });
def('Dial', 'Rise & close', 'dial', 'anim.slide', 'Slide-up share', 'num', .4, { min: .05, max: 1, step: .01, info: 'Part of the rise spent sliding up from the bottom. The ring then keeps sweeping in.' });
def('Dial', 'Rise & close', 'dial', 'anim.close', 'Close time', 'int', 240, { min: 50, max: 3000, step: 10, unit: 'ms', info: 'Press Close to see it.' });
def('Dial', 'Wobble', 'ring.all', 'wobble.on', 'Wobble', 'bool', true, { info: 'The slow floating tilt of the ring.' });
def('Dial', 'Wobble', 'ring.all', 'wobble.x', 'Tilt forward / back', 'num', 2.005, { min: 0, max: 30, step: .05, unit: '°' });
def('Dial', 'Wobble', 'ring.all', 'wobble.y', 'Tilt side to side', 'num', 2.578, { min: 0, max: 30, step: .05, unit: '°' });
def('Dial', 'Wobble', 'ring.all', 'wobble.z', 'Twist', 'num', .573, { min: 0, max: 30, step: .05, unit: '°' });
def('Dial', 'Wobble', 'ring.all', 'wobble.speed', 'Wobble speed', 'num', 1, { min: 0, max: 6, step: .05, unit: '×' });

// Ring
def('Ring', 'Spin', 'ring.spin', 'ring.spinOn', 'Idle spin', 'bool', true, { info: 'The light bands and tick marks slowly turn by themselves.' });
def('Ring', 'Spin', 'ring.spin', 'ring.spinPeriod', 'Seconds per turn', 'num', 36, { min: 2, max: 240, step: .5, unit: 's' });
def('Ring', 'Spin', 'ring.spin', 'ring.spinDir', 'Direction', 'select', 1, { opts: [[1, 'Clockwise'], [-1, 'Counter-clockwise']] });
def('Ring', 'Spin', 'ring.spin', 'ring.spinAfterGrab', 'Keep spinning after a turn', 'bool', false, { info: 'In the Dart the idle spin stops for good once you grab the ring.' });
def('Ring', 'Colors', 'ring.all', 'ring.blue', 'Main blue', 'color', '#008BFF', { info: 'Shared blue. Also used by the glass edge and the pointer ticks.' });
def('Ring', 'Colors', 'ring.all', 'ring.pale', 'Main pale', 'color', '#BCEBFF', { info: 'Shared pale blue. Also used by the glass edge, arrow and hint text color default.' });
// Per-ring spin controls (studio addition 1120, not in the Dart yet).
const motionDefs = (section, target, k, name, d) => {
  const NEW = 'New in the studio. Not in the Dart yet.';
  def('Ring', section, target, k + '.mode', name + ' · motion', 'select', d.mode, { opts: [['follow', 'Spin with the main ring'], ['own', 'Its own spin'], ['still', 'Does not spin']], info: '"Spin with the main ring" is how it works now (Ring › Spin). "Its own spin" uses the direction and speed below. ' + NEW });
  def('Ring', section, target, k + '.dir', name + ' · direction', 'select', d.dir, { opts: [[1, 'Clockwise'], [-1, 'Counter-clockwise']], info: 'Used when motion is "Its own spin".' });
  def('Ring', section, target, k + '.period', name + ' · seconds per turn', 'num', d.period, { min: 2, max: 240, step: .5, unit: 's', info: 'Used when motion is "Its own spin". Lower = faster.' });
  def('Ring', section, target, k + '.keep', name + ' · keeps spinning', 'bool', d.keep, { info: 'On = never stops, even while you turn the dial. Off = stops for good once you grab the ring, like the main spin.' });
  def('Ring', section, target, k + '.turnWith', name + ' · moves when you turn the dial', 'bool', d.turnWith, { info: 'On = your finger carries it around with the dial. Off = it ignores your finger and only does its own motion.' });
};
def('Ring', 'Light bands', 'ring.band', 'bands.on', 'Light bands', 'bool', true, { info: 'The 3 broad glowing partial rings.' });
def('Ring', 'Light bands', 'ring.band', 'bands.gap', 'Spacing', 'num', 12, { min: 0, max: 40, step: .5, unit: 'px' });
def('Ring', 'Light bands', 'ring.band', 'bands.width', 'Glow width', 'num', 9, { min: 0, max: 40, step: .5, unit: 'px' });
def('Ring', 'Light bands', 'ring.band', 'bands.glow', 'Glow blur', 'num', 7, { min: 0, max: 30, step: .5, unit: 'px' });
def('Ring', 'Light bands', 'ring.band', 'bands.glowOpacity', 'Glow strength', 'num', .30, { min: 0, max: 1, step: .01 });
def('Ring', 'Light bands', 'ring.band', 'bands.bodyWidth', 'Body width', 'num', 6.5, { min: 0, max: 40, step: .5, unit: 'px' });
def('Ring', 'Light bands', 'ring.band', 'bands.bodyOpacity', 'Body strength', 'num', .28, { min: 0, max: 1, step: .01 });
[[194.4, 6.88], [169.2, 194.9], [142.2, -26.36]].forEach(([len, st], i) => {
  def('Ring', 'Light bands', 'ring.band:' + i, 'bands.len' + (i + 1), `Band ${i + 1} length`, 'num', len, { min: 5, max: 360, step: .5, unit: '°' });
  def('Ring', 'Light bands', 'ring.band:' + i, 'bands.start' + (i + 1), `Band ${i + 1} start`, 'num', st, { min: -180, max: 360, step: .5, unit: '°' });
});
def('Ring', 'Band edges', 'ring.edges', 'edges.on', 'Band edge lines', 'bool', true);
def('Ring', 'Band edges', 'ring.edges', 'edges.offset', 'Edge distance', 'num', 2.8, { min: 0, max: 12, step: .1, unit: 'px' });
def('Ring', 'Band edges', 'ring.edges:in', 'edges.innerWidth', 'Inner line width', 'num', 1.05, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Band edges', 'ring.edges:in', 'edges.innerOpacity', 'Inner line strength', 'num', .95, { min: 0, max: 1, step: .01 });
def('Ring', 'Band edges', 'ring.edges:out', 'edges.outerWidth', 'Outer line width', 'num', 1.4, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Band edges', 'ring.edges:out', 'edges.outerOpacity', 'Outer line strength', 'num', .98, { min: 0, max: 1, step: .01 });
def('Ring', 'Band streak', 'ring.streak', 'streak.on', 'Bright streak', 'bool', true, { info: 'The brighter short segment riding each band.' });
def('Ring', 'Band streak', 'ring.streak', 'streak.len', 'Streak length', 'num', .34, { min: 0, max: 1, step: .01, unit: 'of band' });
def('Ring', 'Band streak', 'ring.streak', 'streak.width', 'Streak width', 'num', 2.3, { min: .2, max: 10, step: .1, unit: 'px' });
def('Ring', 'Band streak', 'ring.streak', 'streak.color', 'Streak color', 'color', '#70D6FF');
def('Ring', 'Band streak', 'ring.streak', 'streak.opacity', 'Streak strength', 'num', .85, { min: 0, max: 1, step: .01 });
def('Ring', 'Band streak', 'ring.streak', 'streak.offset', 'Streak start', 'num', 2.005, { min: -90, max: 360, step: .5, unit: '°' });
def('Ring', '3D depth', 'ring.depth', 'depth.on', 'Back rails', 'bool', true, { info: 'The recessed copy of each band that makes the ring look 3D.' });
def('Ring', '3D depth', 'ring.depth', 'depth.x', 'Depth shift right', 'num', 2, { min: -30, max: 30, step: .5, unit: 'px' });
def('Ring', '3D depth', 'ring.depth', 'depth.y', 'Depth shift down', 'num', 9, { min: -30, max: 30, step: .5, unit: 'px' });
def('Ring', '3D depth', 'ring.depth', 'depth.railWidth', 'Rail width', 'num', .8, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', '3D depth', 'ring.depth', 'depth.railOpacity', 'Rail strength', 'num', .45, { min: 0, max: 1, step: .01 });
def('Ring', '3D depth', 'ring.depth:links', 'depth.links', 'End connectors', 'bool', true);
def('Ring', '3D depth', 'ring.depth:links', 'depth.linkWidth', 'Connector width', 'num', .8, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', '3D depth', 'ring.depth:links', 'depth.linkOpacity', 'Connector strength', 'num', .62, { min: 0, max: 1, step: .01 });
def('Ring', 'Outline rings', 'ring.contours', 'contours.on', 'Outline rings', 'bool', true, { info: 'Thin full rings on the inside and outside edge, front and back.' });
def('Ring', 'Outline rings', 'ring.contours', 'contours.offset', 'Distance from center line', 'num', 17, { min: 0, max: 60, step: .5, unit: 'px' });
def('Ring', 'Outline rings', 'ring.contours:front', 'contours.frontWidth', 'Front width', 'num', .6, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Outline rings', 'ring.contours:front', 'contours.frontOpacity', 'Front strength', 'num', .38, { min: 0, max: 1, step: .01 });
def('Ring', 'Outline rings', 'ring.contours:back', 'contours.backWidth', 'Back width', 'num', 1, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Outline rings', 'ring.contours:back', 'contours.backOpacity', 'Back strength', 'num', .32, { min: 0, max: 1, step: .01 });
def('Ring', 'Outline rings', 'ring.contours:back', 'contours.backGap', 'Back ring gap', 'num', 11.46, { min: 0, max: 180, step: .5, unit: '°' });
motionDefs('Outline rings', 'ring.contours:back', 'contours', 'Back rings', { mode: 'follow', dir: 1, period: 36, keep: false, turnWith: true });
def('Ring', 'Bearing', 'ring.bearing', 'bearing.on', 'Inner bearing line', 'bool', true);
def('Ring', 'Bearing', 'ring.bearing', 'bearing.inset', 'Distance inside', 'num', 22, { min: -40, max: 80, step: .5, unit: 'px' });
def('Ring', 'Bearing', 'ring.bearing', 'bearing.width', 'Width', 'num', .7, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Bearing', 'ring.bearing', 'bearing.opacity', 'Strength', 'num', .35, { min: 0, max: 1, step: .01 });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.on', 'Tick marks', 'bool', true);
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.count', 'How many', 'int', 96, { min: 4, max: 360, step: 1 });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.majorEvery', 'Long tick every', 'int', 8, { min: 1, max: 60, step: 1 });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.offset', 'Distance outside', 'num', 22, { min: -40, max: 80, step: .5, unit: 'px' });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.majorLen', 'Long tick length', 'num', 5.5, { min: 0, max: 30, step: .1, unit: 'px' });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.minorLen', 'Short tick length', 'num', 2.4, { min: 0, max: 30, step: .1, unit: 'px' });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.majorWidth', 'Long tick width', 'num', 1, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.minorWidth', 'Short tick width', 'num', .65, { min: 0, max: 6, step: .05, unit: 'px' });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.majorOpacity', 'Long tick strength', 'num', .8, { min: 0, max: 1, step: .01 });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.minorOpacity', 'Short tick strength', 'num', .42, { min: 0, max: 1, step: .01 });
def('Ring', 'Tick marks', 'ring.ticks', 'ticks.turn', 'Turn with ring', 'bool', true);
motionDefs('Tick marks', 'ring.ticks', 'ticks', 'Ticks', { mode: 'follow', dir: 1, period: 36, keep: false, turnWith: true });
def('Ring', 'Station markers', 'ring.markers', 'markers.on', 'Station markers', 'bool', true, { info: 'The 4 colored arcs on the inner ring, one per shape. They light up when lined up.' });
def('Ring', 'Station markers', 'ring.markers', 'markers.inset', 'Distance inside', 'num', 28, { min: -40, max: 80, step: .5, unit: 'px' });
def('Ring', 'Station markers', 'ring.markers', 'markers.len', 'Length', 'num', 20.63, { min: 1, max: 90, step: .5, unit: '°' });
def('Ring', 'Station markers', 'ring.markers', 'markers.width', 'Width', 'num', 1.4, { min: 0, max: 8, step: .05, unit: 'px' });
def('Ring', 'Station markers', 'ring.markers', 'markers.base', 'Resting strength', 'num', .20, { min: 0, max: 1, step: .01 });
def('Ring', 'Station markers', 'ring.markers', 'markers.boost', 'Lined-up boost', 'num', .70, { min: 0, max: 1, step: .01 });
def('Ring', 'Grab highlight', 'ring.grab', 'grab.on', 'Grab highlight', 'bool', true, { info: 'Pale arc that shows while your finger holds the ring.' });
def('Ring', 'Grab highlight', 'ring.grab', 'grab.show', 'Show it now (for editing)', 'bool', false);
def('Ring', 'Grab highlight', 'ring.grab', 'grab.offset', 'Distance outside', 'num', 24, { min: -40, max: 80, step: .5, unit: 'px' });
def('Ring', 'Grab highlight', 'ring.grab', 'grab.len', 'Length', 'num', 34.38, { min: 1, max: 360, step: .5, unit: '°' });
def('Ring', 'Grab highlight', 'ring.grab', 'grab.width', 'Width', 'num', 1.6, { min: 0, max: 10, step: .05, unit: 'px' });
def('Ring', 'Grab highlight', 'ring.grab', 'grab.opacity', 'Strength', 'num', 1, { min: 0, max: 1, step: .01 });
def('Ring', 'Inner circle', 'ring.inner', 'inner.on', 'Inner circle', 'bool', true, { info: 'Ring of dots or short curved lines inside the dial. New in the studio. Not in the Dart yet.' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.style', 'Made of', 'select', 'dots', { opts: [['dots', 'Dots'], ['dashes', 'Curved line pieces']] });
def('Ring', 'Inner circle', 'ring.inner', 'inner.count', 'How many', 'int', 60, { min: 3, max: 240, step: 1 });
def('Ring', 'Inner circle', 'ring.inner', 'inner.inset', 'Distance inside', 'num', 22, { min: -40, max: 120, step: .5, unit: 'px', info: 'Same scale as the Bearing line. 22 sits on the bearing line.' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.dot', 'Dot size', 'num', 1.1, { min: .2, max: 8, step: .05, unit: 'px', info: 'Used when made of dots.' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.dashLen', 'Piece length', 'num', .55, { min: .02, max: .98, step: .01, unit: 'of spacing', info: 'Used when made of curved line pieces. Higher = longer pieces, smaller gaps.' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.width', 'Piece thickness', 'num', 1.2, { min: .1, max: 8, step: .05, unit: 'px', info: 'Used when made of curved line pieces.' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.round', 'Rounded piece ends', 'bool', false);
def('Ring', 'Inner circle', 'ring.inner', 'inner.color', 'Color', 'color', '#BCEBFF');
def('Ring', 'Inner circle', 'ring.inner', 'inner.opacity', 'Strength', 'num', .75, { min: 0, max: 1, step: .01 });
def('Ring', 'Inner circle', 'ring.inner', 'inner.glow', 'Glow blur', 'num', 2, { min: 0, max: 20, step: .1, unit: 'px' });
def('Ring', 'Inner circle', 'ring.inner', 'inner.glowStrength', 'Glow strength', 'num', .5, { min: 0, max: 1, step: .01 });
motionDefs('Inner circle', 'ring.inner', 'inner', 'Inner circle', { mode: 'own', dir: -1, period: 24, keep: true, turnWith: false });
[0, 1, 2].forEach(i => motionDefs('Band spin', 'ring.band:' + i, 'band' + (i + 1), 'Band ' + (i + 1), { mode: 'follow', dir: 1, period: 36, keep: false, turnWith: true }));

// Pointer
def('Pointer', 'Dot', 'pointer.dot', 'dot.on', 'Pointer dot', 'bool', true, { info: 'The glowing dot that shows which shape is selected.' });
def('Pointer', 'Dot', 'pointer.dot', 'dot.size', 'Dot size', 'num', .23, { min: .02, max: 1, step: .005, unit: 'of ring' });
def('Pointer', 'Dot', 'pointer.dot', 'dot.inset', 'Distance inside ring', 'num', .37, { min: -1, max: 2, step: .01, unit: 'of ring' });
def('Pointer', 'Dot', 'pointer.dot', 'dot.glow', 'Glow blur', 'num', .85, { min: 0, max: 4, step: .05, unit: '×' });
def('Pointer', 'Dot', 'pointer.dot', 'dot.glowBase', 'Glow strength', 'num', .38, { min: 0, max: 1, step: .01 });
def('Pointer', 'Dot', 'pointer.dot', 'dot.glowBoost', 'Lined-up glow boost', 'num', .28, { min: 0, max: 1, step: .01 });
def('Pointer', 'Dot', 'pointer.dot', 'dot.colorMode', 'Dot color', 'select', 'blend', { opts: [['blend', 'Blend of shape colors'], ['fixed', 'One color']] });
def('Pointer', 'Dot', 'pointer.dot', 'dot.color', 'Fixed color', 'color', '#169EFF');
def('Pointer', 'Arrow', 'pointer.arrow', 'arrow.on', 'Arrow', 'bool', true, { info: 'The pale chevron on the ring at the selection point.' });
def('Pointer', 'Arrow', 'pointer.arrow', 'arrow.size', 'Arrow size', 'num', .30, { min: .02, max: 1, step: .005, unit: 'of ring' });
def('Pointer', 'Arrow', 'pointer.arrow', 'arrow.width', 'Line width', 'num', 1.35, { min: .1, max: 8, step: .05, unit: 'px' });
def('Pointer', 'Arrow', 'pointer.arrow', 'arrow.opacity', 'Strength', 'num', .85, { min: 0, max: 1, step: .01 });
def('Pointer', 'Arrow', 'pointer.arrow', 'arrow.color', 'Color', 'color', '#BCEBFF');
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.on', 'Grooves', 'bool', true, { info: 'The two dark slanted slots cut into the ring at the selection point.' });
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.color', 'Color', 'color', '#075264');
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.opacity', 'Strength', 'num', .82, { min: 0, max: 1, step: .01 });
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.spread', 'Spread at inner edge', 'num', .48, { min: 0, max: 1.5, step: .01, unit: 'of ring' });
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.tip', 'Spread at outer edge', 'num', .06, { min: 0, max: 1.5, step: .01, unit: 'of ring' });
def('Pointer', 'Grooves', 'pointer.grooves', 'grooves.slot', 'Slot width', 'num', .06, { min: .005, max: .4, step: .005, unit: 'of ring' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.on', 'Outer station ticks', 'bool', true, { info: 'Small blue marks just outside the ring at each shape position.' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.len', 'Length', 'num', 5.5, { min: .5, max: 60, step: .1, unit: '°' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.offset', 'Distance outside', 'num', .14, { min: -1, max: 2, step: .01, unit: 'of ring' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.width', 'Width', 'num', 1, { min: .1, max: 8, step: .05, unit: 'px' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.widthBoost', 'Lined-up width boost', 'num', .5, { min: 0, max: 6, step: .05, unit: 'px' });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.opacity', 'Strength', 'num', .35, { min: 0, max: 1, step: .01 });
def('Pointer', 'Station ticks', 'pointer.ticks', 'pticks.boost', 'Lined-up boost', 'num', .40, { min: 0, max: 1, step: .01 });

// Feel (behavior)
def('Feel', 'Touch light', 'feel', 'feel.touchLight', 'Light under your finger', 'num', .28, { min: 0, max: 1, step: .01 });
def('Feel', 'Touch light', 'feel', 'feel.touchWidth', 'Light width', 'num', 2.2, { min: .5, max: 12, step: .1, unit: 'px' });
def('Feel', 'Touch light', 'feel', 'feel.touchGlow', 'Light softness', 'num', 5, { min: 0, max: 30, step: .5, unit: 'px' });
def('Feel', 'Touch light', 'feel', 'feel.touchResponse', 'Light response time', 'num', .10, { min: .01, max: .6, step: .01, unit: 's' });
def('Feel', 'Turning', 'feel', 'feel.snapEase', 'Settle motion', 'select', 'out', { opts: [['out','Smooth settle'],['soft','Soft settle'],['smooth','Ease in and out'],['linear','Constant speed']] });
def('Feel', 'Turning', 'feel', 'feel.snap', 'Snap speed', 'int', 220, { min: 20, max: 2000, step: 10, unit: 'ms', info: 'How fast the ring settles onto the nearest shape after you let go.' });
def('Feel', 'Turning', 'feel', 'feel.haptic', 'Click per shape (vibrate)', 'bool', true, { info: 'Phone buzz as you pass each shape. Works on Android Chrome.' });
def('Feel', 'Turning', 'feel', 'feel.detentGap', 'Min time between clicks', 'int', 90, { min: 0, max: 500, step: 5, unit: 'ms' });
def('Feel', 'Turning', 'ring.markers', 'feel.alignZone', 'Lined-up zone', 'num', 25.78, { min: 2, max: 90, step: .5, unit: '°', info: 'How close the ring must be to a shape before it starts lighting up.' });
def('Feel', 'Turning', 'feel', 'feel.turnStart', 'Turn starts after', 'num', 1.03, { min: 0, max: 20, step: .05, unit: '°' });
def('Feel', 'Turning', 'feel', 'feel.grabMargin', 'Grab margin', 'num', 4, { min: 0, max: 40, step: .5, unit: 'px', info: 'How far off the ring your finger can drift and keep turning it.' });
def('Feel', 'Confirm', 'feel.inner', 'feel.tapTolerance', 'Tap wiggle allowed', 'num', 10, { min: 0, max: 60, step: .5, unit: 'px', info: 'A tap inside the ring confirms only if the finger moved less than this.' });
def('Exit', 'Dismantle', 'exit', 'dis.loop', 'Replay the exit on a loop while you edit', 'bool', true, { info: 'While you are on the Exit controls, the exit plays, the dial comes back, and it plays again, so you see every change. Studio only.' });
def('Exit', 'Dismantle', 'exit', 'dis.loopPause', 'Pause between replays', 'num', .8, { min: 0, max: 6, step: .1, unit: 's' });
def('Exit', 'Dismantle', 'exit', 'dis.on', 'Animate after middle is confirmed', 'bool', true, { info: 'Press "Play exit" to watch it without leaving.' });
def('Exit', 'Dismantle', 'exit', 'dis.style', 'Disappearance style', 'select', 'unbuild', { opts: [['unbuild','Color to outlines, then dismantle'],['fade','Dissolve smoothly'],['shrink','Contract into the glass'],['strips','Pull away in strips']] });
def('Exit', 'Dismantle', 'exit', 'dis.seconds', 'Duration', 'num', 1.2, { min: .2, max: 4, step: .02, unit: 's' });
def('Exit', 'Dismantle', 'exit', 'dis.strips', 'Strips', 'int', 18, { min: 2, max: 60, step: 1, info: 'The dial pulls away left in this many horizontal strips.' });
def('Exit', 'Dismantle', 'exit', 'dis.stagger', 'Strip delay', 'num', .017, { min: 0, max: .06, step: .001 });
def('Exit', 'Dismantle', 'exit', 'dis.sweep', 'Strip pull time', 'num', .40, { min: .05, max: 1, step: .01 });
def('Exit', 'Dismantle', 'exit', 'dis.fadeStart', 'Fade starts at', 'num', .12, { min: 0, max: .9, step: .01 });
def('Exit', 'Dismantle', 'exit', 'dis.fadeLen', 'Fade length', 'num', .65, { min: .05, max: 1, step: .01 });
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.lines', 'Show blueprint lines', 'bool', true);
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.color', 'Line color', 'color', '#BCEBFF');
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.pull', 'Pull-line color', 'color', '#008BFF');
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.alpha', 'Line strength', 'num', .66, { min: 0, max: 1, step: .01 });
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.width', 'Line width', 'num', .65, { min: .2, max: 3, step: .05, unit: 'px' });
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.spread', 'Rings spread apart', 'num', 25, { min: 0, max: 80, step: 1, unit: 'px' });
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.ringGap', 'Ring size step', 'num', 13, { min: 0, max: 50, step: 1, unit: 'px' });
def('Exit', 'Blueprint lines', 'exit.lines', 'dis.ticks', 'Tick marks per ring', 'int', 12, { min: 0, max: 48, step: 1 });

// Center text
def('Text', 'RAVEN label', 'text.raven', 'raven.on', 'Show', 'bool', true);
def('Text', 'RAVEN label', 'text.raven', 'raven.text', 'Wording', 'text', 'R A V E N');
def('Text', 'RAVEN label', 'text.raven', 'raven.size', 'Size', 'num', 10, { min: 4, max: 40, step: .5, unit: 'px' });
def('Text', 'RAVEN label', 'text.raven', 'raven.spacing', 'Letter spacing', 'num', 3, { min: -2, max: 20, step: .5, unit: 'px' });
def('Text', 'RAVEN label', 'text.raven', 'raven.weight', 'Weight', 'select', 400, { opts: [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semi-bold'], [700, 'Bold']] });
def('Text', 'RAVEN label', 'text.raven', 'raven.color', 'Color', 'color', '#FFFFFF');
def('Text', 'RAVEN label', 'text.raven', 'raven.opacity', 'Strength', 'num', .75, { min: 0, max: 1, step: .01 });
def('Text', 'Mode name', 'text.title', 'title.size', 'Size', 'num', 23, { min: 6, max: 60, step: .5, unit: 'px' });
def('Text', 'Mode name', 'text.title', 'title.weight', 'Weight', 'select', 500, { opts: [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semi-bold'], [700, 'Bold']] });
def('Text', 'Mode name', 'text.title', 'title.color', 'Color', 'color', '#FFFFFF');
def('Text', 'Mode name', 'text.title', 'title.spacing', 'Letter spacing', 'num', 0, { min: -2, max: 20, step: .5, unit: 'px' });
def('Text', 'Mode name', 'text.title', 'title.glowOn', 'Glow', 'bool', true);
def('Text', 'Mode name', 'text.title', 'title.glowShape', 'Glow uses shape color', 'bool', true);
def('Text', 'Mode name', 'text.title', 'title.glowColor', 'Glow color (if not shape)', 'color', '#169EFF');
def('Text', 'Mode name', 'text.title', 'title.glowBlur', 'Glow blur', 'num', 12, { min: 0, max: 60, step: .5, unit: 'px', dart: 'Shadow(blurRadius: 12)', info: 'This was the only control the old studio showed (blur Radius 3).' });
def('Text', 'Hint line', 'text.hint', 'hint.on', 'Show', 'bool', true);
def('Text', 'Hint line', 'text.hint', 'hint.size', 'Size', 'num', 14, { min: 4, max: 40, step: .5, unit: 'px' });
def('Text', 'Hint line', 'text.hint', 'hint.weight', 'Weight', 'select', 400, { opts: [[300, 'Light'], [400, 'Regular'], [500, 'Medium'], [600, 'Semi-bold'], [700, 'Bold']] });
def('Text', 'Hint line', 'text.hint', 'hint.color', 'Color', 'color', '#BCEBFF');
def('Text', 'Hint line', 'text.hint', 'hint.ready', 'When lined up', 'text', 'Tap inside to confirm');
def('Text', 'Hint line', 'text.hint', 'hint.turning', 'While turning', 'text', 'Turn the ring');
def('Text', 'Hint line', 'text.hint', 'hint.done', 'After confirm', 'text', 'Aligned');
def('Text', 'Layout', 'text.all', 'text.y', 'Block up / down', 'num', -38, { min: -200, max: 200, step: .5, unit: 'px' });
def('Text', 'Layout', 'text.all', 'text.gap1', 'Gap under RAVEN', 'num', 10, { min: 0, max: 60, step: .5, unit: 'px' });
def('Text', 'Layout', 'text.all', 'text.gap2', 'Gap under name', 'num', 7, { min: 0, max: 60, step: .5, unit: 'px' });
def('Text', 'Layout', 'text.all', 'text.fade', 'Fade-in starts at', 'num', .45, { min: 0, max: .95, step: .01, unit: 'of rise' });

/* ---------- dial stops: rest position, names, pages, icons, unread badges ---------- */
def('Stops', 'Resting position', 'pointer.arrow', 'rest.on', 'Arrow starts off a stop', 'bool', true, { info: 'On = when the dial opens the arrow sits a little off, nothing is chosen, and the user turns the dial onto a stop.' });
def('Stops', 'Resting position', 'pointer.arrow', 'rest.offset', 'How far off', 'num', -10, { min: -180, max: 180, step: .5, unit: '°', info: 'Minus = to the left (north-west of the first stop). Plus = to the right.' });
def('Stops', 'Resting position', 'pointer.arrow', 'rest.from', 'Rests next to', 'select', 0, { opts: [[0, 'Stop 1'], [1, 'Stop 2'], [2, 'Stop 3'], [3, 'Stop 4']] });
def('Stops', 'Resting position', 'text.title', 'rest.title', 'Name shown while resting', 'text', '', { info: 'Leave empty to show no name until a stop is chosen.' });
def('Stops', 'Resting position', 'text.hint', 'hint.rest', 'Hint while resting', 'text', 'Turn the ring');
STOP_DEF.forEach((d, i) => {
  const S = 'Stop ' + (i + 1), t = 'shape:' + i, a0 = Math.round(Math.atan2(SHAPES[i].pos[0], -SHAPES[i].pos[1]) / D2R * 2) / 2;
  def('Stops', S, t, 'stop' + i + '.on', 'Use this stop', 'bool', d.on, { info: 'Off = the shape is hidden and the ring never stops here.' });
  def('Stops', S, t, 'stop' + i + '.name', 'Name', 'text', d.name);
  def('Stops', S, t, 'stop' + i + '.page', 'Opens page', 'select', d.page, { opts: [], info: 'Where tapping the middle takes you when this stop is chosen. Pages marked "not built yet" show a note in the studio.' });
  def('Stops', S, t, 'stop' + i + '.icon', 'Icon', 'select', d.icon, { opts: ICON_OPTS });
  def('Stops', S, t, 'stop' + i + '.angle', 'Angle around the dial', 'num', a0, { min: -180, max: 180, step: .5, unit: '°', info: '0 = top, 90 = right, -90 = left. Moves the shape around the ring; the ring stops there.' });
  def('Stops', S, t, 'stop' + i + '.badge', 'Unread number', 'bool', true, { info: i === 2 ? 'Deals: unread messages from people who want to buy something you are selling.' : 'Unread count shown on the shape.' });
  def('Stops', S, t, 'stop' + i + '.count', 'Test count', 'int', d.count, { min: 0, max: 999, step: 1, info: 'Studio test number. In the app this is the real unread count; 0 hides the number.' });
});
def('Stops', 'Unread numbers', 'shape:0', 'badge.size', 'Size', 'num', 11, { min: 5, max: 30, step: .5, unit: 'px' });
def('Stops', 'Unread numbers', 'shape:0', 'badge.x', 'Left / right on the shape', 'num', .36, { min: -.8, max: .8, step: .01, unit: 'of shape' });
def('Stops', 'Unread numbers', 'shape:0', 'badge.y', 'Up / down on the shape', 'num', -.36, { min: -.8, max: .8, step: .01, unit: 'of shape' });
def('Stops', 'Unread numbers', 'shape:0', 'badge.fill', 'Bubble color', 'color', '#FF3B4E');
def('Stops', 'Unread numbers', 'shape:0', 'badge.fillOn', 'Show bubble', 'bool', true, { info: 'Off = just the number, no bubble.' });
def('Stops', 'Unread numbers', 'shape:0', 'badge.text', 'Number color', 'color', '#FFFFFF');
def('Stops', 'Unread numbers', 'shape:0', 'badge.weight', 'Weight', 'select', 700, { opts: [[400, 'Regular'], [500, 'Medium'], [700, 'Bold'], [900, 'Black']] });
def('Stops', 'Unread numbers', 'shape:0', 'badge.glow', 'Glow', 'num', 6, { min: 0, max: 30, step: .5, unit: 'px' });
def('Stops', 'Unread numbers', 'shape:0', 'badge.max', 'Show "99+" above', 'int', 99, { min: 9, max: 999, step: 1 });

SHAPES.forEach((s, i) => {
  const g = 'Stop ' + (i + 1) + ' look', t = 'shape:' + i, p = 's' + i + '.';
  def(g, 'Place', t, p + 'x', 'Left / right', 'num', s.pos[0], { min: -300, max: 300, step: .5, unit: 'px', info: 'Moving a shape also moves where the ring stops for it.' });
  def(g, 'Place', t, p + 'y', 'Up / down', 'num', s.pos[1], { min: -350, max: 350, step: .5, unit: 'px' });
  def(g, 'Place', t, p + 'size', 'Size', 'num', 73.44, { min: 20, max: 220, step: .5, unit: 'px' });
  def(g, 'Color', t, p + 'color', 'Color', 'color', s.color);
  def(g, 'Spin', t, p + 'spinOn', 'Spin', 'bool', true, { info: `The ${s.kind.toLowerCase()} turns slowly in place; the icon inside stays facing you.` });
  def(g, 'Spin', t, p + 'period', 'Seconds per turn', 'num', s.period, { min: 1, max: 240, step: .5, unit: 's' });
  def(g, 'Spin', t, p + 'dir', 'Direction', 'select', 1, { opts: [[1, 'Forward'], [-1, 'Reverse']] });
  def(g, 'Spin', t, p + 'axis', 'Spin axis', 'select', 'y', { opts: [['x', 'X · tumble up / down'], ['y', 'Y · turn left / right'], ['z', 'Z · turn like a wheel'], ['custom', 'Custom XYZ axis']], info: 'Each shape has its own axis. Changing it continues smoothly from the current pose.' });
  def(g, 'Spin', t, p + 'response', 'Speed / direction smoothing', 'num', .18, { min: 0, max: 2, step: .01, unit: 's', info: 'How gently motion responds to a changed speed, direction, or axis. Spin off holds the current pose.' });
  def(g, 'Spin', t, p + 'start', 'Start angle', 'num', s.start, { min: -180, max: 180, step: .5, unit: '°' });
  def(g, 'Orientation', t, p + 'tilt', 'X tilt toward you', 'num', -10.886, { min: -180, max: 180, step: .5, unit: '°' });
  def(g, 'Orientation', t, p + 'yaw', 'Y turn left / right', 'num', 0, { min: -180, max: 180, step: .5, unit: '°' });
  def(g, 'Orientation', t, p + 'roll', 'Z roll', 'num', 0, { min: -180, max: 180, step: .5, unit: '°' });
  for (const [a, v] of [['X', 0], ['Y', 1], ['Z', 0]]) def(g, 'Custom axis', t, p + 'axis' + a, a + ' weight', 'num', v, { min: -1, max: 1, step: .01, info: 'Used when Spin axis is Custom XYZ axis. Weights are normalized; all zero uses Y.' });
  if (i > 0) {
    def(g, 'Proportions', t, p + 'w', 'Width', 'num', 1, { min: .2, max: 2.5, step: .01, unit: '×' });
    def(g, 'Proportions', t, p + 'h', 'Height', 'num', 1, { min: .2, max: 2.5, step: .01, unit: '×' });
    def(g, 'Proportions', t, p + 'd', 'Depth', 'num', 1, { min: .2, max: 2.5, step: .01, unit: '×' });
  } else {
    def(g, 'Proportions', t, p + 'r', 'Sphere size inside box', 'num', .43, { min: .1, max: .7, step: .005, unit: 'of box' });
  }
  def(g, 'Glow', t, p + 'glowWidth', 'Glow width', 'num', 3, { min: 0, max: 20, step: .1, unit: 'px' });
  def(g, 'Glow', t, p + 'glowBlur', 'Glow blur', 'num', 4.5, { min: 0, max: 30, step: .1, unit: 'px' });
  def(g, 'Glow', t, p + 'glowOpacity', 'Glow strength', 'num', i === 0 ? .72 : .62, { min: 0, max: 1, step: .01 });
  def(g, 'Glow', t, p + 'glowBoost', 'Lined-up boost', 'num', 1, { min: 0, max: 4, step: .05, unit: '×', info: 'How much brighter and wider the glow gets when the ring lines up with this shape.' });
  def(g, 'Glass', t, p + 'fill', 'Glass fill', 'num', 1, { min: 0, max: 4, step: .05, unit: '×' });
  def(g, 'Glass', t, p + 'edge', 'Edge brightness', 'num', 1, { min: 0, max: 2, step: .05, unit: '×' });
  if (i > 0) {
    def(g, 'Glass', t, p + 'backEdge', 'Back edges', 'num', 1, { min: 0, max: 2, step: .05, unit: '×' });
    def(g, 'Glass', t, p + 'shine', 'Front shine', 'num', 1, { min: 0, max: 4, step: .05, unit: '×' });
    def(g, 'Glass', t, p + 'inner', 'Inner outline', 'num', 1, { min: 0, max: 2, step: .05, unit: '×' });
  } else {
    def(g, 'Glass', t, p + 'arc', 'Top shine arc', 'bool', true);
    def(g, 'Glass', t, p + 'seams', 'Seam lines', 'bool', true);
    def(g, 'Glass', t, p + 'glint', 'Glint', 'bool', true);
  }
  def(g, 'Icon', t, p + 'iconOn', 'Show icon', 'bool', true);
  def(g, 'Icon', t, p + 'iconSize', 'Icon size', 'num', s.icon, { min: .2, max: 2, step: .01, unit: 'of box' });
  def(g, 'Icon', t, p + 'iconX', 'Icon left / right', 'num', 0, { min: -.5, max: .5, step: .005, unit: 'of box' });
  def(g, 'Icon', t, p + 'iconY', 'Icon up / down', 'num', s.iconY, { min: -.5, max: .5, step: .005, unit: 'of box' });
  def(g, 'Icon', t, p + 'iconLine', 'Line thickness', 'num', 1, { min: .2, max: 4, step: .05, unit: '×' });
  def(g, 'Icon', t, p + 'iconGlow', 'Icon glow', 'num', 1, { min: 0, max: 5, step: .05, unit: '×' });
  def(g, 'Icon', t, p + 'iconCore', 'Core color', 'color', '#FFFFFF');
});


  },
  toolbar: [{ label: 'Replay', title: 'Play the rise-in again', onclick: () => replay() }, { label: 'Close', title: 'Play the close animation', onclick: () => closeDial() }, { label: 'Play exit', title: 'Preview the confirmed exit, then replay the entrance', onclick: () => { ST.dis = 0; ST.disStay = true; ST.closing=true; ST.navStarted=false; } }],
  onSet(k) { P = sc.P; const reset = /^s([0-3])\.start$/.exec(k); if (reset) shapeMotion[+reset[1]] = window.RavenMotion.create(motionSettings(+reset[1])); if (/^s\d\.(x|y)$/.test(k)) syncAngles(); const sa = /^stop([0-3])\.angle$/.exec(k); if (sa) { const i = +sa[1], r = Math.hypot(P['s' + i + '.x'], P['s' + i + '.y']) || 150, a = P[k] * D2R; P['s' + i + '.x'] = Math.round(r * Math.sin(a) * 2) / 2; P['s' + i + '.y'] = Math.round(-r * Math.cos(a) * 2) / 2; }
    if (/^stop\d\.on$/.test(k) && !live(ST.hi)) ST.hi = liveList()[0];
    if ((/^s\d\.(x|y)$/.test(k) || /^stop\d\.(angle|on)$/.test(k) || /^rest\./.test(k)) && !ST.grab && !ST.turn.on) { if (/^rest\./.test(k)) { ST.rest = !!P['rest.on']; if (ST.rest) ST.hi = live(+P['rest.from']) ? +P['rest.from'] : liveList()[0]; ST.ready = !ST.rest; } const m = metrics(); ST.angle = restAngle(m); } },
  onLoad() { P = sc.P;
    shapeMotion.length = 0; syncAngles(); if (!ST.grab) { ST.rest = !!P['rest.on']; if (ST.rest || !live(ST.hi)) ST.hi = live(+P['rest.from']) ? +P['rest.from'] : liveList()[0]; ST.ready = !ST.rest; const m = metrics(); ST.angle = restAngle(m); } },
  onShow() { ST.dis = -1; replay(); },
  update(dt, now) {
    P = sc.P;
    if (ST.rise.mode === 'fwd') {
      const side=P['dial.entry.style']==='sideTurn';
      if(side){
        // A first visible frame at zero, then a bounded paint clock. An
        // expensive initial frame cannot skip the rise, turn or glow.
        if(!K.asgardRavenPreview||K.ravenLaunchAllowed){
          if(ST.rise.started) ST.rise.elapsed=(ST.rise.elapsed||0)+Math.min(dt*1000,40);
          else {ST.rise.elapsed=0;ST.rise.started=true;}
        }
      }
      ST.rise.v=clamp((side?ST.rise.elapsed||0:now-ST.rise.t0)/(side?entranceSpan():P['anim.rise']),0,1);
      if(ST.rise.v>=1)ST.rise.mode='done';
    }
    else if (ST.rise.mode === 'rev') { ST.rise.v = Math.max(0, ST.rise.from - (now - ST.rise.t0) / P['anim.close']); if (ST.rise.v <= 0) { ST.rise.mode = 'closed'; K.status('Dial closed. Press Close again or tap the screen to open it.'); } }
    if(!window.RavenGlass||!sc.isEntering(now))for (let i = 0; i < 4; i++) window.RavenMotion.advance(motionState(i), motionSettings(i), dt);
    if (ST.turn.on) { const p = clamp((now - ST.turn.t0) / P['feel.snap'], 0, 1); ST.angle = ST.turn.from + (ST.turn.to - ST.turn.from) * window.RavenGlass.ease(p,P['feel.snapEase']); if (p >= 1) { ST.turn.on = false; if (ST.armed && !ST.closing) { ST.armed = false; ST.ready = true; } } }
    if (ST.dis >= 0) { ST.dis = Math.min(1, ST.dis + dt / Math.max(.05, P['dis.seconds'])); if (ST.dis >= 1) finishExit(); }
    // Studio: keep replaying the entrance while its controls are open.
    const editingEntrance = !K.viewOnly && K.cur === sc && sc.ui.group === 'Dial' && LOOP_SECTIONS.has(sc.ui.section);
    const editingExit = !K.viewOnly && K.cur === sc && sc.ui.group === 'Exit';
    const settled = !P['anim.hold'] && ST.rise.mode === 'done' && !G.entering && ST.dis < 0 && !ST.closing && ST.active == null;
    if (editingEntrance && P['build.loop'] && settled) { ST.loopWait = (ST.loopWait || 0) + dt; if (ST.loopWait >= P['build.loopPause']) { ST.loopWait = 0; replay(); } }
    else if (editingExit && P['dis.loop'] && settled) { ST.loopWait = (ST.loopWait || 0) + dt; if (ST.loopWait >= P['dis.loopPause']) { ST.loopWait = 0; ST.dis = 0; ST.disStay = true; ST.closing = true; ST.navStarted = false; } }
    else ST.loopWait = 0;
    const response=1-Math.exp(-dt/Math.max(.01,P['feel.touchResponse']));touch.press+=((ST.active!=null?1:0)-touch.press)*response;touch.x+=(touch.tx-touch.x)*response;touch.y+=(touch.ty-touch.y)*response;
    ST.amb += dt; if (ST.active == null) ST.wob += dt * P['wobble.speed'];
    const complete=!window.RavenGlass||!sc.isEntering(now);
    const manual=P['dial.entry.style']==='sideTurn'&&P['dial.entry.manualSpin'];
    const motor = (!manual && ST.idle) || (P['ring.spinAfterGrab'] && (!manual||ST._spinInteractive) && !ST.grab);
    if (complete && motor && P['ring.spinOn'] && ST.rise.v >= 1 && !ST.turn.on && !ST.closing) ST.spin += dt * TAU / Math.max(.5, P['ring.spinPeriod']) * P['ring.spinDir'];
    for (const k of RING_MOTION) {
      if (!complete || P[k + '.mode'] !== 'own' || ST.rise.v < 1 || ST.closing || (manual&&!ST._spinInteractive)) continue;
      if (P[k + '.keep'] || (motor && !ST.turn.on)) ST.own[k] = ((ST.own[k] || 0) + dt * TAU / Math.max(.5, P[k + '.period']) * (P[k + '.dir'] < 0 ? -1 : 1)) % TAU;
    }
  },
  draw(ctx, now, studio) {
    P=sc.P;const m=metrics(),arrival=entranceState(now),ge=arrival.glass,de=arrival.dial;
    const reveal=de.style==='follow'?arrival.rv:de.trace;
    G.glassEntry=ge;G.dialEntry=de;G.ty=de.y;sc.ty=de.y;G.entering=Math.min(ge.progress,de.progress)<1;
    const dp=ST.dis>=0?ST.dis:0,exit=P['dis.style'],ep=window.RavenGlass.ease(dp,'smooth');
    // The camera is drawn by StudioKit before these transparent layers. It
    // remains live during the entire build, interaction, and confirmed exit.
    const glassFade=1-window.RavenGlass.ease(clamp((dp-.76)/.24,0,1),'smooth');
    if(ge.alpha>0&&glassFade>0&&P['glass.on']){
      const material=layer('glass',x=>drawGlass(x,m,ge.t,ge));
      ctx.save();ctx.translate(ge.x,ge.y);ctx.globalAlpha*=ge.alpha*glassFade;if(ge.blur>0)blur(ctx,ge.blur);
      entranceClip(ctx,ge,{l:m.glassLeft,r:m.glassRight,t:m.glassTop,b:m.glassBottom},m,'glass');
      ctx.drawImage(material,0,0,K.W,K.H);ctx.restore();
    }
    if(de.alpha<=0){if(appFrame())window.StudioAppCurrent.chrome(ctx,K.W,K.H);return;}
    const build=dp>0&&exit==='unbuild'?1-ep:de.style==='blueprint'?de.progress:null;
    const art=layer('dial',x=>drawDialContents(x,m,reveal,build));
    ctx.save();applyEntrance(ctx,de,m);
    entranceClip(ctx,de,{l:0,r:K.W,t:0,b:K.H},m,de.style==='follow'?'glass':'dial');
    if(dp>0&&exit==='strips'){
      const n=Math.max(1,Math.round(P['dis.strips'])),clip=new Path2D();
      for(let i=0;i<n;i++){const local=K.smooth((dp-i*P['dis.stagger'])/Math.max(.01,P['dis.sweep']));clip.rect(0,K.H*i/n,K.W*(1-local),K.H/n+.2);}ctx.clip(clip);
      ctx.globalAlpha*=1-K.smooth((dp-P['dis.fadeStart'])/Math.max(.01,P['dis.fadeLen']));
    }else if(dp>0&&exit!=='unbuild'){
      ctx.globalAlpha*=1-ep;
      if(exit==='shrink'){ctx.translate(m.cx,m.cy);ctx.scale(1-ep*.95,1-ep*.95);ctx.translate(-m.cx,-m.cy);}
    }
    ctx.drawImage(art,0,0,K.W,K.H);
    if(de.style==='sideTurn'&&dp===0&&de.progress<1){
      const pulse=window.RavenGlass.connection(de.progress).pulse*P['dial.entry.connection'];
      if(pulse>0){
        ctx.save();ctx.filter='none';ctx.globalCompositeOperation='lighter';
        ctx.translate(m.cx,m.cy);ctx.transform(...(G.pose||[1,0,0,1]),0,0);ctx.translate(-m.cx,-m.cy);
        const u=m.thickness/32;
        for(const b of bandList(m,ST.angle+ST.spin)){
          for(const [w,col,a,shadow] of [[P['bands.width']*u+8,'#48bfff',.48,16],[Math.max(2,P['bands.width']*u*.75),'#8be9ff',.8,7],[1.8,'#ffffff',1,2]]){
            ctx.lineWidth=w;ctx.lineCap='round';ctx.strokeStyle=rgba(col,clamp(a*pulse,0,1));ctx.shadowColor=col;ctx.shadowBlur=shadow;
            ctx.beginPath();ctx.arc(m.cx,m.cy,b.rr,b.start,b.start+b.sweep);ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    if(dp>0&&exit==='strips'&&P['dis.lines'])drawDismantleLines(ctx,m,dp);
    ctx.restore();
    if(appFrame())window.StudioAppCurrent.chrome(ctx,K.W,K.H);
    if(studio&&!G.entering&&ST.dis<0){ctx.save();const target=K.currentTarget?K.currentTarget():'';if(target.startsWith('glass'))ctx.translate(ge.x,ge.y);else if(!target.startsWith('bg'))applyEntrance(ctx,{...de,alpha:1,blur:0},m);K.hl(ctx,now);ctx.restore();}
  },
  highlight(ctx, base, sub, H1, now) {
    P = sc.P; const m = metrics(), W = K.W, H = K.H; const strong = true;
  const c = { x: m.cx, y: m.cy }, u = m.thickness / 32, r = m.radius, th = m.thickness;
  const circ = rr => () => { ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(1, rr), 0, TAU); };
  const box = (b, pad = 3) => () => { ctx.beginPath(); ctx.roundRect(b.x - pad, b.y - pad, b.w + pad * 2, b.h + pad * 2, 6); };
  const arcBand = (rr, w, s, sw) => () => { const a = rr + w / 2, b = Math.max(1, rr - w / 2); ctx.beginPath(); ctx.arc(c.x, c.y, a, s, s + sw); ctx.arc(c.x, c.y, b, s + sw, s, true); ctx.closePath(); };
  const ringPose = fn => { const ps = G.pose || [1, 0, 0, 1]; ctx.save(); ctx.translate(c.x, c.y); ctx.transform(ps[0], ps[1], ps[2], ps[3], 0, 0); ctx.translate(-c.x, -c.y); fn(); ctx.restore(); };
  const bands = G.bands || [];
  switch (base) {
    case 'bg': H1(() => { ctx.beginPath(); ctx.rect(3, 3 - G.ty, W - 6, H - 6); }); break;
    case 'exit': case 'exit.lines': H1(circ(r + th / 2 + 6)); for (let i = 0; i < 4; i++) { const st = m.st[i]; H1(() => { ctx.beginPath(); ctx.arc(st.x, st.y, st.size / 2 + 4, 0, TAU); }); } break;
    case 'dial': { let R = r + th; m.st.forEach(s => R = Math.max(R, Math.hypot(s.x - c.x, s.y - c.y) + s.size / 2)); H1(circ(R + 6)); break; }
    case 'glass': H1(() => { ctx.beginPath(); ctx.roundRect(m.glassLeft - 3, m.glassTop - 3, m.glassRight - m.glassLeft + 6, m.glassBottom - m.glassTop + 6, P['glass.round'] + 3); }); break;
    case 'glass.shine': H1(() => { ctx.beginPath(); ctx.roundRect(m.glassLeft + 18, m.glassTop - 5, (m.glassRight - m.glassLeft) * P['glass.shineLen'] - 14, 12, 4); }); break;
    case 'ring.all': case 'ring.spin': ringPose(() => { H1(circ(r + th / 2 + 2)); H1(circ(r - th / 2 - 2)); }); break;
    case 'ring.band': ringPose(() => bands.forEach((b, i) => { if (sub == null || +sub === i) H1(arcBand(b.rr, P['bands.width'] * u + 4, b.start, b.sweep)); })); break;
    case 'ring.edges': ringPose(() => bands.forEach(b => { if (sub !== 'out') H1(arcBand(b.rr - P['edges.offset'] * u, 3, b.start, b.sweep)); if (sub !== 'in') H1(arcBand(b.rr + P['edges.offset'] * u, 3, b.start, b.sweep)); })); break;
    case 'ring.streak': ringPose(() => bands.forEach(b => H1(arcBand(b.rr, P['streak.width'] * u + 4, b.start + P['streak.offset'] * D2R, b.sweep * P['streak.len'])))); break;
    case 'ring.depth': ringPose(() => { const rc = G.rear || c;
      if (sub === 'links') bands.forEach(b => [b.start, b.start + b.sweep].forEach(a => { const fx = c.x + Math.cos(a) * b.rr, fy = c.y + Math.sin(a) * b.rr, mx = fx + (rc.x - c.x) / 2, my = fy + (rc.y - c.y) / 2; H1(() => { ctx.beginPath(); ctx.arc(mx, my, Math.max(5, Math.hypot(rc.x - c.x, rc.y - c.y) / 2 + 3), 0, TAU); }); }));
      else bands.forEach(b => H1(() => { ctx.beginPath(); ctx.arc(rc.x, rc.y, b.rr + 2.5, b.start, b.start + b.sweep); ctx.arc(rc.x, rc.y, b.rr - 2.5, b.start + b.sweep, b.start, true); ctx.closePath(); })); }); break;
    case 'ring.contours': ringPose(() => { const o = P['contours.offset'] * u; if (sub !== 'back') { H1(circ(r + o)); H1(circ(r - o)); } if (sub !== 'front') { const rc = G.rear || c; [r + o, r - o].forEach(rr => H1(() => { ctx.beginPath(); ctx.arc(rc.x, rc.y, rr, 0, TAU); })); } }); break;
    case 'ring.bearing': ringPose(() => H1(arcBand(r - P['bearing.inset'] * u, 5, 0, TAU))); break;
    case 'ring.inner': ringPose(() => H1(arcBand(r - P['inner.inset'] * u, Math.max(5, (P['inner.style'] === 'dashes' ? P['inner.width'] : P['inner.dot'] * 2) * u + 4), 0, TAU))); break;
    case 'ring.ticks': ringPose(() => { const rr = r + P['ticks.offset'] * u; H1(circ(rr + 2)); H1(circ(rr - Math.max(P['ticks.majorLen'], P['ticks.minorLen']) * u - 2)); }); break;
    case 'ring.markers': ringPose(() => m.angles.forEach(a => { const half = P['markers.len'] * D2R / 2; H1(arcBand(r - P['markers.inset'] * u, P['markers.width'] * u + 5, a - half, half * 2)); })); break;
    case 'ring.grab': ringPose(() => { const half = P['grab.len'] * D2R / 2; H1(arcBand(r + P['grab.offset'] * u, P['grab.width'] * u + 5, (G.phase || 0) - half, half * 2)); }); break;
    case 'pointer.dot': if (G.marker) H1(() => { ctx.beginPath(); ctx.arc(G.marker.x, G.marker.y, G.dot * 1.6 + 3, 0, TAU); }); break;
    case 'pointer.arrow': case 'pointer.grooves': { const p = ringPoint(c, r, 0, ST.angle); H1(() => { ctx.beginPath(); ctx.arc(p.x, p.y, th * .75 + 3, 0, TAU); }); break; }
    case 'pointer.ticks': m.angles.forEach(a => { const p = ringPoint(c, r + th / 2 + th * P['pticks.offset'], 0, a); H1(() => { ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(6, (r + th / 2) * P['pticks.len'] * D2R / 2 + 3), 0, TAU); }); }); break;
    case 'feel': H1(circ(r + th / 2)); H1(circ(r - th / 2)); break;
    case 'feel.inner': H1(circ(r - th / 2)); break;
    case 'text.raven': case 'text.title': case 'text.hint': { const b = G.text && G.text[base.split('.')[1]]; if (b) H1(box(b)); break; }
    case 'text.all': { const bs = Object.values(G.text || {}); if (bs.length) { const x = Math.min(...bs.map(b => b.x)), y = Math.min(...bs.map(b => b.y)), x2 = Math.max(...bs.map(b => b.x + b.w)), y2 = Math.max(...bs.map(b => b.y + b.h)); H1(box({ x, y, w: x2 - x, h: y2 - y }, 5)); } break; }
    case 'shape': { const s = m.st[+sub]; if (s) H1(box({ x: s.x - s.size / 2, y: s.y - s.size / 2, w: s.size, h: s.size }, 2)); break; }
  }

  },
  bounds(base, sub) {
    P = sc.P; const m = metrics(), W = K.W, H = K.H;

  const c = { x: m.cx, y: m.cy }, r = m.radius, th = m.thickness;
  const e = (base||'').startsWith('glass') ? G.glassEntry : G.dialEntry;
  const sq = (x, y, s) => { const a=e?.rotation||0,z=e?.scale??1,dx=(x-m.cx)*z,dy=(y-m.cy)*z,cx=m.cx+dx*Math.cos(a)-dy*Math.sin(a)+(e?.x||0),cy=m.cy+dx*Math.sin(a)+dy*Math.cos(a)+(e?.y||0);s*=z;return {x:cx-s/2,y:cy-s/2,s}; };
  if (!base) return sq(c.x, c.y, (r + th) * 2.6);
  if (base === 'bg') return { x: 0, y: (H - W) / 2, s: W };
  if (base === 'glass' || base === 'dial') return sq(c.x, c.y, Math.max(r * 3.4, 200));
  if (base === 'glass.shine') return sq(m.glassLeft + (m.glassRight - m.glassLeft) * .25, m.glassTop, Math.max(120, (m.glassRight - m.glassLeft) * .55));
  if (base === 'pointer.dot' && G.marker) return sq(G.marker.x, G.marker.y, Math.max(70, th * 3.2));
  if (base === 'pointer.arrow' || base === 'pointer.grooves') { const p = ringPoint(c, r, 0, ST.angle); return sq(p.x, p.y, Math.max(80, th * 3.2)); }
  if (base.startsWith('text')) { const k = base.split('.')[1]; const b = G.text && (k === 'all' ? null : G.text[k]); if (b) return sq(b.x + b.w / 2, b.y + b.h / 2, Math.max(b.w * 1.4, 110)); return sq(c.x, c.y, r * 1.6); }
  if (base === 'shape') { const s = m.st[+sub] || m.st[ST.hi]; return sq(s.x, s.y, s.size * 1.6); }
  if (base === 'ring.markers' || base === 'pointer.ticks' || base === 'feel' || base === 'feel.inner' || base === 'ring.all') return sq(c.x, c.y, (r + th) * 2.3);
  if (base === 'ring.band' && sub != null && G.bands && G.bands[+sub]) { const bd = G.bands[+sub], p = ringPoint(c, bd.rr, 0, bd.start + bd.sweep * .5); return sq(p.x, p.y, r * 1.15); }
  { const p = ringPoint(c, r, 0, ST.angle + .55); return sq(p.x, p.y, r * 1.15); }

  },
  pick(p) { P = sc.P; return pickPart(unRise(p)); },
  pointer: { down: (p, e) => { sc._flick = { x: p.x, y: p.y, t: performance.now(), lx: p.x, ly: p.y, lt: performance.now(), vx: 0, vy: 0 }; pDown(p, e); }, move: (p, e) => { const f = sc._flick; if (f) { const now = performance.now(), dt = Math.max(1, now - f.lt); f.vx = (p.x - f.lx) / dt * 1000; f.vy = (p.y - f.ly) / dt * 1000; f.lx = p.x; f.ly = p.y; f.lt = now; } pMove(p, e); }, up: (p, e) => { const f = sc._flick; sc._flick = null; if (f && !ST.didTurn) { const dy = p.y - f.y; if (dy > 60 && f.vy > 900 && Math.abs(f.vx) < f.vy * .6) { pCancel && pCancel(p, e); K.go('sky', { href: 'sleipnir-studio-1120.html#sky' }); return; } } pUp(p, e); }, cancel: pCancel },
});
sc.SPEC?.filter(s => /^stop\d\.page$/.test(s.k)).forEach(s => Object.defineProperty(s, 'opts', { get: pageOpts, enumerable: true, configurable: true }));
if(sc.DEF) sc.DEF['stop0.inboxRoute'] = false;
sc.isEntering=(now=performance.now())=>{P=sc.P;if(ST.rise.mode==='closed')return false;const {glass,dial}=entranceState(now);return Math.min(glass.progress,dial.progress)<1;};
sc.ST = ST; sc.metrics = () => { P = sc.P; return metrics(); }; sc.replay = replay; sc.closeDial = closeDial;
function pickPart(raw) {
  const m = metrics(), W = K.W, H = K.H;
  const p = raw, c = { x: m.cx, y: m.cy };
  for (let i = 0; i < 4; i++) { if (!live(i)) continue; const s = m.st[i]; if (Math.abs(p.x - s.x) <= s.size / 2 && Math.abs(p.y - s.y) <= s.size / 2) return ['Stops', 'Stop ' + (i + 1)]; }
  for (const [k, sec] of [['raven', 'RAVEN label'], ['title', 'Mode name'], ['hint', 'Hint line']]) { const b = G.text && G.text[k]; if (b && p.x >= b.x - 4 && p.x <= b.x + b.w + 4 && p.y >= b.y - 3 && p.y <= b.y + b.h + 3) return ['Text', sec]; }
  if (G.marker && dist(p, G.marker) < G.dot * 2.5 + 6) return ['Pointer', 'Dot'];
  const lr = toRing(m, p), d = dist(lr, c), u = m.thickness / 32;
  const ang = Math.atan2(lr.y - c.y, lr.x - c.x);
  if (Math.abs(wrap(ang - ST.angle)) < .2 && Math.abs(d - m.radius) <= m.thickness / 2 + 2) return ['Pointer', 'Arrow'];
  const tickR = m.radius + P['ticks.offset'] * u;
  if (d <= tickR + 3 && d >= tickR - P['ticks.majorLen'] * u - 3) return ['Ring', 'Tick marks'];
  if (Math.abs(d - (m.radius - P['markers.inset'] * u)) < 4) return ['Ring', 'Station markers'];
  if (P['inner.on'] && Math.abs(d - (m.radius - P['inner.inset'] * u)) < Math.max(3, P['inner.dot'] * u + 2)) return ['Ring', 'Inner circle'];
  if (Math.abs(d - (m.radius - P['bearing.inset'] * u)) < 3) return ['Ring', 'Bearing'];
  if (Math.abs(d - m.radius) <= m.thickness / 2 + 8) return ['Ring', 'Light bands'];
  if (d < m.radius - m.thickness / 2) return ['Text', 'Layout'];
  if (Math.abs(p.y - m.glassTop) < 8 || Math.abs(p.x - m.glassLeft) < 8 || Math.abs(p.x - m.glassRight) < 8) return ['Dial', 'Glass panel'];
  return ['Background', 'Mode'];
}


})();


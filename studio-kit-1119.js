/* =====================================================================
   STUDIO KIT 1119 — shared shell for Danny's real-Dart studio pages.
   Each screen module (e.g. raven-dial-1119.js) registers with
   StudioKit.screen({...}) and supplies: spec, draw, highlight drawing,
   zoom bounds, pick, pointer handlers. The kit supplies: phone stage,
   see-through background (camera / tilt / plain), grouped controls with
   info + original + reset, gold highlight edges, live close-up window,
   pick-a-part mode, undo/redo, autosave to Supabase studio_designs.
   ===================================================================== */
(() => {
'use strict';
const SB = window.StudioTransferConfig;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = t => 1 - Math.pow(1 - t, 3);
const smooth = x => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const $ = id => document.getElementById(id);
const hexCache = {};
function rgb(h) { if (Array.isArray(h)) return h; if (hexCache[h]) return hexCache[h]; let s = String(h).replace('#', ''); if (s.length === 3) s = s.split('').map(c => c + c).join(''); const n = parseInt(s.slice(0, 6), 16) || 0; return (hexCache[h] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]); }
function rgba(h, a) { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1)})`; }
function mix(a, b, t) { a = rgb(a); b = rgb(b); return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
function hsv(h, s, v) { h = ((h % 360) + 360) % 360; const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c; let r = 0, g = 0, b = 0; if (h < 60) [r, g, b] = [c, x, 0]; else if (h < 120) [r, g, b] = [x, c, 0]; else if (h < 180) [r, g, b] = [0, c, x]; else if (h < 240) [r, g, b] = [0, x, c]; else if (h < 300) [r, g, b] = [x, 0, c]; else [r, g, b] = [c, 0, x]; return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]; }
const WHITE = [255, 255, 255];
function scaleOf(ctx) { const t = ctx.getTransform(); return Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)); }
function blur(ctx, sigma) { ctx.filter = sigma > 0 ? `blur(${(sigma * scaleOf(ctx)).toFixed(2)}px)` : 'none'; }
function arc(ctx, c, r, start, sweep, width, color, alpha, glow) {
  if (width <= 0 || alpha <= 0 || r <= 0 || sweep === 0) return;
  ctx.save(); ctx.lineCap = 'butt'; ctx.lineWidth = width; ctx.strokeStyle = rgba(color, alpha);
  if (glow > 0) blur(ctx, glow);
  ctx.beginPath(); ctx.arc(c.x, c.y, r, start, start + sweep, sweep < 0); ctx.stroke(); ctx.restore();
}
function shadowBlurFor(ctx, flutterBlurRadius) { return 2 * (flutterBlurRadius * .57735 + .5) * scaleOf(ctx); }
const BG_LIST = Array.from({ length: 23 }, (_, i) => 'bg' + String(i + 1).padStart(2, '0'));
function bgSpec(def) {
  def('Background', 'Mode', 'bg', 'bg.mode', 'Background', 'select', 'camera', { opts: [['camera', 'Live camera (see-through)'], ['tilt', 'Tilt backdrop (moves with phone)'], ['plain', 'Plain black']], info: 'What shows behind the page. Live camera = see-through. Tilt backdrop = one of your bg images that shifts as you tilt the phone (mouse on PC).' });
  def('Background', 'Mode', 'bg', 'bg.facing', 'Camera', 'select', 'environment', { opts: [['environment', 'Back camera'], ['user', 'Front camera']] });
  def('Background', 'Mode', 'bg', 'bg.image', 'Backdrop image', 'select', 'bg02', { opts: BG_LIST.map(b => [b, b]), info: 'Your images from the studio bg folder, used by Tilt backdrop.' });
  def('Background', 'Camera & backdrop', 'bg', 'bg.overlay', 'Add backdrop over camera', 'bool', false, { info: 'Keep Live camera selected, then blend your chosen backdrop over it. The camera keeps running behind it.' });
  def('Background', 'Camera & backdrop', 'bg', 'bg.overlayOpacity', 'Backdrop opacity', 'num', .5, { min: 0, max: 1, step: .01, info: '0 = camera only. Between = both. 1 = fully opaque backdrop. Glass controls are independent.' });
  def('Background', 'Tilt', 'bg', 'bg.tilt', 'Tilt travel', 'num', 40, { min: 0, max: 160, step: 1, unit: 'px' });
  def('Background', 'Tilt', 'bg', 'bg.zoom', 'Backdrop zoom', 'num', 1.25, { min: 1, max: 2.5, step: .01, unit: '×' });
  def('Background', 'Tilt', 'bg', 'bg.smooth', 'Tilt smoothing', 'num', .85, { min: 0, max: .97, step: .01 });
  def('Background', 'Look', 'bg', 'bg.dim', 'Darken', 'num', .35, { min: 0, max: .95, step: .01, info: 'Darkens what is behind so the page stays readable.' });
  def('Background', 'Look', 'bg', 'bg.dimColor', 'Darken color', 'color', '#000000');
  def('Background', 'Look', 'bg', 'bg.blur', 'Blur', 'num', 0, { min: 0, max: 24, step: .5, unit: 'px' });
}
function makeSpec(builder) {
  const SPEC = [];
  const def = (group, section, target, k, label, type, d, o = {}) => SPEC.push(Object.assign({ group, section, target, k, label, type, def: d }, o));
  builder(def);
  const DEF = {}, BY = {};
  SPEC.forEach(s => { DEF[s.k] = s.def; BY[s.k] = s; });
  return { SPEC, DEF, BY };
}

/* ---------- DOM shell ---------- */
const CSS = `:root{--bg:#0a0e13;--panel:#111821;--panel2:#16202b;--line:#233142;--text:#e2eaf3;--mut:#8ea3b8;--acc:#3fd0ae;--hl:#ffc83d}
*{box-sizing:border-box}html,body{margin:0;height:100%;background:var(--bg);color:var(--text);font:13px/1.35 Roboto,system-ui,sans-serif;overflow:hidden;-webkit-tap-highlight-color:transparent}
button,select,input{font:inherit;color:var(--text)}button{background:var(--panel2);border:1px solid var(--line);border-radius:8px;padding:6px 10px;cursor:pointer;white-space:nowrap}button:hover{border-color:#3b4f66}button.on{border-color:var(--acc);background:#123029;color:#bff3e6}button:disabled{opacity:.4;cursor:default}
select,input[type=text],input[type=number]{background:#0c1219;border:1px solid var(--line);border-radius:7px;padding:4px 6px}
#app{display:grid;grid-template-columns:210px auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);height:100%}
#areas{grid-column:1/-1;display:flex;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--line);background:#0d131a;flex-wrap:wrap}#areas button{padding:8px 20px;font-size:14px;font-weight:500}#areas button.on{background:#14304a;border-color:#4aa8ff;color:#d6ecff}
#pages{grid-row:2;grid-column:1;min-height:0;overflow-y:auto;border-right:1px solid var(--line);padding:8px;display:flex;flex-direction:column;gap:4px}#pages button{text-align:left;white-space:normal;padding:9px 10px;width:100%}#pages button.on{background:#14304a;border-color:#4aa8ff;color:#d6ecff}#pages button small{display:block;color:var(--mut);font-size:11px;margin-top:2px}#pages button.nb{opacity:.5}#pages .grp{margin:10px 2px 2px;font-size:11px;color:var(--mut);letter-spacing:.05em}
#stageWrap{grid-row:2;grid-column:2;position:relative;min-height:0;height:100%;padding:10px;display:flex;align-items:center;justify-content:center;background:#04060a;border-right:1px solid var(--line)}
#stage{display:block;border-radius:calc(var(--ps,1)*55px);background:#000;touch-action:none}#iphone{--ps:1;position:relative;line-height:0;padding:calc(var(--ps)*10px);border-radius:calc(var(--ps)*65px);background:#050506;box-shadow:0 0 0 calc(var(--ps)*2.6px) #3a3b3f,0 0 0 calc(var(--ps)*3.6px) #8b8d92,0 0 0 calc(var(--ps)*4.4px) #2a2b2e,0 calc(var(--ps)*24px) calc(var(--ps)*60px) #000c}#iphone .ip-island{position:absolute;z-index:3;left:50%;top:calc(var(--ps)*21px);width:calc(var(--ps)*124px);height:calc(var(--ps)*36px);margin-left:calc(var(--ps)*-62px);border-radius:calc(var(--ps)*18px);background:#000;pointer-events:none;box-shadow:inset calc(var(--ps)*-26px) 0 0 calc(var(--ps)*-14px) #0d1220}#iphone .ip-btn{position:absolute;width:calc(var(--ps)*4px);border-radius:calc(var(--ps)*2px);background:linear-gradient(90deg,#55575c,#9a9ca1,#55575c);pointer-events:none}#iphone .ip-action{left:calc(var(--ps)*-7.5px);top:calc(var(--ps)*120px);height:calc(var(--ps)*30px)}#iphone .ip-volup{left:calc(var(--ps)*-7.5px);top:calc(var(--ps)*172px);height:calc(var(--ps)*58px)}#iphone .ip-voldn{left:calc(var(--ps)*-7.5px);top:calc(var(--ps)*244px);height:calc(var(--ps)*58px)}#iphone .ip-power{right:calc(var(--ps)*-7.5px);top:calc(var(--ps)*196px);height:calc(var(--ps)*90px)}#iphone .ip-cam{right:calc(var(--ps)*-6.5px);top:calc(var(--ps)*500px);height:calc(var(--ps)*44px);width:calc(var(--ps)*3px);background:#2d2f33}#stageWrap.pick #stage{cursor:crosshair}
#side{grid-row:2;grid-column:3;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden}
#tabs{flex-shrink:0;display:flex;gap:6px;padding:8px 12px;flex-wrap:wrap;border-bottom:1px solid var(--line)}#tabs button{padding:7px 12px}#tabs button.shared{border-style:dashed;color:var(--mut)}#tabs button.shared.on{color:#bff3e6}
#work{flex:1;min-height:0;display:flex;flex-direction:column;padding:8px 12px 10px;position:relative}
#workHead{flex-shrink:0;display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding-bottom:4px}#workHead button{padding:5px 10px}#workTitle{font-size:14px;font-weight:500;margin-right:auto;min-width:0}#workHead .sep{width:1px;height:22px;background:var(--line);margin:0 2px}#bBack[hidden]{display:none}
#status{flex-shrink:0;color:var(--mut);font-size:12px;min-height:18px;padding:0 2px 6px}
#bar{position:absolute;right:12px;top:44px;z-index:8;width:min(620px,94%);max-height:70vh;overflow:auto;background:var(--panel);border:1px solid #2f4258;border-radius:12px;padding:10px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;box-shadow:0 14px 40px rgba(0,0,0,.55)}#bar[hidden]{display:none}#bar .tt{width:100%;font-size:11px;color:var(--mut);letter-spacing:.05em}#crumb{width:100%;font-size:12px;color:var(--mut)}#crumb small{color:var(--mut)}#screenBtns{display:contents}
#work{container-type:inline-size}#workBody{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(150px,30%,340px);grid-template-rows:minmax(0,1fr);gap:14px}
#workBody.choosing #controls{display:none}#workBody:not(.choosing) #chips{display:none}
#chips{min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:2px;padding-right:6px}
.tn{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:none;border:1px solid transparent;border-radius:8px;padding:8px 10px;font-size:13px;white-space:normal}.tn:hover{background:#172230;border-color:#2c3d52}.tn .tw{width:14px;flex:none;color:var(--mut);text-align:center}.tn .all{margin-left:auto;font-size:11px;color:var(--mut);white-space:nowrap}.tn.trunk{font-weight:500;font-size:14px;background:var(--panel2);border-color:var(--line)}.tn.leaf .tw{color:#3f6d63}
.tkids{margin-left:17px;border-left:1px solid var(--line);padding-left:6px;display:flex;flex-direction:column;gap:2px}
#controls{min-height:0;min-width:0;height:100%;overflow-y:scroll;overflow-x:hidden;padding-right:8px;scrollbar-gutter:stable;overscroll-behavior:contain;display:flex;flex-direction:column;gap:12px}#controls,#zoomBox,#chips{scrollbar-width:auto;scrollbar-color:#48a895 #111821}#controls::-webkit-scrollbar,#zoomBox::-webkit-scrollbar,#chips::-webkit-scrollbar{width:12px}#controls::-webkit-scrollbar-thumb,#zoomBox::-webkit-scrollbar-thumb,#chips::-webkit-scrollbar-thumb{background:#48a895;border:3px solid #111821;border-radius:8px}
#extDlg{box-sizing:border-box;position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;color:#edf3f1;background:#0d1518}#extDlg[open]{display:flex;flex-direction:column}#extDlg header{display:flex;align-items:center;gap:8px;border-bottom:1px solid #304044;padding:8px 12px}#extDlg header b{flex:1}#extDlg iframe{border:0;width:100%;flex:1;min-height:0}
.box{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:8px 10px}.boxHead{position:sticky;top:0;z-index:1;background:var(--panel);display:flex;align-items:center;gap:8px;padding:2px 2px 8px;border-bottom:1px solid var(--line);margin-bottom:6px}.boxHead b{font-size:14px;font-weight:500;margin-right:auto}
#controls{container-type:inline-size}.row{display:grid;grid-template-columns:minmax(96px,170px) minmax(0,1fr) 28px;gap:8px;align-items:center;padding:5px 6px;border-radius:8px;border:1px solid transparent}.row:hover,.row.act{background:#172230;border-color:#2c3d52}
.lab{display:flex;align-items:center;gap:6px;min-width:0}.lab span{white-space:normal;overflow-wrap:anywhere;line-height:1.3}.info{width:18px;height:18px;padding:0;border-radius:50%;font-size:11px;line-height:16px;flex:none;color:var(--mut)}
.ctl{display:flex;align-items:center;gap:8px;min-width:0}.ctl input[type=range]{flex:1;min-width:60px;max-width:none;height:26px;accent-color:var(--acc);cursor:ew-resize}@container (max-width:460px){.row{grid-template-columns:minmax(0,1fr) 28px;row-gap:4px}.row .lab{grid-column:1;grid-row:1}.row .rst{grid-column:2;grid-row:1}.row .ctl{grid-column:1/-1;grid-row:2}}@container (max-width:600px){#workBody{grid-template-columns:minmax(0,1fr) 150px}}.fine{font-size:11px;color:var(--mut);padding:2px 4px 6px}.ctl input[type=number]{width:74px}.ctl input[type=text]{flex:1;min-width:0}
.ctl input[type=color]{width:34px;height:26px;padding:0;border:1px solid var(--line);border-radius:6px;background:none}.unit{color:var(--mut);font-size:11px;min-width:16px}.rst{width:26px;height:26px;padding:0;color:var(--mut)}
.sw{width:44px;height:24px;border-radius:12px;padding:0;position:relative;background:#26313d}.sw::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#8ea3b8;transition:left .15s}.sw.on{background:#1d6b59;border-color:#2aa486}.sw.on::after{left:23px;background:#e6fff8}
.note{grid-column:1/-1;color:var(--mut);font-size:12px;padding:2px 2px 4px 26px}#zoomBox{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}#zoomWrap{flex-shrink:0}#zoomWrap{background:#000;border:1px solid var(--line);border-radius:12px;overflow:hidden;position:relative}#zoom{display:block;width:100%;aspect-ratio:1/1}
#zoomLab{position:absolute;left:8px;top:6px;font-size:11px;color:#cfe;background:rgba(0,0,0,.55);padding:2px 6px;border-radius:6px}#zoomHelp{color:var(--mut);font-size:12px}#legend{display:flex;align-items:center;gap:6px;color:var(--mut);font-size:12px}#legend i{display:inline-block;width:22px;height:0;border-top:2px dashed var(--hl)}
#toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 96px);transform:translateX(-50%) translateY(20px);max-width:86vw;background:rgba(10,14,19,.92);color:#e8eef5;border:1px solid #2a3a4a;border-radius:14px;padding:10px 14px;font:500 13px/1.35 Roboto,system-ui,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;z-index:20}#toast.on{opacity:1;transform:translateX(-50%) translateY(0)}html.viewonly #mobBtns,html.viewonly #side{display:none!important}#mobBtns{display:none}#phoneLink{font-size:12px;color:var(--mut)}#phoneLink a{color:#9fe}
#cameraTools{margin:0 10px 6px;border:1px solid var(--line);border-radius:8px;padding:6px 10px}#cameraTools[hidden]{display:none}#cameraTools summary{cursor:pointer;color:#b9e5dc}#cameraSourceRow{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:8px}#selCamera{max-width:260px}#cameraInfo{font-size:12px;color:var(--mut);padding-top:6px}#cameraPreview[hidden]{display:none}#cameraPreview{padding-top:8px}#cam{display:block;max-width:100%;width:260px;height:146px;object-fit:contain;background:#000}#cameraPreview p{margin:4px 0;color:var(--mut);font-size:12px}
@media (max-width:820px){#app{display:block}#areas,#pages{display:none}#workBody{display:block}#workBody.choosing #chips{display:flex}#bar{top:40px}#stageWrap{position:fixed;inset:0;padding:0;border:0}#stage{border-radius:0;box-shadow:none}#iphone{padding:0;border-radius:0;box-shadow:none;background:none}#iphone i{display:none}#side{position:fixed;left:0;right:0;bottom:0;height:52vh;background:rgba(10,14,19,.97);border-top:1px solid var(--line);border-radius:16px 16px 0 0;transform:translateY(105%);transition:transform .25s;z-index:5}#side.open{transform:none}#work{display:block;flex:1 0 180px;min-height:180px;padding:8px;overflow:auto}#zoomBox{display:none}#controls{height:auto;overflow:visible;padding-right:0}.row{grid-template-columns:118px minmax(0,1fr) 28px}#bar .desk{display:none}#mobBtns{display:flex;gap:8px;position:fixed;right:10px;top:calc(env(safe-area-inset-top) + 10px);z-index:6}#mobBtns button{background:rgba(10,14,19,.75);backdrop-filter:blur(6px)}}`;
const HTML = `<div id="app"><nav id="apps" aria-label="Choose app"></nav><header id="areaBar"><div class="nav-caption"><span class="step">1</span> Main components</div><nav id="areas" aria-label="Main components"></nav></header><aside id="pages"><div class="nav-caption"><span class="step">2</span> Pages &amp; sections</div><b id="pageHeading"></b><nav id="screens" aria-label="Pages and sections"></nav></aside><div id="stageWrap"><div id="previewCaption"></div><div id="iphone"><canvas id="stage"></canvas><i class="ip-island"></i><i class="ip-btn ip-action"></i><i class="ip-btn ip-volup"></i><i class="ip-btn ip-voldn"></i><i class="ip-btn ip-power"></i><i class="ip-btn ip-cam"></i></div></div><div id="side"><div id="elementBar"><div class="nav-caption"><span class="step">3</span> <span id="elementHeading">Elements</span></div><nav id="tabs" aria-label="Page elements"></nav></div><div id="work"><div id="workHead"><button id="bBack" title="Back to adjustment topics">← Back</button><b id="workTitle"></b><span id="pickSlot"><button id="bPick" title="Click a part on the phone to open its controls">Pick part</button></span><span id="homePreviewBtns" hidden></span><span id="primaryPins"><span id="pinBtns"></span></span><button id="bTools" title="Page tools, phone size, camera, store editor, transitions">Tools ▾</button></div><div id="status">Loading…</div><div id="bar" hidden><div class="tt">PAGE TOOLS</div><div id="crumb"></div><span id="screenBtns"></span><select id="selPhone" class="desk" title="Phone screen size"></select><details id="cameraTools" hidden><summary>Camera source &amp; original feed</summary><div id="cameraSourceRow"><label for="selCamera">Camera</label><select id="selCamera"><option value="">Automatic camera</option></select><button id="bCameraReconnect">Reconnect</button><button id="bCameraPreview">Show original feed</button></div><div id="cameraInfo" role="status"></div><div id="cameraPreview" hidden><video id="cam" playsinline muted autoplay></video><p>This is the camera before any Studio effects. If the white symbol appears here, check the selected camera or its privacy shutter.</p></div></details></div><div id="workBody" class="choosing"><div id="chips" role="navigation" aria-label="Adjustment topics"></div><div id="choiceHint"><span class="step">5</span><h2>Control workspace</h2><p id="choiceHintText">Choose an adjustment.</p></div><div id="controls" tabindex="0" role="region" aria-label="Control modules"></div><div id="zoomBox"><div id="zoomWrap"><canvas id="zoom"></canvas><div id="zoomLab"></div></div><div id="legend"><i></i> dashed gold edge = what the control you're on changes</div><div id="zoomHelp">Close-up of the part you're editing, live.</div><div id="phoneLink"></div></div></div><footer id="workActions"><button id="bUndo">Undo</button><button id="bRedo">Redo</button><button id="bHl" title="See the page clean, without the gold edges">Preview</button><button id="bZoom" title="Show or hide the close-up">Close-up</button><button id="bSave" title="Save to the shared studio, then pick the next thing">Save</button></footer></div></div></div><div id="mobBtns"><button id="mPick">Pick part</button><button id="mCtl">Controls</button></div><dialog id="extDlg"><header><b id="extTitle"></b><button id="extClose">Close</button></header><iframe id="extFrame" title="Editor"></iframe></dialog>`;

const K = { TAU, D2R, clamp, ease, smooth, wrap, rgb, rgba, mix, hsv, WHITE, scaleOf, blur, arc, shadowBlurFor, makeSpec, bgSpec, W: 390, H: 844, isMobile: false, screens: {}, order: [] };
let cur = null; // current screen
let pickMode = false, showHL = true, hover = null, hoverUntil = 0, cssScale = 1, frame = 0, last = performance.now(), frozen = false;
let stage, sctx, zoom, zctx, cam;

/* ---------- background ---------- */
let camState = 'off', camFacing = null, camDevice = '', camStream = null, camRequest = 0;
const bgImg = new Image(); let bgLoaded = '';
const tilt = { tx: 0, ty: 0, x: 0, y: 0 }; K.tilt = tilt;
function cameraInfo(message) { if ($('cameraInfo')) $('cameraInfo').textContent = message; }
function cameraEnabled() {
  if (new URLSearchParams(location.search).has('transition-frame')) return false;
  const saved = localGet('cameraEnabled');
  if (typeof saved === 'boolean') return saved;
  // Desktop camera drivers can send a phone/lock slate as valid video. Keep
  // that feed out of the editor until enabled, without changing phone designs.
  return !!navigator.userAgentData?.mobile || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
async function refreshCameraDevices() {
  const select = $('selCamera'); if (!select) return;
  const selected = localGet('cameraDevice') || '';
  const devices = await navigator.mediaDevices?.enumerateDevices?.().catch(() => []) || [];
  select.innerHTML = ''; const auto = document.createElement('option'); auto.value = ''; auto.textContent = 'Automatic camera'; select.appendChild(auto);
  devices.filter(d => d.kind === 'videoinput').forEach((d, i) => {
    const option = document.createElement('option'); option.value = d.deviceId;
    option.textContent = d.label || 'Camera ' + (i + 1); select.appendChild(option);
  });
  if (selected && !devices.some(d => d.kind === 'videoinput' && d.deviceId === selected)) {
    const option = document.createElement('option'); option.value = selected; option.textContent = 'Saved camera (currently unavailable)'; select.appendChild(option);
  }
  select.value = selected;
}
let previewCamera = null;
let deferBackgroundCamera = new URLSearchParams(location.search).get('transitionEditor') === '1';
const cameraConsumers = new Map();
async function ensureCamera(force = false) {
  if (deferBackgroundCamera && !previewCamera && !force) { stopCamera(); return; }
  const P = cur.P, facing = previewCamera?.facing || P['bg.facing'];
  const needed = !!previewCamera || P['bg.mode'] === 'camera' || (P['env.on'] && P['env.source'] === 'camera');
  $('cameraTools').hidden = !needed;
  const enabled = !!previewCamera || cameraEnabled(), toggle = $('bCameraToggle');
  if (toggle) {
    toggle.hidden = !needed; toggle.textContent = enabled ? 'Camera on' : 'Camera off';
    toggle.classList.toggle('on', enabled); toggle.setAttribute('aria-pressed', String(enabled));
    toggle.title = enabled ? 'Turn off the camera on this device' : 'Turn on the camera on this device';
  }
  if (!needed || !enabled) {
    stopCamera();
    if (needed) cameraInfo('Camera is off on this device. Click Camera off to turn it on.');
    return;
  }
  const device = previewCamera ? previewCamera.device : localGet('cameraDevice') || '';
  if (!force && camState === 'on' && camFacing === facing && camDevice === device) return;
  if (!force && camState === 'starting') return;
  stopCamera(); const request = ++camRequest; camState = 'starting'; cameraInfo('Opening camera…');
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Error('no camera api');
    const video = { width: { ideal: 1280 }, height: { ideal: 1280 } };
    if (device) video.deviceId = { exact: device }; else video.facingMode = { ideal: facing };
    const stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    if (request !== camRequest) { stream.getTracks().forEach(t => t.stop()); return; }
    camStream = stream; cam.srcObject = stream; await cam.play().catch(() => {});
    if (request !== camRequest) { stream.getTracks().forEach(t => t.stop()); return; }
    camState = 'on'; camFacing = facing; camDevice = device;
    const track = stream.getVideoTracks()[0];
    cameraInfo('Receiving video from ' + (track?.label || 'the selected camera') + '.');
    if (track) track.onended = () => { if (camStream === stream) { camState = 'off'; cameraInfo('Camera stopped. Choose a source or press Reconnect.'); } };
    await refreshCameraDevices();
  } catch (e) {
    if (request !== camRequest) return;
    camState = 'failed';
    cameraInfo('Camera unavailable (' + (e.name || e.message) + '). Select another source or reconnect.');
    await refreshCameraDevices();
    status('Camera unavailable here. The preview uses black until camera video is available.');
  }
}
function stopCamera() {
  camRequest++; if (camStream) camStream.getTracks().forEach(t => t.stop());
  camStream = null; if (cam) cam.srcObject = null; camState = 'off'; camFacing = null; camDevice = '';
}
function cover(ctx, src, sw, sh, zm, ox, oy, mirror) { const W = K.W, H = K.H, s = Math.max(W / sw, H / sh) * zm, dw = sw * s, dh = sh * s; ctx.save(); if (mirror) { ctx.translate(W, 0); ctx.scale(-1, 1); } ctx.drawImage(src, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh); ctx.restore(); }
K.staticGlassDemo = p => !!(window.AsgardStudioPreview?.scene(cur?.id, p) && !K.componentInstance &&
  !(p['bg.mode']==='camera' && camState==='on' && cam?.videoWidth && cameraEnabled()));
function drawBackground(ctx, P, previewFullCamera = false) {
  const W = K.W, H = K.H;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (P['bg.blur'] > 0) blur(ctx, P['bg.blur']);
  if (P['bg.mode'] === 'camera' && camState === 'on' && cam.videoWidth && (previewFullCamera || cameraEnabled())) cover(ctx, cam, cam.videoWidth, cam.videoHeight, 1, 0, 0, P['bg.facing'] === 'user');
  else if(!previewFullCamera && K.staticGlassDemo?.(P)){
    const image=window.AsgardStudioPreview.scene(cur.id,P);
    cover(ctx,image,image.naturalWidth,image.naturalHeight,1,0,0,false);
  }
  if (P['bg.mode'] === 'tilt' || (P['bg.mode'] === 'camera' && P['bg.overlay'])) { const f = 'bg/' + P['bg.image'] + '.jpg'; if (bgLoaded !== f) { bgLoaded = f; bgImg.src = f; } if (bgImg.complete && bgImg.naturalWidth) { ctx.save(); ctx.globalAlpha *= P['bg.mode'] === 'camera' ? clamp(P['bg.overlayOpacity'] ?? .5, 0, 1) : 1; cover(ctx, bgImg, bgImg.naturalWidth, bgImg.naturalHeight, P['bg.zoom'], tilt.x * P['bg.tilt'], tilt.y * P['bg.tilt'], false); ctx.restore(); } }
  ctx.restore();
  if (P['bg.dim'] > 0) { ctx.fillStyle = rgba(P['bg.dimColor'], P['bg.dim']); ctx.fillRect(0, 0, W, H); }
}

K.drawBackground = (ctx, P) => drawBackground(ctx, P);
K.drawEnvironment = (ctx, P, source) => drawBackground(ctx, {
  ...P, 'bg.dim': 0, 'bg.blur': 0,
  'bg.mode': source === 'camera' ? 'camera' : source === 'backdrop' ? 'tilt' : P['bg.mode'],
  'bg.overlay': source === 'camera' ? false : P['bg.overlay']
});
/* ---------- highlight ---------- */
function activeTarget() { if (hover && (hoverUntil === Infinity || performance.now() < hoverUntil)) return hover; return null; }
function sectionTarget() { const s = cur.SPEC.find(x => x.group === cur.ui.group && x.section === cur.ui.section); return s ? s.target.split(':')[0] : null; }
function hlStroke(ctx, build, now, strong) {
  const k = Math.min(window.devicePixelRatio || 1, 3) / scaleOf(ctx);
  const a = strong ? .75 + .25 * Math.sin(now / 170) : .45;
  ctx.save(); ctx.setLineDash([]); ctx.lineWidth = 3.4 * k; ctx.strokeStyle = 'rgba(0,0,0,.55)'; build(); ctx.stroke();
  ctx.lineWidth = (strong ? 1.8 : 1.2) * k; ctx.setLineDash([6 * k, 4 * k]); ctx.lineDashOffset = -now / 45 * k; ctx.strokeStyle = `rgba(255,200,61,${a})`; build(); ctx.stroke(); ctx.restore();
}
K.hl = function (ctx, now) {
  if (!showHL) return;
  if (K.isMobile && !$('side').classList.contains('open') && !activeTarget()) return;
  let tg = activeTarget(), strong = true;
  if (!tg) { tg = sectionTarget(); strong = false; }
  if (!tg) return;
  const H1 = fn => hlStroke(ctx, fn, now, strong);
  const [base, sub] = tg.split(':');
  if (base === 'bg') { H1(() => { ctx.beginPath(); ctx.rect(3, 3 - (cur.ty || 0), K.W - 6, K.H - 6); }); return; }
  cur.highlight(ctx, base, sub, H1, now);
};
function targetBounds() { const tg = activeTarget() || sectionTarget(); if (tg && tg.split(':')[0] === 'bg') return { x: 0, y: (K.H - K.W) / 2, s: K.W }; return cur.bounds(tg ? tg.split(':')[0] : null, tg ? tg.split(':')[1] : null); }

/* ---------- stage ---------- */
const PHONES = [['402x874', 'iPhone 17 (most common)'], ['390x844', '390 × 844 (standard)'], ['360x780', '360 × 780 (Galaxy S)'], ['384x832', '384 × 832 (Galaxy)'], ['412x915', '412 × 915 (Galaxy Ultra)'], ['393x852', '393 × 852 (iPhone 15)']];
function layout() {
  K.isMobile = window.matchMedia('(max-width:820px)').matches;
  K.viewOnly = K.isMobile && !/[?&]edit=1/.test(location.search); document.documentElement.classList.toggle('viewonly', K.viewOnly);
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  if (K.isMobile) { K.W = Math.round(window.innerWidth); K.H = Math.round(window.innerHeight); cssScale = 1; stage.style.width = K.W + 'px'; stage.style.height = K.H + 'px'; }
  else { const [pw, ph] = ($('selPhone').value || '402x874').split('x').map(Number); K.W = pw; K.H = ph; const wrap = $('stageWrap'), availH = Math.max(240, wrap.clientHeight - 56), availW = Math.max(180, wrap.clientWidth - 28); const frame = K.W === 402 ? 30 : 0; cssScale = Math.min((availH - frame) / (K.H + 20 * (frame ? 1 : 0)), (availW - frame) / (K.W + 20 * (frame ? 1 : 0))); stage.style.width = K.W * cssScale + 'px'; stage.style.height = K.H * cssScale + 'px'; }
  const ip = $('iphone'); if (ip) ip.style.setProperty('--ps', K.isMobile ? 1 : (K.W === 402 ? cssScale : 0));
  stage.width = Math.round(K.W * cssScale * dpr); stage.height = Math.round(K.H * cssScale * dpr);
  const zr = zoom.getBoundingClientRect(); zoom.width = Math.round((zr.width || 340) * dpr); zoom.height = Math.round((zr.width || 340) * dpr);
  if (cur && cur.onLayout) cur.onLayout();
}
function toLocal(ev) { const r = stage.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * K.W, y: (ev.clientY - r.top) / r.height * K.H }; }
function vibrate(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} }
K.vibrate = vibrate;

/* ---------- controls ---------- */
function fmt(v, s) { if (s.type === 'int') return String(Math.round(v)); const st = s.step || .01, dec = st >= 1 ? 0 : st >= .1 ? 1 : st >= .01 ? 2 : 3; return Number(v).toFixed(dec); }
function shownDefault(s) { if (s.type === 'bool') return s.def ? 'On' : 'Off'; if (s.type === 'select') { const o = s.opts.find(o => String(o[0]) === String(s.def)); return o ? o[1] : s.def; } return s.type === 'num' || s.type === 'int' ? fmt(s.def, s) + (s.unit ? ' ' + s.unit : '') : s.def; }
const rowRefs = {};
function groups() { return [...new Set(cur.SPEC.map(s => s.group))]; }
/* Area 1: main areas. Area 2: that area's pages. Area 3: the page's parts. Area 4: a tree of the part. Area 5: every control for what is picked. */
const AREAS = ['Home', 'Shopping', 'Asgard', 'Valkyries', 'Business', 'Account'];
const SHARED_PART = 'Rocks & background';
const isShared = g => g === 'Background' || g === 'Rock row' || / rock$/.test(g);
const store = type => () => { if (type === 'fast_casual' && window.SleipnirCounterWorkspace) window.SleipnirCounterWorkspace.open(); else if (type === 'sit_down' && window.SleipnirDiningWorkspace) window.SleipnirDiningWorkspace.open(); else if (window.SleipnirStoreWorkspace) window.SleipnirStoreWorkspace.open(type); else K.status('The store editor is not loaded on this page.'); };
const ext = (title, url) => () => { $('extTitle').textContent = title; const u = new URL(url, location.href); u.searchParams.set('embed', '1'); $('extFrame').src = u.href; if (!$('extDlg').open) $('extDlg').showModal(); K.previewCovered = true; };
const click = (id, why) => () => { const b = $(id); if (b) b.click(); else K.status(why); };
const PAGES = {
  Home: [['screen', 'home'], ['Rock navigation', 'The rocks on every page', () => { if (cur.id !== 'home') K.show('home').then(() => pickPart(SHARED_PART)); else pickPart(SHARED_PART); }], ['Launch screen', 'Opening animation', ext('Launch screen', 'sleipnir-launch-preview.html')], ['Page transitions', 'Moving between pages', click('transition-open-desktop', 'Page transitions are not loaded on this page.')]],
  Shopping: [['Fast food', 'Town → store → menu board', store('fast_food')], ['Fast casual', 'Town → store → menu', store('fast_casual')], ['Sit-down', 'Town → store → menu', store('sit_down')], ['Grocery', 'Town → store → entrance & aisles', store('grocery')], ['Retail', 'Town → store', store('retail')], ['Convenience', 'Town → store', store('convenience')], ['Valhalla street', 'Local storefronts', store('valhalla')], ['screen', 'cart'], ['Track order', 'Chat’s editor', ext('Track order', 'pages.html?page=track')]],
  Asgard: [['screen', 'sky'], ['Post page', 'Build the feed piece by piece', () => window.AsgardPostWorkspace ? window.AsgardPostWorkspace.open() : ext('Asgard · Post page', 'asgard-post-editor.html')()], ['screen', 'dial'], ['screen', 'conversation'], ['Raven · Cabin designer', 'Windshield, controls, materials & pan', () => window.RavenWindshieldWorkspace ? window.RavenWindshieldWorkspace.open() : ext('Raven · Cabin designer', 'raven-cabin-studio.html')()], ['Raven · Scene designer', '14 settings, live text & editable controls', () => window.RavenScenesWorkspace ? window.RavenScenesWorkspace.open() : ext('Raven · Scene designer', 'raven-scenes-studio.html')()], ['screen', 'directory'], ['screen', 'groups'], ['Deals', 'Chat’s editor', ext('Deals', 'pages.html?page=deals')], ['Swap', 'Chat’s editor', ext('Swap', 'pages.html?page=swap')], ['Share scene', 'Chat’s editor', ext('Share scene', 'pages.html?page=share')], ['Shop the post', 'Chat’s editor', ext('Shop the post', 'pages.html?page=shoppost')], ['Be Alive (live)', '', null], ['screen', 'horn'], ['screen', 'way'], ['Local ads', 'Chat’s editor', ext('Local ads', 'pages.html?page=ads')]],
  Valkyries: [['Driver home / go online', 'App page · Loki offline', ext('Driver home', 'app-pages/?w=home')], ['Order offers', 'App page · Loki online', ext('Order offers', 'app-pages/?w=offers')], ['Pickup & drop-off', 'App page · live run', ext('Pickup & drop-off', 'app-pages/?w=run')], ['Load board', 'App page', ext('Load board', 'app-pages/?w=freight')], ['Find a driver', '', null], ['Earnings & cash-out', 'App page', ext('Earnings', 'app-pages/?w=hub')], ['Driver profile', 'App page · Documents tab', ext('Driver profile', 'app-pages/?w=hub')], ['Become a Valkyrie', 'App page · sign-up', ext('Become a Valkyrie', 'app-pages/?w=signup')], ['Approve Valkyries', 'App page · admin', ext('Approve Valkyries', 'app-pages/?w=admin')]],
  Business: [['Owner sign-up', '', null], ['Valhalla store builder', '', null], ['Menu & catalog', '', null], ['Ads portal', '', null], ['Sleipnir Drive', '', null], ['Orders & payouts', '', null], ['Shelf placement slots', '', null]],
  Account: [['Sign-up & 18+ gate', '', null], ['3D figure & 360 builder', '', null], ['Profile', 'App page · Freya', ext('Profile', 'app-pages/?w=customer')], ['Settings', '', null], ['Subscriptions', '', null]],
};
function areaOf(id) { const sc = K.screens[id]; if (sc && sc.area) return sc.area; for (const a of AREAS) if (PAGES[a].some(p => p[0] === 'screen' && p[1] === id)) return a; return 'Asgard'; }
let area = null; const lastPage = {};
function buildLegacyScreens() {
  if (!area) area = areaOf(cur.id);
  if (areaOf(cur.id) === area) lastPage[area] = cur.id;
  const ar = $('areas'); ar.innerHTML = '';
  AREAS.forEach(a => { const b = document.createElement('button'); b.textContent = a; b.className = a === area ? 'on' : ''; b.onclick = () => { area = a; const id = lastPage[a] || (PAGES[a].find(p => p[0] === 'screen' && K.screens[p[1]]) || [])[1]; if (id && id !== cur.id) K.show(id); else buildScreens(); }; ar.appendChild(b); });
  const el = $('screens'); el.innerHTML = '';
  const listed = new Set();
  PAGES[area].forEach(p => {
    const b = document.createElement('button');
    if (p[0] === 'screen') { const s = K.screens[p[1]]; if (!s) return; listed.add(p[1]); b.innerHTML = s.title; b.className = s === cur ? 'on' : ''; b.onclick = () => K.show(p[1]); }
    else { b.innerHTML = p[0] + (p[1] || !p[2] ? '<small>' + (p[2] ? p[1] : 'Not built yet') + '</small>' : ''); if (p[2]) b.onclick = p[2]; else { b.className = 'nb'; b.onclick = () => K.status(p[0] + ' is not built yet.'); } }
    el.appendChild(b);
  });
  // Any studio page not placed above still shows in its own area, so nothing is left out.
  K.order.forEach(id => { if (listed.has(id) || areaOf(id) !== area || PAGES[area].some(p => p[0] === 'screen' && p[1] === id)) return; const s = K.screens[id], b = document.createElement('button'); b.textContent = s.title; b.className = s === cur ? 'on' : ''; b.onclick = () => K.show(id); el.appendChild(b); });
}
// Navigation is UI state only. Screen IDs, document IDs and saved values never move.
let navSelection = null;
let pendingElementAction = null;
let navigationRequest = 0;
const navModel = () => window.StudioNavigation;
function selectedPage() { const n = navSelection; return n && navModel()?.getPage(n.app, n.component, n.page); }
function validNavigation(n) { return n && navModel()?.getPage(n.app, n.component, n.page) ? n : null; }
function navigationFromURL() {
  const [app, component, page] = (new URL(location.href).searchParams.get('nav') || '').split('/');
  return validNavigation({ app, component, page });
}
function rememberNavigation() {
  if (!navSelection) return;
  localSet('navigation.' + navSelection.app, navSelection);
}
function writeNavigationURL(replace = true) {
  if (!navSelection || !cur) return;
  const u = new URL(location.href);
  u.searchParams.set('nav', [navSelection.app, navSelection.component, navSelection.page].join('/'));
  if (homeSubjects().length && cur.ui.homeSubject) {
    u.searchParams.set('subject',cur.ui.homeSubject);
    if (!cur.ui.choosing && cur.ui.section) u.searchParams.set('adjust',cur.ui.homeAdjustment || cur.ui.section);
    else u.searchParams.delete('adjust');
  } else {
    u.searchParams.delete('subject');
    u.searchParams.delete('adjust');
  }
  if(cur.ui.homePick && cur.id==='ragnarok-home-draft')u.searchParams.set('focus',JSON.stringify(cur.ui.homePick.hit));
  else u.searchParams.delete('focus');
  u.hash = cur.id;
  try { history[replace ? 'replaceState' : 'pushState'](null, '', u.href); } catch (e) {}
}
function alignNavigation(sc, opts) {
  const requested = validNavigation(opts.navigation);
  if (requested && navModel().getPage(requested.app, requested.component, requested.page).screen === sc.id) navSelection = requested;
  else if (!selectedPage() || selectedPage().screen !== sc.id) navSelection = navModel()?.infer(sc.id, opts.group) || null;
  rememberNavigation();
}
function navigationButton(label, selected, action) {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = label;
  b.classList.toggle('on', !!selected); b.setAttribute('aria-current', selected ? 'true' : 'false'); b.onclick = action;
  return b;
}
function navigateToEntry(next, screen) {
  const u = new URL(next.app === 'asgard' ? 'asgard-studio-1120.html' : 'sleipnir-studio-1120.html', location.href);
  u.searchParams.set('v', 'layout-1203c'); u.searchParams.set('nav', [next.app, next.component, next.page].join('/'));
  if (screen) u.hash = screen; location.href = u.href;
}
function runNavigationAction(page) {
  const action = page.action || '';
  if (page.url) { ext(page.label, page.url)(); return; }
  if ((action.startsWith('store:') || action === 'counter' || action === 'dining') && !window.SleipnirStoreWorkspace) { navigateToEntry(navSelection); return; }
  if (action.startsWith('store:')) { store(action.slice(6))(); return; }
  const actions = {
    backgrounds: () => openElementTool('backgrounds'), elements: () => openElementTool('elements'),
    post: () => window.AsgardPostWorkspace ? window.AsgardPostWorkspace.open() : ext('Carve a Saga', 'asgard-post-editor.html')(),
    people: () => { const b = Array.from($('pinBtns').querySelectorAll('button')).find(b => b.textContent === 'People'); if (b) b.click(); },
    transitions: () => { const b = $('transition-open-desktop'); if (b) b.click(); else navigateToEntry(navSelection, cur.id); },
    cabin: () => window.RavenWindshieldWorkspace ? window.RavenWindshieldWorkspace.open() : ext('Raven · Cabin designer', 'raven-cabin-studio.html')(),
    scenes: () => window.RavenScenesWorkspace ? window.RavenScenesWorkspace.open() : ext('Raven · Scene designer', 'raven-scenes-studio.html')(),
    counter: store('fast_casual'), dining: store('sit_down')
  };
  if (actions[action]) actions[action]();
  else K.status(page.description || page.label + ' does not have an editor yet.');
}
function openElementTool(action) {
  const method = action === 'backgrounds' ? 'openBackgrounds' : 'openElements';
  if (K[method]) K[method]();
  else pendingElementAction = { method, screen: cur.id, navigation: JSON.stringify(navSelection) };
}
window.addEventListener('studio:element-tools-ready', () => {
  const pending = pendingElementAction; pendingElementAction = null;
  if (pending && pending.screen === cur?.id && pending.navigation === JSON.stringify(navSelection)) K[pending.method]?.();
});
async function chooseNavigation(next, options = {}) {
  const N = navModel(), page = N?.getPage(next.app, next.component, next.page); if (!page) return;
  if (page.unavailable) { K.status(page.description || page.label + ' does not have an editor yet.'); return; }
  const request = ++navigationRequest, selection = { app: next.app, component: next.component, page: next.page };
  if (page.screen && !K.screens[page.screen]) { navigateToEntry(next, page.screen); return; }
  navSelection = selection; rememberNavigation();
  if(cur?.ui){cur.ui.homePick=null;cur.ui.homeLastOpenTopic=null;}
  if (page.screen) {
    const sc = K.screens[page.screen], allowed = N.visibleGroups(page, [...new Set(sc.SPEC.map(s => s.group))]);
    const preferred = page.defaultGroup || (allowed.includes(sc.ui.part) ? sc.ui.part : allowed[0]);
    await K.show(page.screen, { navigation: navSelection, navigationPick: true, group: preferred, fromPop: options.fromPop, restoreHomeURL: options.restoreHomeURL || options.fromPop });
    if(page.screen==='sky' && page.autoSection && request===navigationRequest && cur?.id==='sky' && cur.ui.group===preferred && sectionsOf(preferred).includes(page.autoSection))openNode(preferred+' › '+page.autoSection,[[preferred,page.autoSection]]);
  } else { buildScreens(); if (!options.fromPop) writeNavigationURL(!options.push); }
  if (request !== navigationRequest || JSON.stringify(navSelection) !== JSON.stringify(selection) || (page.screen && cur.id !== page.screen)) return;
  // Cabin, scenes and post workspaces own their nested history routes.
  if ((page.action || page.url) && !(options.fromPop && ['cabin', 'scenes', 'post'].includes(page.action))) runNavigationAction(page);
}
function chooseComponent(appId, component) {
  const remembered = validNavigation(localGet('navigation.' + appId));
  const home = appId === 'asgard' && component.id === 'home';
  const page = !home && remembered?.component === component.id ? remembered.page : component.pages[0]?.id;
  if (page) chooseNavigation({ app: appId, component: component.id, page });
}
function buildScreens() {
  const N = navModel();
  if (!N || !navSelection) { buildLegacyScreens(); return; }
  const app = N.getApp(navSelection.app), component = N.getComponent(navSelection.app, navSelection.component);
  if (!app || !component) return;
  const apps = $('apps'); apps.replaceChildren();
  for (const item of N.apps) apps.append(navigationButton(item.label, item.id === app.id, () => {
    const remembered = validNavigation(localGet('navigation.' + item.id));
    if (remembered && !(item.id === 'asgard' && remembered.component === 'home')) chooseNavigation(remembered); else chooseComponent(item.id, item.components[0]);
  }));
  const ar = $('areas'); ar.replaceChildren();
  for (const item of app.components) ar.append(navigationButton(item.label, item.id === component.id, () => chooseComponent(app.id, item)));
  $('pageHeading').textContent = component.label;
  const el = $('screens'); el.replaceChildren();
  for (const page of component.pages) {
    const b = navigationButton(page.label, page.id === navSelection.page, () => chooseNavigation({ app: app.id, component: component.id, page: page.id }, { push: true }));
    if (page.description) { const small = document.createElement('small'); small.textContent = page.description; b.append(small); }
    if (page.unavailable) b.classList.add('nb');
    el.append(b);
  }
  $('previewCaption').textContent = selectedPage()?.screen === cur.id ? app.label + ' · ' + selectedPage().label : cur.title;
  $('app').dataset.studioApp = app.id;
  requestAnimationFrame(layout);
}
function parts() { const N = navModel(), page = selectedPage(); return N && page ? N.visibleGroups(page, groups()) : groups(); }
function partOf(g) { return g; }
function ensureNavigationGroup(group) {
  if (!navModel() || parts().includes(group)) return;
  const component = navSelection && navModel().getComponent(navSelection.app, navSelection.component);
  const page = component?.pages.find(p => p.screen === cur.id && p.groups && navModel().visibleGroups(p, groups()).includes(group));
  const inferred = page ? { ...navSelection, page: page.id } : navModel().infer(cur.id, group);
  if (inferred) { navSelection = inferred; rememberNavigation(); buildScreens(); writeNavigationURL(); }
}
function sectionsOf(g) { return [...new Set(cur.SPEC.filter(s => s.group === g).map(s => s.section))]; }
// Home navigation stores the selected subject and adjustment independently
// of the saved artwork. Each adjustment still opens its original renderer keys.
const homeSubjectCache=new WeakMap();
function homeSubjects() {
  const page=selectedPage(),model=navModel();
  if(cur?.id!=='ragnarok-home-draft'||navSelection?.component!=='home'||!page||!model?.homeSubjects)return [];
  if(cur.ui.homePick?.page===page.id)return cur.ui.homePick.subjects;
  const cached=homeSubjectCache.get(page);
  if(cached?.specs===cur.SPEC && cached.count===cur.SPEC.length)return cached.subjects;
  const subjects=model.homeSubjects(page,cur.SPEC);
  homeSubjectCache.set(page,{specs:cur.SPEC,count:cur.SPEC.length,subjects});
  return subjects;
}
function currentHomeSubject(subjects=homeSubjects()) {
  return subjects.find(s=>s.id===cur.ui.homeSubject) || navModel()?.defaultHomeSubject?.(selectedPage(),subjects);
}
function homeTopicKey(){
  return 'navigation.homeTopic.'+navSelection.page+(cur.ui.homePick ? '.'+JSON.stringify(cur.ui.homePick.hit) : '');
}
function rememberHomeTopic() {
  if (!homeSubjects().length || !cur.ui.homeSubject) return;
  localSet(homeTopicKey(), {
    subject:cur.ui.homeSubject,adjust:cur.ui.choosing ? null : cur.ui.homeAdjustment || cur.ui.section
  });
}
function chooseHomeSubject(subject,adjust=null,updateURL=true,openPopup=true) {
  if (!subject?.pairs.length) return;
  cur.ui.homeSubject=subject.id;
  const pair=subject.pairs.find(p=>(p[3]||p[1])===adjust) || null;
  const [group,section]=pair || subject.pairs[0];
  cur.ui.part=cur.ui.group=group;cur.ui.section=section;cur.ui.choosing=!pair;
  cur.ui.homeAdjustment=pair ? (pair[3] || section) : null;
  cur.ui.homePopup=!pair && openPopup;
  if(pair)cur.ui.homeLastOpenTopic={page:navSelection.page,subject:subject.id,adjust:cur.ui.homeAdjustment};
  cur.ui.node=pair ? {label:subject.label+' › '+(pair[3] || homeAdjustmentLabel(subject,section)),pairs:pair[4] || [pair]} : null;
  if (pair) cur.ui.last[group]=section;
  hover=null;buildTabs();buildChips();buildControls();rememberHomeTopic();
  if (updateURL) writeNavigationURL();
  if(cur.ui.homePopup && updateURL) $('chips').querySelector?.('button.tn')?.focus?.();
}
function dismissHomePopup() {
  if(!cur?.ui?.homePopup || !homeSubjects().length)return;
  const previous=cur.ui.homeLastOpenTopic;
  const subject=previous?.page===navSelection.page && homeSubjects().find(entry=>entry.id===previous.subject);
  if(subject)chooseHomeSubject(subject,previous.adjust);
  else{cur.ui.homePopup=false;buildChips();writeNavigationURL();}
  $('tabs').querySelector?.('[aria-current="true"]')?.focus?.();
}
function restoreHomeTopic(fromURL) {
  if(fromURL){
    const focus=new URL(location.href).searchParams.get('focus');
    if(focus)try{
      const candidate=navModel()?.pickedHomeContext?.(JSON.parse(focus),cur.SPEC);
      if(candidate && candidate.page===navSelection?.page)cur.ui.homePick=candidate;
    }catch{}
  }
  const subjects=homeSubjects();if(!subjects.length)return false;
  const remembered=localGet(homeTopicKey()) || {};
  const params=new URL(location.href).searchParams;
  const linked=fromURL && params.has('subject');
  const id=linked ? params.get('subject') : remembered.subject;
  const preferred=subjects.find(s=>s.id===id) || navModel().defaultHomeSubject(selectedPage(),subjects);
  chooseHomeSubject(preferred,linked ? params.get('adjust') : remembered.adjust,false,true);
  return true;
}
function homeAdjustmentLabel(subject,section) {
  const prefix=subject.label+' · ';
  return section.startsWith(prefix) ? section.slice(prefix.length) : section;
}
function inspectHomeHit(hit) {
  const focus=navModel()?.pickedHomeContext?.(hit,cur.SPEC);
  if(!focus || !navModel().getPage('sleipnir','home',focus.page))return false;
  navSelection={app:'sleipnir',component:'home',page:focus.page};
  cur.ui.homePick=focus;cur.ui.homeLastOpenTopic=null;cur.ui.node=null;
  const preview=$('homePreviewBtns'),pins=$('pinBtns');
  for(const child of Array.from(preview.children))pins.appendChild(child);
  preview.hidden=true;
  rememberNavigation();buildScreens();
  const matches=pair=>pair[0]===hit[0] && pair[1]===hit[1];
  const subject=focus.subjects.find(entry=>entry.pairs.some(matches)) || focus.subjects[0];
  const pair=subject.pairs.find(matches) || subject.pairs[0];
  chooseHomeSubject(subject,pair[3] || pair[1]);
  if(K.isMobile)$('side').classList.add('open');
  return true;
}
function backToAdjustments() {
  const subject=currentHomeSubject();
  if (subject && homeSubjects().length) chooseHomeSubject(subject);
  else pickPart(cur.ui.part || partOf(cur.ui.group));
}
function buildTabs() {
  const el = $('tabs'); el.innerHTML = '';
  const subjects=homeSubjects();
  $('elementHeading').textContent=cur.ui.homePick?.label || (subjects.length?'Subjects':'Elements');
  el.setAttribute('aria-label',subjects.length?'Page subjects':'Page elements');
  if (subjects.length) {
    const current=currentHomeSubject(subjects);
    for (const subject of subjects) {
      const b=navigationButton(subject.label,subject.id===current?.id,()=>chooseHomeSubject(subject));
      b.dataset.studioSubject=subject.id;el.appendChild(b);
    }
    return;
  }
  const background = navigationButton(cur.id==='ragnarok-home-draft'?'Choose background':'Backgrounds', false, () => openElementTool('backgrounds')); background.dataset.elementEntry = 'backgrounds'; el.append(background);
  parts().forEach(g => { const b = navigationButton(navModel()?.labelForGroup(g) || g, g === cur.ui.part, () => pickPart(g)); b.dataset.controlGroup = g; el.appendChild(b); });
}
function pickPart(g) {
  if (g === SHARED_PART) g = groups().find(x => x === 'Rock row') || groups().find(isShared) || groups()[0];
  if (!groups().includes(g)) g = parts()[0] || groups()[0];
  ensureNavigationGroup(g);
  cur.ui.part = g; cur.ui.choosing = true;
  const gs = [g];
  if (gs[0]) { cur.ui.group = gs[0]; cur.ui.section = cur.ui.last[gs[0]] || sectionsOf(gs[0])[0]; }
  buildTabs(); buildChips(); buildControls(); hover = null;
}
function treeNode(host, label, pairs, kids, cls) {
  const b = document.createElement('button'); b.className = 'tn ' + cls;
  b.innerHTML = `<span class="tw">${kids ? '▾' : '•'}</span><span></span>` + (pairs.length > 1 ? `<span class="all">all ${pairs.length}</span>` : '');
  b.children[1].textContent = label;
  const first = cur.SPEC.find(s => s.group === pairs[0][0] && s.section === pairs[0][1]), tgt = first && first.target;
  b.onclick = () => openNode(label, pairs);
  b.onpointerenter = () => { hover = tgt; hoverUntil = Infinity; }; b.onpointerleave = () => { hoverUntil = performance.now(); };
  host.appendChild(b);
  if (kids) { const k = document.createElement('div'); k.className = 'tkids'; host.appendChild(k); kids(k); }
}
function buildChips() {
  const el = $('chips'); el.innerHTML = '';
  const focusedWorkspace=homeSubjects().length>0;
  $('choiceHintText').textContent=focusedWorkspace?'Choose a subject above, then an adjustment.':'Choose an adjustment on the left.';
  $('workBody').classList.toggle('home-adjusting',focusedWorkspace);
  $('workBody').classList.toggle('home-popup-open',focusedWorkspace && !!cur.ui.homePopup && cur.ui.choosing);
  el.setAttribute('role',focusedWorkspace?'dialog':'navigation');
  const part = cur.ui.part || partOf(cur.ui.group);
  const caption = document.createElement('div'); caption.className = 'nav-caption'; caption.innerHTML = '<span class="step">4</span> Adjust'; el.append(caption);
  const subject=currentHomeSubject();
  if (subject && homeSubjects().length) {
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.className='topic-close';dismiss.textContent='Close';
    dismiss.title='Close adjustment choices';dismiss.onclick=dismissHomePopup;caption.appendChild(dismiss);
    el.setAttribute('aria-label',subject.label+' adjustments');
    for (const pair of subject.pairs) {
      const first=cur.SPEC.find(s=>s.group===pair[0] && s.section===pair[1]);
      if (first?.hideIf?.(cur.P)) continue;
      const label=pair[3] || homeAdjustmentLabel(subject,pair[1]);
      const chip=navigationButton(label,false,()=>chooseHomeSubject(subject,pair[3] || pair[1]));
      chip.className='tn leaf';el.appendChild(chip);
    }
    $('workBody').classList.toggle('choosing',!!cur.ui.choosing);
    $('bBack').hidden=cur.ui.choosing;
    $('bBack').disabled=!!cur.ui.choosing;
    $('workTitle').textContent=cur.ui.choosing ? subject.label : '5 · '+(cur.ui.node?.label || subject.label);
    if(cur.ui.choosing)$('zoomLab').textContent=cur.title+' › '+subject.label;
    return;
  }
  el.setAttribute('aria-label','Adjustment topics');
  const allowed = selectedPage()?.sections?.[part];
  const secs = sectionsOf(part).filter(sec => { const f = cur.SPEC.find(s => s.group === part && s.section === sec); return (!allowed || allowed.includes(sec)) && !(f.hideIf && f.hideIf(cur.P)); });
  for (const sec of secs) treeNode(el, sec, [[part, sec]], null, 'leaf');
  $('workBody').classList.toggle('choosing', !!cur.ui.choosing);
  $('bBack').hidden = false; $('bBack').disabled = !!cur.ui.choosing;
  if (cur.ui.choosing) $('zoomLab').textContent = cur.title + ' › ' + part;
  $('workTitle').textContent = cur.ui.choosing ? (navModel()?.labelForGroup(part) || part) + ' · choose an adjustment' : '5 · ' + (cur.ui.node ? cur.ui.node.label : cur.ui.group + ' › ' + cur.ui.section);
}
function openNode(label, pairs) {
  if (!pairs.length) return;
  if (pairs.length===1 && homeSubjects().length) {
    const [group,section]=pairs[0];
    const includes=entry=>entry.pairs.some(p=>p[0]===group && p[1]===section);
    let subject=[currentHomeSubject(),...homeSubjects()].find(s=>s && includes(s));
    if (!subject) {
      cur.ui.homePick=null;
      const component=navModel().getComponent(navSelection.app,navSelection.component);
      const page=component.pages.find(p=>p.screen===cur.id && !p.action && p.groups?.includes(group) &&
        (!p.sections?.[group] || p.sections[group].includes(section)) && navModel().homeSubjects(p,cur.SPEC).some(includes));
      if(page){navSelection={...navSelection,page:page.id};rememberNavigation();buildScreens();subject=homeSubjects().find(includes);}
    }
    if(subject){const match=subject.pairs.find(p=>p[0]===group && p[1]===section);
      chooseHomeSubject(subject,match[3] || section);if(pickMode&&K.isMobile)$('side').classList.add('open');return;}
  }
  ensureNavigationGroup(pairs[0][0]);
  if (pairs.length === 1 && label === pairs[0][1]) label = pairs[0][0] + ' › ' + label;
  cur.ui.node = { label, pairs }; cur.ui.choosing = false;
  cur.ui.group = pairs[0][0]; cur.ui.section = pairs[0][1]; cur.ui.last[cur.ui.group] = cur.ui.section; cur.ui.part = partOf(cur.ui.group);
  buildTabs(); buildChips(); buildControls();
  if (pickMode && K.isMobile) $('side').classList.add('open');
  hover = null;
}
function openSection(g, sec) {
  const secs = sectionsOf(g); if (!secs.length) return;
  const s = secs.includes(sec) ? sec : secs[0];
  // A refresh of what is already showing (other modules re-open the current section after loading) keeps the view as it is.
  const n = cur.ui.node, same = g === cur.ui.group && s === cur.ui.section;
  if (same && ((!homeSubjects().length && cur.ui.choosing) || (!cur.ui.choosing && n && n.pairs[0][0] === g && n.pairs[0][1] === s))) { buildTabs(); buildChips(); if (!cur.ui.choosing) buildControls(); return; }
  openNode(g + ' › ' + s, [[g, s]]);
}
K.openSection = openSection;
function notifyInspector(){window.dispatchEvent(new CustomEvent('studio:inspect-context'));}
K.inspectViewContext=function(){
  if(!cur?.ui)return null;
  const ui=cur.ui,subject=currentHomeSubject(),fallback=[[ui.group,ui.section]];
  const entries=ui.choosing ? (subject?.pairs || fallback) : (ui.node?.pairs || fallback);
  const pairs=entries.flatMap(pair=>pair[4] || [pair]);
  const fields=cur.SPEC.filter(row=>pairs.some(([g,section,keys])=>g===row.group && section===row.section && (!keys || keys.includes(row.k))));
  const target=activeTarget() || fields[0]?.target || sectionTarget();
  const bounds=target && cur.bounds ? (cur.id==='ragnarok-home-draft'?cur.bounds(target):cur.bounds(...target.split(':'))) : null;
  return {screen:cur,objectLabel:ui.homePick?.label || selectedPage()?.label || cur.title,
    subjectLabel:subject?.label || ui.part || ui.group,adjustmentLabel:ui.choosing?'':ui.homeAdjustment || ui.node?.label || ui.section,
    pairs,fields,target,bounds};
};
function buildControls() {
  for (const k in rowRefs) delete rowRefs[k];
  const el = $('controls'); el.innerHTML = '';
  if(cur.ui.choosing && homeSubjects().length){notifyInspector();return;}
  const pairs = (cur.ui.node && cur.ui.node.pairs) || [[cur.ui.group, cur.ui.section]];
  pairs.forEach(([g, sec, keys, topic]) => {
    const specs = cur.SPEC.filter(s => s.group === g && s.section === sec && (!keys || keys.includes(s.k))); if (!specs.length) return;
    const box = document.createElement('div'); box.className = 'box'; box.dataset.studioSection = sec;
    const head = document.createElement('div'); head.className = 'boxHead'; const hb = document.createElement('b'); hb.textContent = topic || g + ' › ' + sec; head.appendChild(hb);
    const rs = document.createElement('button'); rs.textContent = keys ? 'Reset adjustment' : 'Reset section'; rs.title = keys ? 'Restore the defaults for this adjustment' : 'Back to the Dart originals for this section';
    rs.onclick = () => { specs.forEach(s => setVal(s.k, s.def, false)); commit(); buildControls(); };
    head.appendChild(rs); box.appendChild(head);
    const tgt = specs[0].target; box.onpointerenter = () => { hover = tgt; hoverUntil = Infinity; }; box.onpointerleave = () => { hoverUntil = performance.now(); };
    for (const s of specs) box.appendChild(makeRow(s));
    el.appendChild(box);
  });
  $('zoomLab').textContent = cur.title + ' › ' + (cur.ui.node ? cur.ui.node.label : cur.ui.group + ' › ' + cur.ui.section);
  if (!cur.ui.choosing) $('workTitle').textContent = '5 · ' + (cur.ui.node ? cur.ui.node.label : cur.ui.group + ' › ' + cur.ui.section);
  notifyInspector();
}
function makeRow(s) {
  const P = cur.P;
  const row = document.createElement('div'); row.className = 'row'; row.dataset.studioControlKey = s.k; row.dataset.studioSection = s.section; row.dataset.studioScreen = cur.id; if (s.module) row.dataset.studioModule = s.module;
  const lab = document.createElement('div'); lab.className = 'lab';
  const ib = document.createElement('button'); ib.className = 'info'; ib.textContent = 'i'; ib.title = 'What this does';
  const ls = document.createElement('span'); ls.textContent = s.label; ls.title = s.label; lab.append(ib, ls);
  const ctl = document.createElement('div'); ctl.className = 'ctl';
  const rst = document.createElement('button'); rst.className = 'rst'; rst.textContent = '↺'; rst.title = 'Back to original: ' + shownDefault(s);
  const note = document.createElement('div'); note.className = 'note'; note.style.display = 'none';
  note.textContent = (s.info ? s.info + ' ' : '') + 'Original: ' + shownDefault(s) + (s.dart ? '  ·  Dart: ' + s.dart : '');
  ib.onclick = () => { note.style.display = note.style.display === 'none' ? 'block' : 'none'; };
  let refresh;
  if (s.type === 'num' || s.type === 'int') {
    const r = document.createElement('input'); r.type = 'range'; r.min = s.min; r.max = s.max; r.step = s.step || (s.type === 'int' ? 1 : .01);
    const n = document.createElement('input'); n.type = 'number'; n.step = r.step; n.min = s.min; n.max = s.max;
    const un = document.createElement('span'); un.className = 'unit'; un.textContent = s.unit || '';
    refresh = () => { r.value = cur.P[s.k]; n.value = fmt(cur.P[s.k], s); };
    r.oninput = () => { if (r._fine) return; setVal(s.k, s.type === 'int' ? Math.round(+r.value) : +r.value); }; r.onchange = () => commit();
    const stepOf = () => +r.step || 1, put = v => { v = clamp(v, +s.min, +s.max); v = s.type === 'int' ? Math.round(v) : Math.round(v / (stepOf() / 10)) * (stepOf() / 10); setVal(s.k, +v.toFixed(6)); refresh(); };
    const nudge = e => { e.preventDefault(); const dir = e.deltaY < 0 ? 1 : -1, k = e.shiftKey ? (s.type === 'int' ? 1 : .1) : e.ctrlKey ? 10 : 1; put(+cur.P[s.k] + dir * stepOf() * k); clearTimeout(n._ct); n._ct = setTimeout(commit, 400); };
    n.addEventListener('wheel', nudge, { passive: false }); r.addEventListener('wheel', e => { if (document.activeElement === r || e.shiftKey || e.ctrlKey) nudge(e); }, { passive: false });
    r.addEventListener('pointerdown', e => { if (!e.shiftKey) return; e.preventDefault(); r._fine = { x: e.clientX, v: +cur.P[s.k] }; r.setPointerCapture(e.pointerId); });
    r.addEventListener('pointermove', e => { if (!r._fine) return; const span = (+s.max - +s.min), px = r.getBoundingClientRect().width || 100; put(r._fine.v + (e.clientX - r._fine.x) / px * span / 10); });
    r.addEventListener('pointerup', () => { if (r._fine) { r._fine = null; commit(); } });
    r.title = 'Drag. Hold Shift while dragging for fine control. Mouse wheel over the number = one step (Shift = finer, Ctrl = bigger).';
    n.onchange = () => { let v = +n.value; if (!isFinite(v)) v = s.def; v=clamp(v,+s.min,+s.max); setVal(s.k, s.type === 'int' ? Math.round(v) : v); commit(); };
    ctl.append(r, n, un);
  } else if (s.type === 'bool') {
    const b = document.createElement('button'); b.className = 'sw'; const t = document.createElement('span'); t.className = 'unit';
    refresh = () => { b.classList.toggle('on', !!cur.P[s.k]); t.textContent = cur.P[s.k] ? 'On' : 'Off'; };
    b.onclick = () => { setVal(s.k, !cur.P[s.k]); commit(); }; ctl.append(b, t);
  } else if (s.type === 'color') {
    const c = document.createElement('input'); c.type = 'color'; const tx = document.createElement('input'); tx.type = 'text'; tx.style.maxWidth = '96px';
    refresh = () => { c.value = String(cur.P[s.k]).slice(0, 7); tx.value = String(cur.P[s.k]).toUpperCase(); };
    c.oninput = () => setVal(s.k, c.value.toUpperCase()); c.onchange = () => commit();
    tx.onchange = () => { const v = tx.value.trim(); if (/^#?[0-9a-f]{6}$/i.test(v)) { setVal(s.k, ('#' + v.replace('#', '')).toUpperCase()); commit(); } else refresh(); };
    ctl.append(c, tx);
  } else if (s.type === 'action') {
    const b = document.createElement('button'); b.textContent = s.label;
    b.onclick = () => s.onclick?.(); ctl.append(b); refresh = () => {}; rst.hidden = true;
  } else if (s.type === 'select') {
    const sel = document.createElement('select'); s.opts.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.appendChild(o); });
    refresh = () => { sel.value = String(cur.P[s.k]); }; sel.onchange = () => { setVal(s.k, typeof s.def === 'number' ? +sel.value : sel.value); commit(); }; ctl.append(sel);
  } else {
    const tx = document.createElement('input'); tx.type = 'text';
    refresh = () => { if (document.activeElement !== tx) tx.value = cur.P[s.k]; }; tx.oninput = () => setVal(s.k, tx.value); tx.onchange = () => commit(); ctl.append(tx);
  }
  rst.onclick = () => { setVal(s.k, s.def); commit(); };
  const r1 = refresh; refresh = () => { r1(); rst.disabled = JSON.stringify(cur.P[s.k]) === JSON.stringify(s.def); };
  refresh(); rowRefs[s.k] = refresh;
  const tgt = s.target;
  row.addEventListener('pointerenter', () => { hover = tgt; hoverUntil = Infinity; row.classList.add('act'); });
  row.addEventListener('pointerleave', () => { if (hover === tgt) hoverUntil = performance.now() + (K.isMobile ? 1500 : 0); row.classList.remove('act'); });
  row.addEventListener('focusin', () => { hover = tgt; hoverUntil = Infinity; }); row.addEventListener('focusout', () => { hoverUntil = performance.now() + 1200; });
  row.addEventListener('touchstart', () => { hover = tgt; hoverUntil = Infinity; }, { passive: true }); row.addEventListener('touchend', () => { hoverUntil = performance.now() + 1500; }, { passive: true });
  row.append(lab, ctl, rst, note); return row;
}

/* ---------- values, history, save ---------- */
function setVal(k, v, refreshRow = true) {
  cur.P[k] = v; cur.dirty = true;
  if (cur.onSet) cur.onSet(k, v);
  if (k === 'bg.mode' || k === 'bg.facing' || k === 'env.source' || k === 'env.on') ensureCamera();
  if (refreshRow && rowRefs[k]) rowRefs[k]();
}
K.setVal = setVal;
function diff(s) { const o = {}; for (const k in s.P) if (JSON.stringify(s.P[k]) !== JSON.stringify(s.DEF[k])) o[k] = s.P[k]; return o; }
function commit() {
  if (K.componentInstance) return;
  const s = JSON.stringify(cur.P); if (cur.hist[cur.hi] === s) return;
  cur.hist = cur.hist.slice(0, cur.hi + 1); cur.hist.push(s); if (cur.hist.length > 300) cur.hist.shift(); cur.hi = cur.hist.length - 1;
  Object.values(rowRefs).forEach(f => f()); updUndo();
  localSet(deviceKey(cur), diff(cur)); localSet(deviceKey(cur)+'.pending',true); clearTimeout(cur.saveTimer); const sc = cur; cur.saveTimer = setTimeout(() => save(sc, true), 1500);
}
function applySnap(json) { cur.P = Object.assign({}, cur.DEF, JSON.parse(json)); localSet(deviceKey(cur),diff(cur)); localSet(deviceKey(cur)+'.pending',true); ensureCamera(); if (cur.onLoad) cur.onLoad(); buildControls(); }
function updUndo() { $('bUndo').disabled = cur.hi <= 0; $('bRedo').disabled = cur.hi >= cur.hist.length - 1; }
function status(t) { $('status').textContent = t; }
let toastTimer = 0; function toast(t) { let el = $('toast'); if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3200); }
K.status = t => { status(t); toast(t); }; K.toast = toast;
K.commit = () => commit();
K.SB = SB;
K.rebuild = () => { if (cur) { buildTabs(); buildChips(); buildControls(); } };
K.pickPart = g => { if (cur) pickPart(g); };
K.openSectionOf = (sc, g, sec) => {
  if(cur!==sc)return;
  if(sc.id==='ragnarok-home-draft' && !K.viewOnly && !K.componentInstance && (showHL || pickMode) && inspectHomeHit([g,sec]))return;
  openSection(g,sec);
};
function localGet(k) { try { return JSON.parse(localStorage.getItem('studioKit1119.' + k)); } catch (e) { return null; } }
function localSet(k, v) {
  try { localStorage.setItem('studioKit1119.' + k, JSON.stringify(v)); return true; } catch { return false; }
}
const isAppDoc = sc => !!window.StudioAppCurrent?.docs?.[sc.docId];
const deviceKey = sc => isAppDoc(sc) ? sc.docId + '@' + window.StudioAppCurrent.tag : sc.docId;
const ravenDraft = sc => ['raven_dial','raven_directory','raven_message_list'].includes(sc.docId);
function ownerSession(){
  const s=window.StudioJobs?.current?.();
  return s?.user?.id && s.user.id === window.StudioTransferConfig?.owner && s.access_token ? s : null;
}
async function save(sc, auto) {
  if(K.viewOnly || K.componentInstance || !sc?.loaded)return;
  clearTimeout(sc.saveTimer);
  const values=diff(sc), body=JSON.stringify(values), key=deviceKey(sc);
  const persisted=localSet(key,values);
  function deviceOnly(){
    if(sc!==cur)return;
    status(!persisted ? 'Storage unavailable. Keep this tab open.' :
      ravenDraft(sc) ? 'Draft saved on this device. Open Raven Studio ↗ to edit the live design.' :
      'Draft saved on this device. No shared changes made.');
  }
  // The app comparison uses different coordinates. Never replace the live
  // Raven editor document with controls from this copy, even when connected.
  if(!ravenDraft(sc))localSet(key+'.pending',true);
  if(ravenDraft(sc) || !ownerSession() || !sc.sharedRead) { deviceOnly(); return; }
  if(auto && body===sc.lastSaved && !sc.sending){localSet(key+'.pending',false);return;}
  if(sc.sending){sc.saveAgain=true;return;}
  sc.sending=true;
  try{
    const row=sc.sharedRow;
    const merged={...row?.data?.values};
    for (const k in sc.DEF)delete merged[k];
    Object.assign(merged,values);
    const data={schema:1,...row?.data,...sc.docMeta,values:merged,changed:Object.keys(merged).length};
    const query=row?'?id=eq.'+encodeURIComponent(sc.docId)+'&updated_at=eq.'+encodeURIComponent(row.updated_at):'';
    const result=await window.StudioJobs.request('/rest/v1/studio_designs'+query,{
      method:row?'PATCH':'POST',headers:{Prefer:'return=representation'},
      body:{...(row?{}:{id:sc.docId,page:sc.docId}),data,updated_by:'studio-kit-1119',updated_at:new Date().toISOString()}
    });
    if(result?.length!==1)throw Error('changed');
    sc.sharedRow=result[0];sc.lastSaved=body;
    if(JSON.stringify(diff(sc))===body){
      sc.dirty=false;localSet(key+'.pending',false);
      if(sc===cur)status('Saved to the shared Studio.');
    }
  }catch{deviceOnly();}
  finally{
    sc.sending=false;
    if(sc.saveAgain){sc.saveAgain=false;void save(sc,true);}
  }
}
async function load(sc) {
  let values=null,src='';
  const key=deviceKey(sc);
  sc.deviceDraft=ravenDraft(sc);
  if(!sc.deviceDraft && ownerSession()){
    try{
      const rows=await window.StudioJobs.request('/rest/v1/studio_designs?id=eq.'+encodeURIComponent(sc.docId)+'&select=data,updated_at');
      sc.sharedRow=rows[0];sc.sharedRead=true;
      const row=sc.sharedRow;
      if(row && !(isAppDoc(sc) && new Date(row.updated_at)<new Date(window.StudioAppCurrent.version))){
        values=row.data?.values||{};src='shared studio';sc.lastSaved=JSON.stringify(values);
      }
    }catch{sc.sharedRead=false;}
  }
  const device=localGet(key);
  if(device && (!values||localGet(key+'.pending'))){
    values=device;src='this device';
    if(sc.sharedRow && localGet(key+'.pending'))sc.sharedRead=false;
  }
  if (!values && sc.offlineValues) { values=sc.offlineValues; src='saved Studio snapshot'; }
  if (values) for (const k in values) if (k in sc.DEF) sc.P[k] = values[k];
  sc.hist = [JSON.stringify(sc.P)]; sc.hi = 0; sc.loaded = true; sc.loadedFrom = src;
  if (sc.onLoad) sc.onLoad();
}

/* ---------- registration & switching ---------- */
K.screen = function (def) {
  const sc = def; const { SPEC, DEF } = makeSpec(d => { def.spec(d); bgSpec(d); });
  const current = window.StudioAppCurrent?.docs?.[def.docId];
  if (current) for (const s of SPEC) if (s.k in current) { s.def = current[s.k]; DEF[s.k] = current[s.k]; }
  sc.SPEC = SPEC; sc.DEF = DEF; sc.P = Object.assign({}, DEF); sc.hist = []; sc.hi = -1; sc.lastSaved = ''; sc.loaded = false;
  sc.ui = { group: def.startGroup || SPEC[0].group, section: def.startSection || SPEC[0].section, last: {} };
  K.screens[def.id] = sc; K.order.push(def.id); return sc;
};
K.show = async function (id, opts) {
  opts = opts || {}; const sc = K.screens[id]; if (!sc) return; const firstShow = !cur;
  const route = cur && cur !== sc ? {from: cur.id, to: sc.id} : null;
  if (route) window.dispatchEvent(new CustomEvent('studio:page-leaving', {detail: route}));
  if (cur && cur.onHide) cur.onHide();
  cur = sc; K.cur = sc;
  if (!sc.loaded) await load(sc);
  if (cur !== sc) return;
  $('crumb').innerHTML = sc.crumb;
  const btns=$('screenBtns'),pins=$('pinBtns'),preview=$('homePreviewBtns');
  const compact=sc.id==='ragnarok-home-draft';
  const pageId=opts.navigation?.page || selectedPage()?.id;
  const restoreFocus=opts.restoreHomeURL && new URL(location.href).searchParams.has('focus');
  const showClock=compact && !restoreFocus && !cur.ui.homePick && ['whole-page','day-night','light-source'].includes(pageId);
  (compact ? $('bar') : $('pickSlot')).appendChild($('bPick'));
  $('app').dataset.homeWorkspace=String(compact);
  (compact ? $('bar') : $('primaryPins')).appendChild(pins);
  btns.innerHTML='';pins.innerHTML='';preview.replaceChildren();preview.hidden=!showClock;
  (sc.toolbar || []).forEach(t => {
    if(t.readout){const r=document.createElement('span');r.id=t.id;r.textContent=t.label;r.className='sky-clock-readout';r.setAttribute('role','status');r.style.cssText='display:inline-block;padding:3px 7px;color:#b7ded5;font-variant-numeric:tabular-nums;font-size:11px;white-space:nowrap';(showClock ? preview : pins).appendChild(r);return;}
    const b = document.createElement('button'); b.textContent = t.label; b.dataset.screenAction=t.label; b.title = t.title || ''; b.onclick = t.onclick;
    if(t.label==='Speed up day'||t.label==='Test moon orbits')b.classList.add('on');
    const slot=showClock && t.label==='Speed up everything' ? preview : (t.pin || t.label==='People' || (sc.id==='dial' && t.label==='Replay') ? pins : btns);
    slot.appendChild(b);
  });
  area = areaOf(sc.id); alignNavigation(sc, opts); buildScreens();
  if (opts.navigationPick && restoreHomeTopic(opts.restoreHomeURL)) { /* Home subject selected above. */ }
  else if (opts.navigationPick) pickPart(opts.group || parts()[0]);
  else if (opts.group) openSection(opts.group, opts.section);
  else if (sc.ui.node && !sc.ui.choosing && parts().includes(sc.ui.node.pairs[0][0])) openNode(sc.ui.node.label, sc.ui.node.pairs);
  else if (restoreHomeTopic(false)) { /* Restore section after a plain Home link. */ }
  else pickPart(parts().includes(sc.ui.part) ? sc.ui.part : parts().includes(sc.ui.group) ? sc.ui.group : parts()[0]);
  window.AsgardStudioPreview?.mount(sc, pins, K);
  updUndo(); ensureCamera();
  if (sc.onShow) sc.onShow();
  if (sc.id === 'sky') sc.enterPage?.(selectedPage()?.id);
  if (route) window.dispatchEvent(new CustomEvent('studio:page-shown', {detail: route}));
  if(sc.deviceDraft)status('Device draft · Open Raven Studio ↗ for live settings, bike and tree.');
  else status(sc.id === 'sky' ? 'Asgard · ' + (sc.loadedFrom || 'Studio defaults') + ' · Sample posts' :
    sc.loadedFrom ? 'Loaded your saved settings for ' + sc.title + ' from ' + sc.loadedFrom + '.' : sc.title + (isAppDoc(sc) ? ': matches the app as of December 29. Your changes are kept on this device.' : ': all values are the Dart originals. Changes save automatically.'));
  if (!opts.fromPop) { if (navSelection) writeNavigationURL(firstShow || !!opts.replace); else try { history[firstShow || opts.replace ? 'replaceState' : 'pushState'](null, '', '#' + id); } catch (e) {} }
};
K.go = (id, how) => { if (K.screens[id]) { K.show(id); return true; } if (how && how.href) { location.href = how.href; return true; } return false; };
K.back = () => { if (history.length > 1) history.back(); };

/* ---------- scene planes shared by the preview and normal navigation ---------- */
const routes = {home:'HomePage', sky:'Asgard', horn:'Asgard/horn', way:'Asgard/way', dial:'Asgard/dial', directory:'Asgard/directory', conversation:'Asgard/conversation'};
const boundaries = new WeakMap();
const seeThrough = id => id === 'dial' || id === 'directory';
K.transitionRoute = id => routes[id] || id;
K.transitionBoundary = ctx => boundaries.get(ctx)?.();
function surface(width, height) {
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; return canvas;
}
function atPixels(ctx, action) {
  ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.filter = 'none'; ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over'; action(); ctx.restore();
}
function paintScene(ctx, sc, now, studio) {
  drawBackground(ctx, sc.P);
  K.drawElementBackground?.(ctx,sc.id,now);
  if (seeThrough(sc.id)) K.transitionBoundary(ctx);
  // The conversation combines Earth imagery and controls in one native paint.
  // Its transparent areas can reveal the sky; a complete frame moves as one.
  if (sc.id === 'conversation') K.drawPageSky?.(ctx,sc.id);
  if (sc.id === 'sky' && K.paintAsgardScene && (boundaries.has(ctx) || K.hasPageSky?.(sc.id))) K.paintAsgardScene(ctx,sc,() => sc.draw(ctx,now,studio));
  else sc.draw(ctx, now, studio);
}
function drawScene(ctx, now) {
  const glass = window.SleipnirTransitionNavigation?.currentGlass();
  const sky = cur.id !== 'sky' && K.hasPageSky?.(cur.id);
  const pane = glass?.material && glass.material !== 'none' && window.PageGlass;
  if (sky || pane) boundaries.set(ctx, () => {
    if (sky) K.drawPageSky(ctx,cur.id);
    if (pane) window.PageGlass.draw(ctx, glass, null, K.W, K.H, window.SleipnirTransitionNavigation?.currentGlassClock?.());
  });
  try { paintScene(ctx, cur, now, true); } finally { boundaries.delete(ctx); }
}
K.captureTransitionScreen = function (id) {
  const sc = K.screens[id];
  if (!stage || !sc?.loaded) return null;
  const layer = surface(stage.width, stage.height), ctx = layer.getContext('2d');
  const base = surface(layer.width, layer.height), full = surface(layer.width, layer.height);
  let separated = false, underSky = null;
  const sky = id !== 'sky' && K.hasPageSky?.(id);
  boundaries.set(ctx, () => {
    if (separated) return;
    separated = true;
    if (sky) {
      underSky = surface(layer.width,layer.height); underSky.getContext('2d').drawImage(layer,0,0);
      K.drawPageSky(ctx,id);
    }
    base.getContext('2d').drawImage(layer, 0, 0);
    atPixels(ctx, () => ctx.clearRect(0, 0, layer.width, layer.height));
  });
  ctx.setTransform(layer.width / K.W, 0, 0, layer.height / K.H, 0, 0);
  try { paintScene(ctx, sc, performance.now(), false); } finally { boundaries.delete(ctx); }
  const out = full.getContext('2d');
  out.drawImage(base, 0, 0); out.drawImage(layer, 0, 0);
  return {full,base,layer,underSky,separated,seeThrough:seeThrough(id)};
};
K.captureTransitionBackground = function (id, canvas, planes) {
  const sc = K.screens[id], transparent = seeThrough(id);
  if (!sc?.loaded || !canvas || (!transparent && !planes?.underSky)) return null;
  const ctx = canvas.getContext('2d'); ctx.save();
  ctx.setTransform(canvas.width / K.W, 0, 0, canvas.height / K.H, 0, 0);
  if (transparent) drawBackground(ctx, sc.P);
  else { ctx.clearRect(0,0,K.W,K.H); ctx.drawImage(planes.underSky,0,0,K.W,K.H); }
  K.drawPageSky?.(ctx,id);
  ctx.restore(); return canvas;
};
K.transitionCamera = {
  async devices() { await refreshCameraDevices(); return Array.from($('selCamera').options, o => ({value:o.value,label:o.textContent})); },
  paneAllowed() { return localGet('paneCameraAllowed') === true || localGet('cameraEnabled') === true; },
  async start(facing, device, consumer = 'editor') {
    if (consumer === 'page' && deferBackgroundCamera) return this.status();
    if (consumer === 'editor') localSet('paneCameraAllowed', true);
    if (!this.paneAllowed() || !cur) return this.status();
    cameraConsumers.set(consumer, {facing:facing || cur.P['bg.facing'], device:device ?? localGet('cameraDevice') ?? ''});
    previewCamera = cameraConsumers.get('editor') || cameraConsumers.get('page');
    await ensureCamera(); return this.status();
  },
  stop(consumer = 'editor') {
    if (!cameraConsumers.delete(consumer)) return;
    previewCamera = cameraConsumers.get('editor') || cameraConsumers.get('page') || null;
    if (cur) ensureCamera();
  },
  revoke() { localSet('paneCameraAllowed', false); localSet('cameraEnabled', false); cameraConsumers.clear(); previewCamera = null; stopCamera(); if (cur) ensureCamera(); },
  source() { return camState === 'on' && cam.videoWidth ? cam : null; },
  mirrored() { return camFacing === 'user'; },
  wholeAllowed:cameraEnabled,
  status() {return {live:camState === 'on' && !!cam.videoWidth, message:$('cameraInfo')?.textContent || 'Camera is off.'};},
  draw(canvas, backdrop) {
    if (camState !== 'on' || !cam.videoWidth) return false;
    const ctx = canvas.getContext('2d'); ctx.save();
    ctx.setTransform(canvas.width / K.W, 0, 0, canvas.height / K.H, 0, 0);
    if (backdrop) drawBackground(ctx, {...backdrop, 'bg.facing':camFacing}, true);
    else cover(ctx, cam, cam.videoWidth, cam.videoHeight, 1, 0, 0, camFacing === 'user');
    ctx.restore(); return true;
  }
};

window.addEventListener('studio:transition-editor-closed', () => {
  if (!deferBackgroundCamera) return;
  deferBackgroundCamera = false;
  if (cur && !K.previewCovered) ensureCamera();
});

/* ---------- loop ---------- */
function render(now) {
  const dpr = Math.min(window.devicePixelRatio || 1, 3), k = cssScale * dpr;
  sctx.setTransform(k, 0, 0, k, 0, 0); sctx.filter = 'none';
  drawScene(sctx, now);
  if (!K.isMobile && frame % 2 === 0 && (cur.id !== 'ragnarok-home-draft' || $('work').classList.contains('show-closeup'))) {
    const b = targetBounds(), zs = zoom.width / b.s;
    zctx.setTransform(1, 0, 0, 1, 0, 0); zctx.fillStyle = '#000'; zctx.fillRect(0, 0, zoom.width, zoom.height);
    zctx.setTransform(zs, 0, 0, zs, -b.x * zs, -b.y * zs); zctx.filter = 'none';
    drawScene(zctx, now);
  }
  frame++;
}
function loop(now) {
  const dt = clamp((now - last) / 1000, 0, .08); last = now;
  if (K.previewCovered) { requestAnimationFrame(loop); return; }
  if (!frozen) { cur.update(dt, now); const s = cur.P['bg.smooth']; tilt.x = tilt.x * s + tilt.tx * (1 - s); tilt.y = tilt.y * s + tilt.ty * (1 - s); }
  try { render(now); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
K.renderNow = () => render(performance.now());
K.freeze = on => { frozen = on; };
K.showHighlights = on => { showHL = on; };
K.highlightsVisible = () => showHL;
K.setHover = t => { hover = t; hoverUntil = t ? Infinity : 0; };
K.currentTarget = () => activeTarget() || sectionTarget() || '';
K.save = () => save(cur, false);
K.frameId = () => frame;
// Read an existing design without changing it or the current screen's values.
K.readSavedDesign = async id => {
  const response = await fetch(SB.url + '/rest/v1/studio_designs?id=eq.' + encodeURIComponent(id) + '&select=data', { headers: { apikey: SB.key, Authorization: 'Bearer ' + SB.key }, cache: 'no-store' });
  if (!response.ok) throw Error('Saved design could not load (HTTP ' + response.status + ')');
  const rows = await response.json();
  if (!rows[0]?.data) throw Error('Saved design was not found');
  return rows[0].data;
};

// Paint a referenced screen without starting the editor, its inputs or autosave.
K.openComponentScene = async function(id, output, permitted) {
  const sc = K.screens[id];
  if (!sc || !location.pathname.endsWith('/studio-component-surface.html')) throw Error('Unknown component source.');
  K.componentInstance = true; K.viewOnly = true; K.isMobile = true;
  cur = K.cur = sc; stage = output; sctx = output.getContext('2d');
  K.W = 390; K.H = 844; stage.width = 390; stage.height = 844;
  let baseline = {...sc.DEF}, source = 'Authored defaults';
  try {
    const doc = await K.readSavedDesign(sc.docId);
    for (const [key,value] of Object.entries(doc.values || {})) if (permitted(key,value)) baseline[key] = value;
    source = 'Published Studio settings';
  } catch { /* Public authored defaults are available offline. */ }
  Object.assign(sc.P, baseline);sc.loaded = true;
  if (sc.onLoad) sc.onLoad(); if (sc.onShow) sc.onShow();
  baseline = {...sc.P};
  function apply(values) {
    const previous = {...sc.P};
    Object.assign(sc.P, baseline);
    for (const [key,value] of Object.entries(values)) if (permitted(key,value)) sc.P[key] = value;
    if (sc.onSet) for (const key of Object.keys(sc.P)) if (sc.P[key] !== previous[key]) sc.onSet(key,sc.P[key]);
  }
  function draw(now, dt, plane) {
    sc.update(dt,now);
    const ctx = sctx;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,K.W,K.H);
    let boundary = false;
    if (plane === 'foreground') boundaries.set(ctx, () => {
      if (boundary) return;
      boundary = true; atPixels(ctx, () => ctx.clearRect(0,0,K.W,K.H));
    });
    try { paintScene(ctx,sc,now,false); } finally { boundaries.delete(ctx); }
    if (plane === 'foreground' && !boundary) ctx.clearRect(0,0,K.W,K.H);
  }
  return {baseline,source,apply,draw,dispose(){ if (sc.onHide) sc.onHide(); }};
};

/* ---------- start ---------- */
K.start = async function ({ title, first }) {
  document.title = title;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Roboto:wght@300;400;500;600;700&display=swap'; document.head.appendChild(fl);
  const navigationReady = window.StudioNavigation ? Promise.resolve() : new Promise(resolve => { const script = document.createElement('script'); script.src = 'studio-navigation.js?v=asgard1229r'; script.onload = resolve; script.onerror = resolve; document.head.append(script); });
  const knobs=document.createElement('script');knobs.src='studio-compact-controls.js?v=home-subjects-1204';document.head.append(knobs);
  const panels=document.createElement('link');panels.rel='stylesheet';panels.href='studio-control-panels.css?v=modules-1203b';document.head.append(panels);
  const shell=document.createElement('link');shell.rel='stylesheet';shell.href='studio-shell.css?v=home-subjects-1204';shell.onload=()=>{if(stage)layout();};document.head.append(shell);
  document.body.insertAdjacentHTML('afterbegin', HTML);
  stage = $('stage'); sctx = stage.getContext('2d'); zoom = $('zoom'); zctx = zoom.getContext('2d'); cam = $('cam');
  PHONES.forEach(([v, l]) => { const o = document.createElement('option'); o.value = v; o.textContent = l; $('selPhone').appendChild(o); });
  const ph = localGet('phone'); if (ph && localGet('phoneIphone17')) $('selPhone').value = ph; else { $('selPhone').value = '402x874'; localSet('phone', '402x874'); localSet('phoneIphone17', true); }
  $('selPhone').onchange = () => { localSet('phone', $('selPhone').value); layout(); };
  window.addEventListener('resize', layout);
  $('bUndo').onclick = () => { if (cur.hi > 0) { cur.hi--; applySnap(cur.hist[cur.hi]); updUndo(); const sc = cur; clearTimeout(sc.saveTimer); sc.saveTimer = setTimeout(() => save(sc, true), 1500); } };
  $('bRedo').onclick = () => { if (cur.hi < cur.hist.length - 1) { cur.hi++; applySnap(cur.hist[cur.hi]); updUndo(); const sc = cur; clearTimeout(sc.saveTimer); sc.saveTimer = setTimeout(() => save(sc, true), 1500); } };
  const setPick = on => { pickMode = on; $('bPick').classList.toggle('on', on); $('mPick').classList.toggle('on', on); $('stageWrap').classList.toggle('pick', on); if (on) K.status('Pick part: tap any part to open its controls. Press Pick part again to go back to using the page.'); };
  $('bPick').onclick = () => setPick(!pickMode); $('mPick').onclick = () => setPick(!pickMode);
  $('bHl').classList.remove('on'); $('bHl').onclick = () => { showHL = !showHL; $('bHl').classList.toggle('on', !showHL); };
  $('bZoom').onclick = () => { $('work').classList.toggle('show-closeup'); layout(); };
  $('bSave').onclick = async () => { await save(cur, false); if (!cur.ui.choosing && !homeSubjects().length) pickPart(cur.ui.part || partOf(cur.ui.group)); };
  $('bBack').onclick = backToAdjustments;
  document.addEventListener('keydown', e => {
    if(e.key==='Escape' && cur?.ui?.homePopup && homeSubjects().length){e.preventDefault();dismissHomePopup();}
  });
  document.addEventListener('pointerdown', e => {
    if(cur?.ui?.homePopup && homeSubjects().length && !e.target.closest('#chips,#tabs,#screens,#areas,#apps,#studio-view-tools,#studio-view-drawer'))dismissHomePopup();
  });
  $('bTools').onclick = e => { e.stopPropagation(); $('bar').hidden = !$('bar').hidden; $('bTools').classList.toggle('on', !$('bar').hidden); };
  document.addEventListener('pointerdown', e => { if (!$('bar').hidden && !e.target.closest('#bar,#bTools')) { $('bar').hidden = true; $('bTools').classList.remove('on'); } });
  $('extClose').onclick = () => $('extDlg').close(); $('extDlg').addEventListener('close', () => { K.previewCovered = false; $('extFrame').removeAttribute('src'); });
  $('mCtl').onclick = () => $('side').classList.toggle('open');
  const cameraToggle = document.createElement('button'); cameraToggle.id = 'bCameraToggle';
  $('bar').appendChild(cameraToggle);
  cameraToggle.onclick = () => { if (cameraEnabled() || previewCamera) K.transitionCamera.revoke(); else { localSet('cameraEnabled', true); localSet('paneCameraAllowed', true); ensureCamera(true); } };
  $('selCamera').onchange = () => { localSet('cameraDevice', $('selCamera').value); localSet('cameraEnabled', true); ensureCamera(true); };
  $('bCameraReconnect').onclick = () => { localSet('cameraEnabled', true); ensureCamera(true); };
  $('bCameraPreview').onclick = () => { const panel = $('cameraPreview'); panel.hidden = !panel.hidden; $('bCameraPreview').textContent = panel.hidden ? 'Show original feed' : 'Hide original feed'; };
  if (navigator.mediaDevices?.addEventListener) navigator.mediaDevices.addEventListener('devicechange', refreshCameraDevices);
  const phoneUrl = new URL(location.href); phoneUrl.searchParams.delete('edit'); phoneUrl.hash = '';
  $('phoneLink').innerHTML = 'On the phone, open:<br>'; const phoneAnchor = document.createElement('a'); phoneAnchor.href = phoneUrl.href; phoneAnchor.textContent = phoneUrl.href; $('phoneLink').appendChild(phoneAnchor);
  stage.addEventListener('wheel', ev => {
    if (cur?.id !== 'sky' || pickMode || ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
    const factor = ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? K.H : K.H / Math.max(1, stage.clientHeight);
    if (cur.scrollFeed?.(ev.deltaY * factor)) ev.preventDefault();
  }, {passive:false});
  let homeTap=null;
  const editingHome=()=>cur?.id==='ragnarok-home-draft' && !K.viewOnly && !K.componentInstance && (showHL || pickMode);
  stage.addEventListener('pointerdown', ev => {
    const p=toLocal(ev);homeTap=null;
    if(editingHome()){
      const hit=cur.pick?.(p);
      if(hit)homeTap={screen:cur,id:ev.pointerId,p,hit};
    }else if(pickMode){const hit=cur.pick(p);if(hit)openSection(hit[0],hit[1]);ev.preventDefault();return;}
    try{stage.setPointerCapture(ev.pointerId);}catch{}
    if(!pickMode)cur.pointer?.down(p,ev);
  });
  stage.addEventListener('pointermove', ev => {
    const p=toLocal(ev);
    if(homeTap && Math.hypot(p.x-homeTap.p.x,p.y-homeTap.p.y)>=4)homeTap=null;
    if(!K.isMobile && cur.P['bg.mode']==='tilt'){
      tilt.tx=clamp((p.x/K.W-.5)*2,-1,1);tilt.ty=clamp((p.y/K.H-.5)*2,-1,1);
    }
    if(!pickMode)cur.pointer?.move(p,ev);
  });
  stage.addEventListener('pointerup', ev => {
    const tap=homeTap;homeTap=null;
    if(tap?.screen===cur && tap.id===ev.pointerId && editingHome()){
      cur.pointer?.cancel?.();if(inspectHomeHit(tap.hit))return;
    }
    if(!pickMode)cur.pointer?.up(toLocal(ev),ev);
  });
  stage.addEventListener('pointercancel',ev=>{homeTap=null;cur?.pointer?.cancel?.(toLocal(ev),ev);});
  window.addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt.tx = clamp(e.gamma / 30, -1, 1); tilt.ty = clamp((e.beta - 45) / 30, -1, 1); });
  layout();
  try { await document.fonts.load('500 23px Roboto'); await document.fonts.load('400 14px Roboto'); await document.fonts.load('700 16px Roboto'); } catch (e) {}
  await navigationReady;
  window.addEventListener('popstate', () => { const id = (location.hash || '').slice(1), navigation = navigationFromURL(), page = navigation && navModel().getPage(navigation.app, navigation.component, navigation.page); if ($('extDlg').open && !page?.url) $('extDlg').close(); if (navigation) chooseNavigation(navigation, { fromPop: true }); else if (K.screens[id]) K.show(id, { fromPop: true }); });
  let want = (location.hash || '').slice(1);
  const requestedNavigation = navigationFromURL(), requestedPage = requestedNavigation && navModel().getPage(requestedNavigation.app, requestedNavigation.component, requestedNavigation.page);
  const startParams = new URLSearchParams(location.search), ordinaryMainEditor = /\/(sleipnir|asgard)-studio-1120\.html$/.test(location.pathname) && !['transition-frame', 'sky-editor-frame', 'elements-editor-frame', 'transitionEditor', 'workshopFocus', 'to'].some(key => startParams.has(key));
  // Old main-Studio bookmarks should return to the Home being designed.
  // Embedded native captures and the explicit Original Home entry keep #home.
  if (ordinaryMainEditor && want === 'home' && !requestedNavigation && K.screens['ragnarok-home-draft']) want = 'ragnarok-home-draft';
  if (requestedPage?.screen && K.screens[requestedPage.screen]) await chooseNavigation(requestedNavigation,{restoreHomeURL:true});
  else { await K.show(K.screens[want] ? want : first || K.order[0]); if (requestedPage) await chooseNavigation(requestedNavigation,{restoreHomeURL:true}); }
  last = performance.now();
  requestAnimationFrame(loop);
  if(!window.StudioElementsEntryLoaded){window.StudioElementsEntryLoaded=true;const elementScript=document.createElement('script');elementScript.src='studio-elements-entry.js?v=gas-motion-1203';document.head.append(elementScript);}
};
window.StudioKit = K;
})();




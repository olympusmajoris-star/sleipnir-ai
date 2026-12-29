/* Published elements only. The native host supplies the exact page and plane. */
(function (root) {
  'use strict';
  const keys = ['page', 'store', 'aisle', 'part', 'layer'];
  const limits = {page: 180, store: 128, aisle: 256, part: 256, layer: 256};
  const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);

  function target(input) {
    if (!record(input) || Object.keys(input).some(key => !keys.includes(key))) {
      throw Error('Choose an exact page-element target.');
    }
    const out = {};
    for (const key of keys) {
      const value = input[key] == null ? '' : input[key];
      if (typeof value !== 'string' || value.length > limits[key] ||
          /[\u0000-\u001f\u007f]/.test(value) || value.trim() !== value) {
        throw Error('Invalid ' + key + ' identifier.');
      }
      out[key] = value;
    }
    if (!out.page || (out.aisle && !out.store)) {
      throw Error('A page and the containing store for an aisle are required.');
    }
    return Object.freeze(out);
  }

  const stamp = value => JSON.stringify(keys.map(key => value[key]));

  function parseRequest(search) {
    const query = new URLSearchParams(search);
    const allowed = [...keys, 'interactive', 'hostToken'];
    for (const key of query.keys()) {
      if (!allowed.includes(key) || query.getAll(key).length !== 1) {
        throw Error('Unsupported or repeated surface parameter.');
      }
    }
    const interactive = query.get('interactive') || '0';
    if (!['0', '1'].includes(interactive)) throw Error('Invalid interaction setting.');
    const hostToken = query.get('hostToken') || '';
    if (hostToken && !/^[A-Za-z0-9_-]{24,160}$/.test(hostToken)) throw Error('Invalid host token.');
    const hasTarget = keys.some(key => query.has(key));
    return {
      target: hasTarget ? target(Object.fromEntries(keys.map(key => [key, query.get(key) || '']))) : null,
      interactive: interactive === '1', hostToken
    };
  }

  function acceptsMessage(event, request, environment) {
    return Boolean(request.hostToken && environment.parent !== environment.self &&
      event.source === environment.parent && event.origin === environment.origin &&
      record(event.data) && event.data.v === 1 && event.data.source === 'studio-elements-host' &&
      event.data.token === request.hostToken);
  }

  function publishedRow(value) {
    if (!record(value) || !Number.isSafeInteger(value.revision) || value.revision < 0 ||
        !Array.isArray(value.layers)) throw Error('Invalid published element data.');
    const ids = new Set();
    for (const layer of value.layers) {
      if (!record(layer) || !['image', 'text', 'frame', 'button'].includes(layer.kind) ||
          typeof layer.id !== 'string' || !layer.id || layer.id.length > 128 || ids.has(layer.id)) {
        throw Error('Invalid published element.');
      }
      ids.add(layer.id);
    }
    return {revision: value.revision, layers: value.layers};
  }

  const contract = {target, stamp, parseRequest, acceptsMessage, publishedRow};
  if (typeof module !== 'undefined' && module.exports) module.exports = contract;
  if (!root.document) return;

  let request;
  const host = document.getElementById('elements');
  const plane = document.getElementById('element-plane');
  const doc = {_studioLayers: []};
  let current = null, engine = null, revision = -1, generation = 0;
  let active = true, interactive = false, disposed = false, requestInFlight = null;
  let channel = null, timer = null;

  function emit(type, details = {}) {
    const message = {v: 1, surface: 'studio-elements', type, target: current, ...details};
    try { root.StudioElementsBridge?.postMessage(JSON.stringify(message)); } catch {}
    if (request?.hostToken && root.parent !== root) {
      root.parent.postMessage({...message, source: 'studio-elements-surface', token: request.hostToken}, location.origin);
    }
  }

  function report(error) {
    const message = error instanceof Error ? error.message : String(error);
    host.dataset.status = 'error';
    emit('error', {message: message.slice(0, 500)});
  }

  function playback() {
    const paused = !active || document.hidden || disposed;
    engine?.pause(paused);
    if (paused) host.querySelectorAll('video').forEach(video => video.pause());
  }

  function setInteractive(value) {
    interactive = value === true;
    document.body.classList.toggle('passive', !interactive);
    host.setAttribute('aria-hidden', interactive ? 'false' : 'true');
  }

  function refresh() {
    if (disposed || !current) return Promise.resolve(null);
    if (requestInFlight) return requestInFlight;
    const epoch = generation, selected = current;
    const operation = root.PortableLayerStore.read(selected).then(publishedRow).then(row => {
      if (disposed || epoch !== generation || current !== selected) return null;
      if (row.revision < revision) return null;
      doc._studioLayers = row.layers;
      revision = row.revision;
      engine.sync();
      playback();
      host.dataset.status = row.layers.length ? 'ready' : 'empty';
      emit('ready', {revision, count: row.layers.length});
      return row;
    }).catch(error => {
      if (!disposed && epoch === generation) report(error);
      throw error;
    }).finally(() => { if (requestInFlight === operation) requestInFlight = null; });
    requestInFlight = operation;
    return operation;
  }

  function configure(input) {
    if (disposed) throw Error('The element surface has been disposed.');
    if (!record(input) || Object.keys(input).some(key => !['target', 'interactive'].includes(key))) {
      throw Error('Invalid element surface configuration.');
    }
    const next = target(input.target);
    if (request?.target && stamp(request.target) !== stamp(next)) {
      throw Error('This surface is locked to its requested page and target.');
    }
    if ('interactive' in input && typeof input.interactive !== 'boolean') {
      throw Error('Invalid interaction setting.');
    }
    if (current && stamp(current) === stamp(next)) {
      setInteractive(input.interactive ?? interactive);
      return refresh();
    }
    generation++;
    requestInFlight = null;
    engine?.dispose();
    current = next; revision = -1; doc._studioLayers = [];
    setInteractive(input.interactive ?? false);
    engine = root.StudioPageTools.mount({
      stage: host, canvas: plane, readOnly: true, normalizeHeight: next.part === 'top-background',
      getState: () => ({page: stamp(current), S: doc, sec: ''}),
      onAction(raw) {
        if (!interactive || !active || document.hidden) return;
        const action = root.StudioPageTools.safeAction(raw);
        if (action) emit('action', {action});
      }
    });
    playback();
    return refresh();
  }

  function setActive(value) {
    const wasActive = active;
    active = value === true;
    playback();
    if (active && !wasActive && !document.hidden) refresh().catch(() => {});
  }

  function notification(detail) {
    if (!current || !detail?.target) return;
    try {
      if (stamp(target(detail.target)) === stamp(current) && active && !document.hidden) refresh().catch(() => {});
    } catch {}
  }

  function message(event) {
    if (!acceptsMessage(event, request || {}, {parent: root.parent, self: root, origin: location.origin})) return;
    try {
      const data = event.data;
      if (data.type === 'configure') Promise.resolve(configure(data.config)).catch(() => {});
      else if (data.type === 'active' && typeof data.active === 'boolean') setActive(data.active);
      else if (data.type === 'refresh') refresh().catch(() => {});
    } catch (error) { report(error); }
  }

  const visibility = () => { playback(); if (!document.hidden && active) refresh().catch(() => {}); };
  const changed = event => notification(event.detail);
  function dispose() {
    if (disposed) return;
    disposed = true; generation++;
    clearInterval(timer); timer = null;
    engine?.pause(true); engine?.dispose(); engine = null;
    host.querySelectorAll('video').forEach(video => video.pause());
    channel?.close(); channel = null;
    root.removeEventListener('message', message);
    root.removeEventListener('studio:portable-published', changed);
    document.removeEventListener('visibilitychange', visibility);
  }

  root.StudioElements = Object.freeze({configure, refresh, setActive, setInteractive, dispose});
  root.addEventListener('message', message);
  root.addEventListener('studio:portable-published', changed);
  document.addEventListener('visibilitychange', visibility);
  root.addEventListener('pagehide', event => { if (event.persisted) setActive(false); else dispose(); });
  root.addEventListener('pageshow', event => { if (event.persisted) setActive(true); });
  try {
    request = parseRequest(location.search);
    if (!root.PortableLayerStore || !root.StudioPageTools) throw Error('The page-element renderer could not load.');
    if (root.BroadcastChannel) {
      channel = new BroadcastChannel('studio:portable-layers');
      channel.onmessage = event => notification(event.data);
    }
    timer = setInterval(() => { if (active && !document.hidden) refresh().catch(() => {}); }, 30000);
    if (request.target) configure({target: request.target, interactive: request.interactive}).catch(() => {});
    else emit('waiting');
  } catch (error) { report(error); }
})(typeof window === 'undefined' ? globalThis : window);

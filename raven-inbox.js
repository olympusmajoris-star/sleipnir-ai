/* The Raven Studio phone's Messages surface. A single hall ID owns each thread. */
(() => {
  'use strict';

  function element(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text != null) item.textContent = text;
    return item;
  }

  const symbols = {
    back: 'M15 5l-7 7 7 7',
    camera: 'M8 7l1.8-2.5h4.4L16 7h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z M15.5 12.8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
    send: 'M12 19V5 M5.5 11.5L12 5l6.5 6.5'
  };

  function iconButton(kind, label) {
    const button = element('button', 'rin-icon');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.title = label;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('d', symbols[kind]);
    svg.append(path);
    button.append(svg);
    return button;
  }

  const clock = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit'});
  const calendar = new Intl.DateTimeFormat(undefined, {month: 'short', day: 'numeric'});
  function stamp(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const now = new Date();
    const day = date.toDateString() === now.toDateString() ? '' : calendar.format(date) + ' · ';
    const item = element('time', 'rin-time', day + clock.format(date));
    item.dateTime = date.toISOString();
    item.title = date.toLocaleString();
    return item;
  }

  function mount(host, options = {}) {
    const data = options.data || {threads: [], people: {}};
    const threads = data.threads.map(thread => ({...thread, messages: [...(thread.messages || [])]}));
    function newestFirst(a, b) { return (Date.parse(b.lastAt) || 0) - (Date.parse(a.lastAt) || 0); }
    threads.sort(newestFirst);
    const threadById = new Map(threads.map(thread => [thread.id, thread]));
    const pendingDrafts = new Map();
    const root = element('section', 'rin-root');
    root.setAttribute('aria-label', 'Raven Messages');
    function setRows(value) {
      const rows = Number(value);
      root.style.setProperty('--rin-rows', [2, 3, 4].includes(rows) ? rows : 3);
    }
    setRows(options.rows);
    const backdrop = element('div', 'rin-backdrop');
    backdrop.setAttribute('aria-hidden', 'true');
    if (options.backdropUrl) backdrop.style.backgroundImage = `url(${JSON.stringify(options.backdropUrl)})`;
    const video = element('video', 'rin-video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    video.hidden = true;
    const header = element('header', 'rin-head');
    const back = iconButton('back', 'Back to Raven dial');
    const heading = element('h2', 'rin-title', 'Messages');
    const camera = iconButton('camera', 'Use rear camera as background');
    camera.setAttribute('aria-pressed', 'false');
    header.append(back, heading, camera);
    const body = element('div', 'rin-body');
    const notice = element('div', 'rin-notice');
    notice.setAttribute('role', 'status');
    root.append(backdrop, video, header, body, notice);
    host.append(root);

    let disposed = false, stream = null, cameraGeneration = 0, noticeTimer = 0;
    let listPosition = 0, listFocus = null, activeThread = null, directEntry = false;
    let motionBaseline = null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const life = new AbortController();
    const events = {signal: life.signal};
    function inform(message) {
      clearTimeout(noticeTimer);
      notice.textContent = message;
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4200);
    }
    function moveBackdrop(x, y) {
      if (reducedMotion.matches || !video.hidden) return;
      backdrop.style.setProperty('--rin-dx', Math.round(Math.max(-1, Math.min(1, x)) * 9) + 'px');
      backdrop.style.setProperty('--rin-dy', Math.round(Math.max(-1, Math.min(1, y)) * 9) + 'px');
    }
    root.addEventListener('pointermove', event => {
      const bounds = root.getBoundingClientRect();
      if (bounds.width && bounds.height) moveBackdrop(2 * (event.clientX - bounds.left) / bounds.width - 1, 2 * (event.clientY - bounds.top) / bounds.height - 1);
    }, events);
    window.addEventListener('deviceorientation', event => {
      if (event.beta == null || event.gamma == null) return;
      if (!motionBaseline) motionBaseline = [event.gamma, event.beta];
      moveBackdrop((event.gamma - motionBaseline[0]) / 18, (event.beta - motionBaseline[1]) / 18);
    }, events);

    function setCamera(on) {
      video.hidden = !on;
      camera.disabled = false;
      camera.setAttribute('aria-pressed', String(on));
      camera.title = on ? 'Turn off rear camera' : 'Use rear camera as background';
      camera.setAttribute('aria-label', camera.title);
      root.classList.toggle('rin-camera-on', on);
    }
    function stopCamera() {
      cameraGeneration++;
      if (stream) stream.getTracks().forEach(track => track.stop());
      stream = null;
      video.srcObject = null;
      setCamera(false);
    }
    camera.addEventListener('click', async () => {
      if (stream) { stopCamera(); return; }
      if (!navigator.mediaDevices?.getUserMedia) { inform('Camera unavailable. The motion backdrop is on.'); return; }
      camera.disabled = true;
      const version = ++cameraGeneration;
      try {
        const next = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}}});
        if (disposed || version !== cameraGeneration || document.hidden) { next.getTracks().forEach(track => track.stop()); return; }
        stream = next;
        video.srcObject = stream;
        const track = stream.getVideoTracks()[0];
        track?.addEventListener('ended', () => { if (stream === next) stopCamera(); }, {once: true});
        await video.play();
        if (version === cameraGeneration) setCamera(true);
      } catch (error) {
        if (disposed || version !== cameraGeneration) return;
        stopCamera();
        inform(error.name === 'NotAllowedError' ? 'Camera access is off. The motion backdrop is on.' : 'Camera unavailable. The motion backdrop is on.');
      }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stopCamera(); }, events);
    window.addEventListener('pagehide', stopCamera, events);

    function makeFigures(thread) {
      const figures = element('span', 'rin-figures');
      figures.setAttribute('aria-hidden', 'true');
      const members = (thread.memberIds || []).map(id => data.people[id]).filter(person => person && (person.frontUrl || person.profileUrl || (person.canSpin && person.spinUrl)));
      for (const person of members.slice(0, 3)) {
        const render = options.figureRenderer || window.RavenUnread?.createFigure;
        let figure;
        if (render) figure = render(person, {allowSpin: true});
        else if (person.frontUrl) {
          figure = element('img', 'rin-front');
          figure.src = person.frontUrl;
          figure.alt = '';
        }
        if (figure) figures.append(figure);
      }
      figures.dataset.count = String(figures.childElementCount);
      return figures;
    }

    function moveToList(restore = false) {
      activeThread = null;
      directEntry = false;
      heading.textContent = 'Messages';
      back.title = 'Back to Raven dial';
      back.setAttribute('aria-label', back.title);
      const list = element('ul', 'rin-list');
      list.setAttribute('aria-label', 'Conversations, newest first');
      for (const thread of threads) {
        const row = element('li', 'rin-row');
        const entry = element('button', 'rin-entry');
        entry.type = 'button';
        const badge = thread.unreadCount ? `, ${thread.unreadCount} unread` : '';
        const time = stamp(thread.lastAt);
        const memberNames = thread.kind === 'direct' ? '' : (thread.memberIds || []).map(id => data.people[id]?.name).filter(Boolean).join(', ');
        entry.setAttribute('aria-label', [thread.name + badge, memberNames, thread.lastMessage, time?.textContent].filter(Boolean).join('. '));
        const figures = makeFigures(thread);
        if (figures.childElementCount) entry.append(figures);
        const caption = element('span', 'rin-caption');
        const identity = element('span', 'rin-identity');
        identity.append(element('span', 'rin-name', thread.name));
        if (thread.unreadCount > 0) identity.append(element('span', 'rin-count', String(thread.unreadCount)));
        caption.append(identity);
        if (thread.lastMessage) caption.append(element('span', 'rin-bubble', thread.lastMessage));
        else if (thread.historyLimited) caption.append(element('span', 'rin-private', 'Private history'));
        if (time) caption.append(time);
        entry.append(caption);
        entry.addEventListener('click', () => {
          listPosition = list.scrollTop;
          listFocus = thread.id;
          openThread(thread.id);
        });
        if (thread.id === listFocus) entry.dataset.restore = 'true';
        row.append(entry);
        list.append(row);
      }
      body.replaceChildren(list);
      if (!threads.length) list.append(element('li', 'rin-empty', 'No conversations yet.'));
      if (restore) {
        list.querySelector('[data-restore]')?.focus({preventScroll: true});
        list.scrollTop = listPosition;
      }
    }

    function appendMessage(log, message, group) {
      const item = element('li', 'rin-message' + (message.mine ? ' rin-mine' : ''));
      const sender = data.people[message.personId]?.name;
      if (group && !message.mine && sender) item.append(element('span', 'rin-sender', sender));
      item.append(element('span', 'rin-bubble', message.text));
      const time = stamp(message.at);
      if (time) item.append(time);
      log.append(item);
    }
    function openThread(id, route = {}) {
      const thread = threadById.get(id);
      if (!thread || disposed) return false;
      if (options.onOpenThread?.(thread) === true) return true;
      activeThread = id;
      directEntry = !!route.fromDial;
      thread.unreadCount = 0;
      back.title = directEntry ? 'Back to Raven dial' : 'Back to Messages';
      back.setAttribute('aria-label', back.title);
      heading.textContent = thread.name;
      const pane = element('div', 'rin-thread');
      const log = element('ol', 'rin-log');
      log.setAttribute('aria-label', 'Conversation history');
      for (const message of thread.messages) appendMessage(log, message, thread.kind !== 'direct');
      if (!thread.messages.length) log.append(element('li', 'rin-empty', thread.historyLimited ? 'History is private in this preview.' : 'No messages yet.'));
      pane.append(log);
      if (data.preview || typeof options.onSend === 'function') {
        const composer = element('form', 'rin-compose');
        const input = element('input', 'rin-input');
        input.type = 'text';
        input.placeholder = options.onSend ? 'Message…' : 'Reply in preview…';
        input.setAttribute('aria-label', input.placeholder);
        input.enterKeyHint = 'send';
        input.value = pendingDrafts.get(id) || '';
        const send = iconButton('send', options.onSend ? 'Send message' : 'Send preview reply');
        send.type = 'submit';
        send.disabled = !input.value.trim();
        input.addEventListener('input', () => { pendingDrafts.set(id, input.value); send.disabled = !input.value.trim(); });
        composer.append(input, send);
        composer.addEventListener('submit', async event => {
          event.preventDefault();
          const text = input.value.trim();
          if (!text || input.readOnly) return;
          input.readOnly = true;
          send.disabled = true;
          try {
            const result = options.onSend ? await options.onSend(thread, text) : null;
            if (disposed) return;
            const message = {text, at: new Date().toISOString(), mine: true, ...result};
            thread.messages.push(message);
            thread.lastMessage = message.text;
            thread.lastAt = message.at;
            threads.sort(newestFirst);
            pendingDrafts.delete(id);
            input.value = '';
            log.querySelector('.rin-empty')?.remove();
            appendMessage(log, message, thread.kind !== 'direct');
            log.scrollTop = log.scrollHeight;
            if (!options.onSend) {
              options.onPreviewReply?.(id, message);
              inform('Reply added to this preview.');
            }
          } catch { inform('Message could not be sent. Your draft is here.'); }
          finally { input.readOnly = false; send.disabled = !input.value.trim(); }
        });
        pane.append(composer);
      }
      body.replaceChildren(pane);
      back.focus({preventScroll: true});
      log.scrollTop = log.scrollHeight;
      return true;
    }
    function goBack() {
      if (activeThread != null && !directEntry) moveToList(true);
      else options.onBack?.();
    }
    back.addEventListener('click', goBack);
    root.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      if (event.target.tagName === 'INPUT') { event.target.blur(); return; }
      event.preventDefault();
      event.stopPropagation();
      goBack();
    });
    function destroy() {
      if (disposed) return;
      disposed = true;
      life.abort();
      stopCamera();
      clearTimeout(noticeTimer);
      root.remove();
    }
    if (!options.initialThreadId || !openThread(options.initialThreadId, {fromDial: true})) moveToList();
    function refreshFigures() {
      if (activeThread != null) return;
      const list = body.querySelector('.rin-list');
      if (!list) return;
      const entries = list.querySelectorAll('.rin-entry');
      entries.forEach((entry, index) => {
        const figures = makeFigures(threads[index]);
        const old = entry.querySelector('.rin-figures');
        if (old) old.replaceWith(figures);
        else if (figures.childElementCount) entry.prepend(figures);
      });
    }
    return {openList: () => moveToList(true), openThread, setRows, refreshFigures, destroy};
  }
  window.RavenInbox = {mount};
})();

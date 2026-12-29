/* Connect the two Raven views to the existing Studio phone and dial. */
(() => {
  'use strict';
  const kit = window.StudioKit;
  const dial = kit.screens.dial;
  let data, loading, phone, laneView, inbox, nextThread, arrivedFromDial;
  let activeVersion = 0;
  function loadData() {
    if (!loading) loading = window.RavenInboxData.load().then(result => {
      data = result;
      window.RavenInboxData.loadPeople(result.people).then(changed => {
        if (changed) {
          laneView?.update(result);
          inbox?.refreshFigures();
        }
      }).catch(error => console.warn('Additional Raven figures', error));
      return result;
    }).catch(error => {
      loading = null;
      throw error;
    });
    return loading;
  }
  function closeView() {
    activeVersion++;
    laneView?.destroy();
    inbox?.destroy();
    phone?.remove();
    laneView = inbox = phone = null;
  }
  function alignWithCanvas() {
    if (!phone) return;
    const stage = document.getElementById('stage');
    const scale = stage.getBoundingClientRect().width / kit.W;
    Object.assign(phone.style, {
      left: stage.offsetLeft + 'px', top: stage.offsetTop + 'px',
      width: kit.W + 'px', height: kit.H + 'px', transform: 'scale(' + scale + ')',
      borderRadius: getComputedStyle(stage).borderTopLeftRadius === '0px' ? '0px' : '55px'
    });
    phone.style.setProperty('--rin-top', kit.isMobile ? 'max(12px, env(safe-area-inset-top))' : kit.W === 402 ? '44px' : '12px');
    const lineBox = phone.querySelector('.raven-unread-box');
    if (lineBox) {
      lineBox.hidden = !dial.P['un.on'] || dial.P['un.presentation'] !== 'threads';
      lineBox.style.top = (100 * dial.P['un.linesTop']) + '%';
      lineBox.style.height = (100 * dial.P['un.linesHeight']) + '%';
    }
  }
  function newView(type) {
    closeView();
    phone = document.createElement('div');
    phone.className = 'raven-studio-phone raven-studio-' + type;
    document.getElementById('iphone').append(phone);
    alignWithCanvas();
    return activeVersion;
  }
  function withData(version, fn) {
    loadData().then(result => {
      if (version === activeVersion && phone) fn(result);
    }).catch(error => {
      if (version === activeVersion) kit.status('Raven preview could not load. Reopen this screen to retry.');
      console.error('Raven preview', error);
    });
  }
  function openFromDial(thread) {
    nextThread = thread.id;
    kit.show('messages');
  }
  function markRead(thread) {
    const original = data.threads.find(item => item.id === thread.id);
    if (original) original.unreadCount = 0;
  }
  function storeReply(threadId, message) {
    const thread = data.threads.find(item => item.id === threadId);
    if (!thread) return;
    thread.messages.push({...message});
    thread.lastMessage = message.text;
    thread.lastAt = message.at;
  }
  function showDial() {
    const version = newView('lines');
    const box = document.createElement('div');
    box.className = 'raven-unread-box';
    phone.append(box);
    alignWithCanvas();
    withData(version, result => {
      laneView = window.RavenUnread.mount(box, {...result, openThread: openFromDial});
    });
  }
  function chain(screen, event, after) {
    const before = screen[event];
    screen[event] = function (...args) {
      const result = before?.apply(this, args);
      after(...args);
      return result;
    };
  }
  chain(dial, 'onShow', showDial);
  chain(dial, 'onHide', closeView);
  chain(dial, 'onLayout', alignWithCanvas);
  chain(dial, 'onSet', key => { if (key.startsWith('un.')) alignWithCanvas(); });
  chain(dial, 'onLoad', () => { if (kit.cur === dial) alignWithCanvas(); });
  dial.messageBadge = () => dial.P['un.on'] !== false && dial.P['un.presentation'] === 'threads' && data
    ? data.threads.reduce((total, thread) => total + thread.unreadCount, 0) : null;

  window.addEventListener('studio:page-leaving', event => {
    if (event.detail.to === 'messages') arrivedFromDial = event.detail.from === 'dial';
  });
  function backToDial() {
    if (arrivedFromDial && location.hash === '#messages' && history.length > 1) history.back();
    else kit.show('dial', {replace: true});
  }
  const messages = kit.screen({
    id: 'messages', title: 'Raven · Messages', crumb: 'Asgard › Raven › Messages',
    area: 'Asgard', docId: 'raven_message_list', startGroup: 'Messages', startSection: 'Inbox',
    spec(def) {
      def('Messages', 'Inbox', 'messages', 'inbox.rows', 'Visible conversations', 'int', 3, {min: 2, max: 4, step: 1});
      def('Messages', 'Inbox', 'messages', 'inbox.backdrop', 'Motion backdrop', 'select', 'bg02', {
        opts: Array.from({length: 23}, (_, index) => {
          const name = 'bg' + String(index + 1).padStart(2, '0');
          return [name, name];
        })
      });
    },
    onShow() {
      const id = nextThread;
      nextThread = null;
      const version = newView('inbox');
      withData(version, result => {
        inbox = window.RavenInbox.mount(phone, {
          data: result, initialThreadId: id, onBack: backToDial, onOpenThread: markRead,
          onPreviewReply: storeReply, rows: this.P['inbox.rows'],
          backdropUrl: 'bg/' + this.P['inbox.backdrop'] + '.jpg'
        });
      });
    },
    onSet(key, value) {
      if (key === 'inbox.rows') inbox?.setRows?.(value);
      if (key === 'inbox.backdrop' && phone) {
        const layer = phone.querySelector('.rin-backdrop');
        if (layer) layer.style.backgroundImage = 'url("bg/' + value + '.jpg")';
      }
    },
    onHide: closeView, onLayout: alignWithCanvas,
    update() {}, draw() {}, highlight() {}, pick() { return null; },
    bounds() { return {x: 0, y: 0, s: kit.W}; },
    toolbar: [{label: 'Back to dial', onclick: backToDial}]
  });
  // The inbox owns its camera button and stops its track on exit.
  messages.P['bg.mode'] = messages.DEF['bg.mode'] = 'plain';
  messages.P.navshow = messages.DEF.navshow = false;
  // Background and navigation controls for the canvas do not affect this DOM screen.
  messages.SPEC = messages.SPEC.filter(field => field.group === 'Messages' || field.group === 'Text & buttons');
})();

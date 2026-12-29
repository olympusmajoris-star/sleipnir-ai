/* Public Raven Studio preview. Opus Studio board 55, 56 and 58 specify the
   test halls and the six already-published HoloWorker models. This fixture
   contains only the deliberately seeded November 28 messages from those halls.
   Private history stays on the server. */
(() => {
  'use strict';

  const names = ['Freya', 'Loki', 'Sif', 'Tyr', 'Baldr', 'Hel', 'Thor', 'Ullr', 'Skadi', 'Vidar'];
  const models = new Set(['freya', 'loki', 'sif', 'tyr', 'baldr', 'hel']);
  const optedInto360 = new Set(['freya', 'tyr', 'baldr']);
  const groupModels = {
    ullr: 'aaaaaaaa-0000-4000-8000-000000000011',
    vidar: 'aaaaaaaa-0000-4000-8000-000000000012',
    skadi: 'aaaaaaaa-0000-4000-8000-000000000014'
  };
  let rosterReady;

  function previewPerson(name) {
    const id = name.toLowerCase();
    const hasModel = models.has(id);
    const canSpin = hasModel && optedInto360.has(id);
    return {
      id, name, canSpin, frontUrl: null,
      profileUrl: hasModel ? 'asgard/figs/' + id + '_profile.webp' : null,
      profileFrames: hasModel ? 25 : 0, profileColumns: 25, profileRows: 1, frontFrame: 12,
      spinUrl: canSpin ? 'asgard/figs/' + id + '_spin.webp' : null,
      spinFrames: canSpin ? 48 : 0, spinColumns: 48, spinRows: 1,
      frameWidth: 192, frameHeight: 384
    };
  }

  // All times are UTC. Read counts match the seeded viewer's last_read_at.
  // Null last-message text is deliberately kept out of the public fixture.
  const halls = [
    {id: 'direct-freya', name: 'Freya', kind: 'direct', memberIds: ['freya'], unreadCount: 1, historyLimited: true,
      history: [['freya', '07:35', 'Is the couch still for sale?']]},
    {id: 'direct-loki', name: 'Loki', kind: 'direct', memberIds: ['loki'], unreadCount: 1, historyLimited: true,
      history: [['loki', '07:23', 'Pickup at 5 works for me']]},
    {id: 'game-day', name: 'Game Day', kind: 'group', memberIds: ['tyr', 'loki', 'thor', 'ullr'], unreadCount: 4,
      history: [
        ['tyr', '05:57', 'Who is bringing the wings?'],
        ['loki', '06:22', 'Kickoff is at 8'],
        ['thor', '06:47', 'I got the cooler'],
        ['ullr', '07:12', 'Count me in']
      ]},
    {id: 'girls-night', name: 'Girls Night', kind: 'group', memberIds: ['freya', 'sif', 'skadi'], unreadCount: 3,
      history: [
        ['freya', '06:22', 'Mirror selfie before we go'],
        ['sif', '06:47', 'Leaving in 10'],
        ['skadi', '07:12', 'Save me a seat']
      ]},
    {id: 'pickup-crew', name: 'Pickup Crew', kind: 'group', memberIds: ['baldr', 'vidar'], unreadCount: 2,
      history: [
        ['baldr', '06:47', 'Truck is loaded'],
        ['vidar', '07:12', 'On my way over']
      ]},
    {id: 'direct-tyr', name: 'Tyr', kind: 'direct', memberIds: ['tyr'], unreadCount: 0, historyLimited: true,
      lastAt: '2026-11-05T23:57:02.564Z', history: []},
    {id: 'direct-baldr', name: 'Baldr', kind: 'direct', memberIds: ['baldr'], unreadCount: 0, historyLimited: true,
      lastAt: '2026-11-04T01:17:20.531Z', history: []}
  ];

  function previewHall(source) {
    const messages = source.history.map(([personId, time, text], index) => ({
      id: source.id + '-' + (index + 1), personId, text, mine: false,
      at: '2026-11-28T' + time + ':02.264Z'
    }));
    const last = messages[messages.length - 1];
    return {
      id: source.id, name: source.name, kind: source.kind, memberIds: [...source.memberIds],
      unreadCount: source.unreadCount, lastMessage: last?.text || '', lastAt: last?.at || source.lastAt,
      historyLimited: !!source.historyLimited, messages
    };
  }

  // Studio's People loader already requests the public test roster on entry.
  // Reuse only the three relevant model records. Their temporary asset URLs
  // remain in memory for the preview and never enter a saved Studio preset.
  async function loadPeople(people) {
    const roster = window.StudioKit?.people;
    if (!roster?.byKey || !roster.on) return false;
    if (!roster.loaded) {
      if (!rosterReady) rosterReady = new Promise(resolve => roster.on(resolve));
      let timeout;
      try {
        await Promise.race([rosterReady, new Promise(resolve => { timeout = setTimeout(resolve, 25000); })]);
      } finally {
        clearTimeout(timeout);
      }
      if (!roster.loaded) return false;
    }

    let changed = false;
    for (const [id, testId] of Object.entries(groupModels)) {
      const source = roster.byKey(testId);
      const person = people[id];
      if (!person) continue;
      const available = source?.uid === testId && source.name === person.name &&
        !source.hidden && source.status === 'ready' && !!source.profile;
      const profileUrl = available ? source.profile : null;
      const spinUrl = available && source.is360 && source.spin ? source.spin : null;
      if (profileUrl === person.profileUrl && spinUrl === person.spinUrl) continue;
      const count = source?.profileFrames || 25;
      Object.assign(person, {
        profileUrl, profileFrames: profileUrl ? count : 0, profileColumns: count,
        frontFrame: Math.floor(count / 2), frameWidth: 256, frameHeight: 512,
        canSpin: !!spinUrl, spinUrl, spinFrames: spinUrl ? (source.spinFrames || 48) : 0,
        spinColumns: source?.spinFrames || 48
      });
      changed = true;
    }
    return changed;
  }

  window.RavenInboxData = {
    loadPeople,
    async load() {
      const people = Object.fromEntries(names.map(name => {
        const person = previewPerson(name);
        return [person.id, person];
      }));
      return {preview: true, people, threads: halls.map(previewHall)};
    }
  };
})();

// Oberfläche für das Spiel mit mehreren Geräten (WLAN oder Bluetooth): hosten, suchen, beitreten, Lobby.
'use strict';

Object.assign(Game.prototype, {
  setupLan() {
    const pref = store.get('winterparty.lan.v1') || {}; this.lan = { name: Net.clean(pref.name), id: pref.id || Net.newId(), ip: pref.ip || '', char: Number.isInteger(pref.char) ? pref.char : 0, hat: pref.hat };
    this.found = new Map(); $('myname').value = this.lan.name; $('ip').value = this.lan.ip;
    const save = () => store.set('winterparty.lan.v1', this.lan), tap = (id, f) => $(id).addEventListener('click', e => { Sound.start(); Sound.play('tap'); f(e); });
    save();
    $('myname').addEventListener('input', () => { this.lan.name = Net.clean($('myname').value); save(); });
    tap('lan', () => this.openLan());
    if (Net.bridge && Net.bridge.quit) { $('winbar').hidden = false; tap('winquit', () => Net.bridge.quit()); tap('winfull', () => Net.bridge.window()); }   // nur in der Windows-Version
    tap('lanback', () => this.closeLan());
    for (const bt of [false, true]) tap(bt ? 'via-bt' : 'via-wlan', () => { this.viaBt = bt; this.openLan(); });
    tap('host', () => {
      document.activeElement.blur(); const go = () => { Net.host(this.myName(), this.lan.id, this.rounds, this.lan, [...this.off], this.viaBt); this.drawLobby(); this.showPanel('lobby'); };
      if (this.viaBt) this.withBt(go); else go();
    });
    tap('found', e => { const b = e.target.closest('button'); if (b) this.joinGame(b.dataset.ip); });
    $('ipform').addEventListener('submit', e => {
      e.preventDefault(); let ip = $('ip').value.trim().replace(/[,\s]+/g, '.');
      if (/^\d{1,3}$/.test(ip)) ip = Net.bridge.address().replace(/\d+$/, ip);   // nur die letzte Zahl reicht
      if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return this.lanError('Bitte die Adresse eingeben, die beim Host angezeigt wird.');
      this.lan.ip = ip; save(); this.joinGame(ip);
    });
    tap('seats', e => { const b = e.target.closest('button'); if (b && b.dataset.me) this.openEdit(0); });
    tap('lanrounds', e => { const b = e.target.closest('button'); if (!b || Net.role !== 'host') return; Net.lobby.rounds = this.rounds = +b.dataset.n; this.savePrefs(); Net.pushLobby(); });
    tap('lanminis', () => { if (Net.role === 'host') this.openMinis('wahl'); });
    tap('fill', e => { const b = e.target.closest('button'); if (b && Net.role === 'host') { Net.lobby.bots = +b.dataset.n; Net.pushLobby(); } });
    tap('lobbyback', () => this.openLan());
    tap('lanstart', () => { if (this.lanReady()) this.openMinis('start'); });
    tap('netquit', () => { $('netwait').hidden = true; this.toTitle(); });

    Net.app = () => this.mini && this.mini.key;
    Net.ui = {
      bluetooth: status => {
        const go = this.btNext; this.btNext = null; if (!go || !this.viaBt || $('lanhome').hidden) return; if (status === 'ok') return go(); $('searching').hidden = true;
        this.lanError({ old: 'Bluetooth-Spiele gehen erst ab Android 10. Nutzt bitte das WLAN.', none: 'Dieses Gerät kann kein Bluetooth LE. Nutzt bitte das WLAN.', off: 'Bitte schalte Bluetooth ein und tippe dann noch einmal auf „Bluetooth“ oder „Spiel hosten“.', place: 'Bitte schalte den Standort ein. Android braucht ihn auf diesem Gerät für die Suche über Bluetooth.', denied: 'Ohne die Berechtigung geht es nicht. Erlaube sie in den Android-Einstellungen bei Winter Party („Geräte in der Nähe“ oder „Standort“).' }[status] || 'Bluetooth ist gerade nicht verfügbar.');
      },
      found: (ip, name, gid) => { if (ip.startsWith('bt:') !== !!this.viaBt) return; this.found.set(ip, { name, gid, at: Date.now() }); this.drawFound(); },
      lobby: () => { if (this.mode === 'title' && $('end').hidden) { this.drawLobby(); if (Net.role === 'host' && !$('training').hidden) this.drawMinis(); else if (this.editing === null) this.showPanel('lobby'); else this.drawEdit(); } },
      emote: (i, e) => this.showEmote(i, e),
      joined: () => { $('netwait').hidden = true; },
      start: data => { $('netwait').hidden = true; $('pause').hidden = true; if (Net.role === 'guest') this.rememberGuest(); this.begin(data); },
      hosting: () => this.drawWait(),
      away: (i, on, bye) => { if (Net.holding) return this.drawWait(); if (i !== undefined) this.tellAway(i, on, bye); this.players.forEach((p, i) => { p.away = !!(Net.players[i] && Net.players[i].away); }); if (this.players.length) this.drawHud(); },
      reconnecting: left => {
        $('nettitle').textContent = left ? 'Der Host ist weg' : 'Verbindung unterbrochen'; $('nettext').textContent = left ? 'Lass die App offen. Sobald das Spiel dort fortgesetzt wird, bist du automatisch wieder dabei.' : `Ich verbinde dich wieder mit dem Spiel${Net.hostName ? ' von ' + Net.hostName : ''} …`;
        this.drawWait(); $('netwait').hidden = false;
      },
      failed: text => { $('netwait').hidden = $('pause').hidden = true; if (this.mode !== 'title') this.reset(); this.openLan(); this.lanError(text); }
    };
    setInterval(() => { let old = false; for (const [ip, g] of this.found) if (Date.now() - g.at > 5000) { this.found.delete(ip); old = true; } if (old) this.drawFound(); }, 1500);
  },
  myName() { return this.lan.name || 'Spieler'; },
  showPanel(which) { if (which !== 'edit') this.editing = null; for (const k of ['main', 'lanhome', 'lobby', 'edit', 'training']) $(k).hidden = k !== which; this.drawBack(); },
  openLan() {
    Net.leave(); this.found.clear(); this.drawFound(); this.lanError('');
    const ok = !!Net.bridge, bt = !!this.viaBt; this.btNext = null; $('via-wlan').setAttribute('aria-pressed', !bt); $('via-bt').setAttribute('aria-pressed', bt); $('lanvia').hidden = !ok || !Net.bridge.hostBt; $('ipform').hidden = bt;
    $('searching').textContent = bt ? 'Suche Spiele über Bluetooth. Bleibt nah beieinander, am besten im selben Raum …' : 'Suche Spiele in deinem WLAN …'; $('lanbody').hidden = !ok; $('noapp').hidden = ok; this.showPanel('lanhome');
    if (ok) { Net.bridge.stop(); if (bt) this.withBt(() => Net.bridge.searchBt()); else Net.bridge.search(); }
  },
  // Erst Berechtigung und Bluetooth klären, dann weiter. Die Antwort kommt über Net.ui.bluetooth
  withBt(next) { this.btNext = next; $('searching').hidden = false; Net.bridge.btReady(); },
  // true = es gab etwas zu schließen (für die Zurück-Taste)
  closeLan() {
    if (!$('lobby').hidden) { this.openLan(); return true; }
    if ($('lanhome').hidden) return false;
    if (Net.bridge) Net.bridge.stop(); this.showPanel('main'); this.drawMenu(); return true;
  },
  lanError(text) { $('lanerror').textContent = text; $('lanerror').hidden = !text; },
  drawFound() {
    $('found').replaceChildren(...[...this.found].map(([ip, g]) => { const b = this.button(`Bei ${g.name || 'Unbekannt'} mitspielen`); b.dataset.ip = ip; return b; }));
    $('searching').hidden = this.found.size > 0;
  },
  joinGame(ip) { document.activeElement.blur(); this.lanError(''); $('searching').hidden = false;
    // Dasselbe Spiel wie vorhin: mit der alten Kennung kommt man an seinen Platz zurück
    const g = this.found.get(ip), b = this.savedBack(), same = b && b.kind === 'guest' && (g && g.gid ? g.gid === b.gid : b.ip === ip); Net.join(ip, this.myName(), same ? b.id : this.lan.id, this.lan);
  },

  // Besetzung der acht Plätze: Menschen mit ihrer Figur, Computer füllen bis zur eingestellten Zahl auf. null = noch frei
  lanCast() {
    const L = Net.lobby, free = [...CHARACTERS.keys()].filter(c => !L.seats.some(s => s && s.char === c)); let bots = L.bots - L.seats.filter(Boolean).length;
    return L.seats.map(s => (s ? { char: s.char, hat: s.hat, name: s.name, id: s.id, isBot: false } : bots-- > 0 ? (c => ({ char: c, hat: defaultHat(c), name: CHARACTERS[c].name, id: null, isBot: true }))(free.shift()) : null));
  },
  lanCount() { return this.lanCast().filter(Boolean).length; },

  drawLobby() {
    const L = Net.lobby; if (!L) return; const host = Net.role === 'host';
    $('lobbytitle').textContent = host ? 'Dein Spiel' : `Spiel von ${L.host}`;
    $('lobbyinfo').textContent = host && Net.bt ? 'Über Bluetooth, bleibt nah beieinander' : host ? (L.address ? `Adresse: ${L.address}` : 'Kein WLAN gefunden') : 'Tippe auf dich, um Figur und Mütze zu ändern';
    const cast = this.lanCast(), n = this.lanCount(); this.setPreviews(cast.filter(Boolean).map(({ char, hat }) => ({ char, hat })));
    $('seats').innerHTML = cast.map(s => {
      if (!s) return '<button type="button" class="pick aus"><b>Frei</b></button>'; const c = CHARACTERS[s.char], me = s.id === Net.id;
      return `<button type="button" class="pick ${s.isBot ? 'bot' : 'mensch'}" ${me ? 'data-me="1"' : ''} style="--c:${c.color}"><b>${esc(s.name)}</b><span>${me ? 'Du, ändern' : s.isBot ? 'Computer' : c.name}</span></button>`;
    }).join('');
    $('lanrounds').innerHTML = [5, 10, 15, 20].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === L.rounds}" ${host ? '' : 'disabled'}>${n}</button>`).join('');
    const all = MiniGames.list.length; $('lanminis').disabled = !host; $('lanminis').textContent = `Minispiele: ${all - L.off.length} von ${all}`;
    $('fillbox').hidden = !host; $('fill').innerHTML = [0, 4, 6, 8].map(n => `<button type="button" data-n="${n}" aria-pressed="${n === L.bots}">${n ? 'bis ' + n : 'keine'}</button>`).join('');
    $('lanstart').disabled = !host || n < 2; $('lanstart').textContent = host ? (n < 2 ? 'Warte auf Mitspieler' : 'Spiel starten') : 'Warte auf den Host';
  },
  lanReady() { return Net.role === 'host' && !!Net.lobby && this.lanCount() > 1; },
  startLan() {
    const L = Net.lobby; if (Net.role !== 'host' || !L) return;
    const players = this.lanCast().filter(Boolean).map(s => ({ ...s, coins: RULES.startCoins, stars: 0, node: 0, double: false, shield: 0, items: [] }));
    if (players.length > 1) Net.start({ players, round: 1, turn: 0, order: null, rounds: L.rounds, off: this.offNow(L.off), noBonus: [...this.noBonus], old: MiniGames.history(), stars: this.newStars() });
  },
  // Knopf auf dem Ergebnisbild
  leaveEnd() {
    if (!Net.role) return this.toTitle();
    this.reset(); this.showPanel('lobby'); if (Net.role === 'host') Net.reopen(); else this.drawLobby();
  }
});

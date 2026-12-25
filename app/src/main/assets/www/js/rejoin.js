// Verlassen und Zurückkommen: Sicherheitsabfrage, Rückkehr in ein laufendes Spiel mit mehreren Geräten, kleine Meldungen.
//
//  - Jedes Gerät merkt sich sein laufendes Spiel. Der Host speichert dazu am Anfang jedes Zuges den ganzen Stand.
//  - Fällt ein Mitspieler aus, spielt der Computer für ihn, bis er zurück ist (setAway in net.js).
//  - Fällt der Host aus, warten die anderen und suchen ihn (lost in net.js). Er setzt das Spiel vom Titelbild aus fort.
'use strict';

const BACK_KEY = 'winterparty.back.v1', BACK_HOURS = 12;

Object.assign(Game.prototype, {
  setupRejoin() {
    const tap = (id, f) => $(id).addEventListener('click', () => { Sound.start(); Sound.play('tap'); f(); });
    tap('sureyes', () => { const f = this.sureYes; $('sure').hidden = true; f(); }); tap('sureno', () => { $('sure').hidden = true; });
    tap('backgo', () => this.goBack()); tap('netgo', () => this.startAgain());
    tap('backno', () => this.sure('Spiel verwerfen?', 'Du kannst danach nicht mehr zurück in dieses Spiel.', 'Verwerfen', 'Behalten', () => { this.dropBack(); }));
    this.drawBack();
  },

  // --- Sicherheitsabfrage ---------------------------------------------------------------------
  sure(title, text, yes, no, then) { $('sureno').textContent = no; $('suretitle').textContent = title; $('suretext').textContent = text; $('sureyes').textContent = yes; this.sureYes = then; $('sure').hidden = false; $('sureno').focus(); },
  askQuit() {
    const go = () => { this.pause(false); this.toTitle(); }; if (this.mode === 'mini') return go();   // nur geübt, nichts geht verloren
    this.sure('Spiel wirklich verlassen?', !Net.role ? 'Dein Spiel bleibt gespeichert. Mit „Fortsetzen“ auf dem Titelbild geht es am Anfang dieses Zuges weiter.'
      : Net.role === 'host' ? 'Du bist der Host, darum müssen alle anderen warten. Vom Titelbild aus kannst du das Spiel fortsetzen, dann sind sie automatisch wieder dabei.'
        : 'Der Computer spielt dann für dich weiter. Vom Titelbild aus kannst du zurückkommen, solange das Spiel läuft.', 'Verlassen', 'Weiterspielen', go);
  },

  // --- Laufendes Spiel merken --------------------------------------------------------------------
  savedBack() { const b = saves.get(BACK_KEY); return b && Net.bridge && Date.now() - b.at < BACK_HOURS * 36e5 ? b : null; },
  dropBack() { saves.del(BACK_KEY); this.drawBack(); },
  rememberGuest() { saves.set(BACK_KEY, { kind: 'guest', ip: Net.ip, bt: Net.bt, id: Net.id, gid: Net.gid, host: Net.hostName }); },
  // Alles, was ein neuer Start mitten im Spiel braucht
  rememberHost() {
    const s = this.state, d = Net.startData;
    saves.set(BACK_KEY, { kind: 'host', bt: Net.bt, id: Net.id, gid: Net.gid, name: Net.name, lobby: Net.lobby,
      data: { ...d, round: s.round, turn: s.turn, order: s.order, ...this.packMap(), players: d.players.map((p, i) => ({ ...p, ...this.pack(this.players[i]) })) } });
  },
  drawBack() {
    const b = this.savedBack(), on = !!b && this.mode === 'title' && (!$('main').hidden || !$('lanhome').hidden); $('back').hidden = !on; $('title').classList.toggle('mitback', on); if (!on) return;
    const mates = b.kind === 'host' ? b.data.players.filter(p => !p.isBot && p.id !== b.id).map(p => p.name).join(', ') : '';
    $('backtext').textContent = b.kind === 'host' ? `Dein Spiel${mates ? ' mit ' + mates : ''} ist noch nicht zu Ende (Runde ${b.data.round} von ${b.data.rounds}).` : `Das Spiel von ${b.host} ist noch nicht zu Ende.`;
  },

  // --- Zurück ins Spiel -----------------------------------------------------------------------------
  goBack() {
    const b = this.savedBack(); if (!b) return this.drawBack();
    const go = () => { if (b.kind === 'host') Net.resumeHost(b); else { Net.join(b.ip, this.myName(), b.id, this.lan, b); Net.ui.reconnecting(); } this.drawWait(); };
    this.viaBt = b.bt; this.lanError(''); if (!b.bt) return go(); this.showPanel('lanhome'); this.withBt(go);
  },
  // Der Host wartet kurz, bis alle wieder da sind, oder startet ohne sie
  drawWait() {
    const box = $('netwait'), host = Net.holding; $('netgo').hidden = !host; $('netquit').textContent = host ? 'Abbrechen' : 'Spiel verlassen'; if (!host) return;
    const gone = Net.players.filter(p => p.away).map(p => p.name), at = Net.lobby.address; box.hidden = false;
    if (!gone.length) return this.startAgain();
    $('nettitle').textContent = 'Warte auf deine Mitspieler'; $('nettext').textContent = `Es ${gone.length > 1 ? 'fehlen' : 'fehlt'} noch: ${gone.join(', ')}. Wer die App noch offen hat, kommt von selbst zurück.${at && !Net.bt ? ` Adresse: ${at}` : ''}`; $('netgo').textContent = 'Jetzt weiterspielen';
  },
  startAgain() { if (!Net.holding) return; Net.holding = false; for (const p of Net.players) p.awaySince = Date.now(); $('netwait').hidden = true; this.begin(Net.startData); },

  // --- Kleine Meldungen am oberen Rand ----------------------------------------------------------------------
  toast(text, good) {
    const el = document.createElement('p'); el.textContent = text; if (good) el.className = 'gut'; $('toasts').append(el); while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => el.classList.add('weg'), 4200); setTimeout(() => el.remove(), 4700);
  },
  tellAway(i, on, bye) {
    const p = Net.players[i]; if (!p || this.mode === 'title') return; const me = p.id === Net.id; if (on && me) return;
    this.toast(!on ? (me ? 'Du bist wieder dabei!' : `${p.name} ist wieder dabei!`) : `${p.name} ${bye ? 'hat das Spiel verlassen' : 'ist nicht mehr verbunden'}. Der Computer übernimmt.`, !on); Sound.play(on ? 'bad' : 'bells');
  }
});

// Auswahl von Figur und Mütze, auf dem Titelbild und in der WLAN-Lobby. Alles ist von Anfang an dabei.
'use strict';

Object.assign(Game.prototype, {
  cleanLooks(list) {
    const used = new Set();
    return [0, 1, 2, 3].map(i => {
      const l = (Array.isArray(list) && list[i]) || {}; let char = Number.isInteger(l.char) && CHARACTERS[l.char] && !used.has(l.char) ? l.char : -1;
      if (char < 0) char = [i, ...CHARACTERS.keys()].find(c => !used.has(c) && !(Array.isArray(list) && list.some(x => x && x.char === c)));
      used.add(char); return { char, hat: HATS[l.hat] ? l.hat : defaultHat(char) };
    });
  },
  // Figuren auf dem Titelbild
  setPreviews(list) {
    const key = JSON.stringify(list); if (key === this.previewKey) return; this.previewKey = key;
    this.previews.forEach(m => this.world.scene.remove(m));
    this.previews = list.map((l, i) => {
      const c = CHARACTERS[l.char], m = makeCharacter(c.id, c.color, l.hat), n = BOARD.nodes[0], gap = list.length > 4 ? Math.min(1.8, 9.6 / (list.length - 1)) : 1.8, x = n.x + (i - (list.length - 1) / 2) * gap, z = 17.2 - (list.length > 5 ? i % 2 * 0.9 : 0);
      m.position.set(x, Math.max(heightAt(x, z), n.top) + 0.02, z); m.visible = this.mode === 'title'; this.world.scene.add(m); return m;
    });
  },

  // Kleines Bild vom Kopf der Figur mit ihrer Mütze für die Anzeige oben links. Wird einmal in eine Ecke des Bildschirms gezeichnet und abfotografiert
  portrait({ character, color, hat }) {
    const all = this.portraits ||= new Map(), key = character + hat; if (all.has(key)) return all.get(key);
    const S = 112, r = this.world.renderer, k = S / r.getPixelRatio(), s = new THREE.Scene(), m = makeCharacter(character, color, hat), top = new THREE.Box3().setFromObject(m).max.y, h = (top - 0.78) / 2, y = 0.78 + h;
    s.background = new THREE.Color(0x9dbdf0); const sun = new THREE.DirectionalLight(0xfff0dc, 2.4); sun.position.set(-2, 3, 5); s.add(m, sun, new THREE.HemisphereLight(0xffffff, 0x9fa8dd, 1.9)); m.rotation.y = 0.3;
    const w = Math.max(h, 0.8), cam = new THREE.OrthographicCamera(-w, w, w, -w, 0.1, 20); cam.position.set(0, y + 0.6, 8); cam.lookAt(0, y, 0);
    const c = document.createElement('canvas'), size = r.getSize(new THREE.Vector2()); c.width = c.height = S;
    r.setRenderTarget(null); r.setViewport(0, 0, k, k); r.setScissor(0, 0, k, k); r.setScissorTest(true); r.render(s, cam); r.setScissorTest(false); r.setViewport(0, 0, size.x, size.y);
    c.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - S, S, S, 0, 0, S, S); m.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
    this.due = 0;   // gleich neu zeichnen, damit das kleine Bild nicht in der Ecke stehen bleibt
    const url = c.toDataURL(); all.set(key, url); return url;
  },

  setupLooks() {
    const tap = (id, f) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; Sound.start(); Sound.play('tap'); f(b.dataset.v); });
    tap('cast', v => this.openEdit(+v)); tap('editdone', () => this.closeEdit());
    tap('editkind', v => { this.kinds[this.editing] = v; this.savePrefs(); this.drawMenu(); this.drawEdit(); });
    tap('figs', v => this.setLook(+v, null)); tap('hats', v => this.setLook(null, v));
  },
  openEdit(i) { this.editing = i; this.drawEdit(); this.showPanel('edit'); },
  closeEdit() { this.editing = null; this.showPanel(Net.role ? 'lobby' : 'main'); if (Net.role) this.drawLobby(); else this.drawMenu(); },
  setLook(char, hat) {
    if (Net.role) {   // in der Lobby entscheidet der Host, ob die Figur noch frei ist
      const me = Net.lobby.seats.find(s => s && s.id === Net.id); if (!me) return;
      const look = { char: char ?? me.char, hat: hat ?? me.hat }; Object.assign(this.lan, look); store.set('winterparty.lan.v1', this.lan);
      if (Net.role === 'host') Net.setLook(Net.id, look.char, look.hat); else Net.send(0, { t: 'look', ...look }); return;
    }
    const l = this.looks[this.editing];
    if (char !== null) { const other = this.looks.find(o => o !== l && o.char === char); if (other) other.char = l.char; l.char = char; } else l.hat = hat;
    this.savePrefs(); this.drawMenu(); this.drawEdit();
  },
  drawEdit() {
    const lan = !!Net.role, me = lan ? Net.lobby.seats.find(s => s && s.id === Net.id) : this.looks[this.editing]; if (!me) return;
    const taken = lan ? Net.lobby.seats.filter(s => s && s !== me).map(s => s.char) : [], kind = this.kinds[this.editing];
    $('edittitle').textContent = lan ? 'Deine Figur' : CHARACTERS[me.char].name; $('editkind').hidden = lan;
    $('editkind').innerHTML = [['mensch', 'Spieler'], ['bot', 'Computer'], ['aus', 'Nicht dabei']].map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === kind}">${n}</button>`).join('');
    $('figs').innerHTML = CHARACTERS.map((c, i) => `<button type="button" data-v="${i}" style="--c:${c.color}" aria-pressed="${i === me.char}" ${taken.includes(i) ? 'disabled' : ''}><b>${c.name}</b><small>${taken.includes(i) ? 'vergeben' : c.kind}</small></button>`).join('');
    $('hats').innerHTML = Object.entries(HATS).map(([k, h]) => `<button type="button" data-v="${k}" aria-pressed="${k === me.hat}">${h.name}</button>`).join('');
  }
});

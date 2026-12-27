// Hilfe im Pausenmenü: Übersicht der Felder und Items, Antippen öffnet die genaue Erklärung.
// Zahlen kommen aus RULES und ITEMS, damit die Texte immer zum Spiel passen.
'use strict';

const HELP = (() => {
  const places = Object.values(BOARD.stations), stops = places.slice(0, -1).join(', ') + ' und ' + places[places.length - 1];
  return {
    felder: {
      stern: { name: 'Stern', short: 'Das Ziel', text: ['Wer am Ende die meisten Sterne hat, gewinnt. Bei Gleichstand zählen die Münzen.'], list: [`Ein Stern kostet ${RULES.starPrice} Münzen, im Finale nur ${RULES.starFinale}.`, 'Vorbeigehen genügt, du musst nicht genau darauf landen.', 'Es liegen immer drei Sterne auf der Karte. Ein gekaufter Stern zieht an einen neuen Ort.'] },
      b: { name: `Münzen +${RULES.blue}`, short: 'Münzen bekommen', text: [`Landest du hier, bekommst du ${RULES.blue} Münzen.`, 'Das gilt auch für das Startfeld mit der Fahne.', 'Im Finale zählt das Feld doppelt.'] },
      r: { name: `Münzen \u2212${RULES.red}`, short: 'Münzen verlieren', text: [`Landest du hier, verlierst du ${RULES.red} Münzen. Unter null geht es nie.`, 'Der Schutzschild hilft hier nicht.', 'Im Finale zählt das Feld doppelt.'] },
      g: { name: 'Geschenk', short: 'Überraschung', text: ['Ein Paket fällt vom Himmel. Darin kann sein:'], list: ['5 Münzen (am häufigsten)', '8 Münzen', 'ein Doppelwürfel für dein Inventar', 'ein Stück Kohle: Du verlierst 2 Münzen (selten)'] },
      e: { name: 'Ereignis', short: 'Etwas passiert', text: ['Eines davon passiert, alle sind gleich wahrscheinlich:'], list: ['Weihnachtsmann: Du bekommst 10 Münzen.', 'Schneeballschlacht: Du nimmst der reichsten anderen Figur bis zu 5 Münzen ab.', 'Schneesturm: Alle anderen verlieren 3 Münzen.', 'Sternschnuppe: Ein Stern fliegt an einen neuen Ort.', 'Platztausch: Du tauschst den Platz mit einer zufälligen Figur.'], end: 'Auf dem zugefrorenen See rutschst du stattdessen immer drei Felder weiter.' },
      i: { name: 'Item', short: 'Item bekommen', text: ['Du bekommst ein zufälliges Item. Starke Items sind seltener.', `In dein Inventar passen ${MAX_ITEMS} Items. Ist es voll, bekommst du stattdessen 3 Münzen.`, 'Was die Items machen, steht im Reiter „Items“.'] },
      h: { name: 'Shop', short: 'Items kaufen', text: ['Der Shop öffnet sich auch, wenn du nur vorbeigehst.'], list: ['Er bietet jedes Mal drei zufällige Items an.', 'Du kannst mehrere kaufen, solange Münzen und Platz reichen.', 'Einkaufen kostet dich keine Schritte.'] },
      l: { name: 'Lawine', short: 'Trifft ein ganzes Gebiet', text: ['Landet jemand hier, rollt eine Lawine vom Berg. Die getroffenen Felder leuchten vorher rot.'], list: [`Alle auf diesen Feldern verlieren ${RULES.hit} Münzen, auch du selbst.`, 'Sie rutschen außerdem zwei Felder zurück.', 'Ein aktiver Schutzschild rettet die Münzen, zurück rutschst du trotzdem.'] },
      k: { name: 'Schneekanone', short: 'Beschießt fünf Felder', text: ['Landet jemand hier, feuert die Kanone am Eisschloss auf fünf Felder.'], list: [`Wer dort steht, verliert ${RULES.hit} Münzen.`, 'Ein Schuss zielt immer auf die beste andere Figur. Die übrigen sind Glückssache.', 'Dein eigenes Feld ist sicher, außer die beste andere Figur steht mit darauf.', 'Ein aktiver Schutzschild wehrt den Treffer ab.'] },
      t: { name: 'Schlittentaxi', short: 'Kostenlos fliegen', text: ['Du darfst kostenlos zu einer anderen Haltestelle fliegen oder einfach stehen bleiben.', `Haltestellen: ${stops}.`, 'Bei der Auswahl steht dabei, wie weit es von dort zum nächsten Stern ist.'] }
    },
    items: {
      doppel: { short: 'Zwei Würfel', text: ['Du wirfst in diesem Zug zwei Würfel und gehst beide Zahlen zusammen, also 2 bis 12 Felder.'] },

      ball: { short: 'Jemanden abwerfen', text: ['Du wählst eine Figur und bewirfst sie. Sie verliert bis zu 5 Münzen, du selbst bekommst keine.', 'Hat sie einen aktiven Schutzschild, verliert sie nichts, aber ihr Schild ist weg.'] },
      magnet: { short: 'Münzen klauen', text: ['Du entscheidest, wen der Magnet trifft. Die Münzen gehören danach dir.'], list: ['Alle: Du ziehst jeder anderen Figur bis zu 5 Münzen ab.', 'Eine Figur: Du ziehst ihr allein so viel ab, wie es von allen zusammen wären. Zu viert sind das bis zu 15 Münzen, zu dritt bis zu 10.', 'Ab fünf Figuren: von allen je 3 Münzen oder von einer bis zu 15.', 'Wer einen aktiven Schutzschild hat, verliert nichts, aber der Schild ist danach weg.'] },
      tausch: { short: 'Platz tauschen', text: ['Du wählst eine Figur und tauschst mit ihr den Platz. Danach würfelst du ganz normal.', 'Bei der Auswahl siehst du, wie weit jede Figur vom nächsten Stern entfernt ist.', 'Dagegen hilft kein Schutzschild.'] },
      schlitten: { short: 'Direkt zum Stern', text: ['Du fliegst auf das Feld direkt vor dem nächsten Stern. Danach würfelst du und kommst an ihm vorbei.', `Den Stern musst du trotzdem bezahlen. Nimm also ${RULES.starPrice} Münzen mit.`, 'Im Shop gibt es ihn immer zu kaufen.'] },
      falle: { short: 'Andere reinlegen', text: ['Du legst die Falle auf dein Feld oder auf eines der nächsten sechs Felder. Tippe es einfach an.'], list: [`Landet jemand anderes darauf, bekommst du bis zu ${EXTRA.trap} Münzen von dieser Figur.`, 'Vorbeigehen löst sie nicht aus, und dir selbst tut sie nichts.', 'Der Ring zeigt an der Farbe, wem die Falle gehört. Nach einem Treffer ist sie weg.', 'Shops, der Start und der See sind tabu.'] },
      schluessel: { short: 'Für die Höhle', text: ['Du behältst ihn im Inventar, bis du an einer der beiden Höhlen im Gebirge vorbeikommst. Dann wirst du gefragt, ob du hineinwillst.', 'Mehr dazu steht im Reiter „Extras“ beim Geheimgang.'] },
      handschuh: { short: 'Item klauen', text: ['Du wählst eine Figur und bekommst ein zufälliges Item aus ihrem Inventar.', 'Benutzen kannst du ihn nur, wenn jemand anderes überhaupt ein Item hat.'] },
      eisblock: { short: 'Jemanden einfrieren', text: [`Du wählst eine Figur und frierst sie ein. In ihrem nächsten Zug kann sie höchstens eine ${SPECIAL.ice} würfeln, danach ist sie wieder frei.`, 'Benutzt sie einen Doppelwürfel, gilt das für jeden der beiden Würfel.'] },
      rentier: { short: 'Zurücktragen lassen', text: [`Ein Rentier packt eine Figur deiner Wahl und trägt sie ${SPECIAL.back} Felder zurück. Das Feld dort löst nichts aus.`, 'Am besten, wenn jemand kurz vor einem Stern steht.'] },
      wunder: { short: 'Eine Überraschung', text: ['Niemand weiß vorher, was drin ist:'], list: [`${SPECIAL.luck} Münzen (häufigster Fall)`, 'ein zufälliges Item', 'ein Freiflug irgendwohin auf der Insel', '10 Münzen für dich und 5 für alle anderen', 'ein Schutzschild, der sofort aktiv ist', 'Kohle: Du verlierst 5 Münzen'] },
      duell: { short: 'Zu zweit um Münzen', text: [`Du forderst eine Figur zu einem Minispiel nur für euch beide heraus. Wer gewinnt, bekommt vom anderen bis zu ${SPECIAL.stake} Münzen.`, 'Hat jemand von euch weniger, geht es nur um so viele. Bei Unentschieden behalten beide ihre Münzen.', 'Ein Duell kann niemand ablehnen, und kein Schild hilft dagegen.'] },
      maut: { short: 'Andere bezahlen lassen', text: ['Du stellst die Schranke auf dein Feld oder auf eines der nächsten sechs Felder.'], list: [`Jede andere Figur, die daran vorbeigeht oder dort landet, zahlt dir ${SPECIAL.toll} Münzen.`, `Sie steht ${SPECIAL.tollRounds} Runden lang, danach verschwindet sie von selbst.`, 'Die Farbe zeigt, wem sie gehört.', 'Schild und Spiegel helfen dagegen nicht.'] },
      kompass: { short: 'Stern wegschicken', text: ['Du suchst dir einen der beiden Sterne aus, und er fliegt an einen neuen Ort. Wohin, entscheidet der Zufall.', 'Gut, wenn jemand anderes gleich bei ihm wäre.'] },
      spiegel: { short: 'Angriff zurückwerfen', text: [`Du musst ihn aktivieren. Dann schützt dich ${SPECIAL.mirrorRounds} Runden lang eine lila Kugel.`], list: ['Der nächste Angriff trifft die Figur, die ihn gemacht hat. Danach ist der Spiegel weg.', 'Wirkt gegen: Schneeball, Münzmagnet, Falle, Diebeshandschuh, Eisblock und Rentier-Entführung.', 'Beim Münzmagneten und beim Handschuh bekommst du sogar die Beute.', 'Wirkt nicht gegen: Unwetter, Schneekanone, Frostkopf, Tauschstab, Duell und Maut.', 'Hast du auch einen Schild, kommt bei Angriffen zuerst der Spiegel dran.'] },
      schild: { short: 'Treffer abwehren', text: [`Du musst ihn aktivieren. Dann schützt dich ${SHIELD_ROUNDS} Runden lang eine blaue Kugel.`], list: ['Er wehrt einen Treffer ab und ist danach weg.', 'Hilft gegen: Schneeball, Münzmagnet, Schneesturm, Schneekanone, Fallen, Diebeshandschuh, Eisblock, Rentier-Entführung, Frostkopf und den Münzverlust bei Lawinen.', `Hilft nicht gegen: Felder mit \u2212${RULES.red}, Kohle, Platztausch, Duell und Maut.`] }
    },
    extras: {
      frost: { name: 'Frostkopf', short: 'Wandernder Schneemann', text: ['Der große Schneemann mit dem lila Hut zieht nach jeder Runde ein paar Felder weiter. Triffst du ihn, kommt es auf seine Laune an:'], list: [`Gute Laune: Er schenkt dir ${EXTRA.frostGift} Münzen.`, `Schlechte Laune: Er nimmt dir ${EXTRA.frostLoss} Münzen weg.`], end: 'Beides ist gleich wahrscheinlich, auch wenn du nur vorbeigehst. Danach taucht er woanders auf.' },
      hoehle: { name: 'Geheimgang', short: 'Abkürzung mit Schatz', text: ['Zwei Höhlen im Gebirge sind verbunden, eine am Bergpass und eine nahe beim Eisschloss. Hinein kommst du nur mit einem Schlüssel.'], list: [`In der Höhle wartet eine Schatztruhe mit ${EXTRA.treasure} Münzen.`, 'Du kommst auf der anderen Seite heraus und gehst deine restlichen Schritte dort weiter.', 'Der Schlüssel ist danach verbraucht.'] },
      eis: { name: 'Brüchiges Eis', short: 'Der See kann brechen', text: ['Der Weg über den See hält nicht ewig.'], list: ['Beim ersten Überqueren bekommt das Eis Risse.', `Beim zweiten Mal bricht es, und der See ist ${EXTRA.iceRounds} Runden gesperrt.`, `Wer dann noch auf dem Eis steht, wird ans Ufer gespült und verliert ${EXTRA.iceLoss} Münzen.`] },
      finale: { name: 'Finale', short: `Die letzten ${EXTRA.finaleRounds} Runden`, text: ['Es wird Nacht, und die Regeln ändern sich:'], list: ['Münzfelder zählen doppelt, im Guten und im Schlechten.', `Ein Stern kostet nur noch ${RULES.starFinale} Münzen.`, 'Wer hinten liegt, bekommt zu Beginn ein Item geschenkt.'] },
      bonus: { name: 'Bonusstern', short: 'Siegerehrung am Ende', text: ['Nach der letzten Runde wird einer dieser Extrasterne ausgelost. Welcher es ist, erfahrt ihr erst dann:'], list: ['Wandervogel: am weitesten gelaufen', 'Item-Profi: die meisten Items benutzt', 'Pechvogel: die meisten Münzen durch Pech verloren'], end: 'Vor dem Start kann man sie einzeln abwählen. Bei Gleichstand bekommen alle Betroffenen einen Stern.' }
    }
  };
})();
HELP.minis = Object.fromEntries(MiniGames.list.map(g => [g.id, { name: g.name, short: g.short, text: [g.text, typeof g.ctl.hint === 'string' ? g.ctl.hint : 'Links bewegen, rechts Schwung holen oder ausweichen.'], end: g.kind !== 'team' ? `Belohnung nach Platz: ${RULES.mini.join(', ')} Münzen. Ab fünf Figuren: ${RULES.mini8.join(', ')}.` : g.solo ? 'Gewinnt die Kugel, bekommt sie 10 Münzen und die anderen je 2. Sonst bekommen die Gejagten je 6 und die Kugel 2.' : 'Das Siegerteam bekommt je 8 Münzen (bei großen Teams je 6), das andere je 2.' }]));
for (const id in HELP.items) HELP.items[id].name = ITEMS[id].name;
const EXTRA_ART = {
  frost: itemSvg('<circle cx="24" cy="36" r="11" fill="#fff"/><circle cx="24" cy="22" r="9" fill="#fff"/><path d="M12 14h24M17 14V4h14v10z" fill="#8747d6" stroke="#8747d6" stroke-width="3" stroke-linejoin="round"/><path d="M25 22l12 3-12 1z" fill="#ff8a2b"/><circle cx="20" cy="20" r="1.700" fill="#20233c"/><circle cx="27" cy="20" r="1.700" fill="#20233c"/>'),
  hoehle: itemSvg('<path d="M3 42l9-27 9-9 11 5 13 31z" fill="#8b90bd"/><path d="M12 15l9-9 11 5 3 8-7-3-6 4-5-5z" fill="#fff"/><path d="M14 42V32a10 10 0 0 1 20 0v10z" fill="#14183f"/><path d="M8 42l3-9 3 9zM35 42l3-8 3 8z" fill="#7fd6ff"/>'),
  eis: itemSvg('<ellipse cx="24" cy="26" rx="21" ry="15" fill="#98d2f5"/><path d="M24 12l-3 9 6 5-5 6 3 8M21 21l-11 1M27 26l13-3M22 32l-9 4M24 34l10 3" fill="none" stroke="#1c4f8f" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>'),
  finale: itemSvg('<path d="M30 6a18 18 0 1 0 12 24A15 15 0 0 1 30 6z" fill="#ffc62e"/><path d="M36 9l1.500 3.500L41 14l-3.500 1.500L36 19l-1.500-3.500L31 14l3.500-1.500z" fill="#fff"/>'),
  bonus: itemSvg('<path d="M4 44V32h13v12zM31 44V36h13v8z" fill="#cfd8ea"/><path d="M17 44V26h14v18z" fill="#ffc62e"/><path d="M24 3l3 6.200 6.800 1-4.900 4.800 1.200 6.800-6.100-3.200-6.100 3.200 1.200-6.800-4.900-4.800 6.800-1z" fill="#ffc62e" stroke="#b86a00" stroke-width="1.500"/>')
};

Object.assign(Game.prototype, {
  helpIcon(tab, id) {
    this.helpArt ||= {};
    return this.helpArt[tab + id] ||= tab === 'items' ? ITEMS[id].svg : tab === 'minis' ? `<i class="mgicon">${MiniGames.get(id).icon}</i>` : tab === 'extras' ? EXTRA_ART[id] : id === 'stern' ? ICON.star : `<img alt="" src="${tileTexture(id).image.toDataURL()}">`;
  },
  showHelp(tab = 'felder') {
    this.helpOpen = null; this.helpTab = tab; const box = $('help'), list = document.createElement('ul'); list.className = 'legend';
    for (const t of ['felder', 'items', 'extras', 'minis']) $('tab-' + t).setAttribute('aria-pressed', t === tab);
    for (const [id, h] of Object.entries(HELP[tab])) {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button';
      b.innerHTML = `${this.helpIcon(tab, id)}<span><b>${h.name}${tab === 'minis' ? MiniGames.badge(id) : ''}</b><small>${h.short}</small></span>`; b.onclick = () => { Sound.play('tap'); this.showHelpDetail(tab, id); }; li.append(b); list.append(li);
    }
    $('helpback').hidden = true; $('quit').hidden = $('helphint').hidden = false;
    box.replaceChildren(list); box.scrollTop = 0;
  },
  showHelpDetail(tab, id) {
    this.helpOpen = id; const h = HELP[tab][id], d = document.createElement('div'), w = tab === 'items' && ITEM_WEIGHT[id]; d.className = 'detail';
    const facts = w ? [`${ITEMS[id].price} Münzen im Shop`, w >= 6 ? 'häufig' : w >= 3 ? 'mittel' : w === 2 ? 'selten' : 'sehr selten'] : [];
    d.innerHTML = `${this.helpIcon(tab, id)}<div><h3>${h.name}</h3>${facts.length ? `<p class="facts">${facts.map(f => `<em>${f}</em>`).join('')}</p>` : ''}${h.text.map(t => `<p>${t}</p>`).join('')}${h.list ? `<ul>${h.list.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}${h.end ? `<p>${h.end}</p>` : ''}${tab === 'items' ? '<p class="hint">Items benutzt du vor dem Würfeln, eines pro Zug.</p>' : ''}</div>`;
    $('helpback').textContent = 'Alle ' + { felder: 'Felder', items: 'Items', extras: 'Extras', minis: 'Minispiele' }[tab]; $('helpback').hidden = false; $('quit').hidden = $('helphint').hidden = true;
    $('help').replaceChildren(d); $('help').scrollTop = 0;
  }
});

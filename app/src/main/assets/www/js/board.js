// Spielbrett: Felder, Wege und Regeln der Winter-Map.
// Koordinaten: x = links/rechts, z = hinten(-)/vorne(+). Höhen berechnet world.js.
// Feldtypen: s Start, b Münzen (+3), r Rot (-3), g Geschenk, e Ereignis,
//            l Lawine, k Schneekanone, t Schlittentaxi, i Item, h Shop (öffnet beim Vorbeigehen)
// Neue Wege immer hinten anfügen, damit gespeicherte Spielstände gültig bleiben.
'use strict';

const RULES = {
  startCoins: 10,
  starPrice: 25,
  starFinale: 12,   // Preis in den letzten Runden
  blue: 3,
  red: 3,
  hit: 5,           // Verlust durch Lawine oder Schneekanone
  mini: [10, 6, 3, 1],   // Münzen nach Platz im Minispiel, Teamspiele siehe MiniGames.payTeams()
  mini8: [10, 8, 6, 4, 3, 2, 1, 1]   // dasselbe mit mehr als vier Figuren
};

const BOARD = (() => {
  const nodes = [];
  const add = (area, list) => {
    const first = nodes.length;
    list.forEach(([x, z, type], i) =>
      nodes.push({ id: first + i, x, z, type, area, next: i < list.length - 1 ? [first + i + 1] : [] }));
    return { first, last: nodes.length - 1 };
  };

  // Rundweg um die Insel (im Uhrzeigersinn)
  const main = add('rundweg', [
    [-4, 17, 's'], [-9, 17, 'b'], [-14, 16, 'b'], [-19, 14.5, 'r'], [-23, 11.5, 't'],
    [-25.5, 7.5, 'b'],   // 5: Abzweig Dorf
    [-26, 3, 'b'], [-25, -1.5, 'e'],
    [-22, -5.5, 'b'],    // 8: Abzweig Berg
    [-18, -8, 'l'], [-13.5, -9.5, 'b'], [-9, -10, 'b'], [-4.5, -10.5, 'g'], [0, -11, 'b'], [4.5, -11, 'r'],
    [9, -10.5, 'b'],     // 15: Abzweig See
    [13.5, -11.5, 'b'], [18, -11, 'e'], [22, -9, 'b'], [25, -5.5, 'b'], [26.5, -1.5, 'r'], [26.5, 3, 'b'],
    [25, 7, 'g'], [22, 10.5, 'b'], [18, 13, 'b'], [13.5, 14.5, 'k'], [9, 15.5, 'e'], [4.5, 16.5, 'b'], [0, 17, 'b']
  ]);
  nodes[main.last].next = [main.first];

  const mountain = add('berg', [
    [-22.5, -10, 'b'], [-20.5, -14.5, 'g'], [-16, -17, 'b'], [-11, -18, 'l'], [-6, -17.5, 'g'], [-1.5, -15.5, 'b']
  ]);
  const village = add('dorf', [
    [-21, 6, 'b'], [-16.5, 5, 'g'], [-12, 3.5, 'b'], [-9, -0.5, 'e'], [-9, -5, 'b']
  ]);
  const lake = add('see', [
    [8.5, -6, 'r'], [7, -1.5, 'g'], [5.5, 3, 'e'], [5, 7.5, 'r'], [4.8, 12, 'b']
  ]);

  // Osten: große Schleife ums Eisschloss
  const east = add('osten', [
    [26.5, -11.5, 'b'], [31, -13.5, 'g'], [35.5, -15, 'b'], [40, -16, 'b'],
    [44.5, -16, 'b'],    // Abzweig Schlosshof
    [49, -15.5, 'l'], [53.5, -14, 'b'], [57.5, -11, 'r'], [60, -7, 'b'], [61, -2.5, 'e'], [60.5, 2, 't'],
    [58.5, 6, 'b'], [55, 9, 'g'], [50.5, 11, 'b'], [46, 12, 'r'], [41.5, 12.5, 'b'], [37, 12.5, 'b'], [32, 12.5, 'e'], [27, 12, 'b']
  ]);
  const castle = add('schloss', [
    [44, -11.5, 'b'], [41, -8, 'g'], [38.5, -4, 'k'], [38.5, 0.5, 'b'], [40.5, 4.5, 'r'], [41.5, 8.5, 'b']
  ]);
  const candy = add('zucker', [[30.5, 3.5, 'b'], [34.5, 2.5, 'g']]);
  // Süden: Winterhafen
  const harbour = add('hafen', [
    [20.5, 17, 'b'], [20.5, 21.5, 'r'], [18, 25.5, 'b'], [14, 28, 'g'], [9.5, 29.5, 'b'], [5, 30, 't'],
    [0.5, 29.5, 'b'], [-4, 28.5, 'k'], [-8.5, 27, 'b'], [-12.5, 24.5, 'e'], [-14.5, 20.5, 'b']
  ]);

  // Südosten: Weihnachtsmarkt mit Riesenrad, die Marktgasse führt mitten hindurch
  const market = add('markt', [
    [57.5, 13.3, 'b'], [58.5, 18, 'g'], [58, 22.8, 'r'], [56, 27.2, 'b'], [52.5, 30.8, 'b'], [48, 33, 'e'],
    [43.3, 34, 'b'],     // hier mündet die Marktgasse
    [38.6, 34, 'b'], [34, 32.8, 't'], [30, 30.6, 'b'], [26, 29.6, 'g'], [22, 28.7, 'b']
  ]);
  const lane = add('markt', [[42.3, 17, 'b'], [43, 21.3, 'b'], [42.7, 25.6, 'r'], [43, 29.8, 'g']]);

  for (const id of [6, 13, 23, mountain.last, village.last, lake.last, east.first + 6, candy.first, harbour.first + 6, market.first + 3, lane.first + 1]) nodes[id].type = 'i';
  for (const id of [16, harbour.first + 4]) nodes[id].type = 'h';   // nur zwei Shops: im Norden am Rundweg und im Süden am Hafen

  const branch = (from, path, to) => { nodes[from].next.push(path.first); nodes[path.last].next = [to]; };
  branch(5, village, 11);
  branch(8, mountain, 13);
  branch(15, lake, 27);
  branch(18, east, 23);
  branch(east.first + 4, castle, east.first + 15);
  branch(21, candy, castle.first + 3);
  branch(24, harbour, 2);
  branch(east.first + 12, market, harbour.first + 2);
  branch(east.first + 15, lane, market.first + 6);

  // Beschriftung der Wegweiser, Schlüssel = erstes Feld des Weges
  const signs = {
    6: 'Küstenweg', [village.first]: 'Weihnachtsdorf',
    9: 'Talweg', [mountain.first]: 'Bergpass',
    16: 'Rentierwald', [lake.first]: 'Über den See',
    19: 'Werkstattweg', [east.first]: 'Eisschloss',
    [east.first + 5]: 'Gipfelweg', [castle.first]: 'Schlosshof',
    22: 'Waldrand', [candy.first]: 'Zuckerallee',
    25: 'Zum Start', [harbour.first]: 'Winterhafen',
    [east.first + 13]: 'Schlossweg', [market.first]: 'Weihnachtsmarkt',
    [east.first + 16]: 'Zur Werkstatt', [lane.first]: 'Marktgasse'
  };

  // Felder, auf denen der Stern auftauchen kann
  const starSpots = [2, 10, 19, 24, 31, 37, 41, 48, 53, 58, 67, 74, 80, market.first + 1, market.first + 4, market.first + 9];

  // Haltestellen des Schlittentaxis
  const stations = { 4: 'Westküste', [east.first + 10]: 'Eisschloss', [harbour.first + 5]: 'Winterhafen', [market.first + 8]: 'Weihnachtsmarkt' };

  // Lawinengebiete: Auslöser, betroffene Felder und Kameraausschnitt
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const avalanches = [
    { triggers: [9, mountain.first + 3], nodes: [...range(mountain.first, mountain.last), 9, 10, 11, 12, 13], view: { x: -12, z: -13, w: 34, d: 22 } },
    { triggers: [east.first + 5], nodes: [...range(east.first + 2, east.first + 8), castle.first], view: { x: 47, z: -12, w: 36, d: 22 } }
  ];
  const cannon = { x: 46, z: 3.6 };
  const view = { x: 16, z: 5.5, w: 112, d: 84 };   // gesamte Insel

  // Brüchiges Eis: diese Felder können gesperrt sein (blocked), shore ist das Ufer dahinter
  const ice = [40, 41, 42, 43], shore = 44, blocked = new Set(), open = id => nodes[id].next.filter(n => !blocked.has(n));
  // Geheimgang: verbindet zwei Felder in beide Richtungen
  const caves = { 31: 47, 47: 31 };

  // Kürzeste Entfernung in Feldern, auf Wunsch auch durch den Geheimgang
  function distance(from, to, secret) {
    const seen = new Map([[from, 0]]), queue = [from];
    while (queue.length) {
      const id = queue.shift();
      if (id === to) return seen.get(id);
      for (const n of secret && caves[id] ? [...open(id), caves[id]] : open(id)) if (!seen.has(n)) { seen.set(n, seen.get(id) + 1); queue.push(n); }
    }
    return Infinity;
  }

  // Abstand zweier Sterne: Es zählt die kürzere Richtung, denn die Wege sind Einbahnstraßen
  const gap = (a, b) => Math.min(distance(a, b, true), distance(b, a, true));

  const previous = id => nodes.find(n => n.next.includes(id)).id;

  return { nodes, signs, starSpots, stations, avalanches, cannon, view, distance, gap, previous, ice, shore, blocked, open, caves };
})();

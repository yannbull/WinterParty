// Start: läuft zuletzt, wenn alle Dateien geladen sind.
'use strict';

(async () => { try {
  // Schrift zuerst laden, weil sie auch auf die Felder gezeichnet wird
  await Promise.race([document.fonts.load('60px "Lilita One"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  window.WP = new Game();
  $('loading').remove(); Update.start();
} catch (e) {
  if (HIGH) { const p = store.get(PREF_KEY) || {}; store.set(PREF_KEY, { ...p, gfx: 'normal' }); GFX.started(); location.reload(); return; }
  $('loading').textContent = 'Die 3D-Grafik konnte nicht gestartet werden. Bitte den Browser oder „Android System WebView“ aktualisieren.';
  throw e;
} })();

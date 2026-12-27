# Winter Party

![Die Winterkarte mit Dorf, See, Bergen, Eisschloss und Hafen](docs/karte.jpg)

Brettspiel-Party für Samsung-Handys und -Tablets (Android 8 oder neuer), 2 bis 8 Figuren:
an einem Gerät bis zu 4 (reihum oder gegen den Computer), mit mehreren Geräten im selben WLAN oder über Bluetooth bis zu 8. Braucht kein Internet.

## Installieren und aktualisieren
Unter [Releases](https://github.com/yannbull/WinterParty/releases/latest) liegen WinterParty.apk für Android und WinterParty.exe für Windows.
Ab Version 0.44.0 sucht das Spiel bei jedem Start auf GitHub nach einer neueren Version und bietet sie auf dem Titelbild an.
Nach einem Tipp auf "Aktualisieren" lädt es sie, vergleicht die Prüfsumme und baut sie ein. Unter Android fragt das System dabei noch einmal nach,
beim ersten Mal auch nach der Erlaubnis für Apps aus dieser Quelle. Unter Windows startet das Spiel von selbst neu.
Ohne Internet startet es ganz normal. An GitHub geht dabei nur die Anfrage nach der neuesten Version, keine Daten aus dem Spiel.
Technik: js/update.js, Updater.java und windows/Updater.cs. Ein Release braucht den Namen `v` plus Version (zum Beispiel `v0.44.0`) und genau diese beiden Dateien.
Die APK muss immer mit demselben Schlüssel signiert sein, sonst lehnt Android das Update ab.

## Im WLAN spielen
1. Alle installieren dieselbe Version der App und verbinden sich mit demselben WLAN (kein Gast-WLAN).
2. Eine Person tippt auf "Mehrere Geräte" und "Spiel hosten".
3. Die anderen tippen auf "Mehrere Geräte" und wählen das gefundene Spiel. Erscheint es nicht,
   die beim Host angezeigte Adresse eintippen. Die letzte Zahl genügt.
4. Der Host startet. Bis zu acht Geräte können mitspielen. Auf Wunsch füllen Computer auf 4, 6 oder 8 Figuren auf.

Wer die Verbindung verliert oder geht, wird vom Computer gespielt und kann jederzeit zurück: von selbst, solange die App offen ist,
sonst über "Zurück ins Spiel" auf dem Titelbild. Fällt der Host aus, warten die anderen bis zu 15 Minuten. Er setzt das Spiel genauso
fort, es geht am Anfang des letzten Zuges weiter. Gemerkt wird ein Spiel 12 Stunden (js/rejoin.js). Technik: TCP-Port 47810, Suche per UDP-Port 47811.

## Über Bluetooth spielen
Geht ohne WLAN, ab Android 10. Alle tippen auf "Mehrere Geräte" und dann auf "Bluetooth", erlauben die Abfrage und
bleiben im selben Raum. Eine Person hostet, die anderen wählen das gefundene Spiel. Koppeln ist nicht nötig.
Technik (BtLink.java): Der Host sendet eine Bluetooth-LE-Kennung, die Daten laufen gepackt über einen L2CAP-Kanal.

## Windows
WinterParty.exe ist dasselbe Spiel für Windows 10 und 11 und spielt im WLAN mit der Android-App zusammen, ohne Bluetooth.
Eine einzelne Datei ohne Installation, der Spielstand liegt in %LOCALAPPDATA%\WinterParty. F11 wechselt zwischen Fenster und Vollbild.
Quelltext im Ordner windows, bauen mit `dotnet build windows -c Release`. Version und Spieldateien kommen aus dem Android-Projekt.
Nach jeder Änderung am Spiel APK und .exe neu bauen, damit beide zusammenpassen.

## Ausprobieren am PC
`app/src/main/assets/www/index.html` im Browser öffnen.

## Auf das Samsung-Gerät bringen
1. Android Studio installieren und diesen Ordner öffnen. Gradle und SDK lädt es beim ersten Mal selbst.
2. Am Gerät: Einstellungen > Telefoninfo (Tablet: Info zu Tablet) > Softwareinformationen,
   siebenmal auf "Buildnummer" tippen. Danach unter Entwickleroptionen "USB-Debugging" einschalten.
3. Gerät per USB verbinden, oben auswählen und auf Run klicken.
   Eine APK zum Weitergeben entsteht über das Menü Build, Eintrag zum Erzeugen von APKs.

## APK ohne Android Studio bauen
In PowerShell in diesem Ordner:
```powershell
$env:JAVA_HOME = "$env:LOCALAPPDATA\Android\jdk-17"
.\gradlew.bat assembleDebug
```
Ergebnis: app\build\outputs\apk\debug\app-debug.apk

## Aufbau (app/src/main/assets/www/js)
| Datei | Inhalt |
|---|---|
| graphics.js | Grafikstufen Normal und Hoch |
| board.js | Felder, Wege, Sternplätze, Preise |
| world.js | 3D-Landschaft und Deko |
| characters.js | Figuren, Mützen und Würfel |
| fx.js | Schnee-Effekte, fliegende Münzen, Schlitten |
| game.js | Spielablauf, Kamera, Bedienung |
| events.js | Geschenke und Ereignisse mit Animationen |
| items.js | Items, Inventar, Shop |
| extras.js | Fallen, Frostkopf, brüchiges Eis, Geheimgang, Finale, Siegerehrung, Emojis |
| looks.js | Auswahl von Figur und Mütze |
| help.js | Erklärungen im Pausenmenü |
| net.js | WLAN- und Bluetooth-Spiel: Abgleich zwischen den Geräten |
| rejoin.js | Abfrage beim Verlassen, Rückkehr in ein laufendes Spiel, Meldungen |
| lobby.js | Oberfläche für Hosten und Beitreten |
| update.js | Suche nach einer neuen Version auf GitHub |
| audio.js | Klänge und Musik |
| mg_dorfplatz.js | Kulissen: Dorfplatz der Quiz- und Köpfchenspiele, Eismeer für „Wahr oder falsch“ |
| fotos.js | Fotos und Antworten für „Was ist das?“ |
| passt.js | Runden für „Was passt nicht?“ mit Fotos und Begründung |
| preise.js | Fragen für „Was kostet das?“ mit Foto, Preis und Erklärung |
| sortieren.js | Listen für „Sortieren“ |
| minigames.js | Grundgerüst der Minispiele: Ablauf, Bühne, Steuerung, Belohnung (mit Anleitung für neue Spiele) |
| mg_action.js | Action- und Teamspiele |
| mg_quiz.js | Quiz- und Köpfchenspiele |
| mg_ruhig.js | Gemütliche Spiele ohne Zeitdruck: Memory, Glückswürfeln, Früher oder später |
| mg_buzzer.js | Quizspiele, bei denen man zuerst einen Buzzer drückt |
| mg_tippen.js | Quizspiele, bei denen alle gleichzeitig antworten |
| mg_raten.js | „Was kostet das?“ und „Sortieren“ |
| mg_murmel.js | Murmelbahn und Neigungssteuerung |
| mg_golf.js | Minigolf: Bahnen, Ballphysik und Park |
| mg_bomben.js | Bomben legen und Felder färben |
| mg_heiss.js | Heiße Bombe mit den begehbaren Häusern |
| mg_schnee.js | Schneeballschlacht: Schneeburg, Iglus, Eisteiche und Extras |
| mg_rodeln.js | Schlittenrennen: Kurven, Hügel und die gemischten Streckenabschnitte |
| mg_hof.js | Kulissen dafür und fürs Puzzle: Burghof, Marktplatz, Malerhof, Werktisch |
| mg_puzzle.js | Puzzle mit der Liste der geeigneten Fotos |
| mg_zone.js | Laserflucht und Neonspur samt düsterer Kulisse |
| hits.js | Liederliste für „Guess the Song“ (mit Anleitung für neue Lieder) und das Laden der Hörproben |
| mg_song.js | „Guess the Song“ |
| umrisse.js | Umrisse und echte Größen für „Wie groß ist das?“ (mit Anleitung für neue Dinge) |
| mg_groesse.js | „Wie groß ist das?“ |
| weltkarte.js, orte.js | Weltkarte und Fotos mit Koordinaten für „Wo liegt das?“ (mit Anleitung für neue Orte) |
| mg_karte.js | „Wo liegt das?“ |
| mg_doppel.js | Doppelgänger samt Wochenmarkt |
| questions.js, wissen.js | Alle Fragen, neue einfach hinten anfügen |
| credits.js | Urheber und Lizenzen der Fotos im Ordner img |

## Ablauf
Zuerst würfeln alle gleichzeitig um die Reihenfolge, die höchste Zahl beginnt. Bei Gleichstand wird unter den Betroffenen neu gewürfelt.

## Felder
Münze +3, Rot -3, Geschenk = Überraschung, Ausrufezeichen = Ereignis (auf dem See: Rutschpartie).
Lawine: alle im markierten Gebiet verlieren 5 Münzen und rutschen zwei Felder zurück.
Schneekanone: beschießt fünf Felder, Getroffene verlieren 5 Münzen.
Schlittentaxi: kostenlos zu einer anderen Haltestelle fliegen.
Sack mit Fragezeichen: ein zufälliges Item. Einkaufstasche: Shop, öffnet auch beim Vorbeigehen.
Es liegen immer drei Sterne aus (STARS in game.js). Einer kostet 25 Münzen und zieht danach um.
Die Sterne liegen immer weit auseinander: Mindestabstände STAR_GAP und STAR_NEXT stehen in game.js.

## Minispiele
Nach jeder Runde kommt eines von 42 Minispielen, erst nach allen passenden wiederholt sich eines.
Münzen nach Platz: 10, 6, 3, 1 (RULES.mini in board.js), ab fünf Figuren 10, 8, 6, 4, 3, 2, 1, 1 (RULES.mini8), bei Gleichstand geteilt. Teamspiele: Sieger je 8, Verlierer je 2.
Riesenschneeball: Gewinnt die Kugel, bekommt sie 10 und die anderen je 2, sonst die Gejagten je 6 und die Kugel 2.
Die Fragen erscheinen Wort für Wort zum Mitlesen, die Zeit läuft erst danach. Tempo: `Lesen` in minigames.js.
Bei den Quizspielen mit Buzzer sehen auf jedem Gerät alle die Antworten, tippen kann nur, wer gedrückt hat.
Vor jedem Minispiel kann man statt "Los geht's" eine Testrunde wählen. Will das mindestens einer, spielen alle bis zu 60 Sekunden zur Probe, danach kommt wieder die Erklärung.
Über "Minispiele" auf dem Titelbild lassen sich einzelne abwählen oder üben, im WLAN wählt der Host in der Lobby aus. Spielen mehrere an einem Gerät, bekommt jeder einen eigenen Bereich zum Steuern.

„Guess the Song“ braucht Internet: Die Hörproben kommen beim Spielen direkt von Apple (iTunes-Suche). Es liegt keine Musik im Projekt, und die App speichert keine. Ohne Internet kommt das Spiel nicht vor.
Vor jedem Spielstart fragt die App, welche Minispiele und welche Bonussterne vorkommen können.

## Items
Höchstens fünf im Inventar, eines pro Zug vor dem Würfeln: Doppelwürfel, Schneeball,
Münzmagnet, Tauschstab, Sternschlitten. Der Schutzschild muss aktiviert werden, hält zwei Runden
und wehrt darin einen Treffer ab. Der Schneeball kostet die getroffene Figur bis zu 5 Münzen, ohne dass man sie bekommt.
Der Münzmagnet nimmt allen je 5 Münzen oder einer Figur so viel wie von allen zusammen.
Dazu die ausgefallenen: Diebeshandschuh, Eisblock, Rentier-Entführung, Wundertüte, Duell-Glocke (Minispiel zu zweit),
Mautschranke, Sternenkompass und Spiegel. Ihr Ablauf steht in sonderitems.js.
Namen, Preise und Häufigkeit stehen in items.js. Den Sternschlitten hat der Shop immer, dazu zwei zufällige Items.

## Extras
- Frostkopf: ein Schneemann, der nach jeder Runde weiterzieht und Münzen schenkt oder nimmt.
- Geheimgang: zwei Höhlen im Gebirge, Zutritt nur mit Schlüssel, mit Schatztruhe.
- Brüchiges Eis: Beim zweiten Überqueren bricht der See und ist drei Runden gesperrt.
- Finale: In den letzten drei Runden ist es Nacht, Münzfelder zählen doppelt, Sterne kosten nur 12 Münzen.
- Siegerehrung: Einer von drei Bonussternen wird ausgelost, für die meisten Schritte, die meisten Items oder das größte Pech.
- Emojis im WLAN, acht Figuren und acht Mützen, alles von Anfang an dabei.
Die Zahlen dazu stehen in EXTRA (extras.js).

## Grafik
Auf dem Titelbild wählbar: Normal für alle Geräte, Hoch für starke Tablets. Jedes Gerät hat seine eigene Einstellung.
Ruckelt es, senkt das Spiel die Auflösung von selbst.

## Fremde Bestandteile
three.js r160 (MIT), Schriften Lilita One und Baloo 2 (SIL Open Font License).
Fotos von Wikimedia Commons unter freien Lizenzen, einzeln aufgeführt in credits.js und in der App unter Minispiele > Bildnachweise.

## Lizenz

Der eigene Teil von Winter Party steht unter der [MIT-Lizenz](LICENSE). Für Fotos, Schriften und Bibliotheken gelten eigene Lizenzen, siehe [THIRD_PARTY.md](THIRD_PARTY.md).

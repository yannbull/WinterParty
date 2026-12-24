// Fragen für „Was kostet das?“. Neue nur hinten anhängen, sonst merkt sich das Gerät die falschen als gespielt.
// Je Zeile: Foto aus img/ | Frage | Preis als Zahl | Währung | Erklärung zur Auflösung
'use strict';

QUESTIONS.preis = `
p_mass|Was kostete die teuerste Maß Festbier auf dem Oktoberfest 2026?|15.9|Euro|Die günstigste gab es für 14,80 Euro.
eiffelturm|Was kostete 2026 die Fahrt mit dem Aufzug bis zur Spitze des Eiffelturms?|36.7|Euro|Bis zur zweiten Etage waren es 23,50 Euro.
p_everest|Was verlangt Nepal seit 2025 für die Erlaubnis, im Frühjahr auf den Mount Everest zu steigen?|15000|Dollar|Nur für die Erlaubnis. Vorher waren es 11.000 Dollar.
p_umschlag|Was kostet ein Standardbrief innerhalb Deutschlands ab Januar 2027?|1.15|Euro|Bis Ende 2026 waren es 95 Cent.
p_venedig|Was kostet eine halbe Stunde Gondelfahrt in Venedig am Tag, für das ganze Boot?|90|Euro|Der Preis ist festgelegt. Am Abend wird es teurer.
p_schaf|Für wie viel wurde 2020 in Schottland das teuerste Schaf der Welt versteigert?|367500|Pfund|Drei Höfe haben sich den Texelbock „Double Diamond“ geteilt.
p_elphi|Was hat der Bau der Elbphilharmonie in Hamburg insgesamt gekostet?|866000000|Euro|Am Anfang war nur ein Bruchteil davon geplant.
p_c64|Was kostete der Heimcomputer Commodore 64, als er 1983 nach Deutschland kam?|1495|Mark|Schon bald darauf fiel der Preis unter 1000 Mark.
p_salvator|Für wie viel wurde 2017 dieses Bild versteigert, das Leonardo da Vinci zugeschrieben wird?|450000000|Dollar|„Salvator Mundi“ ist das teuerste je versteigerte Gemälde.
p_brieftaube|Für wie viel wurde 2020 die belgische Brieftaube „New Kim“ versteigert?|1600000|Euro|Die teuerste Brieftaube der Welt ging nach China.
p_gto|Für wie viel wurde 2018 ein Ferrari 250 GTO von 1962 versteigert?|48400000|Dollar|Davon wurden nur 36 Stück gebaut.
p_slr|Für wie viel verkaufte Mercedes 2022 einen Rennwagen 300 SLR von 1955?|135000000|Euro|Das teuerste Auto der Welt, ein Coupé, von dem es nur zwei gibt.
p_violine|Für wie viel wurde 2011 die Stradivari-Geige „Lady Blunt“ versteigert?|15900000|Dollar|Der Erlös ging an die Opfer des Tsunamis in Japan.
p_trex|Für wie viel wurde 2020 das Skelett des Tyrannosaurus „Stan“ versteigert?|31800000|Dollar|Er steht heute in einem Museum in Abu Dhabi.
p_stego|Für wie viel wurde 2024 das Stegosaurus-Skelett „Apex“ versteigert?|44600000|Dollar|Geschätzt war es auf höchstens 6 Millionen.
p_guiana|Für wie viel wurde 2014 diese Briefmarke aus Britisch-Guayana versteigert?|9500000|Dollar|Der aufgedruckte Wert ist 1 Cent. Es gibt nur diese eine.
p_denali|Für wie viel verkaufte Russland 1867 ganz Alaska an die USA?|7200000|Dollar|Das sind ungefähr 4 Dollar für einen Quadratkilometer.
p_manhattan|Für Waren in welchem Wert sollen Niederländer 1626 die Insel Manhattan erworben haben?|60|Gulden|So steht es in einem Brief von damals.
p_empire|Was hat das Empire State Building 1931 gekostet, mit dem Grundstück?|41000000|Dollar|Gebaut wurde es in nur 13 Monaten.
p_mir|Was zahlte Dennis Tito 2001 ungefähr, um als erster Tourist zur Raumstation zu fliegen?|20000000|Dollar|Er blieb fast acht Tage im All.
p_apple1|Für wie viel wurde 2014 in New York einer der ersten Apple-Computer von 1976 versteigert?|905000|Dollar|Neu kostete er 666,66 Dollar.
p_birkin|Für wie viel wurde 2025 die allererste Birkin-Tasche von Hermès versteigert?|8600000|Euro|Sie gehörte der Sängerin Jane Birkin und hat sichtbare Kratzer.
p_melone|Was zahlte eine Firma 2019 in Japan für zwei Yubari-Melonen?|45000|Dollar|Im Laden kosten sie meist zwischen 40 und 100 Dollar.
p_thunfisch|Für wie viel wurde 2026 in Tokio ein Thunfisch von 243 Kilo versteigert?|3200000|Dollar|Die erste Auktion im Jahr bringt immer Rekordpreise.
p_modelt|Was kostete das Ford Modell T im Jahr 1925 in der billigsten Ausführung?|260|Dollar|1908 waren es noch 825 Dollar. Das Fließband machte es billiger.
p_iphone|Was kostete 2007 in den USA das erste iPhone mit 8 Gigabyte?|599|Dollar|Zwei Monate später wurde es 200 Dollar billiger.
p_dynatac|Was kostete 1983 das erste Handy, das man kaufen konnte?|3995|Dollar|Das Motorola DynaTAC wog fast 800 Gramm. Im Bild sein Erfinder Martin Cooper.
p_mikrowelle|Was kostete um 1947 ungefähr der erste Mikrowellenherd?|5000|Dollar|Er war so groß wie ein Kühlschrank und kam in Großküchen.
p_gameboy|Was kostete der Game Boy 1989 in den USA?|90|Dollar|Genau 89,95 Dollar, mit dem Spiel Tetris.
p_burger|Was kostete 1955 ein Hamburger bei McDonald’s?|0.15|Dollar|Die Pommes dazu kosteten 10 Cent.
p_disneyland|Was kostete 1955 der Eintritt ins neue Disneyland für Erwachsene?|1|Dollar|Die Fahrgeschäfte kosteten extra.
p_titanic|Was kostete die teuerste Suite auf der Titanic ungefähr?|870|Pfund|Ein Platz in der dritten Klasse kostete etwa 7 Pfund.
p_a380|Was kostete ein Airbus A380 zuletzt laut Preisliste?|446000000|Dollar|Fluggesellschaften bekamen darauf hohe Rabatte.
p_icon|Was hat das Kreuzfahrtschiff „Icon of the Seas“ ungefähr gekostet?|2000000000|Dollar|Darauf passen mehr als 7000 Gäste.
p_burj2|Was hat der Bau des Burj Khalifa in Dubai ungefähr gekostet?|1500000000|Dollar|Mit 828 Metern ist er das höchste Gebäude der Welt.
p_goldengate|Was hat die Golden Gate Bridge 1937 ungefähr gekostet?|35000000|Dollar|Das Geld kam über Anleihen zusammen, für die Bürger mit ihrem Besitz hafteten.
p_hollywood|Was hat der Hollywood-Schriftzug 1923 ungefähr gekostet?|21000|Dollar|Er war Werbung für Grundstücke und sollte nur anderthalb Jahre stehen.
p_konzerthaus|Wie viel Geld gab es 2025 für einen Nobelpreis?|11000000|Kronen|Das ist rund eine Million Euro. Hier in Stockholm wird er überreicht.
erdbeere|Was kostete 2026 eine Portion Erdbeeren mit Sahne beim Tennis in Wimbledon?|2.85|Pfund|Von 2010 bis 2024 lag der Preis bei 2,50 Pfund.
p_dolby|Wer seinen Oscar verkaufen will, muss ihn zuerst der Academy anbieten. Für wie viel?|1|Dollar|Darum kommen fast nur sehr alte Oscars in den Handel.
p_daytona|Für wie viel wurde 2017 die Rolex Daytona von Paul Newman versteigert?|17800000|Dollar|Auf der Rückseite steht „Drive Carefully Me“, ein Gruß von seiner Frau.
p_whiskyglas|Für wie viel wurde 2023 eine Flasche Macallan-Whisky von 1926 versteigert?|2200000|Pfund|Davon wurden nur 40 Flaschen abgefüllt.
p_gutenberg|Für wie viel wurde 1987 der erste Band einer Gutenberg-Bibel versteigert?|5400000|Dollar|Von rund 180 gedruckten Bibeln gibt es noch 49.
p_leicester|Für wie viel kaufte Bill Gates 1994 ein Notizbuch von Leonardo da Vinci?|30800000|Dollar|Darin stehen in Spiegelschrift Gedanken über Wasser und Mond.
p_schrei|Für wie viel wurde 2012 eine Fassung von Munchs „Der Schrei“ versteigert?|120000000|Dollar|Es gibt vier Fassungen. Nur diese ist in Privatbesitz.
p_lederer|Für wie viel wurde 2025 dieses Bild von Gustav Klimt versteigert?|236000000|Dollar|Das Bildnis der Elisabeth Lederer, sechs Bieter kämpften rund 20 Minuten.
p_weinberg|Für wie viel wurde 1890 dieses Bild von Vincent van Gogh verkauft?|400|Francs|Der rote Weinberg ist eines der ganz wenigen Bilder, die er zu Lebzeiten verkaufte.
p_eagle|Für wie viel wurde 2021 diese 20-Dollar-Goldmünze von 1933 versteigert?|18900000|Dollar|Fast alle Münzen aus diesem Jahr wurden wieder eingeschmolzen.
p_napoleon|Für wie viel wurde 2023 ein Hut von Napoleon versteigert?|1900000|Euro|Er soll über die Jahre etwa 120 solcher Hüte besessen haben.
p_pferd|Für wie viel wurde 2006 das Rennpferd „The Green Monkey“ versteigert?|16000000|Dollar|Es gewann kein einziges Rennen.
p_mastiff|Für wie viel soll 2014 in China eine Tibetdogge verkauft worden sein?|1900000|Dollar|Der Züchter schwärmte, sie habe Löwenblut.
p_db5|Für wie viel wurde 2019 ein Aston Martin DB5 mit der Ausstattung von James Bond versteigert?|6400000|Dollar|Mit drehbaren Nummernschildern und Nebelwerfer.
p_pizza|10.000 Bitcoin zahlte 2010 jemand für zwei Pizzen. Wie viel waren die damals wert?|41|Dollar|Heute wären es Hunderte Millionen.
p_tulpe2|Was kostete 1637 in Holland angeblich eine einzige Zwiebel der Tulpe „Semper Augustus“?|10000|Gulden|Dafür bekam man ein großes Haus an einer Amsterdamer Gracht.
p_roggenbrot|Was kostete am 19. November 1923 in Berlin ein Kilo Roggenbrot?|233000000000|Mark|Im Januar davor waren es noch 163 Mark.
p_kaefer|Was kostete 1955 der günstigste VW Käfer?|3790|Mark|In dem Jahr lief der einmillionste Käfer vom Band.
p_trabant|Was kostete 1985 ein neuer Trabant 601 in der einfachsten Ausführung?|8500|DDR-Mark|Darauf musste man meist über zehn Jahre warten.
p_faberge2|Für wie viel wurde 2025 das „Winterei“ von Fabergé versteigert?|22900000|Pfund|Der Zar schenkte es 1913 seiner Mutter. Im Bild ein anderes Ei.
p_blindenhund|Was kostet ein ausgebildeter Blindenführhund ungefähr?|25000|Euro|In Deutschland zahlt ihn die Krankenkasse.
p_tv|Was kostete 1967 ein Farbfernseher in Deutschland meistens?|2400|Mark|Das waren mehr als zwei durchschnittliche Monatslöhne.
p_zapfsaeule|Was kostete 1970 in Westdeutschland ein Liter Normalbenzin?|0.57|Mark|Mehr als zwei Drittel davon waren Steuern.
p_louvre|Was zahlt man seit Januar 2026 im Louvre, wenn man nicht aus Europa kommt?|32|Euro|Wer aus der EU kommt, zahlt 22 Euro.
panda|Was zahlt ein Zoo meistens im Jahr an China, um zwei Pandas auszuleihen?|1000000|Dollar|Bekommen sie Junge, gehören auch die China.
p_toast|Was kostete 2026 eine einfache Eintrittskarte für den Wiener Opernball?|410|Euro|Eine Loge im Rang kostete 26.000 Euro.
p_vignette|Was kostet die Autobahnvignette für die Schweiz?|40|Franken|Der Preis ist seit 1995 gleich.
p_chiron|Was kostete der Bugatti Chiron 2016 ungefähr, ohne Steuern?|2400000|Euro|Er hat 1500 PS und fährt über 400 km/h.
kolosseum|Was kostete 2026 eine normale Eintrittskarte für das Kolosseum in Rom?|18|Euro|Das Forum Romanum ist auch dabei.
neuschwanstein|Was kostete 2026 der Eintritt in Schloss Neuschwanstein für Erwachsene?|21|Euro|Wer unter 18 ist, kommt umsonst hinein.
banane|Für wie viel wurde 2024 eine Banane versteigert, die mit Klebeband an der Wand hing?|6200000|Dollar|Das Kunstwerk ist von Maurizio Cattelan. Der Käufer hat sie aufgegessen.
mammut|Für wie viel wurde 2017 in Lyon das Skelett eines Mammuts versteigert?|548000|Euro|Der Käufer verkauft Abdichtungen, sein Firmenzeichen ist ein Mammut.
schreibmaschine|Für wie viel wurde 2009 die Schreibmaschine des Autors Cormac McCarthy versteigert?|254500|Dollar|Er hatte sie für 50 Dollar gekauft und darauf „Die Straße“ geschrieben.
trueffel|Was zahlte ein Casinobesitzer 2007 für einen weißen Trüffel von 1,5 Kilo?|330000|Dollar|Ein Hund hatte ihn in der Toskana gefunden.
p_zug|Was kostet ein neuer ICE 3 neo ungefähr?|33000000|Euro|Die Bahn bestellte 30 Züge für rund eine Milliarde. Im Bild der Vorgänger.
`.trim().split('\n').map(z => { const [foto, q, price, unit, why] = z.split('|'); return { foto, q, price: +price, unit, why }; });

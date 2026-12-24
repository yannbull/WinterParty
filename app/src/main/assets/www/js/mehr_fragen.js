// Noch mehr Fragen, ergänzt die Listen aus questions.js und wissen.js. Eine Zeile = eine Frage, Teile mit | getrennt.
// Neue Zeilen immer unten an ihre Liste anfügen, damit sich die Nummern der alten Fragen nicht ändern.
'use strict';

(() => {
  const rows = t => t.trim().split('\n').map(z => z.trim().split('|')), add = (kind, list) => QUESTIONS[kind].push(...list);
  const claims = t => rows(t).map(([q, ok, why]) => [q, ok === 'w', why]), pics = t => t.split(',').map(x => { const i = x.indexOf(' '); return [x.slice(0, i), x.slice(i + 1)]; });

  // --- Frage | richtig | drei falsche ---------------------------------------------------------------------------------
  add('quiz', rows(`
    Wie viele Stunden hat eine Woche?|168|144|172|196
    Welche Farbe hat ein Smaragd?|Grün|Rot|Blau|Gelb
    Wie viele Monate haben 31 Tage?|7|6|5|8
    Wie nennt man ein junges Pferd?|Fohlen|Kalb|Lamm|Ferkel
    Wie heißt ein männliches Schwein?|Eber|Hengst|Widder|Erpel
    Wie heißt eine männliche Ente?|Erpel|Ganter|Gockel|Keiler
    Wie heißt ein männliches Schaf?|Widder|Bulle|Rammler|Hengst
    Woraus macht man Popcorn?|Mais|Weizen|Reis|Hafer
    Woraus macht man Tofu?|Sojabohnen|Kuhmilch|Reis|Kartoffeln
    Woraus macht man Hummus?|Kichererbsen|Linsen|Erbsen|Mais
    Welches Gewürz gilt als das teuerste der Welt?|Safran|Vanille|Zimt|Pfeffer
    Welcher Käse gehört klassisch auf eine Pizza?|Mozzarella|Camembert|Feta|Gouda
    Wie viele Stück sind ein Dutzend?|12|10|6|20
    Wie heißt der Hund von Obelix?|Idefix|Struppi|Rantanplan|Pluto
    In welchem Märchen steht ein Lebkuchenhaus?|Hänsel und Gretel|Rotkäppchen|Dornröschen|Rapunzel
    Bei wie vielen Zwergen lebt Schneewittchen?|7|6|8|9
    Wer schläft im Märchen hundert Jahre?|Dornröschen|Aschenputtel|Frau Holle|Rapunzel
    Wer lässt es im Märchen schneien?|Frau Holle|Der Froschkönig|Rapunzel|Rumpelstilzchen
    Welches Fest feiert man 50 Tage nach Ostern?|Pfingsten|Himmelfahrt|Fronleichnam|Erntedank
    Wann ist Silvester?|31. Dezember|30. Dezember|24. Dezember|1. Januar
    Welche Farbe haben die berühmten Taxis in New York?|Gelb|Schwarz|Weiß|Rot
    Wohin zeigt die Nadel eines Kompasses?|Nach Norden|Zur Sonne|Nach Westen|Zum nächsten Meer
    Welches Tier ist auf dem Wappen von Berlin?|Bär|Adler|Löwe|Pferd
    Welcher Vogel legt seine Eier in fremde Nester?|Kuckuck|Specht|Amsel|Storch
    Welches Tier baut Dämme in Flüssen?|Biber|Fischotter|Bisamratte|Dachs
    Wie viele Flügel hat eine Biene?|4|2|6|8
    Welches Tier ist für seinen Farbwechsel bekannt?|Chamäleon|Krokodil|Blindschleiche|Schildkröte
    Was frisst ein Großer Panda fast nur?|Bambus|Eukalyptus|Fisch|Nüsse
    Was frisst ein Koala?|Eukalyptus|Bambus|Gras|Insekten
    Wie nennt man eine Gruppe von Wölfen?|Rudel|Herde|Schwarm|Rotte
    Wie viele Karten bekommt jeder Spieler beim Skat?|10|8|9|12
    Welche Schachfigur darf am weitesten in alle Richtungen ziehen?|Dame|Turm|Läufer|Springer
    Wie nennt man die Angst vor engen Räumen?|Klaustrophobie|Agoraphobie|Arachnophobie|Akrophobie
    Wovor hat man bei Arachnophobie Angst?|Spinnen|Höhe|Schlangen|Wasser
    Welche Nummer hat die Feuerwehr in Deutschland?|112|110|115|911
    Welche Farbe haben Briefkästen der Deutschen Post?|Gelb|Rot|Blau|Grün
    Welcher Notruf wird so gemorst: drei kurz, drei lang, drei kurz?|SOS|HELP|STOP|NOT
    Welche Sprache hat die meisten Muttersprachler?|Mandarin|Englisch|Spanisch|Hindi
    Was heißt „Ja“ auf Russisch?|Da|Si|Oui|Hai
    Was heißt „Danke“ auf Italienisch?|Grazie|Gracias|Merci|Obrigado
    Was heißt „Guten Tag“ auf Französisch?|Bonjour|Buongiorno|Hola|Merhaba
    Was heißt „Schmetterling“ auf Englisch?|Butterfly|Dragonfly|Firefly|Ladybird
  `));

  add('film', rows(`
    Wer spielt den Terminator?|Arnold Schwarzenegger|Sylvester Stallone|Bruce Willis|Dolph Lundgren
    Wer spielt den Boxer Rocky?|Sylvester Stallone|Mel Gibson|Robert De Niro|Kurt Russell
    Wer spielt John McClane in „Stirb langsam“?|Bruce Willis|Harrison Ford|Nicolas Cage|Kevin Bacon
    Wie heißt der Drache in „Drachenzähmen leicht gemacht“?|Ohnezahn|Smaug|Fuchur|Elliot
    Wie heißt der Glücksdrache in „Die unendliche Geschichte“?|Fuchur|Smaug|Mushu|Grisu
    Wer spielte Winnetou in den Filmen der 60er?|Pierre Brice|Lex Barker|Götz George|Terence Hill
    Wer war der berühmte Filmpartner von Bud Spencer?|Terence Hill|Adriano Celentano|Franco Nero|Clint Eastwood
    In welcher Stadt spielt „Sex and the City“?|New York|Los Angeles|Chicago|Miami
    Welcher Roboter räumt in einem Pixar-Film die Erde auf?|WALL·E|R2-D2|Baymax|Bender
    Welche Farbe hat das Lichtschwert von Darth Vader?|Rot|Blau|Grün|Violett
    Wer spielt Hermine in den „Harry Potter“-Filmen?|Emma Watson|Emma Stone|Keira Knightley|Natalie Portman
    Wer spielt Katniss in „Die Tribute von Panem“?|Jennifer Lawrence|Kristen Stewart|Emma Watson|Shailene Woodley
    Welches Filmtier klettert auf das Empire State Building?|King Kong|Godzilla|Donkey Kong|Der weiße Hai
    Welche Stadt greift Godzilla im ersten Film an?|Tokio|Peking|Seoul|Hongkong
    Wer spielt Mr. Bean?|Rowan Atkinson|John Cleese|Hugh Grant|Ricky Gervais
    Wie heißen die drei Neffen von Donald Duck?|Tick, Trick und Track|Tim, Tom und Ted|Flip, Flap und Flop|Max, Moritz und Paul
    Wie heißt der reiche Onkel von Donald Duck?|Dagobert|Gustav|Daniel|Primus
    Wie heißt der Hund von Micky Maus?|Pluto|Goofy|Struppi|Snoopy
    Aus welchem Film stammt „Ich schau dir in die Augen, Kleines“?|Casablanca|Vom Winde verweht|Citizen Kane|Ben Hur
    Wer führte bei „Der Pate“ Regie?|Francis Ford Coppola|Martin Scorsese|Brian De Palma|Sergio Leone
    Wer führte bei „Das Boot“ Regie?|Wolfgang Petersen|Roland Emmerich|Wim Wenders|Fatih Akin
    Welcher Deutsche drehte „Independence Day“?|Roland Emmerich|Wolfgang Petersen|Tom Tykwer|Werner Herzog
    Wer spielt die Titelrolle in „Lola rennt“?|Franka Potente|Nina Hoss|Diane Kruger|Katja Riemann
    Wie heißt der Wirt, bei dem Homer Simpson sein Bier trinkt?|Moe|Barney|Apu|Lenny
    In welcher Serie kämpfen die Starks gegen die Lannisters?|Game of Thrones|The Witcher|Vikings|Outlander
    Wie heißt das Schweinchen im Film, das Schafe hütet?|Babe|Miss Piggy|Ferkel|Rudi
    Wie heißt der Elefant mit den riesigen Ohren bei Disney?|Dumbo|Benjamin|Babar|Jumbo
    Woher kennt man den Satz „Möge die Macht mit dir sein“?|Star Wars|Star Trek|Matrix|Dune
    Wie heißt das Raumschiff von Captain Kirk?|Enterprise|Galactica|Nostromo|Orion
    Wer spielte „Sissi“ in den Filmen der 50er?|Romy Schneider|Liselotte Pulver|Marlene Dietrich|Hildegard Knef
    Welche Tiere entkommen in „Jurassic Park“?|Dinosaurier|Affen|Löwen|Riesenspinnen
    Wer ist der Erzfeind von Batman mit dem weißen Gesicht?|Joker|Pinguin|Bane|Riddler
  `));

  add('kunst', rows(`
    Wer malte „Guernica“?|Pablo Picasso|Salvador Dalí|Joan Miró|Francisco de Goya
    Wer malte „Das Mädchen mit dem Perlenohrring“?|Jan Vermeer|Rembrandt|Frans Hals|Peter Paul Rubens
    Wer malte „Die Nachtwache“?|Rembrandt|Jan Vermeer|Peter Paul Rubens|Pieter Bruegel
    Wer malte den berühmten „Feldhasen“?|Albrecht Dürer|Lucas Cranach|Hans Holbein|Matthias Grünewald
    Wer malte den „Wanderer über dem Nebelmeer“?|Caspar David Friedrich|Carl Spitzweg|Franz Marc|August Macke
    Wer malte „Der arme Poet“?|Carl Spitzweg|Adolph Menzel|Max Liebermann|Wilhelm Busch
    Welcher Maler ist für seine blauen Pferde bekannt?|Franz Marc|Paul Klee|Max Liebermann|Otto Dix
    Welche Malerin aus Mexiko malte viele Selbstporträts?|Frida Kahlo|Georgia O’Keeffe|Gabriele Münter|Tamara de Lempicka
    Wer schuf die Figur „Der Denker“?|Auguste Rodin|Michelangelo|Donatello|Henry Moore
    In welcher Stadt steht der „David“ von Michelangelo?|Florenz|Rom|Venedig|Mailand
    Wer malte „Das letzte Abendmahl“ in Mailand?|Leonardo da Vinci|Raffael|Michelangelo|Tizian
    Welche Band sang „Satisfaction“?|Rolling Stones|Beatles|The Who|The Kinks
    Wer sang „Purple Rain“?|Prince|Michael Jackson|Lenny Kravitz|George Michael
    Wer sang „Like a Virgin“?|Madonna|Cher|Cyndi Lauper|Whitney Houston
    Wer sang „I Will Always Love You“ im Film „Bodyguard“?|Whitney Houston|Mariah Carey|Céline Dion|Tina Turner
    Wer sang „Atemlos durch die Nacht“?|Helene Fischer|Andrea Berg|Vanessa Mai|Beatrice Egli
    Wer sang „Griechischer Wein“?|Udo Jürgens|Roland Kaiser|Costa Cordalis|Peter Maffay
    Wer sang „Männer“ und „Bochum“?|Herbert Grönemeyer|Marius Müller-Westernhagen|Udo Lindenberg|Klaus Lage
    Welche Band sang „Wind of Change“?|Scorpions|Rammstein|Modern Talking|Alphaville
    Welche Band sang „Westerland“?|Die Ärzte|Die Toten Hosen|Sportfreunde Stiller|Fettes Brot
    Aus welchem Land kommt die Band U2?|Irland|England|Schottland|Australien
    Aus welchem Land kommt die Band AC/DC?|Australien|USA|England|Kanada
    Wer komponierte „Schwanensee“?|Tschaikowski|Strawinsky|Rachmaninow|Dvořák
    Wer komponierte den „Ring des Nibelungen“?|Richard Wagner|Richard Strauss|Giuseppe Verdi|Johannes Brahms
    Wer komponierte „An der schönen blauen Donau“?|Johann Strauss|Franz Schubert|Joseph Haydn|Franz Lehár
    Wer komponierte die Oper „Aida“?|Giuseppe Verdi|Giacomo Puccini|Gioachino Rossini|Georges Bizet
    Wer komponierte die Oper „Carmen“?|Georges Bizet|Giuseppe Verdi|Jacques Offenbach|Charles Gounod
    Wer komponierte den „Boléro“?|Maurice Ravel|Claude Debussy|Erik Satie|Hector Berlioz
    Wer schrieb „Der kleine Prinz“?|Antoine de Saint-Exupéry|Jules Verne|Victor Hugo|Albert Camus
    Wer schrieb „In 80 Tagen um die Welt“?|Jules Verne|H. G. Wells|Karl May|Mark Twain
    Wer schrieb „Winnetou“?|Karl May|James Fenimore Cooper|Jack London|Jules Verne
    Wer schrieb „Die Blechtrommel“?|Günter Grass|Heinrich Böll|Siegfried Lenz|Martin Walser
    Wer schrieb „Buddenbrooks“?|Thomas Mann|Heinrich Mann|Theodor Fontane|Hermann Hesse
    Wer schrieb „Die Physiker“?|Friedrich Dürrenmatt|Max Frisch|Bertolt Brecht|Peter Weiss
    Wer schrieb „Die Dreigroschenoper“?|Bertolt Brecht|Kurt Tucholsky|Georg Büchner|Gerhart Hauptmann
    Wer schrieb „Tintenherz“?|Cornelia Funke|Kerstin Gier|Kirsten Boie|Joanne K. Rowling
    Wer erfand den „Räuber Hotzenplotz“?|Otfried Preußler|Janosch|Paul Maar|James Krüss
    Wer erfand das „Sams“?|Paul Maar|Otfried Preußler|Michael Ende|Max Kruse
  `));

  add('sport', rows(`
    Wie viele Punkte gibt ein Sieg in der Fußball-Bundesliga?|3|2|1|4
    Wie viele Mannschaften spielen in der Bundesliga der Männer?|18|16|20|22
    Welcher Verein spielt in der Allianz Arena?|FC Bayern München|1. FC Nürnberg|VfB Stuttgart|FC Augsburg
    In welcher Stadt spielt Schalke 04?|Gelsenkirchen|Dortmund|Essen|Bochum
    Aus welchem Land kommt Lionel Messi?|Argentinien|Spanien|Brasilien|Uruguay
    Aus welchem Land kommt Cristiano Ronaldo?|Portugal|Spanien|Brasilien|Italien
    Wer schoss die meisten WM-Tore für Deutschland (Stand 2025)?|Miroslav Klose|Gerd Müller|Thomas Müller|Jürgen Klinsmann
    Welcher Fußballer wurde „Der Kaiser“ genannt?|Franz Beckenbauer|Uwe Seeler|Lothar Matthäus|Günter Netzer
    Wer gewann die Fußball-EM der Männer 2024?|Spanien|England|Frankreich|Italien
    Wer gewann die Fußball-WM der Männer 2022?|Argentinien|Frankreich|Kroatien|Brasilien
    In welchem Land war die Fußball-WM der Männer 2010?|Südafrika|Brasilien|Deutschland|Russland
    Wie viele Spieler hat ein Basketballteam auf dem Feld?|5|6|7|4
    Für welches Team spielte Dirk Nowitzki in der NBA?|Dallas Mavericks|Chicago Bulls|Boston Celtics|Miami Heat
    Mit welchem Team wurde Michael Jordan berühmt?|Chicago Bulls|Los Angeles Lakers|New York Knicks|Dallas Mavericks
    Welche Farbe trägt der Führende beim Giro d’Italia?|Rosa|Gelb|Rot|Grün
    Wie heißt ein Unentschieden beim Schach?|Remis|Rochade|Gambit|Matt
    Wie viele Figuren hat jeder am Anfang beim Schach?|16|12|8|20
    Wie lang ist eine Runde auf der Laufbahn im Stadion?|400 Meter|200 Meter|500 Meter|1000 Meter
    Wie heißt der Sport mit Schläger und Federball?|Badminton|Squash|Tennis|Padel
    Auf welchem Belag spielt man bei den French Open?|Sand|Rasen|Hartplatz|Teppich
    Wie oft gewann Steffi Graf das Einzel in Wimbledon?|7-mal|5-mal|3-mal|9-mal
    Welcher Sport gehört zur Vierschanzentournee?|Skispringen|Biathlon|Rodeln|Langlauf
    Wo findet das Neujahrsspringen statt?|Garmisch-Partenkirchen|Oberstdorf|Innsbruck|Bischofshofen
    In welcher Sportart gewann Katarina Witt Gold?|Eiskunstlauf|Ski alpin|Turnen|Eisschnelllauf
    In welcher Sportart war Magdalena Neuner erfolgreich?|Biathlon|Skispringen|Rodeln|Curling
    In welcher Sportart war Muhammad Ali Weltmeister?|Boxen|Ringen|Judo|Basketball
    Wie viele Spieler hat ein Rugbyteam im klassischen Rugby Union?|15|11|9|18
    In welchem Sport gibt es „Birdie“ und „Eagle“?|Golf|Badminton|Darts|Segeln
    In welcher Stadt steht das Stadion Old Trafford?|Manchester|London|Liverpool|Leeds
    Mit welcher Insel verbindet man den berühmtesten Ironman?|Hawaii|Mallorca|Kreta|Bali
    Aus welchem Land kommt Taekwondo?|Korea|Japan|China|Thailand
    Wie viele Sätze braucht ein Mann in Wimbledon zum Sieg?|3|2|4|5
    Wer gewann 2008 bei Olympia achtmal Gold im Schwimmen?|Michael Phelps|Ian Thorpe|Mark Spitz|Paul Biedermann
  `));

  add('natur', rows(`
    Welches chemische Zeichen hat Silber?|Ag|Si|Au|Sb
    Welches chemische Zeichen hat Kohlenstoff?|C|K|Ko|Co
    Wie heißt Kochsalz in der Chemie?|Natriumchlorid|Kaliumnitrat|Kalziumcarbonat|Natriumhydroxid
    Welches Element ist das leichteste?|Wasserstoff|Helium|Lithium|Sauerstoff
    Wie nennt man es, wenn ein Gas flüssig wird?|Kondensieren|Schmelzen|Gefrieren|Verdampfen
    Welches Organ filtert das Blut und bildet Urin?|Niere|Leber|Milz|Magen
    Welches Organ stellt Insulin her?|Bauchspeicheldrüse|Leber|Schilddrüse|Milz
    Wo im Körper sitzt der kleinste Knochen?|Im Ohr|In der Nase|Im Finger|Im Zeh
    Wie viele Zähne hat ein vollständiges Milchgebiss?|20|24|28|16
    Welcher Teil des Auges ist farbig?|Iris|Pupille|Netzhaut|Linse
    Wie viele Chromosomen hat eine normale Körperzelle?|46|23|48|64
    Was bringen rote Blutkörperchen durch den Körper?|Sauerstoff|Zucker|Hormone|Vitamine
    Welches Vitamin steckt besonders in Zitrusfrüchten?|Vitamin C|Vitamin D|Vitamin B12|Vitamin K
    Welche Krankheit kommt von zu wenig Vitamin C?|Skorbut|Rachitis|Malaria|Gicht
    Welches Säugetier legt Eier?|Schnabeltier|Fledermaus|Delfin|Känguru
    Welcher Vogel ist der größte der Welt?|Strauß|Emu|Kondor|Albatros
    Welcher Vogel hämmert Höhlen in Bäume?|Specht|Kuckuck|Storch|Lerche
    Wie heißt das Nest eines Eichhörnchens?|Kobel|Horst|Bau|Wabe
    Welcher Stern ist der Erde am nächsten?|Die Sonne|Proxima Centauri|Sirius|Der Polarstern
    Wie heißt unsere Galaxie?|Milchstraße|Andromeda|Orion|Kassiopeia
    Welcher Planet hat den Großen Roten Fleck?|Jupiter|Mars|Saturn|Venus
    Was sorgt vor allem für Ebbe und Flut?|Der Mond|Der Wind|Vulkane|Der Regen
    Wie lange braucht der Mond für eine Runde um die Erde?|Etwa 27 Tage|Etwa 7 Tage|Einen Tag|Ein Jahr
    Was misst man in Lichtjahren?|Entfernung|Zeit|Helligkeit|Gewicht
    In welcher Einheit misst man die Frequenz?|Hertz|Volt|Ampere|Joule
    In welcher Einheit misst man die Stromstärke?|Ampere|Volt|Hertz|Pascal
    In welcher Einheit gibt man Lautstärke an?|Dezibel|Lux|Pascal|Kelvin
    Wie viel ist 12 mal 12?|144|124|132|156
    Wie viel Grad haben die Winkel im Dreieck zusammen?|180|360|90|270
    Wie heißt die längste Seite im rechtwinkligen Dreieck?|Hypotenuse|Kathete|Tangente|Diagonale
    Welche Zahl ist die kleinste Primzahl?|2|1|3|0
    Wie viele Nullen hat eine Milliarde?|9|6|8|12
    Wer erfand das Dynamit?|Alfred Nobel|Thomas Edison|Nikola Tesla|James Watt
    Wer verbesserte die Dampfmaschine entscheidend?|James Watt|Rudolf Diesel|Gottlieb Daimler|Isaac Newton
    Wer entdeckte die Röntgenstrahlen?|Wilhelm Conrad Röntgen|Robert Koch|Max Planck|Otto Hahn
  `));

  add('welt', rows(`
    Wie heißt die Hauptstadt von Dänemark?|Kopenhagen|Aarhus|Oslo|Malmö
    Wie heißt die Hauptstadt von Griechenland?|Athen|Thessaloniki|Sparta|Heraklion
    Wie heißt die Hauptstadt von Ungarn?|Budapest|Bukarest|Debrecen|Belgrad
    Wie heißt die Hauptstadt von Rumänien?|Bukarest|Budapest|Sofia|Temeswar
    Wie heißt die Hauptstadt von Tschechien?|Prag|Brünn|Pilsen|Bratislava
    Wie heißt die Hauptstadt von Kroatien?|Zagreb|Split|Dubrovnik|Ljubljana
    Wie heißt die Hauptstadt von Neuseeland?|Wellington|Auckland|Christchurch|Sydney
    Wie heißt die Hauptstadt von Südkorea?|Seoul|Busan|Pjöngjang|Tokio
    Wie heißt die Hauptstadt von Argentinien?|Buenos Aires|Montevideo|Santiago|Córdoba
    Wie heißt die Hauptstadt von Marokko?|Rabat|Casablanca|Marrakesch|Fès
    Wie heißt die Hauptstadt von Kuba?|Havanna|Santo Domingo|San Juan|Kingston
    Wie heißt die Hauptstadt von Island?|Reykjavik|Akureyri|Tórshavn|Nuuk
    Wie heißt die Hauptstadt von Baden-Württemberg?|Stuttgart|Karlsruhe|Mannheim|Freiburg
    Wie heißt die Hauptstadt von Sachsen?|Dresden|Leipzig|Chemnitz|Magdeburg
    Wie heißt die Hauptstadt von Rheinland-Pfalz?|Mainz|Koblenz|Trier|Wiesbaden
    Wie heißt die Hauptstadt von Schleswig-Holstein?|Kiel|Lübeck|Flensburg|Hamburg
    Wie heißt die Hauptstadt von Mecklenburg-Vorpommern?|Schwerin|Rostock|Stralsund|Greifswald
    Wie heißt die Hauptstadt von Brandenburg?|Potsdam|Cottbus|Berlin|Oranienburg
    Wie heißt die Hauptstadt von Nordrhein-Westfalen?|Düsseldorf|Köln|Dortmund|Essen
    Wie heißt die Hauptstadt von Thüringen?|Erfurt|Weimar|Jena|Gera
    Welcher Kanal verbindet Mittelmeer und Rotes Meer?|Suezkanal|Panamakanal|Ärmelkanal|Nord-Ostsee-Kanal
    Welcher Berg ist der höchste in Afrika?|Kilimandscharo|Mount Kenia|Tafelberg|Toubkal
    Welcher Fluss fließt durch Wien?|Donau|Inn|Moldau|Rhein
    Welcher Fluss fließt durch Prag?|Moldau|Donau|Weichsel|Oder
    Welcher Fluss fließt durch Rom?|Tiber|Po|Arno|Etsch
    Welche Stadt liegt auf zwei Kontinenten?|Istanbul|Kairo|Moskau|Athen
    In welchem Land liegt Timbuktu?|Mali|Niger|Tschad|Sudan
    Welche Währung hat Polen?|Złoty|Euro|Krone|Forint
    Welche Währung hat Ungarn?|Forint|Euro|Krone|Leu
    Welche Insel ist die größte der Welt?|Grönland|Madagaskar|Borneo|Neuguinea
    Welches Gebirge liegt zwischen Frankreich und Spanien?|Pyrenäen|Alpen|Karpaten|Apennin
    Welcher Vulkan liegt auf Sizilien?|Ätna|Vesuv|Teide|Hekla
    In welchem Meer liegen die Malediven?|Indischer Ozean|Pazifik|Atlantik|Mittelmeer
    Aus welchem Land kommt der Gouda?|Niederlande|Schweiz|Frankreich|Dänemark
    Wie heißt der höchste Berg Deutschlands?|Zugspitze|Watzmann|Brocken|Feldberg
  `));

  add('geschichte', rows(`
    Wer war der erste römische Kaiser?|Augustus|Julius Caesar|Nero|Marc Aurel
    Wer zog mit Elefanten über die Alpen?|Hannibal|Alexander der Große|Julius Caesar|Dschingis Khan
    Wer eroberte in der Antike ein Reich bis nach Indien?|Alexander der Große|Hannibal|Nero|Perikles
    In welcher Stadt steht die Akropolis?|Athen|Sparta|Rom|Istanbul
    Wo fanden die Olympischen Spiele der Antike statt?|Olympia|Athen|Sparta|Troja
    Welche Schrift benutzten die alten Ägypter?|Hieroglyphen|Runen|Kyrillisch|Blindenschrift
    Welche Schriftzeichen benutzten die Wikinger?|Runen|Hieroglyphen|Keilschrift|Noten
    Wer wurde im Jahr 800 in Rom zum Kaiser gekrönt?|Karl der Große|Otto der Große|Friedrich Barbarossa|Heinrich IV.
    Wessen Beiname bedeutet „Rotbart“?|Friedrich Barbarossa|Karl der Kahle|Heinrich der Löwe|Richard Löwenherz
    Welcher König hatte sechs Ehefrauen?|Heinrich VIII.|Ludwig XIV.|Karl I.|Richard Löwenherz
    Welche Französin führte Truppen an und wurde 1431 verbrannt?|Jeanne d’Arc|Marie Antoinette|Maria Stuart|Madame Pompadour
    Wessen Flotte umsegelte als erste die Welt?|Ferdinand Magellan|Christoph Kolumbus|James Cook|Leif Eriksson
    Wer fand den Seeweg um Afrika nach Indien?|Vasco da Gama|Marco Polo|Francis Drake|Hernán Cortés
    Welcher Händler aus Venedig reiste nach China?|Marco Polo|Vasco da Gama|Amerigo Vespucci|Casanova
    Wer wurde „Eiserner Kanzler“ genannt?|Otto von Bismarck|Paul von Hindenburg|Gustav Stresemann|Konrad Adenauer
    Wer war der letzte deutsche Kaiser?|Wilhelm II.|Wilhelm I.|Friedrich III.|Franz Joseph I.
    In welcher Stadt war 1914 das Attentat vor dem Ersten Weltkrieg?|Sarajevo|Wien|Belgrad|Budapest
    Wie hieß die deutsche Republik ab 1919?|Weimarer Republik|Bonner Republik|Berliner Republik|Frankfurter Republik
    Wer legte 1944 die Bombe gegen Hitler?|Claus von Stauffenberg|Hans Scholl|Dietrich Bonhoeffer|Oskar Schindler
    Zu welcher Gruppe gehörte Sophie Scholl?|Weiße Rose|Rote Kapelle|Kreisauer Kreis|Schwarze Hand
    Wer schrieb im Versteck in Amsterdam ein Tagebuch?|Anne Frank|Sophie Scholl|Edith Stein|Hannah Arendt
    Wer regierte Großbritannien ab 1940 im Krieg?|Winston Churchill|Neville Chamberlain|Margaret Thatcher|Tony Blair
    Wie nannte man die Flugzeuge der Berliner Luftbrücke?|Rosinenbomber|Zuckerflieger|Kohlenvögel|Brotmaschinen
    Welcher Kanzler kniete 1970 in Warschau nieder?|Willy Brandt|Helmut Schmidt|Ludwig Erhard|Helmut Kohl
    Wer war Bundeskanzler bei der Wiedervereinigung?|Helmut Kohl|Gerhard Schröder|Helmut Schmidt|Willy Brandt
    Wer führte die DDR von 1971 bis 1989?|Erich Honecker|Walter Ulbricht|Erich Mielke|Lothar de Maizière
    Wer sagte 1963 „Ich bin ein Berliner“?|John F. Kennedy|Ronald Reagan|Charles de Gaulle|Willy Brandt
    Wer hielt die Rede „I have a dream“?|Martin Luther King|Malcolm X|Barack Obama|Nelson Mandela
    Welcher US-Präsident kämpfte im Bürgerkrieg gegen die Sklaverei?|Abraham Lincoln|George Washington|Theodore Roosevelt|Thomas Jefferson
    Wer wurde mit „Glasnost“ und „Perestroika“ bekannt?|Michail Gorbatschow|Leonid Breschnew|Nikita Chruschtschow|Josef Stalin
    Wie hieß der Bund der Handelsstädte im Norden?|Hanse|Zunft|Limes|Rütli
    Welches Volk baute Machu Picchu?|Inka|Maya|Azteken|Apachen
  `));

  // --- Behauptung | w oder f | Erklärung ---------------------------------------------------------------------------------
  add('wahr', claims(`
    Flamingos sind rosa, weil sie bestimmte Krebse und Algen fressen.|w|Ohne dieses Futter werden sie blass.
    Teilt man einen Regenwurm, leben beide Hälften weiter.|f|Höchstens das vordere Stück kann überleben.
    Goldfische vergessen alles nach drei Sekunden.|f|Sie können sich Dinge monatelang merken.
    Katzen können Süßes nicht schmecken.|w|Ihnen fehlt der Sinn dafür.
    Stiere werden von der Farbe Rot wütend.|f|Sie reagieren auf die Bewegung des Tuchs.
    Bei Seepferdchen bringen die Männchen die Jungen zur Welt.|w|Sie tragen die Eier in einer Bauchtasche.
    Eine Blindschleiche ist eine Schlange.|f|Sie ist eine Echse ohne Beine.
    Koalas sind Bären.|f|Sie sind Beuteltiere.
    Ausgewachsene Elefanten können nicht springen.|w|Ihre Beine sind dafür nicht gebaut.
    Maulwürfe sind völlig blind.|f|Sie können zumindest Hell und Dunkel unterscheiden.
    Quallen haben kein Gehirn.|w|Sie haben nur ein Netz aus Nerven.
    Faultiere klettern nur etwa einmal pro Woche zum Klo vom Baum.|w|Die übrige Zeit hängen sie oben.
    Haare und Nägel wachsen nach dem Tod weiter.|f|Die Haut zieht sich zurück, das täuscht.
    Lesen bei wenig Licht macht die Augen für immer kaputt.|f|Es strengt sie nur vorübergehend an.
    Das Herz sitzt ganz links in der Brust.|f|Es liegt fast in der Mitte, nur etwas nach links.
    Zähne sind Knochen.|f|Sie bestehen vor allem aus Zahnschmelz und Zahnbein.
    Eineiige Zwillinge haben die gleichen Fingerabdrücke.|f|Auch ihre sind verschieden.
    Verschluckter Kaugummi bleibt sieben Jahre im Magen.|f|Er wird einfach wieder ausgeschieden.
    Weiße Schokolade enthält Kakaobutter.|w|Nur die braune Kakaomasse fehlt.
    Fensterglas ist eine Flüssigkeit und fließt ganz langsam.|f|Glas ist ein fester Stoff.
    Auf dem Mond wiegt man nur etwa ein Sechstel.|w|Der Mond zieht viel schwächer an als die Erde.
    Der höchste bekannte Vulkan im Sonnensystem steht auf dem Mars.|w|Er heißt Olympus Mons und ist über 20 Kilometer hoch.
    Der Saturn ist der einzige Planet mit Ringen.|f|Auch Jupiter, Uranus und Neptun haben welche.
    Aus dem Weltall gesehen ist die Sonne weiß.|w|Gelb wirkt sie erst durch unsere Luft.
    Ein Blitz ist heißer als die Oberfläche der Sonne.|w|Er erreicht rund 30.000 Grad.
    Zwischen Russland und den USA liegen an einer Stelle keine fünf Kilometer.|w|Dort liegen zwei Inseln in der Beringstraße.
    Der Schiefe Turm von Pisa wurde absichtlich schief gebaut.|f|Der weiche Boden gab nach.
    Mit „handy“ meinen Engländer ein Mobiltelefon.|f|Auf Englisch heißt „handy“ praktisch.
    In Schweden gibt es ein Hotel aus Eis und Schnee.|w|Es wird jeden Winter neu gebaut.
    In Japan essen viele an Weihnachten frittiertes Hähnchen.|w|Das kommt von einer Werbung aus den 70ern.
    In Nordnorwegen geht die Sonne im Hochsommer wochenlang nicht unter.|w|Das nennt man Mitternachtssonne.
    Schnee kann auch bei knapp über null Grad fallen.|w|Die Flocken schmelzen nicht sofort.
    Karotten enthalten einen Stoff, aus dem der Körper Vitamin A macht.|w|Es ist das Beta-Carotin.
    Vom Schielen bleiben die Augen für immer stehen.|f|Das ist nur ein alter Spruch.
  `));

  add('stimmt', claims(`
    In „Harry Potter“ liegt Hogwarts in Schottland.|w|So hat es Joanne K. Rowling festgelegt.
    Der „Star Wars“-Film von 1977 ist Episode I.|f|Er ist Episode IV.
    In „Casablanca“ sagt jemand wörtlich: „Spiel es noch einmal, Sam.“|f|Der Satz fällt so nie.
    „Shrek“ gewann den ersten Oscar für den besten animierten Film.|w|Das war im Jahr 2002.
    Daniel Craig spielte James Bond in fünf Filmen.|w|Der letzte war „Keine Zeit zu sterben“.
    Die Filme von „Der Herr der Ringe“ wurden in Neuseeland gedreht.|w|Viele Drehorte kann man besuchen.
    Bart Simpson ist jünger als seine Schwester Lisa.|f|Bart ist zehn, Lisa acht.
    Donald Duck trägt normalerweise eine Hose.|f|Er trägt nur Matrosenhemd und Mütze.
    Obelix ist als Kind in den Zaubertrank gefallen.|w|Darum bekommt er heute keinen mehr.
    Der Pumuckl wohnt beim Schreinermeister Eder.|w|Er blieb dort an einem Leimtopf kleben.
    Ein Fußballtor ist mehr als sieben Meter breit.|w|Es sind 7,32 Meter.
    Beim Einwurf im Fußball kann man im Abseits stehen.|f|Direkt nach einem Einwurf gibt es kein Abseits.
    Beim Volleyball darf man den Ball mit dem Fuß spielen.|w|Erlaubt ist der ganze Körper.
    Ein geschmetterter Federball ist schneller als ein Tennisball.|w|Der Rekord liegt bei über 400 km/h.
    Beim Judo sind Schläge und Tritte erlaubt.|f|Es geht um Würfe und Haltegriffe.
    Frauen durften schon 1896 bei Olympia starten.|f|Erst vier Jahre später waren sie dabei.
    Ein Handballspiel dauert zweimal 30 Minuten.|w|Dazwischen gibt es eine Pause.
    Ein Puck beim Eishockey besteht aus Gummi.|w|Er wird vor dem Spiel gekühlt.
    Ludwig van Beethoven wurde in Bonn geboren.|w|Im Jahr 1770.
    Johann Sebastian Bach hatte 20 Kinder.|w|Nur zehn davon wurden erwachsen.
    Ein Klavier hat mehr schwarze als weiße Tasten.|f|Es sind 36 schwarze und 52 weiße.
    ABBA gewann den Grand Prix mit „Waterloo“.|w|Das war 1974.
    Elvis Presley war als Soldat in Deutschland.|w|Er war in Hessen stationiert.
    Die Mona Lisa hat kräftige Augenbrauen.|f|Man sieht bei ihr gar keine.
    Astrid Lindgren war Norwegerin.|f|Sie war Schwedin.
    Sherlock Holmes hat wirklich gelebt.|f|Arthur Conan Doyle hat ihn erfunden.
    Die Brüder Grimm haben ihre Märchen alle selbst erfunden.|f|Sie haben sie vor allem gesammelt und bearbeitet.
    Auf hohen Bergen kocht Wasser schon unter 100 Grad.|w|Dort ist der Luftdruck niedriger.
    Ein Kilo Federn ist leichter als ein Kilo Eisen.|f|Beides wiegt genau ein Kilo.
    Der rechte Lungenflügel ist größer als der linke.|w|Links braucht das Herz Platz.
    Pluto zählt heute als Planet.|f|Seit 2006 ist er ein Zwergplanet.
    Ein Tag auf dem Mars ist fast so lang wie auf der Erde.|w|Er dauert rund 40 Minuten länger.
    Die Donau mündet ins Mittelmeer.|f|Sie mündet ins Schwarze Meer.
    Am Bodensee liegen drei Länder.|w|Deutschland, Österreich und die Schweiz.
    Hamburg hat mehr Brücken als Venedig.|w|Es sind weit über 2000.
    Spanien hat eine Landgrenze zu Marokko.|w|Bei den Städten Ceuta und Melilla.
    Köln ist die Hauptstadt von Nordrhein-Westfalen.|f|Das ist Düsseldorf.
    Die Titanic sank auf ihrer ersten Reise mit Passagieren.|w|Sie war auf dem Weg nach New York.
    Napoleon war für seine Zeit auffallend klein.|f|Er war etwa so groß wie der Durchschnitt.
    Kolumbus glaubte, er sei in Asien gelandet.|w|Darum nannte er die Menschen dort Indianer.
    Julius Caesar wurde ermordet.|w|An den Iden des März im Jahr 44 vor Christus.
    Die Pyramiden von Gizeh wurden von den Römern gebaut.|f|Die alten Ägypter bauten sie lange vorher.
  `));

  // --- Schätzfragen: Frage | Lösung | kleinster | größter Wert | Schritt | Einheit ------------------------------------------
  add('schaetz', rows(`
    Wie viele Stufen führen auf den Südturm des Kölner Doms?|533|0|1500|1|
    Wie hoch ist der Burj Khalifa in Dubai?|828|100|1500|1|m
    Wie hoch ist der Berliner Fernsehturm?|368|50|800|1|m
    Wie hoch ist der Großglockner, gerundet?|3800|1000|7000|10|m
    Wie lang ist der Nil ungefähr?|6650|0|12000|50|km
    Wie lang ist die Elbe, gerundet?|1090|0|3000|10|km
    Wie tief ist das Meer an der tiefsten Stelle, gerundet?|11000|0|25000|100|m
    Wie viele Millionen Menschen leben in Deutschland ungefähr?|84|20|200|1|Mio.
    Wie viele Millionen Menschen leben in Österreich ungefähr?|9|1|40|1|Mio.
    In welchem Jahr wurde Mozart geboren?|1756|1600|1900|1|
    In welchem Jahr kam der erste „Harry Potter“-Film ins Kino?|2001|1980|2020|1|
    In welchem Jahr wurde Google gegründet?|1998|1970|2020|1|
    In welchem Jahr lief „Wetten, dass ..?“ zum ersten Mal?|1981|1950|2010|1|
    In welchem Jahr wurde die Firma Lego gegründet?|1932|1850|2000|1|
    Wie schnell ist der Schall in der Luft ungefähr?|1235|100|5000|5|km/h
    Wie viel wiegt ein Fußball höchstens nach den Regeln?|450|100|1000|5|g
    Wie breit ist ein Fußballtor?|732|300|1500|1|cm
    Wie hoch hängt ein Basketballkorb?|305|150|600|1|cm
    Wie viele Buchstaben hat das griechische Alphabet?|24|10|60|1|
    Wie viele Zähne hat ein ausgewachsener Hund normalerweise?|42|10|80|1|
    Wie viele Tage ist eine Katze ungefähr trächtig?|65|10|200|1|Tage
    Wie viele Karten hat das klassische Uno-Spiel?|108|40|250|1|
    Wie viele Felder hat ein Monopoly-Brett am Rand?|40|10|100|1|
    Wie viele Augen hat ein normaler Würfel insgesamt?|21|6|60|1|
    Wie weit ist es von Berlin nach München, Luftlinie gerundet?|500|50|1500|10|km
    Wie weit ist es von Berlin nach New York, Luftlinie gerundet?|6390|1000|15000|10|km
    Wie viele Bundesstaaten haben die USA?|50|10|120|1|
    Was ist die höchste je gemessene Lufttemperatur, gerundet?|57|20|100|1|°C
    Wie groß ist die Fläche von Deutschland, gerundet?|358000|50000|1000000|1000|km²
    Wie viele Stufen hat der Eiffelturm bis ganz oben?|1665|200|5000|5|
    Wie alt wurde Königin Elisabeth II.?|96|50|120|1|Jahre
    Wie alt wurde Mozart?|35|15|100|1|Jahre
    Wie lang ist der Gotthard-Basistunnel, gerundet?|57|5|150|1|km
    Wie lang ist die Golden Gate Bridge, gerundet?|2740|500|8000|10|m
    Wie viele Stockwerke hat das Empire State Building?|102|20|250|1|
    Wie viele Sterne hat die Flagge der Europäischen Union?|12|4|50|1|
  `).map(([q, ...v]) => [q, ...v.slice(0, 4).map(Number), v[4]]));

  // --- Welches Jahr?: Frage | Jahr (immer vier Ziffern) ---------------------------------------------------------------------
  add('jahre', rows(`
    Wann starb Johann Wolfgang von Goethe?|1832
    Wann wurde Ludwig van Beethoven geboren?|1770
    Wann wurde Johann Sebastian Bach geboren?|1685
    Wann wurde das Deutsche Kaiserreich gegründet?|1871
    Wann endete der Dreißigjährige Krieg?|1648
    Wann wurde Deutschland wiedervereinigt?|1990
    Wann zerbrach die Raumfähre „Challenger“ beim Start?|1986
    Wann kam das Weltraumteleskop Hubble ins All?|1990
    Wann wurde Elisabeth II. gekrönt?|1953
    Wann starb Elisabeth II.?|2022
    Wann wurde John Lennon erschossen?|1980
    Wann starb Freddie Mercury?|1991
    Wann war das Woodstock-Festival?|1969
    Wann fand das große Konzert „Live Aid“ statt?|1985
    Wann kam „E. T.“ ins Kino?|1982
    Wann kam der erste „Herr der Ringe“-Film von Peter Jackson ins Kino?|2001
    Wann kam der erste „Avatar“-Film ins Kino?|2009
    Wann kam „Findet Nemo“ in den USA ins Kino?|2003
    Wann startete Wikipedia?|2001
    Wann wurde Google gegründet?|1998
    Wann wurde Amazon gegründet?|1994
    Wann erschien der Game Boy in Japan?|1989
    Wann war die erste Fußball-WM der Männer?|1930
    Wann war die erste offizielle Fußball-WM der Frauen?|1991
    Wann gewann Boris Becker zum ersten Mal Wimbledon?|1985
    Wann wurde Michael Schumacher zum ersten Mal Formel-1-Weltmeister?|1994
    Wann fanden die Olympischen Sommerspiele in Berlin statt?|1936
    Wann war der große Börsenkrach in New York?|1929
    Wann wurde Donald Trump zum ersten Mal zum US-Präsidenten gewählt?|2016
    Wann wurde Joseph Ratzinger zum Papst gewählt?|2005
    Wann war der verheerende Tsunami im Indischen Ozean?|2004
    Wann endete der Vietnamkrieg?|1975
    Wann war die Oktoberrevolution in Russland?|1917
    Wann wurde Mahatma Gandhi erschossen?|1948
    Wann wurde Martin Luther King erschossen?|1968
    Wann gewann ABBA den Grand Prix?|1974
  `).map(([q, y]) => [q, +y]));

  // --- Früher oder später: Zeichen | Name | Jahr ------------------------------------------------------------------------------
  add('zeit', rows(`
    🌎|Kolumbus erreicht Amerika|1492
    🔭|Galilei entdeckt vier Jupitermonde|1610
    👖|Patent für die Jeans mit Nieten|1873
    💡|Glühbirne von Thomas Edison|1879
    🥤|Coca-Cola|1886
    🗽|Freiheitsstatue in New York|1886
    🦴|Röntgenstrahlen werden entdeckt|1895
    🧴|Nivea-Creme|1911
    🍬|Die Firma Haribo|1920
    💉|Penicillin wird entdeckt|1928
    🧬|Der Bau der DNA wird entschlüsselt|1953
    🎤|Erster Eurovision Song Contest|1956
    👨‍🚀|Erster Mensch im Weltall|1961
    🎸|Erste Single der Beatles „Love Me Do“|1962
    ❤️|Erste Herztransplantation|1967
    🛫|Erster Flug der Concorde|1969
    📧|Erste E-Mail|1971
    🍟|Erstes McDonald’s in Deutschland|1971
    🕹️|Videospiel „Pac-Man“|1980
    🖥️|Erster Macintosh von Apple|1984
    🌐|Die erste Website|1991
    🔎|Google|1998
    🎵|Erster iPod|2001
    👍|Facebook|2004
    📲|WhatsApp|2009
  `).map(([e, n, y]) => [e, n, +y]));

  // --- Bilder für „Was ist das?“ und Memory ------------------------------------------------------------------------------------
  add('bild', pics('🐘 Elefant,🦒 Giraffe,⏰ Wecker,☂️ Regenschirm,🍌 Banane,🍓 Erdbeere,🍉 Wassermelone,🌵 Kaktus,🚲 Fahrrad,🚗 Auto,⛵ Segelboot,🎻 Geige,✂️ Schere,🔑 Schlüssel,🦋 Schmetterling,🐬 Delfin,🐎 Pferd,🐄 Kuh,🌻 Sonnenblume,🍔 Burger,👑 Krone,📷 Kamera'));

  // --- Entweder oder: Frage | was man sieht | richtig | falsch | Erklärung -----------------------------------------------------------
  const right = 'Wie schreibt man es richtig?', flag = 'Welche Flagge ist das?';
  add('entweder', rows(`
    ${right}|ziemlich oder ziehmlich?|ziemlich|ziehmlich|Ohne h
    ${right}|Adresse oder Addresse?|Adresse|Addresse|Nur ein d, anders als im Englischen
    ${right}|Interesse oder Intresse?|Interesse|Intresse|Mit drei e
    ${right}|Paket oder Packet?|Paket|Packet|Ohne c
    ${right}|Karussell oder Karusell?|Karussell|Karusell|Mit zwei s und zwei l
    ${right}|brilliant oder brillant?|brillant|brilliant|Das zweite i gibt es nur im Englischen
    ${right}|Dilettant oder Dilletant?|Dilettant|Dilletant|Ein l und zwei t
    ${right}|Satelit oder Satellit?|Satellit|Satelit|Mit zwei l
    ${right}|am Besten oder am besten?|am besten|am Besten|Hier schreibt man es klein
    ${right}|wiederspiegeln oder widerspiegeln?|widerspiegeln|wiederspiegeln|Ohne ie, denn es heißt „gegen“
    ${right}|skurril oder skuril?|skurril|skuril|Mit zwei r
    Welcher Fluss ist länger?|Donau oder Rhein?|Donau|Rhein|Sie ist mehr als doppelt so lang
    Welches Land ist größer?|Deutschland oder Frankreich?|Frankreich|Deutschland|Deutschland hat aber mehr Einwohner
    Welches Land hat mehr Einwohner?|Kanada oder Polen?|Kanada|Polen|Kanada hat rund 40 Millionen
    Welcher Planet ist größer?|Erde oder Venus?|Erde|Venus|Aber nur ein kleines bisschen
    Welche Stadt liegt weiter östlich?|Berlin oder Rom?|Berlin|Rom|Das glaubt man kaum
    Was ist älter?|Stonehenge oder Kolosseum?|Stonehenge|Kolosseum|Stonehenge ist rund 2500 Jahre älter
    Wer wurde früher geboren?|Mozart oder Beethoven?|Mozart|Beethoven|Mozart ist 14 Jahre älter
    Welcher Berg ist höher?|Zugspitze oder Großglockner?|Großglockner|Zugspitze|Er ist rund 800 Meter höher
    Welches Meer ist salziger?|Ostsee oder Mittelmeer?|Mittelmeer|Ostsee|In die Ostsee fließt viel Süßwasser
    Was ist bei gleicher Größe schwerer?|Blei oder Gold?|Gold|Blei|Gold ist fast doppelt so schwer
    Wer malte die Seerosen?|Monet oder Manet?|Monet|Manet|Claude Monet hatte sie im eigenen Garten
    Was ist die Hauptstadt der Niederlande?|Amsterdam oder Den Haag?|Amsterdam|Den Haag|Die Regierung sitzt aber in Den Haag
    ${flag}|!v,#002b7f,#fcd116,#ce1126|Rumänien|Belgien|Bei Belgien ist der linke Streifen schwarz
    ${flag}|!v,#009246,#fff,#ce2b37|Italien|Ungarn|Ungarns Streifen liegen waagerecht
    ${flag}|!v,#0055a4,#fff,#ef4135|Frankreich|Niederlande|Die Streifen der Niederlande liegen waagerecht
    ${flag}|!h,#ed2939,#fff,#ed2939|Österreich|Dänemark|Dänemark hat ein weißes Kreuz auf Rot
    ${flag}|!h,#0057b7,#ffd700|Ukraine|Schweden|Schweden hat ein gelbes Kreuz auf Blau
    ${flag}|!h,#fff,#0039a6,#d52b1e|Russland|Slowakei|Auf der Flagge der Slowakei ist noch ein Wappen
    ${flag}|!v,#008751,#fff,#008751|Nigeria|Irland|Bei Irland ist der rechte Streifen orange
  `));

  // --- Ich bin …: Satz, dann zehn Begriffe vom schwierigsten zum einfachsten, + passt, - passt nicht ----------------------------------
  add('ichbin', rows(`
    Ich bin eine Stadt in Italien|+Bergamo|-Lugano|+Triest|-Nizza|+Verona|-Split|+Bologna|-Marseille|-Barcelona|+Rom
    Ich bin ein Lied von Michael Jackson|+Human Nature|-Careless Whisper|+Smooth Criminal|-Purple Rain|+Black or White|-Like a Prayer|-Super Freak|+Beat It|-Dancing Queen|+Thriller
    Ich bin eine Apfelsorte|+Topaz|-Conference|+Elstar|-Williams Christ|+Boskop|-Sieglinde|+Jonagold|-Linda|-Merlot|+Granny Smith
    Ich bin eine Rebsorte für Wein|+Trollinger|-Elstar|+Silvaner|-Grappa|+Merlot|-Ouzo|+Spätburgunder|-Cidre|-Pils|+Riesling
    Ich bin ein griechischer Buchstabe|+Omikron|-Aleph|+Kappa|-Samech|+Lambda|-Tango|+Sigma|-Zulu|-Bravo|+Alpha
    Ich bin eine Oper von Mozart|+Idomeneo|-Fidelio|+Così fan tutte|-Der Freischütz|+Don Giovanni|-Carmen|-Aida|+Die Hochzeit des Figaro|-Tosca|+Die Zauberflöte
    Ich bin ein Muskel|+Zwerchfell|-Meniskus|+Deltamuskel|-Elle|+Trizeps|-Milz|-Kniescheibe|+Wadenmuskel|-Leber|+Bizeps
    Astrid Lindgren hat mich geschrieben|+Mio, mein Mio|-Momo|+Madita|-Nils Holgersson|+Karlsson vom Dach|-Das Sams|+Ronja Räubertochter|-Heidi|-Jim Knopf|+Pippi Langstrumpf
    Ich bin eine Stadt am Rhein|+Speyer|-Trier|+Worms|-Würzburg|+Koblenz|-Kassel|-Stuttgart|+Düsseldorf|-Berlin|+Köln
    Ich bin eine deutsche Nordseeinsel|+Baltrum|-Fehmarn|+Juist|-Hiddensee|+Amrum|-Usedom|+Norderney|-Rügen|-Mallorca|+Sylt
  `).map(([t, ...l]) => [t, l]));
})();

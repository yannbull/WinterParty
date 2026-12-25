// Hits für „Guess the Song“ aus den 70ern bis 2010ern. Hier stehen nur Titel, die Musik kommt beim Spielen als offizielle Hörprobe von Apple.
// Je Zeile: Titel;Interpret;Jahr;Nummer;Adresse der Hörprobe;weitere Suchwörter (kann fehlen). Nummer und Adresse stehen unter https://itunes.apple.com/search?country=de&entity=song&term=… als trackId und previewUrl.
// Neue Lieder nur hinten anhängen, sonst merkt sich das Gerät die falschen als gespielt.
'use strict';

const HITS = `
99 Luftballons;Nena;1983;1446013598;AudioPreview221/v4/a7/6e/fb/a76efb31-b380-673f-886d-a31b8f763815/mzaf_1652288231289913225.plus.aac.p.m4a
Major Tom;Peter Schilling;1982;1351183299;AudioPreview115/v4/7d/f8/26/7df8269a-5aa9-d882-c071-7f186e74d489/mzaf_5065254176207853627.plus.aac.p.m4a;Völlig losgelöst
Take On Me;a-ha;1985;380907765;AudioPreview221/v4/f2/03/4f/f2034f41-707f-7111-bc63-e5d3cf7f2240/mzaf_17215043934336702540.plus.aac.p.m4a
Billie Jean;Michael Jackson;1982;269573364;AudioPreview211/v4/dc/bc/8a/dcbc8a3e-4ce1-c00d-cc02-eda2212053c7/mzaf_8347559338388601510.plus.aac.p.m4a
Beat It;Michael Jackson;1982;269573341;AudioPreview211/v4/88/cd/46/88cd46bd-dba7-1dc2-a63b-e8c111ac4fc3/mzaf_4042555053237612653.plus.aac.p.m4a
Sweet Dreams;Eurythmics;1983;268544309;AudioPreview211/v4/b8/b9/e0/b8b9e080-a908-d3aa-addd-e6d4e06f211e/mzaf_15705804610601659545.plus.aac.p.m4a;Are Made of This
Girls Just Want to Have Fun;Cyndi Lauper;1983;795192833;AudioPreview221/v4/6a/17/cf/6a17cffc-3d8f-96cf-9796-3b1894c87081/mzaf_4651252225789153600.plus.aac.p.m4a
Never Gonna Give You Up;Rick Astley;1987;1559523359;AudioPreview221/v4/0a/05/07/0a050714-9dd1-3224-f17f-9765a081e1e7/mzaf_9758921650738173524.plus.aac.p.m4a
Wake Me Up Before You Go-Go;Wham!;1984;477441973;AudioPreview211/v4/35/99/9e/35999e3f-480b-158a-2149-fa8ff249f882/mzaf_10746700119453640305.plus.aac.p.m4a
Last Christmas;Wham!;1984;282658482;AudioPreview221/v4/88/4e/30/884e30b6-0aca-aa0a-104e-00ad6871542f/mzaf_4599357113525773661.plus.aac.p.m4a
The Final Countdown;Europe;1986;196480329;AudioPreview211/v4/d3/5b/d9/d35bd9a3-d105-95d8-ba29-0f5c6b8e764b/mzaf_7609183394807520180.plus.aac.p.m4a
Livin’ on a Prayer;Bon Jovi;1986;1794889306;AudioPreview211/v4/b9/21/dd/b921dd04-16b2-ac16-c848-9b43b44a4880/mzaf_8082971053956070223.plus.aac.p.m4a
Eye of the Tiger;Survivor;1982;254685026;AudioPreview211/v4/fe/fa/9e/fefa9edd-c023-4d1c-1012-08bfb0ec69e6/mzaf_4651653238471209843.plus.aac.p.m4a
Jump;Van Halen;1983;976832495;AudioPreview221/v4/89/fa/f1/89faf128-b7de-808a-6893-4fc730dcfbe4/mzaf_10903024022773138434.plus.aac.p.m4a
Footloose;Kenny Loggins;1984;1164757333;AudioPreview211/v4/22/18/68/2218688a-ff36-7277-56de-c6b221d691c8/mzaf_12250270063124855744.plus.aac.p.m4a
Africa;Toto;1982;185717604;AudioPreview211/v4/bb/3d/07/bb3d07a3-b3af-2c99-5c9f-eb72796268c2/mzaf_11871467005041854011.plus.aac.p.m4a
Like a Virgin;Madonna;1984;80815215;AudioPreview221/v4/8d/d6/51/8dd65169-ee3e-9fac-5166-8dbb18eddd9e/mzaf_13860079520336234165.plus.aac.p.m4a
I Wanna Dance with Somebody;Whitney Houston;1987;427595129;AudioPreview211/v4/00/2d/e5/002de510-54fd-e65d-e0fa-a9e032ebc3dd/mzaf_11495607531705337472.plus.aac.p.m4a
Rock Me Amadeus;Falco;1985;326130278;AudioPreview211/v4/38/f1/bf/38f1bf40-d1ed-dc71-202e-c2d81017d704/mzaf_601840885009119783.plus.aac.p.m4a
Cheri Cheri Lady;Modern Talking;1985;1249274016;AudioPreview115/v4/2c/fa/3f/2cfa3fb3-73c6-138b-4aad-45ff66a4c0b0/mzaf_12906597799785106766.plus.aac.p.m4a
You’re My Heart, You’re My Soul;Modern Talking;1984;1490484499;AudioPreview211/v4/b5/75/54/b57554a4-414b-f9c9-27fe-99a9d64dc24b/mzaf_9318243977134392431.plus.aac.p.m4a
Karma Chameleon;Culture Club;1983;724204821;AudioPreview221/v4/7c/de/e5/7cdee5ce-a379-9f68-0602-8cf8c57311ac/mzaf_10937102495873020253.plus.aac.p.m4a
Don’t You (Forget About Me);Simple Minds;1985;1605954007;AudioPreview221/v4/8c/09/4a/8c094a45-4bdd-8e5b-2eeb-1b6124a2371d/mzaf_1346429557597914202.plus.aac.p.m4a;Forget About Me
Every Breath You Take;The Police;1983;1440805336;AudioPreview211/v4/33/55/ce/3355ceb6-679b-dede-bc9e-20240c173541/mzaf_2582695436913795899.plus.aac.p.m4a
Maniac;Michael Sembello;1983;1425259944;AudioPreview211/v4/af/54/a2/af54a2e6-07d7-f8c7-110a-f737d9190bbf/mzaf_8393871627689742237.plus.aac.p.m4a
Flashdance… What a Feeling;Irene Cara;1983;843558269;AudioPreview125/v4/30/6a/38/306a38ea-9011-d6e5-63d9-8d96a414a74a/mzaf_14991318554914259261.plus.aac.p.m4a
Ghostbusters;Ray Parker Jr.;1984;986378084;AudioPreview211/v4/a4/27/a2/a427a236-e8a9-711e-ad2e-b3e70928b8c7/mzaf_5608849849928017497.plus.aac.p.m4a
Summer of ’69;Bryan Adams;1984;1440823965;AudioPreview211/v4/a7/3e/b2/a73eb26b-db02-90f3-0ac6-d0a3170fa876/mzaf_14223839568238436580.plus.aac.p.m4a
Sweet Child o’ Mine;Guns N’ Roses;1987;1377813701;AudioPreview211/v4/a5/82/2d/a5822d67-2e65-fe95-511e-1f785d23e5cc/mzaf_8619467974951398014.plus.aac.p.m4a
The Power of Love;Huey Lewis & The News;1985;725785116;AudioPreview221/v4/73/1e/31/731e311f-820f-7855-3ccd-21a2fe5d06c2/mzaf_12448959661475577246.plus.aac.p.m4a
Skandal im Sperrbezirk;Spider Murphy Gang;1981;688919857;AudioPreview115/v4/5e/a3/24/5ea32455-0211-b04f-1b56-81c66173efd6/mzaf_14648414605802226883.plus.aac.p.m4a
Tainted Love;Soft Cell;1981;1440913008;AudioPreview221/v4/28/f9/d9/28f9d908-c294-7836-ab92-f48cd09d8107/mzaf_17196001814928995973.plus.aac.p.m4a
Männer;Herbert Grönemeyer;1984;1440941213;AudioPreview115/v4/d3/9d/11/d39d1155-1b59-65f5-7f9f-a8bd972d1c7a/mzaf_9310701039225146380.plus.aac.p.m4a
Da Da Da;Trio;1982;1444111893;AudioPreview211/v4/c9/04/d9/c904d936-4255-8019-5b3f-45b06922ab57/mzaf_7957459352913886559.plus.aac.p.m4a
Venus;Bananarama;1986;1299157681;AudioPreview221/v4/96/82/ce/9682ce45-2747-21a6-892a-92f1e1f5db42/mzaf_3772909446153261518.plus.aac.p.m4a
What Is Love;Haddaway;1993;1731434189;AudioPreview221/v4/f6/10/49/f6104990-44e1-9d15-7ea7-f4be56a64fc6/mzaf_3412787446711688495.plus.aac.p.m4a
Rhythm Is a Dancer;Snap!;1992;1437353056;AudioPreview221/v4/73/e2/71/73e271ad-fcb7-9916-e908-2fb603ac5fd6/mzaf_10512374362151303524.plus.aac.p.m4a
Mr. Vain;Culture Beat;1993;505455655;AudioPreview221/v4/a9/45/66/a9456645-8db6-81d1-4eb3-bbd68018d258/mzaf_16304234407853947250.plus.aac.p.m4a
Barbie Girl;Aqua;1997;1443758761;AudioPreview221/v4/3d/b7/7d/3db77df0-d9a3-b60e-0714-41fd79b9ebff/mzaf_3692738463507322199.plus.aac.p.m4a
Wannabe;Spice Girls;1996;1573849255;AudioPreview211/v4/db/cb/c6/dbcbc688-8277-b365-8deb-1da3c30da079/mzaf_7842872759474974048.plus.aac.p.m4a
Everybody;Backstreet Boys;1997;533020725;AudioPreview211/v4/c0/00/48/c00048f4-f05c-c666-83b0-7513f995a79b/mzaf_8744552893122742411.plus.aac.p.m4a;Backstreet’s Back
I Want It That Way;Backstreet Boys;1999;283567164;AudioPreview211/v4/12/cd/f8/12cdf81c-f174-cd45-9a56-9b2388df9e63/mzaf_2642298639219088626.plus.aac.p.m4a
Blue;Eiffel 65;1998;358200264;AudioPreview221/v4/68/04/8c/68048c06-9e1f-d22e-67f4-b126d4969a8b/mzaf_1879981740413981409.plus.aac.p.m4a;Da Ba Dee
Macarena;Los del Río;1995;255639186;AudioPreview221/v4/87/de/8d/87de8d4c-5420-73f9-4ea4-86b8db743958/mzaf_5563419343591496736.plus.aac.p.m4a
…Baby One More Time;Britney Spears;1998;273143820;AudioPreview221/v4/2a/ef/e5/2aefe5c7-e83b-07b1-227e-117347aa3006/mzaf_11333878250757508664.plus.aac.p.m4a
Smells Like Teen Spirit;Nirvana;1991;1440783625;AudioPreview221/v4/65/49/4e/65494e02-b6d3-26d8-6b0c-9bd98dcf4d5d/mzaf_7665413316386155700.plus.aac.p.m4a
Wonderwall;Oasis;1995;1517520101;AudioPreview211/v4/ea/e6/de/eae6de59-5000-da21-c882-f52fc2492428/mzaf_12629158787072767220.plus.aac.p.m4a
U Can’t Touch This;MC Hammer;1990;1528951550;AudioPreview221/v4/99/98/12/99981246-1459-34b8-93c9-ef1bbd465a68/mzaf_4814765025692771141.plus.aac.p.m4a
Ice Ice Baby;Vanilla Ice;1990;716691562;AudioPreview211/v4/2d/e2/7c/2de27ce7-0673-f8e0-30e7-c79084ea5a11/mzaf_9504996243608700414.plus.aac.p.m4a
Wind of Change;Scorpions;1990;1440761801;AudioPreview221/v4/5c/f2/b7/5cf2b755-8c52-23eb-b3c2-0102158b1f5f/mzaf_1703631569254655176.plus.aac.p.m4a
Cotton Eye Joe;Rednex;1994;1297392650;AudioPreview221/v4/30/a2/69/30a26969-0269-2aa1-94a5-b1d83f0bc01e/mzaf_4987706653241660299.plus.aac.p.m4a
Coco Jamboo;Mr. President;1996;1877135727;AudioPreview221/v4/ea/49/2c/ea492c81-11f2-8bbd-0100-6faa385bb522/mzaf_167976534484842138.plus.aac.p.m4a
Scatman;Scatman John;1994;330241516;AudioPreview221/v4/01/4d/f1/014df144-d2cf-438e-e6c3-2657a075b8c9/mzaf_17769503112125329875.plus.aac.p.m4a;Ski-Ba-Bop-Ba-Dop-Bop
No Limit;2 Unlimited;1993;1537984200;AudioPreview211/v4/90/f7/5f/90f75f7b-1c8d-3b7f-b538-a9c3245a7398/mzaf_18045952777873120519.plus.aac.p.m4a
Believe;Cher;1998;73273491;AudioPreview221/v4/9c/52/d8/9c52d83d-242e-abc4-68fc-273eeb8f0358/mzaf_10714034642820090237.plus.aac.p.m4a
Mambo No. 5;Lou Bega;1999;1318383096;AudioPreview211/v4/1b/f7/3d/1bf73db4-9a30-a795-a377-413473ca8ea4/mzaf_4527948080663267024.plus.aac.p.m4a
Livin’ la Vida Loca;Ricky Martin;1999;192821659;AudioPreview221/v4/08/a7/cb/08a7cb6d-0618-3c01-6b80-2b92aaca7406/mzaf_15654413058067067771.plus.aac.p.m4a
My Heart Will Go On;Céline Dion;1997;250478333;AudioPreview221/v4/71/ae/ee/71aeeee4-d00d-e3a1-20dc-9c4d6d21a383/mzaf_16575662987330970143.plus.aac.p.m4a
Thriller;Michael Jackson;1982;1883770429;AudioPreview221/v4/f0/f5/e3/f0f5e387-ff78-101a-6397-aa3983d47031/mzaf_17965432547060573077.plus.aac.p.m4a
Freed from Desire;Gala;1996;287592533;AudioPreview221/v4/8a/a6/ed/8aa6edd7-c6b8-a99a-d5ee-d092e1460e9d/mzaf_12498017299340318780.plus.aac.p.m4a
Narcotic;Liquido;1998;1857766446;AudioPreview211/v4/f5/10/aa/f510aa12-3dae-180c-1785-13b44a3b1d8d/mzaf_15997750357105278422.plus.aac.p.m4a
MfG;Die Fantastischen Vier;1999;1043590900;AudioPreview115/v4/ae/ae/61/aeae6151-9002-d31c-3224-77acdbeb78b6/mzaf_4495397428331703948.plus.aac.p.m4a
Schrei nach Liebe;Die Ärzte;1993;1521288352;AudioPreview211/v4/47/db/6e/47db6ed2-c81c-621d-7bd2-7cfa798149b6/mzaf_9778032163814627787.plus.aac.p.m4a
Männer sind Schweine;Die Ärzte;1998;1521301448;AudioPreview211/v4/87/11/8b/87118bbc-edc2-27e6-33bb-8e23eb00f8d0/mzaf_11330126093062479181.plus.aac.p.m4a
Gangsta’s Paradise;Coolio;1995;1206676136;AudioPreview125/v4/d9/7e/18/d97e18f7-0e80-7040-4042-4fa83d39eb0a/mzaf_403722279299412757.plus.aac.p.m4a
The Sign;Ace of Base;1993;285140604;AudioPreview211/v4/db/59/c5/db59c5b4-971f-b378-6d95-72f98594061b/mzaf_10806982456847003077.plus.aac.p.m4a
All That She Wants;Ace of Base;1992;293814576;AudioPreview221/v4/74/12/ef/7412ef7a-8eb0-9a84-6fbb-6f08273cc2b9/mzaf_2390743377101476865.plus.aac.p.m4a
Sing Hallelujah!;Dr. Alban;1992;1614485759;AudioPreview211/v4/86/3d/a0/863da0f5-9853-d31f-8d83-689a94171cc0/mzaf_4251636851928366509.plus.aac.p.m4a
It’s My Life;Dr. Alban;1992;1509760062;AudioPreview211/v4/57/94/cd/5794cd85-791f-5e79-777d-271facd20f92/mzaf_2665351672700182225.plus.aac.p.m4a
Children;Robert Miles;1995;1604576402;AudioPreview221/v4/f2/77/c0/f277c0e5-19c8-2d75-658d-425c3bb489bc/mzaf_1071311540559871150.plus.aac.p.m4a
Zombie;The Cranberries;1994;1440745653;AudioPreview211/v4/7c/96/43/7c9643c7-a908-040c-e0a4-fa4614cefd65/mzaf_6525608742348584143.plus.aac.p.m4a
Dragostea din tei;O-Zone;2003;1573309498;AudioPreview211/v4/27/81/0e/27810e79-954c-247c-10cf-7b7fa3d9df1f/mzaf_14313478240804377750.plus.aac.p.m4a
The Ketchup Song;Las Ketchup;2002;1362213727;AudioPreview211/v4/ce/42/6e/ce426ea6-8e50-e9dd-14fe-f9f9c07a624a/mzaf_1403537497378285392.plus.aac.p.m4a;Aserejé
Hey Ya!;OutKast;2003;889958963;AudioPreview221/v4/a7/91/06/a79106f0-c4db-093b-014b-b7c8c8250d0b/mzaf_5937729210432482315.plus.aac.p.m4a
Crazy in Love;Beyoncé;2003;250776858;AudioPreview211/v4/89/08/f7/8908f7f9-4910-22a8-a324-418ea5207f2f/mzaf_12806910320643098277.plus.aac.p.m4a
Seven Nation Army;The White Stripes;2003;1675379764;AudioPreview211/v4/7f/28/22/7f282276-e463-79c2-b770-40c762df0c48/mzaf_3138918352191055941.plus.aac.p.m4a
Mr. Brightside;The Killers;2003;1440891171;AudioPreview211/v4/c3/a0/30/c3a03008-17c5-aa29-6c6a-5e757ccdbaa5/mzaf_6073120660767081787.plus.aac.p.m4a
In the End;Linkin Park;2000;528437613;AudioPreview211/v4/0c/ad/c0/0cadc05e-846a-b090-c7e9-6017df2e0ab5/mzaf_1775739195432502696.plus.aac.p.m4a
Lose Yourself;Eminem;2002;1440903439;AudioPreview211/v4/13/5a/61/135a6154-8ca2-0523-1fa2-f4ac0ea9e1e7/mzaf_13242749689945681184.plus.aac.p.m4a
Hips Don’t Lie;Shakira;2006;1691572433;AudioPreview211/v4/13/53/d7/1353d70b-5cd7-36ca-261f-827e3609177f/mzaf_9326905553667206885.plus.aac.p.m4a
Umbrella;Rihanna;2007;1441154437;AudioPreview211/v4/7b/45/22/7b452241-882c-409b-3a9b-23306b14286a/mzaf_8588243939716013218.plus.aac.p.m4a
Poker Face;Lady Gaga;2008;1443286882;AudioPreview221/v4/39/9c/27/399c27fd-c9c0-140b-b4b9-d49c84c38dde/mzaf_2602497394807148469.plus.aac.p.m4a
Viva la Vida;Coldplay;2008;1122773680;AudioPreview221/v4/a3/30/8e/a3308eed-d8b7-e0b3-f09d-5e1b0f4d660a/mzaf_8517946447501075134.plus.aac.p.m4a
Where Is the Love?;Black Eyed Peas;2003;1615142635;AudioPreview221/v4/59/ed/6e/59ed6e29-eef4-1ada-6e4a-1a60fa1e7d30/mzaf_6832991249166311292.plus.aac.p.m4a
I Gotta Feeling;Black Eyed Peas;2009;1446016735;AudioPreview211/v4/2a/00/e6/2a00e681-3390-f4fa-54c5-212859212f49/mzaf_14754088533424403872.plus.aac.p.m4a
Axel F;Crazy Frog;2005;1369885423;AudioPreview211/v4/9b/94/20/9b94209f-1448-5215-9599-d79af3b4c31a/mzaf_8572114795699206134.plus.aac.p.m4a;Crazy Frog
Smooth Criminal;Michael Jackson;1987;159294551;AudioPreview211/v4/38/7d/84/387d847b-0a17-d7d0-81fa-3d1e2036a0e3/mzaf_1148403634523455455.plus.aac.p.m4a
Bad;Michael Jackson;1987;273598919;AudioPreview211/v4/65/d3/76/65d376e0-56a6-bbb3-a34d-40be0d8fb8e2/mzaf_5690234554019777080.plus.aac.p.m4a
Black or White;Michael Jackson;1991;336644205;AudioPreview211/v4/be/b7/30/beb73035-49c4-1261-8f52-d0462662e2d5/mzaf_15701038625444219196.plus.aac.p.m4a
Perfekte Welle;Juli;2004;1442684499;AudioPreview221/v4/68/c3/f6/68c3f668-f2c8-41b7-e97d-cfcaf9c1210f/mzaf_14177490156101894364.plus.aac.p.m4a
Durch den Monsun;Tokio Hotel;2005;1443932908;AudioPreview221/v4/42/5a/a4/425aa4a6-e03a-83b3-f5b0-bd3c4d1572ed/mzaf_2342930598218989287.plus.aac.p.m4a
’54, ’74, ’90, 2006;Sportfreunde Stiller;2006;1629643058;AudioPreview221/v4/8c/b1/78/8cb17850-9c09-aa69-181f-19b66b2bd12f/mzaf_15069831897737909914.plus.aac.p.m4a
Haus am See;Peter Fox;2008;291805245;AudioPreview221/v4/0c/98/4b/0c984bbb-e548-7c6a-2fcb-b0ceaba189a7/mzaf_2310319051740412025.plus.aac.p.m4a
Alles neu;Peter Fox;2008;291805243;AudioPreview211/v4/25/3e/0b/253e0bd2-403f-2d77-772b-d57293284597/mzaf_9531020977280373361.plus.aac.p.m4a
Can’t Get You Out of My Head;Kylie Minogue;2001;1144947849;AudioPreview211/v4/ef/2f/34/ef2f343d-7b0b-2eef-602b-cb4ccf9e155e/mzaf_1819873939372831536.plus.aac.p.m4a
Who Let the Dogs Out;Baha Men;2000;723351644;AudioPreview221/v4/06/f3/e1/06f3e17f-51ca-6ab9-b994-e2052329925a/mzaf_1294416854126703238.plus.aac.p.m4a
Toxic;Britney Spears;2003;251948354;AudioPreview221/v4/ae/c4/7f/aec47f56-842d-49b4-558b-7a7523fd6728/mzaf_6693111381462300599.plus.aac.p.m4a
Bring Me to Life;Evanescence;2003;6810408195;AudioPreview211/v4/dd/fe/35/ddfe35a4-491e-cf31-658c-d0a146402b29/mzaf_1325478918326867414.plus.aac.p.m4a
Somebody Told Me;The Killers;2004;1526194195;AudioPreview211/v4/63/87/bc/6387bc94-49fa-5511-43f4-ed6ee8fe0b4d/mzaf_13833190007925520351.plus.aac.p.m4a
Infinity 2008;Guru Josh Project;2008;281099353;AudioPreview221/v4/f0/5b/5e/f05b5ec1-d417-0495-0c2a-ea23934df89f/mzaf_14541628408851118859.plus.aac.p.m4a
Hot n Cold;Katy Perry;2008;1692814830;AudioPreview211/v4/ed/01/49/ed01495d-761f-7045-0be7-598a974357b6/mzaf_5155058675706037114.plus.aac.p.m4a
Rock This Party;Bob Sinclar;2006;1727360629;AudioPreview221/v4/ac/70/2a/ac702a92-2e6f-1291-b5fa-b6ac64caad58/mzaf_7769957969875064107.plus.aac.p.m4a
Love Generation;Bob Sinclar;2005;1115958205;AudioPreview118/v4/cd/5a/d7/cd5ad7da-9960-e12e-fd98-f2d9f7edc1c2/mzaf_3621453495885896912.plus.aac.p.m4a
Satellite;Lena;2010;1446020218;AudioPreview221/v4/d8/e2/50/d8e2504d-a68e-82d8-1c50-a62d8f5858fe/mzaf_5894561248431482812.plus.aac.p.m4a
Waka Waka;Shakira;2010;843677867;AudioPreview211/v4/85/47/ad/8547ad00-c2b6-94af-b16e-8d0cf6858436/mzaf_5602426108199207866.plus.aac.p.m4a;This Time for Africa
Danza Kuduro;Don Omar;2010;1440781761;AudioPreview221/v4/08/40/df/0840df61-1e6d-c985-1136-500dd9e09cc5/mzaf_13424326045030692319.plus.aac.p.m4a
Mr. Saxobeat;Alexandra Stan;2010;1712918296;AudioPreview211/v4/04/12/f3/0412f3cd-e9b6-e016-88a0-c2ae9289b4b9/mzaf_3314942171758016211.plus.aac.p.m4a
Party Rock Anthem;LMFAO;2011;1445840683;AudioPreview211/v4/7f/35/e7/7f35e7f7-d797-6a4c-32ad-45f3b90c148a/mzaf_12957456960111168910.plus.aac.p.m4a
Sexy and I Know It;LMFAO;2011;1445840685;AudioPreview221/v4/eb/b5/50/ebb550fa-4105-e2f3-b1ed-8f0a4b9b8f07/mzaf_4907361798015512918.plus.aac.p.m4a
On the Floor;Jennifer Lopez;2011;1442786316;AudioPreview221/v4/9a/55/7d/9a557d51-0287-d632-316f-df8a1f9d55cd/mzaf_8135558455637479243.plus.aac.p.m4a
Give Me Everything;Pitbull;2011;1307027266;AudioPreview211/v4/bc/a8/82/bca882e5-5170-d614-a122-bd5335df58c9/mzaf_13171956783577770535.plus.aac.p.m4a
Ai se eu te pego;Michel Teló;2011;1475774671;AudioPreview211/v4/1c/18/fc/1c18fc4d-1607-afdb-5274-7b9e4c7bd989/mzaf_6981425071150064493.plus.aac.p.m4a
Levels;Avicii;2011;1440787349;AudioPreview211/v4/66/dc/bd/66dcbd68-b557-bdfd-f2c2-a05491758783/mzaf_13654489760720011690.plus.aac.p.m4a
Wake Me Up;Avicii;2013;1440872929;AudioPreview221/v4/68/1e/60/681e601f-e1f2-4ebb-37de-adf00bdf57b6/mzaf_8266263075137964740.plus.aac.p.m4a
Titanium;David Guetta;2011;726390516;AudioPreview221/v4/27/c2/c7/27c2c78c-318e-cd6c-deb4-ebcdfec2de24/mzaf_6964948339914536280.plus.aac.p.m4a
We Found Love;Rihanna;2011;1444331160;AudioPreview211/v4/61/e2/ac/61e2acee-0fda-0982-5e8a-966ce5e34a29/mzaf_13970251284356031177.plus.aac.p.m4a
Moves Like Jagger;Maroon 5;2011;1440855997;AudioPreview211/v4/18/c4/2f/18c42f87-27ee-b6ae-c7a8-f38843495329/mzaf_18090131545377638234.plus.aac.p.m4a
Gangnam Style;PSY;2012;1445144527;AudioPreview211/v4/00/53/c6/0053c6f7-6342-7a3d-37c5-60b896948bdb/mzaf_10727579274479911915.plus.aac.p.m4a
Call Me Maybe;Carly Rae Jepsen;2011;1443468457;AudioPreview211/v4/00/c2/f9/00c2f906-9e7c-c725-7996-aa19c8211439/mzaf_1353067703725149553.plus.aac.p.m4a
Tage wie diese;Die Toten Hosen;2012;507180915;AudioPreview221/v4/14/91/fd/1491fd61-216c-1913-ff6d-fdbb221044c2/mzaf_17732376920361933495.plus.aac.p.m4a
Don’t You Worry Child;Swedish House Mafia;2012;6798410339;AudioPreview221/v4/f0/b8/81/f0b88108-6ee2-bf12-6e6c-3e908aabbb56/mzaf_1314931483187521108.plus.aac.p.m4a
They Don’t Care About Us;Michael Jackson;1995;655264197;AudioPreview221/v4/66/f9/f5/66f9f5f4-0c2b-9537-0c84-fe95e7d25438/mzaf_17582030504760184570.plus.aac.p.m4a
Auf uns;Andreas Bourani;2014;1440860869;AudioPreview211/v4/ad/3c/61/ad3c61a1-f240-4a25-a33e-57bc71e5add9/mzaf_16275168154031441733.plus.aac.p.m4a
Traum;Cro;2014;1806154713;AudioPreview211/v4/b0/21/e1/b021e142-6926-8dbe-2619-3ff999a5c770/mzaf_4428899675628945601.plus.aac.p.m4a
Timber;Pitbull;2013;721686248;AudioPreview211/v4/e0/a3/9c/e0a39c85-5b1b-f099-9ce2-458d53d4bd8e/mzaf_7584270366405612181.plus.aac.p.m4a
Get Lucky;Daft Punk;2013;617154366;AudioPreview211/v4/57/a5/85/57a585aa-f1bc-7619-881b-f8a04a5541d5/mzaf_6906185026678279401.plus.aac.p.m4a
Happy;Pharrell Williams;2013;652255046;AudioPreview211/v4/bf/cd/7c/bfcd7c4b-b11c-b375-f6a3-63c860b07132/mzaf_11249934828225316946.plus.aac.p.m4a
Uptown Funk;Mark Ronson;2014;1739304006;AudioPreview211/v4/3e/42/58/3e42587c-5f62-bc34-2b8e-db4dae5635dd/mzaf_12930359081700247184.plus.aac.p.m4a
Cheerleader;OMI;2014;937114883;AudioPreview221/v4/ee/c6/f7/eec6f732-f5b9-2b89-2eca-9d1a627f7e6a/mzaf_11581896759242431399.plus.aac.p.m4a
Lean On;Major Lazer;2015;1451912048;AudioPreview211/v4/1a/ae/34/1aae34ef-82e4-defa-626c-41def8be9f90/mzaf_17579690887450399528.plus.aac.p.m4a
Don’t Stop ’Til You Get Enough;Michael Jackson;1979;186166292;AudioPreview221/v4/02/8b/f4/028bf436-7279-0dd0-4b10-adbf2275ab80/mzaf_7743925534490811276.plus.aac.p.m4a
Shape of You;Ed Sheeran;2017;1193700923;AudioPreview211/v4/c8/a1/35/c8a1354a-28aa-639f-0d5a-ff843069a4b7/mzaf_7018698804833750599.plus.aac.p.m4a
Despacito;Luis Fonsi;2017;1447401620;AudioPreview221/v4/0d/cb/ec/0dcbec41-5e9e-bd09-7cdd-fdff44acdf78/mzaf_17345185466754008149.plus.aac.p.m4a
Can’t Stop the Feeling!;Justin Timberlake;2016;1164253140;AudioPreview221/v4/c6/1d/86/c61d8652-fc80-757c-b930-0f0413671834/mzaf_3206362652603752711.plus.aac.p.m4a
The Way You Make Me Feel;Michael Jackson;1987;273598922;AudioPreview211/v4/5f/e2/ea/5fe2eac0-86ea-f00e-7915-a79c2c12ddde/mzaf_9593476193235006982.plus.aac.p.m4a
Man in the Mirror;Michael Jackson;1987;336644238;AudioPreview221/v4/9f/55/cd/9f55cd93-3ae4-d569-e9fe-010cd54fed06/mzaf_9989697837286716176.plus.aac.p.m4a
Earth Song;Michael Jackson;1995;336644234;AudioPreview221/v4/d8/b1/9b/d8b19b25-d4eb-3b89-c15a-f204210fb8d3/mzaf_583699821083823111.plus.aac.p.m4a
Sweet but Psycho;Ava Max;2018;1386719031;AudioPreview211/v4/c2/b8/25/c2b8258e-4308-65c3-eabf-4a7e966f8a6e/mzaf_4284221982770858534.plus.aac.p.m4a
Bohemian Rhapsody;Queen;1975;6781027645;AudioPreview221/v4/44/10/de/4410de9b-4b10-c763-baf8-c4911c032248/mzaf_3700911105004619705.plus.aac.p.m4a
80 Millionen;Max Giesinger;2016;1713838266;AudioPreview116/v4/d8/b4/5a/d8b45a4c-6a23-5016-3d6e-a381af30b87a/mzaf_5504383139778423748.plus.aac.p.m4a
Lieblingsmensch;Namika;2015;991781931;AudioPreview211/v4/5d/92/66/5d92663a-bad1-4218-8022-e0e71f3abfe7/mzaf_12138866796745230020.plus.aac.p.m4a
Animals;Martin Garrix;2013;1670593167;AudioPreview221/v4/8f/ca/53/8fca53bf-328f-4006-fb9c-eef2feee7790/mzaf_17242236602085711440.plus.aac.p.m4a
Don’t Stop Me Now;Queen;1978;6781079518;AudioPreview221/v4/09/8a/5a/098a5a86-64e8-c5dc-1361-69bb8bfae005/mzaf_16847470439783324197.plus.aac.p.m4a
We Will Rock You;Queen;1977;6781081101;AudioPreview221/v4/00/d6/93/00d69397-069a-bdf9-0d26-f57938f7a3e3/mzaf_10850117933157782438.plus.aac.p.m4a
Another One Bites the Dust;Queen;1980;6781080305;AudioPreview221/v4/e4/25/66/e42566d0-33f0-5650-ca09-50e190a4a59c/mzaf_12362097040607209924.plus.aac.p.m4a
I Want to Break Free;Queen;1984;6781461224;AudioPreview211/v4/83/7b/34/837b3417-e98c-cb99-789b-6e02591ac7d3/mzaf_2580454238131929737.plus.aac.p.m4a
Radio Ga Ga;Queen;1984;6781081105;AudioPreview221/v4/50/44/08/504408c7-85af-69a0-0ce4-ff71e6e56978/mzaf_9527261405524641600.plus.aac.p.m4a
We Are the Champions;Queen;1977;6781080744;AudioPreview221/v4/36/e3/40/36e34046-d8f1-23ea-44b7-74201aa0529d/mzaf_15446485632619619672.plus.aac.p.m4a
Dancing Queen;ABBA;1976;1440816837;AudioPreview211/v4/9a/c1/a4/9ac1a457-6b2d-91f2-a74a-5e2ee7241d69/mzaf_15132640738584640960.plus.aac.p.m4a
Mamma Mia;ABBA;1975;1440816842;AudioPreview221/v4/5e/c1/d7/5ec1d76a-eed3-7eb4-b3b3-1680c4641e66/mzaf_8293232379529937030.plus.aac.p.m4a
Gimme! Gimme! Gimme!;ABBA;1979;1422648970;AudioPreview211/v4/5a/15/3d/5a153d97-6516-6002-2b38-4fec70a10c32/mzaf_10077693738786116788.plus.aac.p.m4a;A Man After Midnight
Money, Money, Money;ABBA;1976;1422648959;AudioPreview221/v4/2f/8c/bf/2f8cbfd9-99d3-1170-6c89-9008c9a9e43e/mzaf_6607536838342376275.plus.aac.p.m4a
The Winner Takes It All;ABBA;1980;1440816849;AudioPreview211/v4/da/cd/b0/dacdb036-67a5-4ff5-a0c8-403ae258ac77/mzaf_11853961995542656370.plus.aac.p.m4a
Material Girl;Madonna;1984;80815209;AudioPreview221/v4/52/ee/ec/52eeec98-6c48-2279-c2d4-ee30e1cb5773/mzaf_1260343774460561650.plus.aac.p.m4a
La Isla Bonita;Madonna;1986;80815277;AudioPreview211/v4/bd/37/4b/bd374b96-5389-d3c6-078d-224a1626dafc/mzaf_18323262469914382393.plus.aac.p.m4a
Like a Prayer;Madonna;1989;1874757282;AudioPreview221/v4/9f/a7/12/9fa712d6-1783-d96e-366a-39255a1043d0/mzaf_13459590149591299421.plus.aac.p.m4a
Vogue;Madonna;1990;329064703;AudioPreview211/v4/26/91/b9/2691b9d0-4c75-2d7c-c41c-9d2d3d98bbe7/mzaf_7560949768594887239.plus.aac.p.m4a
Purple Rain;Prince;1984;322848569;AudioPreview221/v4/76/17/ba/7617bae9-013f-3e37-cd89-41998f6ed902/mzaf_15080256781020707908.plus.aac.p.m4a
Kiss;Prince;1986;260336471;AudioPreview221/v4/da/48/98/da48985c-a43a-df20-e795-3a9c8dd193bb/mzaf_13129356430453756419.plus.aac.p.m4a
In the Air Tonight;Phil Collins;1981;1076060806;AudioPreview211/v4/05/3b/80/053b8034-f220-2952-6220-8f4117d6e126/mzaf_9473828645058223239.plus.aac.p.m4a
Another Day in Paradise;Phil Collins;1989;1148701937;AudioPreview211/v4/50/9d/a4/509da4aa-b852-85e6-ce39-0991eaa6c837/mzaf_13732783032318457609.plus.aac.p.m4a
The Best;Tina Turner;1989;697409668;AudioPreview211/v4/d7/29/28/d7292843-4fa2-d51d-1fa6-457c945d681e/mzaf_10620094978141232841.plus.aac.p.m4a;Simply the Best
What’s Love Got to Do with It;Tina Turner;1984;697251950;AudioPreview221/v4/29/ff/64/29ff64bb-fc6f-714e-9910-e9c89d135d39/mzaf_13259523943446020263.plus.aac.p.m4a
I Will Always Love You;Whitney Houston;1992;388151901;AudioPreview221/v4/03/d2/1a/03d21aca-c69e-09af-03ef-118004e68ab5/mzaf_17408932698913708736.plus.aac.p.m4a
I’m Still Standing;Elton John;1983;1440912993;AudioPreview211/v4/4d/14/f1/4d14f179-6279-5f35-f9c2-a189c22d5fe5/mzaf_4058421935632368379.plus.aac.p.m4a
Thunderstruck;AC/DC;1990;575998661;AudioPreview211/v4/11/cb/bb/11cbbbcc-49f3-11e2-cbe9-9f8c02ce390f/mzaf_13150709707479713449.plus.aac.p.m4a
Highway to Hell;AC/DC;1979;575998831;AudioPreview211/v4/bd/8c/8a/bd8c8a51-ca40-636b-a43b-9f513aecc69e/mzaf_1239996645587378749.plus.aac.p.m4a
It’s My Life;Bon Jovi;2000;1440677670;AudioPreview221/v4/37/4c/b6/374cb6b3-1390-b8d5-eb28-702fa32d20ad/mzaf_8791835277619319579.plus.aac.p.m4a
You Give Love a Bad Name;Bon Jovi;1986;1422954999;AudioPreview221/v4/15/3f/80/153f8055-1bc2-d175-a256-0551a72e1300/mzaf_7956543147956949979.plus.aac.p.m4a
Don’t Stop Believin’;Journey;1981;355893481;AudioPreview211/v4/f9/63/b6/f963b665-1b48-79ec-abe9-d5b8973d89a8/mzaf_4134572711575134467.plus.aac.p.m4a
Money for Nothing;Dire Straits;1985;1680257931;AudioPreview211/v4/8a/c8/eb/8ac8eb86-c0c9-250d-2032-81953e5f4f04/mzaf_17594716284023576492.plus.aac.p.m4a
With or Without You;U2;1987;1440894770;AudioPreview211/v4/9a/ce/62/9ace62fb-ddf9-bc19-1097-0c9361e88f7f/mzaf_4436509018944125000.plus.aac.p.m4a
I Just Called to Say I Love You;Stevie Wonder;1984;1745600109;AudioPreview211/v4/a8/5c/a4/a85ca431-829b-2692-d9fd-7d81cbc581ba/mzaf_4995442270471574442.plus.aac.p.m4a
Superstition;Stevie Wonder;1972;1440808985;AudioPreview211/v4/59/4b/88/594b880c-4744-0510-775c-73d8b06567e8/mzaf_14855748840810986812.plus.aac.p.m4a
Careless Whisper;George Michael;1984;429945616;AudioPreview221/v4/7c/bb/d8/7cbbd80c-29a1-6142-d0f3-de33e8569a0e/mzaf_12978360432335063808.plus.aac.p.m4a
Faith;George Michael;1987;395918958;AudioPreview211/v4/3b/ba/fc/3bbafcda-8454-2df5-300a-3a215beb4abb/mzaf_17008812206809633065.plus.aac.p.m4a
Enjoy the Silence;Depeche Mode;1990;665416650;AudioPreview211/v4/b3/55/3b/b3553bd2-3e14-81ec-a0d8-faaed9cb7b61/mzaf_8487979419264567469.plus.aac.p.m4a
Personal Jesus;Depeche Mode;1989;1174246806;AudioPreview211/v4/a5/da/1e/a5da1e54-0d7c-0622-98cd-39938f69bf7b/mzaf_10238680678427184128.plus.aac.p.m4a;Reach Out and Touch Faith
Just Can’t Get Enough;Depeche Mode;1981;665413042;AudioPreview211/v4/df/01/a6/df01a693-b844-6575-c41f-4410397c51b6/mzaf_16786502216973236959.plus.aac.p.m4a
It’s a Sin;Pet Shop Boys;1987;710663012;AudioPreview221/v4/5d/1a/27/5d1a27a8-d478-1ebc-a0a5-624c91c8ef9f/mzaf_16489847436767288726.plus.aac.p.m4a
Go West;Pet Shop Boys;1993;696084759;AudioPreview221/v4/4e/dc/0d/4edc0d7a-c676-2d40-5df2-52d7fc16ca91/mzaf_7879314185936685569.plus.aac.p.m4a
West End Girls;Pet Shop Boys;1984;696087915;AudioPreview221/v4/45/3d/ac/453dac1a-3491-ac5d-5cde-30863125edba/mzaf_15176544829399343427.plus.aac.p.m4a
Forever Young;Alphaville;1984;73255043;AudioPreview221/v4/da/f4/b2/daf4b26a-83da-1e34-bbba-546e253798c7/mzaf_14148949332076372597.plus.aac.p.m4a
Big in Japan;Alphaville;1984;65122498;AudioPreview221/v4/9e/84/32/9e84322b-8044-035e-eb1c-be16dddc1823/mzaf_17585078443078952641.plus.aac.p.m4a
Smalltown Boy;Bronski Beat;1984;1320069110;AudioPreview211/v4/df/1f/04/df1f0434-93bd-cff8-5c9c-82bc4c6f0ce2/mzaf_14954033875438018232.plus.aac.p.m4a
I Want to Know What Love Is;Foreigner;1984;284531789;AudioPreview221/v4/29/3c/c7/293cc714-ef8b-8dcc-4518-96bcf3746949/mzaf_11347884544387706908.plus.aac.p.m4a
Kids in America;Kim Wilde;1981;1764365427;AudioPreview211/v4/c5/cb/e9/c5cbe9fe-ed92-6acd-b70d-5a17f01ca365/mzaf_4668411135375963735.plus.aac.p.m4a
Call Me;Blondie;1980;716231650;AudioPreview221/v4/b1/13/b5/b113b569-8639-b071-9199-3c8f8fb0d3a9/mzaf_2541938402474802623.plus.aac.p.m4a
Stayin’ Alive;Bee Gees;1977;1445669633;AudioPreview221/v4/36/ed/d6/36edd6a5-2093-3aea-43f3-318f2b75373b/mzaf_14646237435212422067.plus.aac.p.m4a
I Will Survive;Gloria Gaynor;1978;1443818368;AudioPreview221/v4/e7/40/66/e74066a0-d000-1896-cd2e-7b2bc97393ad/mzaf_6935563640938257821.plus.aac.p.m4a
Y.M.C.A.;Village People;1978;1872719394;AudioPreview211/v4/b5/1c/d0/b51cd0b6-5e96-bd73-6848-2269f8ac51ac/mzaf_1939548211229172979.plus.aac.p.m4a;YMCA
Rasputin;Boney M.;1978;220139754;AudioPreview221/v4/bc/d4/e1/bcd4e148-12ce-a58f-a41d-0bff03df1779/mzaf_13074290728305647647.plus.aac.p.m4a
Daddy Cool;Boney M.;1976;250734713;AudioPreview221/v4/aa/99/a7/aa99a748-131d-e53f-6924-c07e0e36a51f/mzaf_11972785514262962237.plus.aac.p.m4a
September;Earth, Wind & Fire;1978;1456446747;AudioPreview211/v4/78/d4/95/78d49529-bd72-c490-5392-3a7f3d24755b/mzaf_6924139238970009441.plus.aac.p.m4a
Hotel California;Eagles;1976;635770202;AudioPreview211/v4/7b/7d/84/7b7d84d1-52e9-7fac-0a4b-8fde4dc5acaa/mzaf_3506302354204978680.plus.aac.p.m4a
Live Is Life;Opus;1984;388393693;Music/v4/4b/7c/4a/4b7c4a1c-b60d-53d6-094c-b0d6a3591a10/mzaf_8309502540095384783.plus.aac.p.m4a;Life Is Life
Self Control;Laura Branigan;1984;332666166;AudioPreview211/v4/5a/73/f6/5a73f64d-ad41-6cfc-0e85-741e4f63bc68/mzaf_9034753905038821643.plus.aac.p.m4a
Irgendwie, irgendwo, irgendwann;Nena;1984;1710210288;AudioPreview221/v4/bb/07/c1/bb07c199-f63f-6f96-6c68-3255f5c7ee02/mzaf_3176101235485271969.plus.aac.p.m4a
Der Kommissar;Falco;1981;256330039;AudioPreview211/v4/c9/72/d4/c972d4df-7d3a-b054-625c-8cf36602b1cc/mzaf_18326063542412012355.plus.aac.p.m4a
Rebel Yell;Billy Idol;1983;1728132314;AudioPreview221/v4/6a/05/ef/6a05ef6f-965f-fcd6-e791-a9bdbf05ffb0/mzaf_17811172469801160646.plus.aac.p.m4a
Voyage voyage;Desireless;1986;322417717;AudioPreview221/v4/c7/24/06/c7240641-7035-44a8-f2d0-e2ee8f197e2b/mzaf_2041993949195620983.plus.aac.p.m4a
Walk Like an Egyptian;The Bangles;1986;397587070;AudioPreview211/v4/48/64/fc/4864fc73-19d1-1aeb-c7a5-a83ff5508ec6/mzaf_14382765644607700273.plus.aac.p.m4a
Lambada;Kaoma;1989;267982253;AudioPreview221/v4/8b/83/21/8b8321b1-b9c7-48e3-3a0d-0af52e26ed70/mzaf_12220572086153356239.plus.aac.p.m4a
Don’t Worry Be Happy;Bobby McFerrin;1988;713721686;AudioPreview211/v4/fb/ee/d4/fbeed415-f1c0-aa01-b404-8fd0c6e31b20/mzaf_13465616795513115875.plus.aac.p.m4a
Heaven Is a Place on Earth;Belinda Carlisle;1987;1818605567;AudioPreview211/v4/95/7c/40/957c402d-5b13-8f57-b502-9eb254a6c274/mzaf_4769795865955979243.plus.aac.p.m4a
Down Under;Men at Work;1981;282960968;AudioPreview221/v4/76/1c/6e/761c6e1d-1b95-e87f-bcec-41afc0836a9a/mzaf_11800999298773408397.plus.aac.p.m4a
Take My Breath Away;Berlin;1986;387194076;AudioPreview211/v4/fb/74/fb/fb74fb0b-83f3-186a-4833-e0ebdb86cf10/mzaf_6965137412837280913.plus.aac.p.m4a
La Bamba;Los Lobos;1987;1388350880;AudioPreview221/v4/4e/f9/d9/4ef9d9d6-528f-cbb0-ca6d-d7850a84a039/mzaf_810016550204173881.plus.aac.p.m4a
Pump Up the Jam;Technotronic;1989;1440800296;AudioPreview221/v4/cd/24/04/cd2404d8-ec33-2d0b-6426-9f4037ddfe1c/mzaf_1717233101104902284.plus.aac.p.m4a
Push It;Salt-N-Pepa;1987;1422950119;AudioPreview211/v4/a4/6c/31/a46c3181-11fc-a97f-9dd2-5ee544ea6249/mzaf_3443462140320458793.plus.aac.p.m4a
I Don’t Want to Miss a Thing;Aerosmith;1998;322801285;AudioPreview221/v4/27/df/c8/27dfc80f-dee9-1fbc-b9d1-6a484463b02c/mzaf_510753560638036336.plus.aac.p.m4a
Nothing Else Matters;Metallica;1991;1571969050;AudioPreview211/v4/9b/a1/37/9ba137ed-330d-09e6-7449-e0557dfbe85d/mzaf_14863385354373294620.plus.aac.p.m4a
Losing My Religion;R.E.M.;1991;1442996689;AudioPreview221/v4/8d/e5/e1/8de5e164-6ca5-196a-01aa-9df15db2983d/mzaf_5664795847327332256.plus.aac.p.m4a
What’s Up?;4 Non Blondes;1992;1440902348;AudioPreview211/v4/d6/b1/ba/d6b1bac8-db47-6e68-42fb-6c71344b7859/mzaf_2727107394061003141.plus.aac.p.m4a;What’s Going On
The Look;Roxette;1988;935672093;AudioPreview211/v4/2d/c7/7d/2dc77d95-3f40-357a-29fa-52cfa4a7a3da/mzaf_688880961171024164.plus.aac.p.m4a;She’s Got the Look
It Must Have Been Love;Roxette;1990;976541447;AudioPreview211/v4/04/68/b8/0468b889-2f1a-4e8a-4ba3-a0791bfcc9a1/mzaf_16922070313942926111.plus.aac.p.m4a
Californication;Red Hot Chili Peppers;1999;948446135;AudioPreview211/v4/a8/0f/c3/a80fc353-0d46-2bae-fcb5-3309a8dab291/mzaf_14016528946754054551.plus.aac.p.m4a
No Scrubs;TLC;1999;298575248;AudioPreview221/v4/59/d7/cb/59d7cbad-8695-6bef-5784-05d678ad22ad/mzaf_10240892877744551995.plus.aac.p.m4a
Torn;Natalie Imbruglia;1997;262141688;AudioPreview221/v4/d1/d9/8a/d1d98aa8-d0eb-7a0f-7001-1187546a81c7/mzaf_4915357640467172813.plus.aac.p.m4a
The Rhythm of the Night;Corona;1993;1821144998;AudioPreview221/v4/c5/b2/d8/c5b2d89d-d7c6-83c4-57ba-c29856b769b0/mzaf_15102352144653368581.plus.aac.p.m4a
Insomnia;Faithless;1995;282789224;AudioPreview221/v4/c3/3b/69/c33b69e1-976d-2558-51aa-e7dd4e444e0a/mzaf_6968395987733036746.plus.aac.p.m4a
Lemon Tree;Fool’s Garden;1995;1642728104;AudioPreview211/v4/1d/b3/5a/1db35a01-5ad7-2588-934e-f6b990221630/mzaf_15573571474036973805.plus.aac.p.m4a
I’m Too Sexy;Right Said Fred;1991;714550695;AudioPreview125/v4/75/8e/68/758e6899-12bd-3d1d-2ba1-d0194adc5a08/mzaf_17903076565765872479.plus.aac.p.m4a
Nothing Compares 2 U;Sinéad O’Connor;1990;1631057872;AudioPreview221/v4/af/ae/41/afae4128-f730-ae11-bd7a-2f30b9acaea1/mzaf_10201337161886819138.plus.aac.p.m4a
Tears in Heaven;Eric Clapton;1992;1648144423;AudioPreview211/v4/f6/26/6a/f6266afe-37ec-8486-8f62-e45bbb2a72c0/mzaf_17532936821223198316.plus.aac.p.m4a
Angels;Robbie Williams;1997;727506102;AudioPreview211/v4/90/41/bf/9041bf4d-21d7-be0b-f48d-1da261cdc9b7/mzaf_13449384614633248572.plus.aac.p.m4a
Boom, Boom, Boom, Boom!!;Vengaboys;1998;1631123484;AudioPreview221/v4/88/af/43/88af4376-34c7-f897-0b77-914257ed1e5d/mzaf_1271337608534507316.plus.aac.p.m4a
Sandstorm;Darude;1999;338349243;AudioPreview221/v4/41/18/93/41189355-9033-e6e4-d7ce-97a7515e7aa9/mzaf_17924145138458674060.plus.aac.p.m4a
The Power;Snap!;1990;1437337382;AudioPreview211/v4/9a/84/db/9a84db86-13aa-f7e7-9146-40378edf7307/mzaf_4680915349358617286.plus.aac.p.m4a
Walking on Sunshine;Katrina and the Waves;1983;1438455621;AudioPreview221/v4/bc/37/bc/bc37bcfe-5706-1c18-f6de-38f17fb2f08c/mzaf_2977602956731318988.plus.aac.p.m4a
Relax;Frankie Goes to Hollywood;1983;1365569655;AudioPreview221/v4/6d/b6/48/6db648ab-8b25-648a-420a-15fd086f0947/mzaf_17017095599203750844.plus.aac.p.m4a
Hungry Like the Wolf;Duran Duran;1982;693610779;AudioPreview211/v4/3d/89/37/3d8937c0-0af8-8e56-7a05-84eb313bebf1/mzaf_6649517434617225776.plus.aac.p.m4a
Time After Time;Cyndi Lauper;1983;541518967;AudioPreview211/v4/9c/07/00/9c0700f9-83b9-3ee6-5543-bc9d084479d5/mzaf_2519030227890340152.plus.aac.p.m4a
Let’s Dance;David Bowie;1983;1475002923;AudioPreview221/v4/ea/e1/be/eae1be9d-611b-f67d-864f-1dc8df04726b/mzaf_8018381438157593013.plus.aac.p.m4a
`.trim().split('\n').map(l => { const [t, a, y, id, url, more = ''] = l.split(';'); return { t, a, y: +y, id: +id, url: 'https://audio-ssl.itunes.apple.com/itunes-assets/' + url, more }; });
QUESTIONS.hits = HITS;

// Holt die Hörproben. Auf dem Gerät bleiben immer nur das laufende und das nächste Lied, gespeichert wird nichts
const Hits = {
  WAIT: 16000, songs: new Map(), online: null,   // online: null = noch nicht geprüft
  async get(url, ms, method = 'GET') { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(url, { method, signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.arrayBuffer(); } finally { clearTimeout(t); } },
  // Gibt es Internet? Fragt nur, ob die erste Hörprobe da ist, und lädt sie nicht
  async check() { if (navigator.onLine === false) return this.online = false; try { await this.get(HITS[0].url, 6000, 'HEAD'); this.online = true; } catch { this.online = false; } return this.online; },
  // Falls Apple eine Hörprobe verschoben hat, steht hier die neue Adresse
  async fresh(id) { const d = JSON.parse(new TextDecoder().decode(await this.get('https://itunes.apple.com/lookup?country=de&id=' + id, 5000))); return d.results[0].previewUrl; },
  // Suche nach Titel, Künstler und Nebentitel. Groß und klein, Akzente, ä/ae und Satzzeichen sind egal, ein kleiner Tippfehler auch
  plain: x => x.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'´`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim(),
  words() { const own = { ä: 'ae', ö: 'oe', ü: 'ue' }; return this.list ||= HITS.map(h => { const all = `${h.t} ${h.a} ${h.more}`, two = all.toLowerCase().replace(/[äöü]/g, c => own[c]); return { t: this.plain(h.t), a: this.plain(h.a), all: `${this.plain(all)} ${this.plain(two)}`, solid: [h.t, h.a].map(x => this.plain(x).replace(/ /g, '')) }; }); },
  // Fehlt oder stimmt höchstens ein Buchstabe nicht?
  near(q, w) { if (q.length < 5) return false; for (let i = 0; i < q.length; i++) if (q[i] !== w[i]) { const a = q.slice(i + 1), b = w.slice(i), c = b.slice(1); return b.startsWith(a) || c.startsWith(a) || c.startsWith(q.slice(i)) || q[i] === w[i + 1] && q[i + 1] === w[i] && w.slice(i + 2).startsWith(q.slice(i + 2)); } return true; },
  find(text) {
    const q = this.plain(text), parts = q.split(' '), solid = q.replace(/ /g, ''); if (!q) return [];
    const rate = near => this.words().map((h, k) => {
      const w = h.all.split(' '); if (h.t.startsWith(q)) return [0, k]; if (h.a.startsWith(q)) return [1, k]; if (parts.every(p => w.some(x => x.startsWith(p)))) return [2, k];
      if (solid.length > 2 && h.solid.some(x => x.includes(solid))) return [3, k]; return near && parts.every(p => w.some(x => x.startsWith(p) || this.near(p, x))) ? [4, k] : null;
    }).filter(Boolean).sort((a, b) => a[0] - b[0] || HITS[a[1]].t.localeCompare(HITS[b[1]].t, 'de')).map(x => x[1]);
    const l = rate(false); return l.length ? l : rate(true);
  },
  clear() { this.songs.clear(); },
  want(k) {
    if (k === undefined || this.songs.has(k)) return; const e = { st: 'load', at: performance.now(), buf: null }, h = HITS[k]; this.songs.set(k, e);
    (async () => {
      let raw; try { raw = await this.get(h.url, 9000); } catch { raw = await this.get(await this.fresh(h.id), 9000); }
      Sound.start(); e.buf = await Sound.ctx.decodeAudioData(raw); e.buf.vol = this.loud(e.buf); e.st = 'ready'; this.online = true;
    })().catch(() => { e.st = 'bad'; });
  },
  // Alte Aufnahmen sind oft leiser. Der Faktor macht alle ungefähr gleich laut
  loud(b) { const d = b.getChannelData(0); let s = 0, n = 0; for (let i = 0; i < d.length; i += 97) { s += d[i] * d[i]; n++; } return clamp(0.17 / Math.sqrt(s / n || 1), 0.6, 1.8); },
  keep(list) { for (const k of this.songs.keys()) if (!list.includes(k)) this.songs.delete(k); },
  state(k) { const e = this.songs.get(k); return !e ? 'load' : e.st === 'load' && performance.now() - e.at > this.WAIT ? 'bad' : e.st; },
  sound(k) { const e = this.songs.get(k); return e && e.buf; }
};

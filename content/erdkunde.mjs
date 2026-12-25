// Stoff für die Landkarten-Jagd. Flächen und Flusslinien stehen in core/areas.js (scripts/build-maps.mjs).
const z = s => s.trim().split('\n').map(l => l.split('|'));
// Name im Kartensatz|mit Artikel|Schwierigkeit|Erklärung
export const fluesse = Object.fromEntries(z(`
Rhein|der Rhein|1|Der Rhein entspringt in den Schweizer Alpen und mündet in den Niederlanden in die Nordsee.
Donau|die Donau|1|Die Donau fließt durch zehn Länder, mehr als jeder andere Fluss, und mündet ins Schwarze Meer.
Elbe|die Elbe|1|Die Elbe entspringt im Riesengebirge in Tschechien und fließt durch Dresden, Magdeburg und Hamburg.
Oder|die Oder|2|Oder und Neiße bilden die Grenze zwischen Deutschland und Polen.
Weser|die Weser|1|Die Weser entsteht in Hann. Münden aus Werra und Fulda.
Werra|die Werra|3|Die Werra entspringt im Thüringer Wald. Zusammen mit der Fulda wird sie zur Weser.
Main|der Main|1|Der Main fließt durch Würzburg und Frankfurt und mündet bei Mainz in den Rhein.
Mosel|die Mosel|2|Die Mosel kommt aus den Vogesen und mündet am Deutschen Eck in Koblenz in den Rhein.
Neckar|der Neckar|2|Der Neckar fließt durch Stuttgart und Heidelberg und mündet in Mannheim in den Rhein.
Isar|die Isar|1|Die Isar kommt aus dem Karwendel, fließt durch München und mündet in die Donau.
Inn|der Inn|2|Der Inn kommt aus der Schweiz, fließt durch Innsbruck und mündet in Passau in die Donau.
Ems|die Ems|2|Die Ems mündet bei Emden in die Nordsee.
Ruhr|die Ruhr|2|Nach der Ruhr ist das Ruhrgebiet benannt. Sie mündet in Duisburg in den Rhein.
Saale|die Saale|3|Die Saale fließt durch Jena und Halle und mündet in die Elbe.
Lausitzer Neiße|die Lausitzer Neiße|2|Die Lausitzer Neiße fließt durch Görlitz und bildet dort die Grenze zu Polen.
Spree|die Spree|1|Die Spree fließt durch den Spreewald und Berlin und mündet in Spandau in die Havel.
Havel|die Havel|2|Die Havel fließt durch Potsdam und mündet in die Elbe.
Aller|die Aller|3|Die Aller fließt durch Celle und mündet bei Verden in die Weser.
Leine|die Leine|2|Die Leine fließt durch Göttingen und Hannover und mündet in die Aller.
Regnitz|die Regnitz|3|Die Regnitz fließt durch Erlangen und Bamberg und mündet in den Main.
Weichsel|die Weichsel|2|Die Weichsel ist der längste Fluss Polens. An ihr liegen Krakau und Warschau.
Dnepr|der Dnepr|2|Der Dnepr teilt die Ukraine fast in der Mitte. An ihm liegt Kiew.
Don|der Don|3|Der Don fließt durch den Süden Russlands ins Asowsche Meer.
Wolga|die Wolga|1|Die Wolga ist der längste Fluss Europas und mündet ins Kaspische Meer.
Rhône|die Rhône|2|Die Rhône fließt durch den Genfer See und Lyon und mündet ins Mittelmeer.
Loire|die Loire|2|Die Loire ist der längste Fluss Frankreichs und berühmt für ihre Schlösser.
Seine|die Seine|1|Die Seine fließt durch Paris und mündet in den Ärmelkanal.
Garonne|die Garonne|3|Die Garonne kommt aus den Pyrenäen und fließt durch Toulouse und Bordeaux.
Ebro|der Ebro|3|Der Ebro fließt durch Saragossa und mündet ins Mittelmeer.
Tajo|der Tajo|2|Der Tajo ist der längste Fluss der Iberischen Halbinsel und mündet bei Lissabon in den Atlantik.
Duero|der Duero|3|Der Duero heißt in Portugal Douro. An seiner Mündung liegt Porto.
Po|der Po|1|Der Po ist der längste Fluss Italiens und mündet in die Adria.
Themse|die Themse|1|Die Themse fließt durch Oxford und London in die Nordsee.
Theiß|die Theiß|3|Die Theiß fließt durch Ungarn und mündet in Serbien in die Donau.
Dnister|der Dnister|3|Der Dnister fließt durch die Ukraine und Moldau ins Schwarze Meer.
Düna|die Düna|3|Die Düna mündet bei Riga in die Ostsee. Auf Lettisch heißt sie Daugava.
Drau|die Drau|3|Die Drau kommt aus Südtirol, fließt durch Kärnten und mündet in die Donau.
Nil|der Nil|1|Der Nil fließt von Süden nach Norden und mündet in Ägypten ins Mittelmeer.
Amazonas|der Amazonas|1|Kein Fluss der Erde führt mehr Wasser als der Amazonas.
Kongo|der Kongo|2|Der Kongo ist der wasserreichste Fluss Afrikas und überquert zweimal den Äquator.
Niger|der Niger|2|Der Niger fließt in einem großen Bogen durch Westafrika und gab zwei Ländern den Namen: Niger und Nigeria.
Sambesi|der Sambesi|3|Der Sambesi stürzt an den Victoriafällen über 100 Meter in die Tiefe.
Oranje|der Oranje|3|Der Oranje fließt durch Südafrika in den Atlantik.
Mississippi|der Mississippi|1|Der Mississippi mündet bei New Orleans in den Golf von Mexiko.
Missouri|der Missouri|2|Der Missouri ist der längste Nebenfluss des Mississippi.
Yukon|der Yukon|2|Der Yukon fließt durch Kanada und Alaska ins Beringmeer.
Mackenzie|der Mackenzie|3|Der Mackenzie ist der längste Fluss Kanadas und mündet ins Nordpolarmeer.
Colorado|der Colorado|2|Der Colorado hat den Grand Canyon geformt.
Rio Grande|der Rio Grande|2|Der Rio Grande bildet einen großen Teil der Grenze zwischen den USA und Mexiko.
Sankt-Lorenz-Strom|der Sankt-Lorenz-Strom|3|Der Sankt-Lorenz-Strom verbindet die Großen Seen mit dem Atlantik.
Paraná|der Paraná|3|Der Paraná ist nach dem Amazonas der zweitlängste Fluss Südamerikas.
Orinoco|der Orinoco|3|Der Orinoco fließt durch Venezuela in den Atlantik.
Ganges|der Ganges|1|Der Ganges ist für Hindus ein heiliger Fluss.
Indus|der Indus|2|Der Indus gab Indien den Namen, fließt aber vor allem durch Pakistan.
Brahmaputra|der Brahmaputra|3|Der Brahmaputra entspringt in Tibet und vereinigt sich in Bangladesch mit dem Ganges.
Mekong|der Mekong|2|Der Mekong fließt durch sechs Länder und mündet in Vietnam ins Meer.
Jangtsekiang|der Jangtsekiang|2|Der Jangtsekiang ist der längste Fluss Asiens.
Gelber Fluss|der Gelbe Fluss|2|Der Gelbe Fluss heißt so, weil er viel gelblichen Lössschlamm mitführt.
Lena|die Lena|3|Die Lena fließt durch Sibirien ins Nordpolarmeer.
Ob|der Ob|3|Der Ob fließt durch Westsibirien ins Nordpolarmeer.
Jenissei|der Jenissei|3|Der Jenissei fließt mitten durch Sibirien von Süden nach Norden.
Amur|der Amur|3|Der Amur bildet einen Teil der Grenze zwischen Russland und China.
Euphrat|der Euphrat|2|Zwischen Euphrat und Tigris lag Mesopotamien, das „Zweistromland“.
Tigris|der Tigris|2|Am Tigris liegt Bagdad, die Hauptstadt des Irak.
Murray|der Murray|3|Der Murray ist der längste Fluss Australiens.
Darling|der Darling|3|Der Darling mündet im Südosten Australiens in den Murray.
Ural|der Ural|3|Der Fluss Ural mündet ins Kaspische Meer und gilt oft als Teil der Grenze zwischen Europa und Asien.
`).map(([n, ...r]) => [n, r]));
export const meere = Object.fromEntries(z(`
Nordsee|die Nordsee|1|Die Nordsee liegt zwischen Großbritannien, Norwegen und Deutschland.
Ostsee|die Ostsee|1|Die Ostsee ist ein Binnenmeer und nur über schmale Meerengen mit der Nordsee verbunden.
Mittelmeer|das Mittelmeer|1|Das Mittelmeer liegt zwischen Europa, Afrika und Asien.
Schwarzes Meer|das Schwarze Meer|1|Das Schwarze Meer ist über den Bosporus mit dem Marmarameer verbunden.
Adriatisches Meer|das Adriatische Meer|1|Die Adria trennt Italien vom Balkan.
Ägäisches Meer|das Ägäische Meer|2|Die Ägäis liegt zwischen Griechenland und der Türkei.
Ionisches Meer|das Ionische Meer|3|Das Ionische Meer liegt zwischen Süditalien und Griechenland.
Tyrrhenisches Meer|das Tyrrhenische Meer|3|Das Tyrrhenische Meer liegt zwischen Italien, Sardinien, Korsika und Sizilien.
Biskaya|die Biskaya|2|Der Golf von Biskaya liegt zwischen Frankreich und Nordspanien.
Irische See|die Irische See|2|Die Irische See trennt Irland von Großbritannien.
Ärmelkanal|den Ärmelkanal|1|Der Ärmelkanal trennt England von Frankreich.
Bottnischer Meerbusen|den Bottnischen Meerbusen|3|Der Bottnische Meerbusen liegt zwischen Schweden und Finnland.
Finnischer Meerbusen|den Finnischen Meerbusen|2|Der Finnische Meerbusen liegt zwischen Finnland und Estland.
Europäisches Nordmeer|das Europäische Nordmeer|3|Das Europäische Nordmeer liegt zwischen Norwegen, Island und Grönland.
Atlantischer Ozean|den Atlantischen Ozean|1|Der Atlantik liegt zwischen Amerika auf der einen und Europa und Afrika auf der anderen Seite.
Pazifischer Ozean|den Pazifischen Ozean|1|Der Pazifik ist der größte Ozean der Erde.
Indischer Ozean|den Indischen Ozean|1|Der Indische Ozean liegt zwischen Afrika, Asien und Australien.
Arktischer Ozean|den Arktischen Ozean|1|Der Arktische Ozean rund um den Nordpol ist der kleinste Ozean.
Karibisches Meer|das Karibische Meer|1|Die Karibik liegt zwischen Mittelamerika, Südamerika und den Antillen.
Golf von Mexiko|den Golf von Mexiko|2|Der Golf von Mexiko liegt zwischen Mexiko, den USA und Kuba.
Rotes Meer|das Rote Meer|1|Das Rote Meer liegt zwischen Afrika und der Arabischen Halbinsel.
Persischer Golf|den Persischen Golf|2|Der Persische Golf liegt zwischen dem Iran und der Arabischen Halbinsel.
Arabisches Meer|das Arabische Meer|2|Das Arabische Meer liegt zwischen der Arabischen Halbinsel und Indien.
Golf von Bengalen|den Golf von Bengalen|2|Der Golf von Bengalen liegt östlich von Indien.
Südchinesisches Meer|das Südchinesische Meer|2|Das Südchinesische Meer liegt zwischen China, Vietnam und den Philippinen.
Japanisches Meer|das Japanische Meer|2|Das Japanische Meer liegt zwischen Japan, Korea und Russland.
Kaspisches Meer|das Kaspische Meer|2|Das Kaspische Meer ist der größte See der Erde.
Hudson Bay|die Hudson Bay|2|Die Hudson Bay ist eine riesige Bucht im Norden Kanadas.
Beringmeer|das Beringmeer|2|Das Beringmeer liegt zwischen Sibirien und Alaska.
Tasmansee|die Tasmansee|3|Die Tasmansee liegt zwischen Australien und Neuseeland.
Korallenmeer|das Korallenmeer|2|Im Korallenmeer liegt das Great Barrier Reef.
Golf von Guinea|den Golf von Guinea|3|Im Golf von Guinea treffen sich der Äquator und der Nullmeridian.
`).map(([n, ...r]) => [n, r]));
// Karte|Stadt|Länge|Breite|Schwierigkeit|Erklärung
export const staedte = z(`
deutschland|Hamburg|10|53.55|1|Hamburg liegt an der Elbe, gut 100 Kilometer vor ihrer Mündung.
deutschland|Bremen|8.8|53.08|2|Bremen liegt an der Weser. Zum Bundesland gehört auch Bremerhaven.
deutschland|Hannover|9.73|52.37|2|Hannover ist die Hauptstadt von Niedersachsen.
deutschland|Frankfurt am Main|8.68|50.11|1|Frankfurt ist für seine Hochhäuser und den größten deutschen Flughafen bekannt.
deutschland|Stuttgart|9.18|48.78|2|Stuttgart ist die Hauptstadt von Baden-Württemberg.
deutschland|Dresden|13.74|51.05|1|Dresden liegt an der Elbe und ist berühmt für die Frauenkirche.
deutschland|Leipzig|12.37|51.34|2|In Leipzig wirkte Johann Sebastian Bach als Thomaskantor.
deutschland|Nürnberg|11.08|49.45|2|Nürnberg ist bekannt für den Christkindlesmarkt und die Lebkuchen.
deutschland|Rostock|12.13|54.09|2|Rostock liegt an der Warnow, kurz vor der Ostsee.
deutschland|Kiel|10.13|54.32|2|Kiel ist die Hauptstadt von Schleswig-Holstein.
deutschland|Magdeburg|11.63|52.13|2|Magdeburg ist die Hauptstadt von Sachsen-Anhalt.
deutschland|Erfurt|11.03|50.98|2|Erfurt ist die Hauptstadt von Thüringen.
deutschland|Freiburg im Breisgau|7.85|47.99|2|Freiburg liegt am Rand des Schwarzwalds.
deutschland|Saarbrücken|6.99|49.23|2|Saarbrücken liegt direkt an der Grenze zu Frankreich.
deutschland|Münster|7.63|51.96|3|Münster ist als Fahrradstadt bekannt. 1648 wurde hier der Westfälische Frieden geschlossen.
deutschland|Kassel|9.48|51.31|3|In Kassel findet alle fünf Jahre die documenta statt.
deutschland|Regensburg|12.1|49.02|3|In Regensburg steht eine Steinbrücke aus dem 12. Jahrhundert über die Donau.
deutschland|Flensburg|9.43|54.78|2|Flensburg liegt an der Grenze zu Dänemark.
deutschland|Görlitz|14.99|51.15|3|Görlitz ist die östlichste Stadt Deutschlands.
deutschland|Aachen|6.08|50.78|2|Aachen war die Lieblingspfalz Karls des Großen.
deutschland|Halberstadt|11.05|51.9|3|Halberstadt liegt nördlich des Harzes. In der Burchardikirche läuft ein Orgelstück bis zum Jahr 2640.
deutschland|Schwerin|11.41|53.63|3|Schwerin ist die Hauptstadt von Mecklenburg-Vorpommern.
europa|Paris|2.35|48.86|1|Paris liegt an der Seine im Norden Frankreichs.
europa|London|-0.12|51.5|1|London liegt an der Themse im Südosten Englands.
europa|Madrid|-3.7|40.42|1|Madrid liegt fast genau in der Mitte Spaniens.
europa|Barcelona|2.17|41.39|1|Barcelona liegt am Mittelmeer. Hier steht die Sagrada Família.
europa|Wien|16.37|48.21|1|Wien liegt an der Donau im Osten Österreichs.
europa|Prag|14.42|50.08|1|Prag liegt an der Moldau.
europa|Budapest|19.04|47.5|2|Die Donau trennt die Stadtteile Buda und Pest.
europa|Warschau|21.01|52.23|2|Warschau liegt an der Weichsel.
europa|Kopenhagen|12.57|55.68|1|Kopenhagen liegt auf den Inseln Seeland und Amager.
europa|Stockholm|18.07|59.33|2|Stockholm ist auf 14 Inseln gebaut.
europa|Oslo|10.75|59.91|2|Oslo liegt am Ende des Oslofjords.
europa|Helsinki|24.94|60.17|2|Helsinki liegt am Finnischen Meerbusen.
europa|Dublin|-6.26|53.35|2|Dublin liegt an der Ostküste Irlands.
europa|Brüssel|4.35|50.85|2|Brüssel ist Sitz der Europäischen Kommission.
europa|Amsterdam|4.9|52.37|1|Amsterdam hat mehr als 150 Grachten.
europa|Istanbul|28.98|41.01|1|Istanbul liegt auf zwei Kontinenten.
europa|Venedig|12.34|45.44|2|Venedig ist auf mehr als 100 kleinen Inseln gebaut.
europa|Neapel|14.27|40.85|2|Bei Neapel steht der Vulkan Vesuv.
europa|Kiew|30.52|50.45|2|Kiew liegt am Dnepr.
europa|Moskau|37.62|55.76|1|Moskau ist die größte Stadt, die ganz in Europa liegt.
europa|Reykjavík|-21.9|64.15|2|Reykjavík ist die nördlichste Hauptstadt eines unabhängigen Staates.
europa|Edinburgh|-3.19|55.95|3|Edinburgh ist die Hauptstadt von Schottland.
welt|New York|-74|40.7|1|New York liegt an der Mündung des Hudson in den Atlantik.
welt|Los Angeles|-118.24|34.05|1|Los Angeles liegt am Pazifik. Der Stadtteil Hollywood ist für seine Filme berühmt.
welt|Rio de Janeiro|-43.2|-22.9|1|Rio liegt an der Atlantikküste Brasiliens.
welt|Buenos Aires|-58.4|-34.6|2|Buenos Aires liegt am Río de la Plata.
welt|Mexiko-Stadt|-99.13|19.43|2|Mexiko-Stadt steht auf den Resten der Aztekenstadt Tenochtitlan.
welt|Kairo|31.24|30.04|1|Kairo liegt am Nil, ganz in der Nähe der Pyramiden von Gizeh.
welt|Nairobi|36.82|-1.29|3|Nairobi ist die Hauptstadt von Kenia. Am Stadtrand liegt ein Nationalpark mit Löwen.
welt|Dubai|55.27|25.2|2|In Dubai steht der Burj Khalifa, das höchste Gebäude der Welt (Stand 2025).
welt|Delhi|77.2|28.6|2|Zu Delhi gehört Neu-Delhi, die Hauptstadt Indiens.
welt|Peking|116.4|39.9|1|Peking liegt im Nordosten Chinas.
welt|Tokio|139.7|35.7|1|Tokio liegt auf der größten japanischen Insel Honshu.
welt|Singapur|103.8|1.35|2|Singapur ist Stadt und Staat zugleich und liegt fast am Äquator.
welt|Sydney|151.2|-33.87|1|Sydney liegt an der Südostküste Australiens.
welt|Honolulu|-157.86|21.31|3|Honolulu ist die Hauptstadt des US-Bundesstaats Hawaii.
welt|San Francisco|-122.42|37.77|2|San Francisco ist bekannt für die Golden Gate Bridge.
welt|Lima|-77.04|-12.05|3|Lima, die Hauptstadt Perus, liegt an der Pazifikküste.
`);
// Autokennzeichen der Landkreise, je Bundesland in der Reihenfolge von core/areas.js
export const kennzeichen = {
  'Baden-Württemberg': 'BB ES GP LB WN HN KÜN SHA TBB HDH AA KA RA MOS HD CW PF FDS FR EM OG RW VS TUT KN LÖ WT RT TÜ BL UL BC FN RV SIG',
  'Bayern': 'AÖ BGL TÖL DAH EBE EI ED FS FFB GAP LL MB MÜ M ND PAF RO STA TS WM DEG FRG KEH LA PA REG PAN SR DGF AS CHA NM NEW R SAD TIR BA BT CO FO HO KC KU LIF WUN AN ERH FÜ LAU NEA RH WUG AB KG NES HAS KT MIL MSP SW WÜ AIC A DLG GZ NU LI OAL MN DON OA',
  'Brandenburg': 'BAR LDS EE HVL MOL OHV OSL LOS OPR PM PR SPN TF UM',
  'Hessen': 'HP DA GG HG MKK MTK ERB OF RÜD FB GI LDK LM MR VB FD HEF KS HR KB ESW',
  'Mecklenburg-Vorpommern': 'MSE LRO VR NWM VG LUP',
  'Niedersachsen': 'GF GS HE NOM PE WF GÖ DH HM HI HOL NI SHG H CE CUX WL DAN LG OHZ ROW HK STD UE VER WST AUR CLP EL FRI NOH LER OL OS VEC BRA WTM',
  'Nordrhein-Westfalen': 'KLE ME NE VIE WES DN BM EU HS GM GL SU AC BOR COE RE ST WAF GT HF HX LIP MI PB EN HSK MK OE SI SO UN',
  'Rheinland-Pfalz': 'AW AK KH BIR MYK NR EMS WW COC SIM WIL BIT DAU TR AZ DÜW KIB GER KL KUS SÜW RP MZ PS',
  'Saarland': 'SB MZG NK SLS HOM WND',
  'Sachsen': 'BZ GR MEI PIR ERZ FG V Z L TDO',
  'Sachsen-Anhalt': 'SAW ABI JL BK BLK HZ MSH SK SLK SDL WB',
  'Schleswig-Holstein': 'HEI RZ NF OH PI PLÖ RD SL SE IZ OD',
  'Thüringen': 'EIC NDH UH KYF SM GTH SÖM HBN IK AP SON SLF SHK SOK GRZ ABG WAK',
};

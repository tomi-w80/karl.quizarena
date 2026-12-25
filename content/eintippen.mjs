// Land selbst eintippen. Stadt|ISO-Kürzel des Landes|Schwierigkeit|Erklärung – nur Städte, die keine Hauptstadt sind und deren Name eindeutig ist.
export const inWelchemLand = `
Mailand|it|1|Mailand liegt im Norden Italiens und ist für Mode bekannt.
Venedig|it|1|Venedig ist auf vielen kleinen Inseln gebaut.
Neapel|it|1|Neapel liegt am Fuß des Vesuvs.
Turin|it|2|Turin liegt am Rand der Alpen.
Barcelona|es|1|In Barcelona steht die berühmte Kirche Sagrada Família.
Sevilla|es|1|Sevilla liegt im Süden Spaniens und ist für Flamenco bekannt.
Valencia|es|2|Aus der Gegend von Valencia kommt die Paella.
Marseille|fr|1|Marseille hat einen der größten Häfen am Mittelmeer.
Lyon|fr|1|Lyon liegt an den Flüssen Rhône und Saône.
Nizza|fr|1|Nizza liegt an der Côte d’Azur.
Straßburg|fr|1|In Straßburg tagt das Europäische Parlament.
Bordeaux|fr|2|Die Gegend um Bordeaux ist für Wein bekannt.
Liverpool|gb|1|Aus Liverpool kommen die Beatles.
Manchester|gb|1|Manchester liegt im Nordwesten Englands.
Edinburgh|gb|2|Edinburgh ist die Hauptstadt von Schottland, einem Teil Großbritanniens.
Rotterdam|nl|1|Rotterdam hat den größten Hafen Europas.
Antwerpen|be|1|Antwerpen ist für den Handel mit Diamanten bekannt.
Brügge|be|2|Brügge hat eine Altstadt mit vielen Kanälen.
Zürich|ch|1|Zürich ist die größte Stadt der Schweiz.
Genf|ch|1|In Genf haben viele internationale Organisationen ihren Sitz.
Basel|ch|1|Basel liegt am Rhein, nahe an Deutschland und Frankreich.
Salzburg|at|1|In Salzburg wurde Mozart geboren.
Innsbruck|at|1|Innsbruck ist die Hauptstadt von Tirol.
Graz|at|1|Graz ist die zweitgrößte Stadt Österreichs.
Linz|at|2|Linz liegt an der Donau.
Krakau|pl|1|Krakau war früher die Hauptstadt der polnischen Könige.
Danzig|pl|1|Danzig liegt an der Ostsee.
Breslau|pl|2|Breslau liegt an der Oder.
Brünn|cz|2|Brünn ist die zweitgrößte Stadt Tschechiens.
Pilsen|cz|2|Nach Pilsen ist eine Biersorte benannt.
Göteborg|se|1|Göteborg liegt an der Westküste Schwedens.
Malmö|se|2|Malmö ist über die Öresundbrücke mit Kopenhagen verbunden.
Bergen|no|2|Bergen liegt an der Westküste zwischen vielen Fjorden.
Aarhus|dk|2|Aarhus ist die zweitgrößte Stadt Dänemarks.
Porto|pt|1|Nach Porto ist der Portwein benannt.
Thessaloniki|gr|1|Thessaloniki ist die zweitgrößte Stadt Griechenlands.
Istanbul|tr|1|Istanbul liegt in Europa und in Asien.
Antalya|tr|1|Antalya liegt an der türkischen Mittelmeerküste.
Izmir|tr|2|Izmir liegt an der Ägäis.
Sankt Petersburg|ru|1|Sankt Petersburg war früher die Hauptstadt der Zaren.
Wladiwostok|ru|2|In Wladiwostok endet die Transsibirische Eisenbahn.
Odessa|ua|2|Odessa liegt am Schwarzen Meer.
Lwiw|ua|3|Lwiw heißt auf Deutsch auch Lemberg.
Dubrovnik|hr|1|Die Altstadt von Dubrovnik ist von einer großen Mauer umgeben.
Split|hr|2|In Split steht der Palast des römischen Kaisers Diokletian.
Debrecen|hu|3|Debrecen ist die zweitgrößte Stadt Ungarns.
Timișoara|ro|3|Timișoara heißt auf Deutsch Temeswar.
Warna|bg|3|Warna ist ein Badeort am Schwarzen Meer.
New York|us|1|In New York steht die Freiheitsstatue.
Los Angeles|us|1|Zu Los Angeles gehört Hollywood.
Chicago|us|1|Chicago liegt am Michigansee.
San Francisco|us|1|San Francisco ist für die Golden Gate Bridge bekannt.
Las Vegas|us|1|Las Vegas liegt mitten in der Wüste von Nevada.
Miami|us|1|Miami liegt in Florida.
Toronto|ca|1|Toronto ist die größte Stadt Kanadas.
Vancouver|ca|1|Vancouver liegt am Pazifik.
Montreal|ca|2|In Montreal sprechen die meisten Menschen Französisch.
Cancún|mx|2|Cancún ist ein Badeort am Karibischen Meer.
Acapulco|mx|2|In Acapulco springen mutige Menschen von hohen Klippen ins Meer.
Rio de Janeiro|br|1|Über Rio de Janeiro wacht eine große Christusstatue.
São Paulo|br|1|São Paulo ist die größte Stadt Brasiliens.
Medellín|co|3|Medellín wird Stadt des ewigen Frühlings genannt.
Cusco|pe|2|Cusco war die Hauptstadt des Inkareichs.
Guayaquil|ec|3|Guayaquil hat den wichtigsten Hafen Ecuadors.
Valparaíso|cl|3|Valparaíso liegt mit bunten Häusern an steilen Hügeln.
Ushuaia|ar|3|Ushuaia ist eine der südlichsten Städte der Welt.
Shanghai|cn|1|Shanghai ist eine der größten Städte der Welt.
Hongkong|cn|2|Hongkong gehört seit 1997 wieder zu China.
Osaka|jp|1|Osaka ist eine der größten Städte Japans.
Kyoto|jp|2|Kyoto war über tausend Jahre lang die Hauptstadt Japans.
Hiroshima|jp|1|Auf Hiroshima fiel 1945 die erste Atombombe.
Busan|kr|3|Busan ist eine große Hafenstadt.
Mumbai|in|1|Mumbai hieß früher Bombay.
Kalkutta|in|2|In Kalkutta half Mutter Teresa armen Menschen.
Agra|in|2|In Agra steht das Taj Mahal.
Karatschi|pk|2|Karatschi ist die größte Stadt Pakistans.
Dubai|ae|1|In Dubai steht das höchste Gebäude der Welt, der Burj Khalifa (Stand 2026).
Mekka|sa|1|Mekka ist die heiligste Stadt des Islam.
Ho-Chi-Minh-Stadt|vn|2|Ho-Chi-Minh-Stadt hieß früher Saigon.
Chiang Mai|th|3|Chiang Mai liegt im Norden Thailands.
Sydney|au|1|In Sydney steht das berühmte Opernhaus.
Melbourne|au|1|Melbourne ist eine der größten Städte Australiens.
Perth|au|2|Perth liegt an der Westküste Australiens.
Auckland|nz|2|Auckland ist die größte Stadt Neuseelands.
Kapstadt|za|1|Über Kapstadt erhebt sich der Tafelberg.
Johannesburg|za|2|Johannesburg ist die größte Stadt Südafrikas.
Alexandria|eg|2|In Alexandria stand in der Antike ein berühmter Leuchtturm.
Luxor|eg|2|Bei Luxor liegt das Tal der Könige.
Casablanca|ma|1|Casablanca ist die größte Stadt Marokkos.
Marrakesch|ma|2|Marrakesch ist für seinen großen Markt bekannt.
Mombasa|ke|3|Mombasa ist eine Hafenstadt am Indischen Ozean.
Lagos|ng|2|Lagos ist die größte Stadt Nigerias.
Timbuktu|ml|3|Timbuktu war im Mittelalter eine reiche Handelsstadt am Rand der Sahara.
Haifa|il|3|Haifa hat einen großen Hafen am Mittelmeer.
`.trim().split('\n').map(l => l.split('|'));
// Was außer dem Namen in der Länderliste auch als richtig zählt
export const auch = { gb: 'Vereinigtes Königreich|England|Schottland|UK|United Kingdom|Great Britain|Britannien', us: 'Vereinigte Staaten|Vereinigte Staaten von Amerika|Amerika|United States|U.S.A.|US', nl: 'Holland|Die Niederlande', cz: 'Tschechei|Tschechische Republik', ae: 'VAE|Arabische Emirate|Emirate|Die Vereinigten Arabischen Emirate', by: 'Weißrussland|Weissrussland|Belarus', ch: 'Die Schweiz', tr: 'Die Türkei', ua: 'Die Ukraine', cn: 'Volksrepublik China|VR China', kr: 'Süd-Korea|Süd Korea|Korea|Republik Korea', kp: 'Nord-Korea|Nord Korea', ru: 'Russische Föderation', ie: 'Republik Irland', cd: 'Kongo|DR Kongo|Kongo-Kinshasa|Demokratische Republik Kongo', cg: 'Kongo|Kongo-Brazzaville', za: 'Süd-Afrika|Süd Afrika|Republik Südafrika', bw: 'Botsuana', zw: 'Zimbabwe', ke: 'Kenya', mm: 'Birma|Burma', ci: "Côte d'Ivoire|Cote d'Ivoire", sz: 'Swasiland', mk: 'Mazedonien|Nord-Mazedonien', ba: 'Bosnien|Bosnien-Herzegowina|Bosnien & Herzegowina', do: 'Dom Rep|Dom. Rep.|DomRep', kg: 'Kirgistan|Kirgisien', kz: 'Kasachstan', sa: 'Saudi Arabien|Saudiarabien', nz: 'Neu-Seeland|Neu Seeland', pg: 'Papua Neuguinea|Papua', il: 'Israel', md: 'Moldawien|Republik Moldau', tl: 'Osttimor|Timor Leste|Ost-Timor', dj: 'Djibouti', rw: 'Rwanda', tz: 'Tanzania', gw: 'Guinea Bissau', cf: 'Zentralafrika', td: 'Der Tschad', ir: 'Der Iran', iq: 'Der Irak', mn: 'Die Mongolei', sk: 'Die Slowakei|Slowakische Republik', lb: 'Der Libanon', ye: 'Der Jemen', sd: 'Der Sudan', ss: 'Süd-Sudan|Süd Sudan', is: 'Iceland', ph: 'Die Philippinen', lk: 'Ceylon|Srilanka', gm: 'Gambia' };
// Umrisse, die man ohne Auswahl erkennen kann
export const umrissTippen = 'it de fr es gb us au gr pt no se fi is pl ch at nl dk tr ru ua cn jp in kr vn th sa eg za mg br ar cl mx ca cu nz ro ie be cz hu hr id lk so no kz ng pe'.split(' ');

// iso|Name|Hauptstadt|Erdteil|Schwierigkeit|„von …“ (nur wenn nicht „von Name“)|Name im Kartensatz (nur wenn anders als das ISO-Verzeichnis)
// Hauptstadt „-“: keine Hauptstadtfrage (umstritten, gleichnamig oder ohne Hauptstadt).
// „*“ hinter der Schwierigkeit: auf der Weltkarte zu klein zum Antippen.
export const laender = `
al|Albanien|Tirana|Europa|2
ad|Andorra|Andorra la Vella|Europa|3*
at|Österreich|Wien|Europa|1
be|Belgien|Brüssel|Europa|1
ba|Bosnien und Herzegowina|Sarajevo|Europa|3||Bosnia and Herz.
bg|Bulgarien|Sofia|Europa|2
hr|Kroatien|Zagreb|Europa|1
cy|Zypern|Nikosia|Europa|3
cz|Tschechien|Prag|Europa|1
dk|Dänemark|Kopenhagen|Europa|1
ee|Estland|Tallinn|Europa|2
fi|Finnland|Helsinki|Europa|1
fr|Frankreich|Paris|Europa|1
de|Deutschland|Berlin|Europa|1
gr|Griechenland|Athen|Europa|1
hu|Ungarn|Budapest|Europa|1
is|Island|Reykjavík|Europa|1
ie|Irland|Dublin|Europa|1
it|Italien|Rom|Europa|1
lv|Lettland|Riga|Europa|2
lt|Litauen|Vilnius|Europa|2
lu|Luxemburg|Luxemburg|Europa|2
md|Moldau|Chișinău|Europa|3|der Republik Moldau
me|Montenegro|Podgorica|Europa|3
nl|Niederlande|Amsterdam|Europa|1|der Niederlande
mk|Nordmazedonien|Skopje|Europa|3||Macedonia
no|Norwegen|Oslo|Europa|1
pl|Polen|Warschau|Europa|1
pt|Portugal|Lissabon|Europa|1
ro|Rumänien|Bukarest|Europa|2
rs|Serbien|Belgrad|Europa|2
sk|Slowakei|Bratislava|Europa|2|der Slowakei
si|Slowenien|Ljubljana|Europa|2
es|Spanien|Madrid|Europa|1
se|Schweden|Stockholm|Europa|1
ch|Schweiz|Bern|Europa|1|der Schweiz
gb|Großbritannien|London|Europa|1||United Kingdom
ua|Ukraine|Kyjiw (Kiew)|Europa|2|der Ukraine
by|Belarus|Minsk|Europa|2
ru|Russland|Moskau|Europa|1||Russia
tr|Türkei|Ankara|Asien|1|der Türkei|Turkey
ge|Georgien|Tiflis|Asien|3
am|Armenien|Jerewan|Asien|3
az|Aserbaidschan|Baku|Asien|3
kz|Kasachstan|Astana|Asien|2
uz|Usbekistan|Taschkent|Asien|3
tm|Turkmenistan|Aschgabat|Asien|3
kg|Kirgisistan|Bischkek|Asien|3
mn|Mongolei|Ulaanbaatar|Asien|2|der Mongolei
cn|China|Peking|Asien|1
jp|Japan|Tokio|Asien|1
kr|Südkorea|Seoul|Asien|1||South Korea
kp|Nordkorea|Pjöngjang|Asien|2||North Korea
in|Indien|Neu-Delhi|Asien|1
pk|Pakistan|Islamabad|Asien|2
bd|Bangladesch|Dhaka|Asien|2
np|Nepal|Kathmandu|Asien|2
bt|Bhutan|Thimphu|Asien|3
th|Thailand|Bangkok|Asien|1
vn|Vietnam|Hanoi|Asien|2||Vietnam
la|Laos|Vientiane|Asien|3||Laos
kh|Kambodscha|Phnom Penh|Asien|3
my|Malaysia|Kuala Lumpur|Asien|2
ph|Philippinen|Manila|Asien|2|der Philippinen
ir|Iran|Teheran|Asien|2|des Iran|Iran
iq|Irak|Bagdad|Asien|2|des Irak
sa|Saudi-Arabien|Riad|Asien|2
ye|Jemen|Sanaa|Asien|3|des Jemen
om|Oman|Maskat|Asien|3|des Oman
ae|Vereinigte Arabische Emirate|Abu Dhabi|Asien|2|der Vereinigten Arabischen Emirate
qa|Katar|Doha|Asien|2
jo|Jordanien|Amman|Asien|2
lb|Libanon|Beirut|Asien|3*|des Libanon
eg|Ägypten|Kairo|Afrika|1
ma|Marokko|Rabat|Afrika|2
dz|Algerien|Algier|Afrika|2
tn|Tunesien|Tunis|Afrika|1
ly|Libyen|Tripolis|Afrika|2
sd|Sudan|Khartum|Afrika|3|des Sudan
et|Äthiopien|Addis Abeba|Afrika|2
ke|Kenia|Nairobi|Afrika|2
ug|Uganda|Kampala|Afrika|3
rw|Ruanda|Kigali|Afrika|3*
tz|Tansania|Dodoma|Afrika|3||Tanzania
so|Somalia|Mogadischu|Afrika|3
sn|Senegal|Dakar|Afrika|2|des Senegal
ml|Mali|Bamako|Afrika|3
gh|Ghana|Accra|Afrika|2
ng|Nigeria|Abuja|Afrika|2
cm|Kamerun|Yaoundé|Afrika|3
cd|Demokratische Republik Kongo|Kinshasa|Afrika|3|der Demokratischen Republik Kongo|Dem. Rep. Congo
ao|Angola|Luanda|Afrika|3
zm|Sambia|Lusaka|Afrika|3
zw|Simbabwe|Harare|Afrika|3
bw|Botswana|Gaborone|Afrika|3
na|Namibia|Windhoek|Afrika|2
mz|Mosambik|Maputo|Afrika|3
mg|Madagaskar|Antananarivo|Afrika|2
za|Südafrika|Pretoria|Afrika|1
us|USA|Washington, D.C.|Nordamerika|1|der USA|United States of America
ca|Kanada|Ottawa|Nordamerika|1
mx|Mexiko|Mexiko-Stadt|Nordamerika|1
cu|Kuba|Havanna|Nordamerika|1
jm|Jamaika|Kingston|Nordamerika|2*
ht|Haiti|Port-au-Prince|Nordamerika|3*
do|Dominikanische Republik|Santo Domingo|Nordamerika|2*|der Dominikanischen Republik|Dominican Rep.
gt|Guatemala|Guatemala-Stadt|Nordamerika|2
hn|Honduras|Tegucigalpa|Nordamerika|3
ni|Nicaragua|Managua|Nordamerika|3
cr|Costa Rica|San José|Nordamerika|2
pa|Panama|Panama-Stadt|Nordamerika|2
co|Kolumbien|Bogotá|Südamerika|2
ve|Venezuela|Caracas|Südamerika|2||Venezuela
ec|Ecuador|Quito|Südamerika|2
pe|Peru|Lima|Südamerika|1
bo|Bolivien|Sucre|Südamerika|3||Bolivia
cl|Chile|Santiago de Chile|Südamerika|2
ar|Argentinien|Buenos Aires|Südamerika|1
uy|Uruguay|Montevideo|Südamerika|2
py|Paraguay|Asunción|Südamerika|3
br|Brasilien|Brasília|Südamerika|1
au|Australien|Canberra|Ozeanien|1
nz|Neuseeland|Wellington|Ozeanien|1
pg|Papua-Neuguinea|Port Moresby|Ozeanien|3
fj|Fidschi|Suva|Ozeanien|3*
af|Afghanistan|Kabul|Asien|3*
ag|Antigua und Barbuda|Saint John’s|Nordamerika|3*
bb|Barbados|Bridgetown|Nordamerika|3*
bf|Burkina Faso|Ouagadougou|Afrika|3*
bh|Bahrain|Manama|Asien|3*
bi|Burundi|Gitega|Afrika|3*
bj|Benin|Porto-Novo|Afrika|3*
bn|Brunei|Bandar Seri Begawan|Asien|3*
bs|Bahamas|Nassau|Nordamerika|2*|der Bahamas
bz|Belize|Belmopan|Nordamerika|3*
cf|Zentralafrikanische Republik|Bangui|Afrika|3*|der Zentralafrikanischen Republik
cg|Republik Kongo|Brazzaville|Afrika|3*|der Republik Kongo
ci|Elfenbeinküste|Yamoussoukro|Afrika|3*|der Elfenbeinküste
cv|Kap Verde|Praia|Afrika|3*
dj|Dschibuti|Dschibuti-Stadt|Afrika|3*
dm|Dominica|Roseau|Nordamerika|3*
er|Eritrea|Asmara|Afrika|3*
fm|Mikronesien|Palikir|Ozeanien|3*
ga|Gabun|Libreville|Afrika|3*
gd|Grenada|St. George’s|Nordamerika|3*
gm|Gambia|Banjul|Afrika|3*
gn|Guinea|Conakry|Afrika|3*
gw|Guinea-Bissau|Bissau|Afrika|3*
gy|Guyana|Georgetown|Südamerika|3*
id|Indonesien|Jakarta|Asien|2*
il|Israel|-|Asien|2*
ki|Kiribati|South Tarawa|Ozeanien|3*
km|Komoren|Moroni|Afrika|3*|der Komoren
kn|St. Kitts und Nevis|Basseterre|Nordamerika|3*
kw|Kuwait|Kuwait-Stadt|Asien|3*
lc|St. Lucia|Castries|Nordamerika|3*
li|Liechtenstein|Vaduz|Europa|2*
lk|Sri Lanka|-|Asien|3*
lr|Liberia|Monrovia|Afrika|3*
ls|Lesotho|Maseru|Afrika|3*
mc|Monaco|Monaco-Stadt|Europa|2*
mh|Marshallinseln|Majuro|Ozeanien|3*|der Marshallinseln
mm|Myanmar|Naypyidaw|Asien|3*
mr|Mauretanien|Nouakchott|Afrika|3*
mt|Malta|Valletta|Europa|2*
mu|Mauritius|Port Louis|Afrika|3*
mv|Malediven|Malé|Asien|2*|der Malediven
mw|Malawi|Lilongwe|Afrika|3*
ne|Niger|Niamey|Afrika|3*|des Niger
nr|Nauru|-|Ozeanien|3*
pw|Palau|Ngerulmud|Ozeanien|3*
sb|Salomonen|Honiara|Ozeanien|3*|der Salomonen
sc|Seychellen|Victoria|Afrika|3*|der Seychellen
sg|Singapur|-|Asien|2*
sl|Sierra Leone|Freetown|Afrika|3*
sm|San Marino|San Marino|Europa|3*
sr|Suriname|Paramaribo|Südamerika|3*
ss|Südsudan|Juba|Afrika|3*|des Südsudan
st|São Tomé und Príncipe|São Tomé|Afrika|3*
sv|El Salvador|San Salvador|Nordamerika|3*
sy|Syrien|Damaskus|Asien|2*
sz|Eswatini|Mbabane|Afrika|3*
td|Tschad|N’Djamena|Afrika|3*|des Tschad
tg|Togo|Lomé|Afrika|3*
tj|Tadschikistan|Duschanbe|Asien|3*
tl|Timor-Leste|Dili|Asien|3*
to|Tonga|Nukuʻalofa|Ozeanien|3*
tt|Trinidad und Tobago|Port of Spain|Nordamerika|3*
tv|Tuvalu|Funafuti|Ozeanien|3*
va|Vatikanstadt|-|Europa|2*|der Vatikanstadt
vc|St. Vincent und die Grenadinen|Kingstown|Nordamerika|3*|von St. Vincent und den Grenadinen
vu|Vanuatu|Port Vila|Ozeanien|3*
ws|Samoa|Apia|Ozeanien|3*
`.trim().split('\n').map(z => { const [iso, name, hauptstadt, teil, d, von, map] = z.split('|'); return { iso, name, hauptstadt, teil, d: parseInt(d), klein: d.endsWith('*'), von: von || 'von ' + name, map }; });
// Flaggen, die man leicht verwechselt, stehen nie zusammen zur Auswahl.
export const zwillinge = [['nl', 'lu'], ['ro', 'md'], ['ie', 'it'], ['sk', 'si'], ['no', 'is'], ['au', 'nz'], ['co', 'ec'], ['co', 've'], ['ec', 've'], ['ru', 'rs'], ['ru', 'sk'], ['ru', 'si'], ['sn', 'ml'], ['hn', 'ni'], ['jo', 'sd'], ['iq', 'ye'], ['iq', 'eg'], ['eg', 'ye'], ['sn', 'cm'], ['ml', 'cm'],
  ['id', 'mc'], ['id', 'pl'], ['mc', 'pl'], ['bh', 'qa'], ['td', 'ro'], ['td', 'md'], ['ci', 'ie'], ['ci', 'ne'], ['sy', 'iq'], ['sy', 'eg'], ['sy', 'ye'], ['sv', 'ni'], ['sv', 'hn'], ['gn', 'ml'], ['gn', 'sn'], ['gn', 'cm'], ['li', 'ht'], ['kw', 'jo'], ['kw', 'ae'], ['tv', 'au'], ['tv', 'nz'], ['tv', 'fj'], ['bj', 'gw'], ['gw', 'gh'], ['st', 'gh'], ['cg', 'cm'], ['lr', 'us'], ['sy', 'jo'], ['kn', 'tt']];

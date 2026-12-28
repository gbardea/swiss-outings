/* Swiss Outings — which canton an event is in (events only store a town and a rough region) */
(function(){
"use strict";
const T = {
  AG:"Aarau|Baden|Wettingen|Laufenburg|Bremgarten|Rheinfelden|Brugg|Bözberg|Kleindöttingen|Thalheim AG|Wittnau|Effingen|Muri AG|Muri|Bad Zurzach|Bözen|Döttingen|Elfingen|Fahrwangen|Frick|Gipf-Oberfrick|Hallwil|Hellikon|Kölliken|Meisterschwanden|Mönthal|Rottenschwil|Villnachern|Wildegg|Zofingen|Lenzburg|Seengen|Würenlos|Spreitenbach",
  AI:"Appenzell|Gonten|Jakobsbad|Weissbad|Brülisau|Wasserauen|Oberegg",
  AR:"Urnäsch|Schwägalp|Herisau|Waldstatt|Stein AR|Heiden|Appenzell Ausserrhoden|Teufen AR|Gais|Trogen|Speicher|Hundwil|Schwellbrunn",
  BE:"Bern|Rubigen|Hofstetten bei Brienz|Interlaken|Thun|Nods|Wabern bei Bern|Wabern (Bern)|Wabern|Adelboden|Grindelwald|Langenthal|Rüti bei Riggisberg|Rüti b. Riggisberg|Biel/Bienne|Biel|Burgdorf|Rüeggisberg|Sangernboden|Schwarzenburg|Schwenden im Diemtigtal|Schwenden (Diemtigtal)|Sigriswil|Sundlauenen|Achseten (Frutigen)|Frutigen|Aeschiried|Büren an der Aare|Eriz|Guttannen|Huttwil|Kandersteg|Längenbühl|Laupen|Lenk|Meiringen|Merligen|Mürren|Oey (Diemtigen)|Reichenbach im Kandertal|Ringgenberg|Rüschegg|Saanen|Saanenmöser|Gstaad|Spiez|Wattenwil|Wengen|Zollikofen|Brienz|Lauterbrunnen|Köniz|Ostermundigen",
  BL:"Augst|Allschwil|Dittingen|Gelterkinden|Liestal|Reinach BL|Sissach|Münchenstein|Muttenz|Pratteln",
  BS:"Basel|Riehen (Basel)|Riehen",
  FR:"Estavayer-le-Lac|Bulle|Fribourg|Murten|Moléson-sur-Gruyères|Gruyères|Charmey|Châtel-St-Denis|Jaun|Albeuve|Plaffeien|Schwarzsee|La Roche|Les Paccots|Lully|Mont-Vully",
  GE:"Genève|Geneva|Genf|Carouge",
  GL:"Glarus|Braunwald|Elm|Näfels|Linthal",
  GR:"Falera|Thusis|Arosa|St. Moritz|Zernez|Bever|Chur|Lenzerheide|Pontresina|Samedan|Scuol|Silvaplana|Splügen|Tschiertschen|Andeer|Avers|Bergün|Castasegna|Champfèr (St. Moritz)|Davos|Degen|Feldis|Guarda|Laax|Flims|Maloja|San Bernardino|Sent|Klosters|Vals|Zuoz|Sils|Müstair|Savognin|Seewis|Disentis",
  JU:"Saignelégier|Delémont|Porrentruy",
  LU:"Luzern|Lucerne|Sempach|Sörenberg|Kriens|Marbach LU|Willisau|Eschenbach LU|Escholzmatt|Flühli|Hasle LU|Schüpfheim|Emmen|Sursee|Weggis|Vitznau",
  NE:"Neuchâtel|St-Blaise|La Chaux-de-Fonds|Le Locle|Les Brenets",
  NW:"Stans|Dallenwil|Emmetten|Hergiswil|Beckenried|Buochs|Stansstad",
  OW:"Engelberg|Giswil|Kägiswil|Kerns|Melchsee-Frutt|Sarnen|Sachseln|Lungern",
  SG:"Rapperswil-Jona|Rapperswil|Jona|Wildhaus|St. Gallen|Wildhaus-Alt St. Johann|Unterwasser|Ebnat-Kappel|Altstätten|Mels|Wil|Wil SG|Andwil|Bad Ragaz|Buchs SG|Degersheim|Ermenswil|Kirchberg SG|Nesslau|Rorschach|Schänis|Uznach|Wattwil|Weisstannen|Werdenberg (Buchs SG)|Flums|Flumserberg|Gossau SG|Walenstadt|Sargans",
  SH:"Schaffhausen|Stein am Rhein|Osterfingen|Beggingen|Hallau|Neuhausen am Rheinfall|Ramsen",
  SO:"Solothurn|Kestenholz|Feldbrunnen-St. Niklaus|Kienberg|Niedergösgen|Olten|Grenchen",
  SZ:"Einsiedeln|Stoos|Goldau|Sattel|Schwyz|Küssnacht am Rigi|Muotathal|Brunnen|Morschach|Oberiberg|Arth|Merlischachen|Rigi|Rigi Klösterli|Unteriberg|Pfäffikon SZ|Lachen|Wollerau|Freienbach|Alpthal",
  TG:"Frauenfeld|Kreuzlingen|Weinfelden|Arbon|Warth|Aadorf|Fischingen|Hauptwil|Lengwil|Romanshorn|Steckborn|Lake Constance (TG)|Ermatingen|Amriswil",
  TI:"Locarno|Ascona|Bellinzona|Tesserete|Verscio|Campo Blenio|Chiasso|Lugano|Mendrisio|Moghegno|Airolo",
  UR:"Isenthal|Altdorf|Andermatt|Bürglen|Realp|Flüelen|Erstfeld",
  VD:"Lausanne|Payerne|Cudrefin|Les Mosses|Morges|Moudon|Nyon|Château-d'Œx|Crans-près-Céligny|Cully|Le Pont|Montreux|Vevey|Veytaux|Leysin|Yverdon-les-Bains|Villars|Les Diablerets|Aigle|Saint-Cergue|Rolle",
  VS:"Zermatt|Bettmeralp|Fiesch|Leukerbad|Saas-Fee|Salgesch|Sion|Wiler (Lötschen)|Binn|Blatten-Belalp|Brig|Brig-Glis|Champéry|Crans-Montana|Ernen|Evolène|Évolène|Gampel|Monthey|Sierre|Simplon Dorf|Verbier|Vercorin|Martigny|Visp|Riederalp|Naters",
  ZG:"Zug|Baar|Cham|Hünenberg|Unterägeri|Oberägeri|Risch|Rotkreuz|Walchwil",
  ZH:"Zürich|Zurich|Winterthur|Uster|Küsnacht|Meilen|Kloten|Bülach"
};
const by = {}; Object.keys(T).forEach(k => T[k].split("|").forEach(t => by[t.toLowerCase()] = k));
const NAME = {AG:"Aargau",AI:"Appenzell Innerrhoden",AR:"Appenzell Ausserrhoden",BE:"Bern",BL:"Basel-Landschaft",BS:"Basel-Stadt",FR:"Fribourg",GE:"Geneva",GL:"Glarus",GR:"Graubünden",JU:"Jura",LU:"Lucerne",NE:"Neuchâtel",NW:"Nidwalden",OW:"Obwalden",SG:"St. Gallen",SH:"Schaffhausen",SO:"Solothurn",SZ:"Schwyz",TG:"Thurgau",TI:"Ticino",UR:"Uri",VD:"Vaud",VS:"Valais",ZG:"Zug",ZH:"Zurich"};
/* column, row on the tile map */
const GRID = [[2,0,"BS"],[4,0,"SH"],[1,1,"JU"],[2,1,"BL"],[3,1,"AG"],[4,1,"ZH"],[5,1,"TG"],[6,1,"AR"],[0,2,"NE"],[1,2,"SO"],[2,2,"BE"],[3,2,"LU"],[4,2,"ZG"],[5,2,"SG"],[6,2,"AI"],[0,3,"VD"],[1,3,"FR"],[2,3,"OW"],[3,3,"NW"],[4,3,"SZ"],[5,3,"GL"],[0,4,"GE"],[2,4,"VS"],[3,4,"UR"],[4,4,"TI"],[5,4,"GR"]];
/* "" when we don't know: the app then asks instead of guessing */
function cantonOf(e){
  if(/^(Zurich City|Gold Coast|Canton Zurich)$/.test(e.region||"")) return "ZH";
  const c = String(e.city||"").trim().toLowerCase();
  return by[c] || by[c.replace(/\s*\(.*\)$/,"")] || by[c.split(/[,\/]/)[0].trim()] || "";
}
window.SO_geo = { cantonOf, NAME, GRID };
})();

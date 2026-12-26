export interface Kit {
  primary: string;
  trim: string;
  text: string;
  stripes?: string;
}

export interface CharDef {
  id: string;
  name: string;
  short: string;
  number: number;
  country: string;
  role: string;
  /** Valore complessivo: decide quante gemme servono per sbloccarlo */
  ovr: number;
  /** Descrizione della faccia (vedi face.ts) */
  face: string;
  legend: boolean;
  home: Kit;
  away: Kit;
}

export interface PlayerDef extends CharDef {
  kind: "player";
  /** Valori di gioco (0-100): velocità, tiro, controllo di palla, difesa */
  vel: number;
  tir: number;
  dri: number;
  dif: number;
}

export interface KeeperDef extends CharDef {
  kind: "keeper";
  /** Valori di gioco (0-100): riflessi, salto */
  rif: number;
  sal: number;
}

interface Nation {
  name: string;
  home: Kit;
  away: Kit;
}

const k = (primary: string, trim: string, text: string, stripes?: string): Kit => ({ primary, trim, text, stripes });

const NATIONS: Record<string, Nation> = {
  ES: { name: "Spagna", home: k("#c4122f", "#f6c915", "#fff3b8"), away: k("#f1e7c2", "#1c2b4d", "#1c2b4d") },
  FR: { name: "Francia", home: k("#21409a", "#ffffff", "#ffffff"), away: k("#f4f5f7", "#21409a", "#21409a") },
  EN: { name: "Inghilterra", home: k("#f7f7f5", "#1b2c5c", "#1b2c5c"), away: k("#1b2c5c", "#e8384f", "#ffffff") },
  AR: { name: "Argentina", home: k("#ffffff", "#3d7fc4", "#16233f", "#74acdf"), away: k("#272a63", "#74acdf", "#ffffff") },
  PT: { name: "Portogallo", home: k("#a8112b", "#0c6b3b", "#ffe27a"), away: k("#efece2", "#a8112b", "#a8112b") },
  BR: { name: "Brasile", home: k("#f6d313", "#1b8a3d", "#14602a"), away: k("#2251b8", "#f6d313", "#ffffff") },
  NO: { name: "Norvegia", home: k("#c8102e", "#0c2a5c", "#ffffff"), away: k("#fbfbfb", "#c8102e", "#0c2a5c") },
  IT: { name: "Italia", home: k("#1f5fbf", "#e9c46a", "#ffffff"), away: k("#f8f8f6", "#1f5fbf", "#1f5fbf") },
  DE: { name: "Germania", home: k("#f6f6f4", "#17181a", "#17181a"), away: k("#d6336c", "#4b1d6e", "#ffffff") },
  NL: { name: "Olanda", home: k("#f36c21", "#1c1c1c", "#ffffff"), away: k("#1d2f6f", "#f36c21", "#ffffff") },
  BE: { name: "Belgio", home: k("#b5122b", "#f2c230", "#ffe9a0"), away: k("#9fd0ea", "#5b2b1c", "#5b2b1c") },
  HR: { name: "Croazia", home: k("#ffffff", "#1f3f94", "#1f3f94", "#e0252f"), away: k("#1a2a5e", "#e0252f", "#ffffff") },
  UY: { name: "Uruguay", home: k("#6db5e3", "#14181f", "#14181f"), away: k("#ffffff", "#6db5e3", "#14181f") },
  CO: { name: "Colombia", home: k("#f8d21c", "#1c3a86", "#1c3a86"), away: k("#17223f", "#f8d21c", "#f8d21c") },
  MX: { name: "Messico", home: k("#0f6b46", "#d2232f", "#ffffff"), away: k("#f5f1e6", "#7a1f2a", "#7a1f2a") },
  US: { name: "Stati Uniti", home: k("#fafafa", "#c4213a", "#1b2b57"), away: k("#1b2b57", "#c4213a", "#ffffff") },
  KR: { name: "Corea del Sud", home: k("#d92b3a", "#17181a", "#ffffff"), away: k("#f3f3f3", "#17181a", "#17181a") },
  JP: { name: "Giappone", home: k("#1b2f8a", "#ffffff", "#ffffff"), away: k("#ffffff", "#d92b3a", "#1b2f8a") },
  EG: { name: "Egitto", home: k("#c9162b", "#17181a", "#ffffff"), away: k("#ffffff", "#c9162b", "#17181a") },
  SN: { name: "Senegal", home: k("#ffffff", "#138a4a", "#138a4a"), away: k("#138a4a", "#f2d022", "#ffffff") },
  NG: { name: "Nigeria", home: k("#1a9150", "#ffffff", "#ffffff"), away: k("#ffffff", "#1a9150", "#1a9150") },
  MA: { name: "Marocco", home: k("#b3192c", "#0e6b3c", "#ffffff"), away: k("#ffffff", "#0e6b3c", "#b3192c") },
  CM: { name: "Camerun", home: k("#0f7a47", "#e2b71a", "#f6d74a"), away: k("#f4d524", "#0f7a47", "#0f7a47") },
  GH: { name: "Ghana", home: k("#ffffff", "#17181a", "#17181a"), away: k("#c51f30", "#f2c91d", "#ffffff") },
  CI: { name: "Costa d'Avorio", home: k("#f08322", "#0f8a4f", "#ffffff"), away: k("#ffffff", "#0f8a4f", "#f08322") },
  LR: { name: "Liberia", home: k("#c0202f", "#ffffff", "#ffffff"), away: k("#ffffff", "#1e2f70", "#1e2f70") },
  GA: { name: "Gabon", home: k("#f5d327", "#1c62b0", "#1c62b0"), away: k("#1c62b0", "#f5d327", "#ffffff") },
  DZ: { name: "Algeria", home: k("#ffffff", "#0e7a43", "#0e7a43"), away: k("#0e7a43", "#ffffff", "#ffffff") },
  PL: { name: "Polonia", home: k("#fbfbfb", "#d21f3a", "#d21f3a"), away: k("#d21f3a", "#ffffff", "#ffffff") },
  SE: { name: "Svezia", home: k("#f8d022", "#1a5ba6", "#1a5ba6"), away: k("#17305e", "#f8d022", "#f8d022") },
  DK: { name: "Danimarca", home: k("#c4162d", "#ffffff", "#ffffff"), away: k("#ffffff", "#c4162d", "#c4162d") },
  RS: { name: "Serbia", home: k("#b81c30", "#1c2f66", "#ffffff"), away: k("#ffffff", "#b81c30", "#1c2f66") },
  GE: { name: "Georgia", home: k("#fafafa", "#d0202f", "#d0202f"), away: k("#5d1220", "#ffffff", "#ffffff") },
  TR: { name: "Turchia", home: k("#d3182b", "#ffffff", "#ffffff"), away: k("#ffffff", "#d3182b", "#d3182b") },
  CA: { name: "Canada", home: k("#cf1f2e", "#17181a", "#ffffff"), away: k("#ffffff", "#cf1f2e", "#cf1f2e") },
  EC: { name: "Ecuador", home: k("#f7d21b", "#1f3d8f", "#1f3d8f"), away: k("#1f3d8f", "#f7d21b", "#ffffff") },
  CL: { name: "Cile", home: k("#cc1f2d", "#1f3d8f", "#ffffff"), away: k("#ffffff", "#cc1f2d", "#1f3d8f") },
  WA: { name: "Galles", home: k("#c5202e", "#16713e", "#ffffff"), away: k("#f4ead0", "#16713e", "#16713e") },
  SC: { name: "Scozia", home: k("#16264f", "#e8d9a8", "#ffffff"), away: k("#f2a7a0", "#16264f", "#16264f") },
  CZ: { name: "Rep. Ceca", home: k("#c81d30", "#1d3f86", "#ffffff"), away: k("#ffffff", "#1d3f86", "#1d3f86") },
  HU: { name: "Ungheria", home: k("#b81f33", "#1b7a48", "#ffffff"), away: k("#ffffff", "#1b7a48", "#b81f33") },
  UA: { name: "Ucraina", home: k("#f7d31c", "#1b62b5", "#1b62b5"), away: k("#1b62b5", "#f7d31c", "#ffffff") },
  SK: { name: "Slovacchia", home: k("#1d57a8", "#ffffff", "#ffffff"), away: k("#ffffff", "#1d57a8", "#1d57a8") },
  AT: { name: "Austria", home: k("#cc1c30", "#ffffff", "#ffffff"), away: k("#efefec", "#17181a", "#17181a") },
  CH: { name: "Svizzera", home: k("#d2202c", "#ffffff", "#ffffff"), away: k("#ffffff", "#d2202c", "#d2202c") },
  BG: { name: "Bulgaria", home: k("#ffffff", "#127a4a", "#127a4a"), away: k("#c4202f", "#127a4a", "#ffffff") },
  SI: { name: "Slovenia", home: k("#ffffff", "#1f6fc4", "#1f6fc4"), away: k("#1f6fc4", "#ffffff", "#ffffff") },
  RU: { name: "Unione Sovietica", home: k("#c8202f", "#ffffff", "#ffffff"), away: k("#ffffff", "#c8202f", "#c8202f") },
  CR: { name: "Costa Rica", home: k("#cf1f33", "#1d3f8a", "#ffffff"), away: k("#ffffff", "#cf1f33", "#1d3f8a") },
  PY: { name: "Paraguay", home: k("#ffffff", "#1d3f8a", "#1d3f8a", "#d8242f"), away: k("#1d3f8a", "#ffffff", "#ffffff") },
  RO: { name: "Romania", home: k("#f8d21c", "#c8202f", "#1d3f8a"), away: k("#c8202f", "#f8d21c", "#f8d21c") },
};

const ROLES: Record<string, string> = {
  AT: "Attaccante",
  AL: "Ala",
  TQ: "Trequartista",
  CC: "Centrocampista",
  MD: "Mediano",
  TE: "Terzino",
  DC: "Difensore",
};

/**
 * id | nome | nome corto | maglia | nazione | ruolo | OVR VEL TIR DRI DIF | faccia
 * (un * dopo l'id indica una leggenda)
 */
const ROSTER = `
yamal|Lamine Yamal|Yamal|19|ES|AL|92 89 86 95 42|s4 curly dkb slim bthick smile nmid earring
olise|Michael Olise|Olise|11|FR|AL|90 85 87 92 46|s5 twists blk stub calm sleepy oval
mbappe|Kylian Mbappé|Mbappé|10|FR|AT|93 98 93 92 38|s6 buzz blk round grin nwide wide lips cheeks
kane|Harry Kane|Kane|9|EN|AT|91 72 96 84 50|s1 side lbr short b-lbr longf eblue nlong calm lines
dembele|Ousmane Dembélé|Dembélé|7|FR|AL|92 93 89 94 45|s7 fade blk slim tuft smile lips wide
messi|Lionel Messi|Messi|10|AR|TQ|95 82 93 98 36|s2 side brn short b-lbr oval smile nlong lines
ronaldo|Cristiano Ronaldo|Ronaldo|7|PT|AT|91 82 95 86 38|s3 quiff blk square smirk bthin keen earring gaunt dimple
neymar|Neymar Jr|Neymar|10|BR|AL|88 83 86 95 36|s4 mohawk dkb goatee grin slim egreen earring tattoo
vinicius|Vinícius Jr|Vinícius|7|BR|AL|91 96 86 93 34|s7 twists blk slim grin nwide lips dimple
haaland|Erling Haaland|Haaland|9|NO|AT|92 91 97 80 46|s1 bun blo longf eblue bthin calm nbig keen gaunt
raphinha|Raphinha|Raphinha|11|BR|AL|90 91 90 88 55|s4 crop blk short oval angry keen gaunt
bellingham|Jude Bellingham|Bellingham|10|EN|CC|90 83 88 89 78|s5 fade dkb slim bthick smirk ehazel stub gaunt
griezmann|Antoine Griezmann|Griezmann|7|FR|AT|85 78 87 87 55|s1 medium blo band-black eblue smile slim stub b-lbr dimple
tchouameni|Aurélien Tchouaméni|Tchouaméni|8|FR|MD|85 76 74 80 87|s7 fade blk square calm stub nwide
camavinga|Eduardo Camavinga|Camavinga|6|FR|CC|84 83 70 86 82|s7 dreads blk slim grin nwide
thuram|Marcus Thuram|Thuram|9|FR|AT|85 87 86 82 44|s7 twists dkb tips-blo grin longf band-white
saliba|William Saliba|Saliba|17|FR|DC|88 82 45 74 91|s7 buzz blk short oval calm nwide lips
theo|Theo Hernández|T. Hernández|22|FR|TE|84 94 78 82 78|s3 mohawk brn full b-dkb square angry tattoo
barcola|Bradley Barcola|Barcola|12|FR|AL|84 91 80 86 40|s6 curly blk slim smile sleepy
doue|Désiré Doué|Doué|20|FR|TQ|86 87 82 90 48|s6 twists blk round smirk nmid
cherki|Rayan Cherki|Cherki|24|FR|TQ|84 77 82 91 34|s3 fringe dkb stub smirk oval bthick bags
kante|N'Golo Kanté|Kanté|13|FR|MD|84 80 66 78 90|s8 bald blk round grin nwide wide cheeks dimple
benzema|Karim Benzema|Benzema|19|FR|AT|86 77 89 87 38|s3 buzz blk full oval calm sleepy bags
zidane*|Zinédine Zidane|Zidane|10|FR|TQ|94 78 89 95 62|s3 sides dkb longf calm keen egreen nlong stub lines gaunt
henry*|Thierry Henry|Henry|12|FR|AT|93 96 93 91 42|s6 bald blk goatee slim smirk raised dimple
platini*|Michel Platini|Platini|10|FR|TQ|91 77 92 91 52|s2 curly brn oval smirk nbig lines
vieira*|Patrick Vieira|Vieira|4|FR|MD|89 80 76 80 91|s8 buzz blk longf calm nwide lips
ribery*|Franck Ribéry|Ribéry|22|FR|AL|87 90 82 91 42|s2 crop dkb scar stub smirk square gaunt lines
pedri|Pedri|Pedri|20|ES|CC|89 79 76 91 76|s3 fringe blk stub oval smile bthick
gavi|Gavi|Gavi|9|ES|CC|82 78 70 84 78|s2 medium brn slim angry calm
rodri|Rodri|Rodri|16|ES|MD|90 68 80 83 89|s2 side brn longf calm nlong stub
nicow|Nico Williams|N. Williams|17|ES|AL|86 94 80 88 40|s7 dreads dkb tips-blo grin slim earring
olmo|Dani Olmo|Olmo|10|ES|TQ|84 80 84 86 48|s2 quiff brn short oval smirk ehazel
cubarsi|Pau Cubarsí|Cubarsí|22|ES|DC|83 73 42 72 86|s1 fringe brn slim smile raised
cucurella|Marc Cucurella|Cucurella|24|ES|TE|84 80 62 79 84|s2 longcurly dkb short longf grin
morata|Álvaro Morata|Morata|7|ES|AT|80 80 81 78 42|s2 quiff dkb stub square eblue calm
carvajal|Dani Carvajal|Carvajal|2|ES|TE|82 77 66 79 83|s2 thin dkb full round angry
iniesta*|Andrés Iniesta|Iniesta|6|ES|CC|91 77 78 95 66|s1 thin brn oval smile nsmall egreen bags
xavi*|Xavi|Xavi|8|ES|CC|91 72 77 92 70|s3 crop blk oval calm bthick sleepy bags
puyol*|Carles Puyol|Puyol|5|ES|DC|89 79 48 66 94|s2 longcurly brn square angry shout nbig lines
ramos*|Sergio Ramos|S. Ramos|15|ES|DC|88 77 72 74 90|s3 fade lbr full b-brn square keen earring tattoo gaunt
ftorres*|Fernando Torres|F. Torres|9|ES|AT|86 90 88 83 36|s1 medium blo freckles slim smile ehazel band-white
saka|Bukayo Saka|Saka|7|EN|AL|88 86 85 89 58|s7 fade blk round smile wide nwide cheeks dimple
foden|Phil Foden|Foden|11|EN|TQ|87 84 86 90 52|s1 crop pla square calm eblue
palmer|Cole Palmer|Palmer|20|EN|TQ|88 80 90 89 44|s2 fade lbr slim calm sleepy raised
rice|Declan Rice|Rice|4|EN|MD|88 78 80 80 88|s1 quiff lbr stub oval smile eblue dimple
grealish|Jack Grealish|Grealish|10|EN|AL|82 77 76 87 46|s1 slick lbr band-white short b-lbr grin square
rashford|Marcus Rashford|Rashford|14|EN|AL|84 90 85 84 38|s6 twists blk slim calm nmid
trent|Trent Alexander-Arnold|Alexander-Arnold|66|EN|TE|85 77 80 82 74|s4 curly blk stub oval smirk ehazel
beckham*|David Beckham|Beckham|7|EN|CC|89 78 90 84 62|s2 mohawk blo stub square smirk ehazel earring tattoo dimple
rooney*|Wayne Rooney|Rooney|10|EN|AT|88 80 91 84 58|s1 thin lbr round angry eblue stub cheeks
gerrard*|Steven Gerrard|Gerrard|4|EN|CC|89 79 90 81 78|s1 crop brn longf calm eblue keen lines
lampard*|Frank Lampard|Lampard|8|EN|CC|88 75 90 81 68|s2 side dkb round smile eblue dimple
musiala|Jamal Musiala|Musiala|10|DE|TQ|88 85 84 94 48|s4 fringe dkb slim smile nmid dimple
wirtz|Florian Wirtz|Wirtz|17|DE|TQ|88 81 85 92 54|s1 side lbr slim smirk eblue
havertz|Kai Havertz|Havertz|7|DE|AT|83 79 82 82 50|s1 fringe dkb longf calm sleepy egreen
kimmich|Joshua Kimmich|Kimmich|6|DE|CC|87 72 78 84 83|s1 side blo oval angry eblue stub
rudiger|Antonio Rüdiger|Rüdiger|2|DE|DC|87 83 50 68 90|s8 buzz blk full longf shout nwide lines
sane|Leroy Sané|Sané|19|DE|AL|83 90 82 86 36|s5 mohawk blk tuft slim calm keen
kroos*|Toni Kroos|Kroos|8|DE|CC|89 60 86 84 74|s1 side blo square calm eblue bthin dimple
klose*|Miroslav Klose|Klose|11|DE|AT|86 78 90 78 44|s1 crop dkb slim calm eblue nlong gaunt
matthaus*|Lothar Matthäus|Matthäus|10|DE|MD|92 85 89 85 90|s1 mullet brn square smirk eblue lines
beckenbauer*|Franz Beckenbauer|Beckenbauer|5|DE|DC|93 79 76 87 95|s2 medium brn oval calm keen eblue
gmuller*|Gerd Müller|G. Müller|13|DE|AT|91 82 95 84 34|s2 mullet blk round grin bthick
vandijk|Virgil van Dijk|Van Dijk|4|NL|DC|89 77 60 72 93|s4 bun blk full longf calm keen gaunt
dejong|Frenkie de Jong|F. de Jong|21|NL|CC|87 80 70 88 77|s1 medium blo slim smile eblue
gakpo|Cody Gakpo|Gakpo|11|NL|AL|84 85 84 84 42|s5 buzz blk longf smile ehazel
depay|Memphis Depay|Memphis|10|NL|AT|81 78 84 85 32|s5 cornrows blk band-white full square smirk tattoo
dumfries|Denzel Dumfries|Dumfries|22|NL|TE|83 86 72 74 80|s7 dreads blk longf shout stub
simons|Xavi Simons|X. Simons|7|NL|TQ|83 84 80 87 50|s4 longdreads blo slim smirk band-black b-dkb
robben*|Arjen Robben|Robben|11|NL|AL|89 93 88 93 36|s1 bald blo longf shout eblue nlong lines gaunt
sneijder*|Wesley Sneijder|Sneijder|10|NL|TQ|87 77 89 87 52|s2 buzz dkb round smirk eblue
gullit*|Ruud Gullit|Gullit|10|NL|TQ|93 87 88 89 84|s5 longdreads blk stache longf grin
vanbasten*|Marco van Basten|Van Basten|9|NL|AT|93 83 95 89 40|s1 crop brn longf calm eblue nlong bthin
cruyff*|Johan Cruyff|Cruyff|14|NL|TQ|95 91 90 96 52|s1 medium brn slim smirk eblue nlong gaunt lines
davids*|Edgar Davids|Davids|8|NL|MD|87 84 72 86 86|s7 longdreads blk goggles square goatee
bergkamp*|Dennis Bergkamp|Bergkamp|8|NL|AT|90 80 90 92 40|s1 crop blo longf smile eblue
bfernandes|Bruno Fernandes|B. Fernandes|8|PT|TQ|88 74 87 84 68|s2 crop dkb stub longf angry keen gaunt bags
bsilva|Bernardo Silva|B. Silva|10|PT|CC|87 72 78 92 64|s2 side brn full b-dkb slim smirk
leao|Rafael Leão|Leão|17|PT|AL|86 95 82 88 32|s7 dreads blk tips-pla grin longf earring dimple
vitinha|Vitinha|Vitinha|23|PT|CC|89 80 78 91 76|s3 side blk stub round smile
jneves|João Neves|J. Neves|15|PT|CC|86 80 74 86 83|s2 fringe brn round grin freckles
nmendes|Nuno Mendes|N. Mendes|25|PT|TE|88 94 72 84 85|s6 crop blk round calm tuft
rdias|Rúben Dias|R. Dias|3|PT|DC|87 67 42 66 90|s3 quiff dkb full square keen
joaofelix|João Félix|J. Félix|11|PT|AT|81 80 81 86 34|s2 medium dkb slim calm raised
figo*|Luís Figo|Figo|20|PT|AL|91 85 85 93 46|s3 slick blk square calm bthick nbig gaunt
eusebio*|Eusébio|Eusébio|13|PT|AT|93 93 95 91 40|s7 crop blk round smile nwide lips
rodrygo|Rodrygo|Rodrygo|11|BR|AL|85 88 82 88 38|s6 curly dkb round smile nmid
endrick|Endrick|Endrick|21|BR|AT|80 86 84 80 34|s7 fade blk round shout nwide
casemiro|Casemiro|Casemiro|5|BR|MD|84 62 74 72 88|s4 fade blk short square angry nbig lines
marquinhos|Marquinhos|Marquinhos|4|BR|DC|87 79 46 74 89|s4 slick dkb stub slim calm
estevao|Estêvão|Estêvão|20|BR|AL|83 87 81 89 34|s5 mohawk blk slim smile wide earring
ronaldinho*|Ronaldinho|Ronaldinho|10|BR|TQ|94 89 88 97 34|s5 longcurly blk band-white teeth longf goatee dimple
ronaldo9*|Ronaldo il Fenomeno|Fenomeno|9|BR|AT|95 97 95 96 30|s5 r9 blk round teeth nwide cheeks dimple
pele*|Pelé|Pelé|10|BR|AT|96 95 95 96 52|s8 crop blk oval grin nwide lips dimple
kaka*|Kaká|Kaká|22|BR|TQ|91 91 88 91 42|s2 side dkb slim smile ehazel dimple
rcarlos*|Roberto Carlos|R. Carlos|6|BR|TE|90 93 90 82 84|s6 bald blk round grin keen
rivaldo*|Rivaldo|Rivaldo|10|BR|TQ|90 83 91 91 40|s5 thin blk longf calm sleepy nlong gaunt lines
zico*|Zico|Zico|10|BR|TQ|92 84 92 93 42|s2 longcurly lbr slim smile raised
marcelo*|Marcelo|Marcelo|12|BR|TE|87 81 76 92 78|s5 afro dkb slim grin stub
cafu*|Cafu|Cafu|2|BR|TE|89 91 68 82 87|s6 buzz blk slim grin sleepy
romario*|Romário|Romário|11|BR|AT|92 90 94 92 28|s5 buzz dkb oval smirk nbig cheeks
jalvarez|Julián Álvarez|J. Álvarez|9|AR|AT|87 84 88 85 62|s2 crop brn slim smile raised
lautaro|Lautaro Martínez|Lautaro|22|AR|AT|89 82 90 84 52|s3 fade blk stub square keen angry bags
dimaria|Ángel Di María|Di María|11|AR|AL|84 82 84 88 44|s2 spiky dkb slim smile nbig gaunt bigears
dybala|Paulo Dybala|Dybala|21|AR|TQ|84 77 87 89 34|s2 quiff brn slim smirk egreen
macallister|Alexis Mac Allister|Mac Allister|20|AR|CC|86 73 80 84 80|s1 crop red full oval eblue calm
enzof|Enzo Fernández|E. Fernández|24|AR|CC|84 74 79 82 78|s2 mohawk blk round smirk stub
depaul|Rodrigo De Paul|De Paul|7|AR|CC|82 78 76 82 77|s3 mohawk brn short longf angry tattoo
garnacho|Alejandro Garnacho|Garnacho|17|AR|AL|79 89 77 82 32|s3 buzz pla slim smirk earring tattoo
maradona*|Diego Armando Maradona|Maradona|10|AR|TQ|96 89 91 98 38|s3 afro blk round smile bthick cheeks dimple
batistuta*|Gabriel Batistuta|Batistuta|9|AR|AT|91 82 96 80 40|s2 long lbr short b-brn longf eblue calm
riquelme*|Juan Román Riquelme|Riquelme|10|AR|TQ|88 66 86 93 42|s3 crop dkb longf calm sleepy nbig
aguero*|Sergio Agüero|Agüero|16|AR|AT|89 86 93 88 30|s3 spiky blk round smile sleepy
chiesa|Federico Chiesa|Chiesa|14|IT|AL|80 86 81 82 42|s1 side brn slim shout egreen
barella|Nicolò Barella|Barella|18|IT|CC|87 80 80 84 82|s2 crop dkb short round grin dimple
bastoni|Alessandro Bastoni|Bastoni|21|IT|DC|88 76 48 76 89|s1 fringe lbr longf smile nlong dimple
dimarco|Federico Dimarco|Dimarco|32|IT|TE|85 81 84 80 78|s1 slick lbr stub square smile eblue dimple
retegui|Mateo Retegui|Retegui|9|IT|AT|82 81 86 76 40|s2 fade brn short b-brn square angry
kean|Moise Kean|Kean|20|IT|AT|82 87 84 79 38|s7 twists blk round shout nwide earring
tonali|Sandro Tonali|Tonali|8|IT|MD|86 83 76 79 85|s1 medium brn band-black slim calm
calafiori|Riccardo Calafiori|Calafiori|5|IT|DC|82 79 64 77 83|s2 long brn band-white short slim calm
raspadori|Giacomo Raspadori|Raspadori|10|IT|AT|78 77 79 80 40|s2 crop brn round smile bthick
zaniolo|Nicolò Zaniolo|Zaniolo|22|IT|TQ|76 82 77 77 44|s2 mohawk pla square smirk
pellegrini|Lorenzo Pellegrini|Pellegrini|7|IT|CC|79 72 80 80 66|s1 quiff brn full oval calm
politano|Matteo Politano|Politano|21|IT|AL|80 82 78 82 50|s2 slick dkb stub slim angry gaunt
frattesi|Davide Frattesi|Frattesi|16|IT|CC|79 82 77 76 68|s2 fade dkb slim grin
locatelli|Manuel Locatelli|Locatelli|5|IT|MD|80 68 72 75 80|s2 quiff blk slim calm bthick
pioesposito|Francesco Pio Esposito|Pio Esposito|94|IT|AT|78 76 80 74 40|s2 spiky dkb longf grin
totti*|Francesco Totti|Totti|10|IT|TQ|92 76 93 90 40|s2 medium lbr stub square smirk eblue dimple
delpiero*|Alessandro Del Piero|Del Piero|10|IT|TQ|91 81 92 92 38|s2 side dkb slim smile eblue tuft dimple
baggio*|Roberto Baggio|R. Baggio|10|IT|TQ|93 82 92 94 34|s2 mullet blk tuft oval egreen calm earring gaunt
pirlo*|Andrea Pirlo|Pirlo|21|IT|CC|90 62 86 90 68|s2 medium dkb full longf sleepy calm bags
maldini*|Paolo Maldini|Maldini|3|IT|DC|94 83 52 76 97|s2 long dkb square calm eblue keen gaunt
cannavaro*|Fabio Cannavaro|Cannavaro|5|IT|DC|90 80 44 68 95|s3 buzz brn oval grin egreen dimple lines
gattuso*|Gennaro Gattuso|Gattuso|8|IT|MD|85 76 58 66 92|s2 mullet dkb full round angry shout lines
inzaghi*|Filippo Inzaghi|F. Inzaghi|9|IT|AT|86 81 90 76 28|s2 slick blk slim shout raised gaunt
vieri*|Christian Vieri|Vieri|32|IT|AT|89 84 94 76 42|s3 crop blk square angry stub nbig lines
balotelli*|Mario Balotelli|Balotelli|45|IT|AT|80 80 87 81 30|s8 mohawk pla oval calm sleepy nwide tattoo
baresi*|Franco Baresi|F. Baresi|6|IT|DC|92 77 46 72 96|s1 thin dkb slim calm nlong keen
debruyne|Kevin De Bruyne|De Bruyne|11|BE|TQ|88 68 89 87 58|s1 side red round calm eblue freckles cheeks
lukaku|Romelu Lukaku|Lukaku|9|BE|AT|83 77 88 70 40|s8 fade blk full square calm nwide cheeks
doku|Jérémy Doku|Doku|11|BE|AL|85 95 74 93 36|s7 cornrows blk round grin
hazard*|Eden Hazard|Hazard|10|BE|AL|88 88 84 94 34|s2 fade dkb round smirk short
modric|Luka Modrić|Modrić|14|HR|CC|87 72 78 90 72|s1 medium lbr band-white longf calm egreen nlong gaunt lines
perisic|Ivan Perišić|Perišić|4|HR|AL|80 78 80 80 66|s2 spiky brn square angry stub
suker*|Davor Šuker|Šuker|9|HR|AT|87 78 91 86 28|s1 thin blk longf smirk egreen
valverde|Federico Valverde|Valverde|15|UY|CC|89 89 86 83 82|s2 quiff dkb slim calm keen egreen gaunt
nunez|Darwin Núñez|Núñez|9|UY|AT|82 90 82 75 46|s3 bun dkb short longf shout
araujo|Ronald Araújo|R. Araújo|4|UY|DC|84 82 52 66 87|s6 dreads blk square calm stub
suarez*|Luis Suárez|Suárez|9|UY|AT|90 81 93 87 40|s3 crop blk round teeth nmid cheeks
cavani*|Edinson Cavani|Cavani|21|UY|AT|88 80 91 80 52|s3 long dkb stub longf calm band-black gaunt
forlan*|Diego Forlán|Forlán|10|UY|AT|86 79 90 82 38|s1 long blo square smile eblue
luisdiaz|Luis Díaz|L. Díaz|7|CO|AL|87 91 84 89 44|s5 spiky blk slim grin
james|James Rodríguez|James|10|CO|TQ|82 68 86 85 40|s2 quiff blk round grin
falcao*|Radamel Falcao|Falcao|9|CO|AT|87 81 92 81 36|s3 long blk slim smirk stub gaunt
valderrama*|Carlos Valderrama|Valderrama|10|CO|TQ|87 66 76 92 44|s5 afro blo stache longf calm b-dkb
gimenez|Santiago Giménez|S. Giménez|11|MX|AT|78 79 81 74 38|s2 side blk stub square smile
lozano|Hirving Lozano|Lozano|22|MX|AL|78 88 77 80 38|s4 spiky dkb round smirk
hugosanchez*|Hugo Sánchez|H. Sánchez|9|MX|AT|88 84 93 85 30|s3 longcurly blk oval smirk
pulisic|Christian Pulisic|Pulisic|11|US|AL|84 86 83 86 42|s1 quiff brn slim smile stub
mckennie|Weston McKennie|McKennie|8|US|CC|79 77 73 75 76|s5 dreads dkb round grin tips-red
son|Son Heung-min|Son|7|KR|AL|86 86 89 85 40|s2 fringe blk oval grin narrow dimple cheeks
leekangin|Lee Kang-in|Lee Kang-in|19|KR|TQ|81 76 78 87 44|s2 medium blk round smile narrow
kimmin|Kim Min-jae|Kim Min-jae|3|KR|DC|84 80 40 64 88|s3 crop blk square calm narrow tuft
mitoma|Kaoru Mitoma|Mitoma|7|JP|AL|83 86 77 88 46|s2 side blk slim calm narrow
kubo|Takefusa Kubo|Kubo|20|JP|AL|82 83 78 87 42|s2 spiky blk round smirk narrow
nakata*|Hidetoshi Nakata|Nakata|7|JP|CC|85 77 82 85 66|s3 spiky red slim smirk narrow earring
salah|Mohamed Salah|Salah|11|EG|AL|91 90 91 90 44|s4 afro blk full slim grin dimple
marmoush|Omar Marmoush|Marmoush|22|EG|AT|84 88 85 85 36|s4 curly blk short longf smile
mane|Sadio Mané|Mané|10|SN|AL|85 89 85 86 44|s8 mohawk blk slim smile nwide
koulibaly|Kalidou Koulibaly|Koulibaly|3|SN|DC|84 76 44 62 89|s8 bald blk full square calm nwide lines
drogba*|Didier Drogba|Drogba|11|CI|AT|90 84 93 80 48|s8 longdreads blk slim calm stub nwide gaunt
yaya*|Yaya Touré|Y. Touré|19|CI|CC|88 80 85 84 82|s8 crop blk longf smile nwide
osimhen|Victor Osimhen|Osimhen|9|NG|AT|87 90 89 78 44|s8 twists pla slim shout nwide band-black
lookman|Ademola Lookman|Lookman|7|NG|AL|84 90 84 86 38|s7 cornrows dkb slim smirk
okocha*|Jay-Jay Okocha|Okocha|10|NG|TQ|86 82 78 95 38|s7 fade blk round grin raised band-green cheeks dimple
hakimi|Achraf Hakimi|Hakimi|2|MA|TE|90 95 78 84 82|s4 fade blk short slim smile dimple
brahim|Brahim Díaz|Brahim|21|MA|TQ|82 82 79 88 40|s3 curly blk round smile
ziyech|Hakim Ziyech|Ziyech|7|MA|TQ|79 73 81 84 38|s3 thin blk short slim calm sleepy
etoo*|Samuel Eto'o|Eto'o|9|CM|AT|91 92 92 87 40|s8 buzz blk round smile nwide raised dimple
mbeumo|Bryan Mbeumo|Mbeumo|19|CM|AL|84 87 85 82 46|s6 cornrows blk square smile stub
kudus|Mohammed Kudus|Kudus|20|GH|TQ|83 85 80 89 50|s8 twists blk round calm
weah*|George Weah|Weah|14|LR|AT|91 92 91 88 42|s8 fade blk longf grin nwide dimple
aubameyang|Pierre-Emerick Aubameyang|Aubameyang|9|GA|AT|80 86 83 77 28|s6 mohawk red slim grin b-dkb tuft
mahrez|Riyad Mahrez|Mahrez|7|DZ|AL|83 77 81 90 34|s3 buzz dkb slim smirk short
lewandowski|Robert Lewandowski|Lewandowski|9|PL|AT|88 72 94 83 42|s2 side dkb square keen eblue calm lines gaunt
zielinski|Piotr Zieliński|Zieliński|10|PL|CC|80 74 80 84 62|s1 quiff blo slim calm eblue
isak|Alexander Isak|Isak|11|SE|AT|88 88 90 87 36|s7 buzz dkb longf calm sleepy
gyokeres|Viktor Gyökeres|Gyökeres|17|SE|AT|87 88 90 80 44|s2 slick blo short b-lbr square keen eblue
ibra*|Zlatan Ibrahimović|Ibrahimović|10|SE|AT|91 77 93 89 38|s3 bun blk goatee longf smirk nbig gaunt lines
odegaard|Martin Ødegaard|Ødegaard|10|NO|TQ|87 77 81 90 60|s1 side pla slim smile eblue b-lbr dimple
sorloth|Alexander Sørloth|Sørloth|7|NO|AT|81 81 84 72 40|s1 long lbr short b-red longf grin eblue
hojlund|Rasmus Højlund|Højlund|9|DK|AT|81 88 80 74 38|s1 fringe blo square shout eblue
eriksen|Christian Eriksen|Eriksen|10|DK|TQ|79 62 82 83 52|s1 slick blo slim calm eblue stub
vlahovic|Dušan Vlahović|Vlahović|9|RS|AT|82 79 86 76 34|s2 slick brn longf angry stub gaunt
milinkovic|Sergej Milinković-Savić|Milinković|20|RS|CC|83 70 81 82 76|s2 mullet brn short longf calm
kvara|Khvicha Kvaratskhelia|Kvaratskhelia|7|GE|AL|90 87 86 93 52|s2 medium brn short band-black slim calm bthick gaunt
guler|Arda Güler|Güler|8|TR|TQ|85 77 85 89 42|s2 medium blk round smile raised
yildiz|Kenan Yıldız|Yıldız|11|TR|AL|85 83 83 89 46|s2 longcurly brn slim smirk
calhanoglu|Hakan Çalhanoğlu|Çalhanoğlu|10|TR|CC|86 68 88 83 77|s3 quiff blk full b-blk slim keen
davies|Alphonso Davies|Davies|19|CA|TE|84 95 68 84 76|s8 dreads blk round grin
jdavid|Jonathan David|J. David|10|CA|AT|82 82 85 79 40|s7 buzz dkb slim smile
caicedo|Moisés Caicedo|Caicedo|23|EC|MD|88 77 68 78 90|s8 fade blk oval calm
sanchez*|Alexis Sánchez|A. Sánchez|7|CL|AL|86 86 84 89 42|s4 spiky blk square shout
vidal*|Arturo Vidal|Vidal|8|CL|MD|85 77 82 78 86|s4 mohawk blk full square angry shout tattoo lines
bale*|Gareth Bale|Bale|11|WA|AL|89 95 91 86 50|s1 bun brn stub longf grin nlong bigears
giggs*|Ryan Giggs|Giggs|11|WA|AL|89 91 82 93 50|s2 crop dkb longf smile bthick lines
mctominay|Scott McTominay|McTominay|8|SC|CC|85 78 85 78 78|s1 slick brn longf calm nlong eblue
robertson|Andy Robertson|Robertson|3|SC|TE|82 80 62 76 82|s1 side lbr short b-red longf shout eblue
nedved*|Pavel Nedvěd|Nedvěd|11|CZ|CC|91 86 89 87 74|s1 long pla slim angry eblue
schick|Patrik Schick|Schick|10|CZ|AT|82 76 86 78 36|s2 quiff brn longf calm ehazel dimple
szoboszlai|Dominik Szoboszlai|Szoboszlai|10|HU|CC|86 82 85 83 74|s2 side dkb longf smirk stub
puskas*|Ferenc Puskás|Puskás|10|HU|AT|94 80 97 91 32|s2 slick dkb round smile nbig cheeks
shevchenko*|Andrij Ševčenko|Ševčenko|7|UA|AT|92 91 94 86 40|s1 side blo longf calm eblue keen
mudryk|Mychajlo Mudryk|Mudryk|10|UA|AL|77 94 73 80 28|s1 mohawk blo slim smirk eblue
hamsik*|Marek Hamšík|Hamšík|17|SK|CC|85 77 84 84 68|s2 mohawk brn longf smile stub
alaba|David Alaba|Alaba|8|AT|DC|82 77 72 79 84|s6 fade blk oval smile raised
arnautovic|Marko Arnautović|Arnautović|7|AT|AT|77 68 80 77 32|s2 fade brn full b-dkb square angry tattoo
xhaka|Granit Xhaka|Xhaka|10|CH|MD|84 58 80 76 82|s2 fade blk short longf calm bthick
shaqiri|Xherdan Shaqiri|Shaqiri|23|CH|TQ|77 70 82 80 36|s2 fade dkb round grin nbig
embolo|Breel Embolo|Embolo|7|CH|AT|78 83 76 75 40|s7 fade blk full round smile
stoichkov*|Christo Stoičkov|Stoičkov|8|BG|AT|91 89 92 90 36|s2 mullet blk stub oval angry lines
hagi*|Gheorghe Hagi|Hagi|10|RO|TQ|90 78 89 93 40|s2 curly dkb round smirk cheeks
`;

/** id | nome | nome corto | maglia | nazione | OVR RIFLESSI SALTO | faccia */
const KEEPER_ROSTER = `
donnarumma|Gianluigi Donnarumma|Donnarumma|1|IT|91 92 90|s2 side dkb short longf calm bthick nlong
courtois|Thibaut Courtois|Courtois|1|BE|91 91 94|s1 crop dkb stub longf calm eblue nlong bigears
alisson|Alisson Becker|Alisson|1|BR|90 91 87|s2 slick dkb full square calm eblue
ederson|Ederson Moraes|Ederson|23|BR|86 86 84|s3 fade blk stub oval smirk tattoo keen
neuer|Manuel Neuer|Neuer|1|DE|88 88 87|s1 crop blo longf smile eblue lines
terstegen|Marc-André ter Stegen|Ter Stegen|1|DE|86 87 84|s1 quiff blo short b-lbr longf calm eblue
oblak|Jan Oblak|Oblak|13|SI|88 90 86|s1 crop dkb short longf calm sleepy bags
maignan|Mike Maignan|Maignan|16|FR|88 89 88|s7 cornrows blk short square keen nwide
dibu|Emiliano Martínez|Dibu Martínez|23|AR|88 90 86|s2 fade lbr short b-brn square grin angry
raya|David Raya|Raya|13|ES|87 88 85|s2 quiff dkb stub oval calm
unaisimon|Unai Simón|Unai Simón|23|ES|85 85 86|s2 crop dkb slim calm nbig
diogocosta|Diogo Costa|Diogo Costa|22|PT|86 87 85|s2 fringe dkb stub oval smile
pickford|Jordan Pickford|Pickford|1|EN|84 87 80|s1 crop blo slim shout eblue angry
bounou|Yassine Bounou|Bounou|1|MA|85 86 87|s3 crop blk short longf grin
kobel|Gregor Kobel|Kobel|1|CH|85 86 87|s1 side blo longf smile eblue
mamardashvili|Giorgi Mamardashvili|Mamardashvili|25|GE|84 86 87|s2 crop dkb stub longf calm bthick
navas|Keylor Navas|K. Navas|1|CR|83 87 79|s3 slick blk square smile dimple
szczesny|Wojciech Szczęsny|Szczęsny|1|PL|82 82 84|s1 thin brn stub longf smirk eblue
vicario|Guglielmo Vicario|Vicario|13|IT|82 85 80|s2 slick brn short slim keen
sommer|Yann Sommer|Sommer|1|CH|82 87 72|s2 side brn oval smile dimple
onana|André Onana|Onana|24|CM|81 82 83|s8 fade blk goatee slim smirk nwide
mendy|Édouard Mendy|É. Mendy|16|SN|81 80 86|s8 buzz blk longf smile nwide lips bigears
livakovic|Dominik Livaković|Livaković|1|HR|81 84 79|s2 buzz brn stub square calm keen
verbruggen|Bart Verbruggen|Verbruggen|1|NL|82 83 84|s1 curly blo slim smile eblue
digregorio|Michele Di Gregorio|Di Gregorio|16|IT|80 83 77|s2 fade blk stub square angry
carnesecchi|Marco Carnesecchi|Carnesecchi|29|IT|82 84 81|s1 medium blo slim smile raised
meret|Alex Meret|Meret|1|IT|79 81 78|s1 quiff lbr slim calm egreen
provedel|Ivan Provedel|Provedel|94|IT|78 80 77|s2 crop brn short longf calm eblue
suzuki|Zion Suzuki|Z. Suzuki|1|JP|78 78 83|s6 twists blk slim smile
gulacsi|Péter Gulácsi|Gulácsi|1|HU|79 80 79|s1 thin brn longf calm lines
ochoa|Guillermo Ochoa|Ochoa|13|MX|79 84 71|s3 longcurly dkb slim smile
buffon*|Gianluigi Buffon|Buffon|1|IT|95 95 91|s2 medium dkb stub square keen lines dimple
yashin*|Lev Jašin|Jašin|1|RU|96 95 94|s1 cap calm longf lines gaunt keen nlong
casillas*|Iker Casillas|Casillas|1|ES|93 95 82|s2 crop brn stub oval smile dimple
kahn*|Oliver Kahn|Kahn|1|DE|92 92 88|s1 side blo square angry shout eblue lines gaunt
cech*|Petr Čech|Čech|1|CZ|91 91 90|s1 helmet longf calm eblue nlong
schmeichel*|Peter Schmeichel|Schmeichel|1|DK|93 91 95|s1 side pla square shout eblue nbig cheeks
vandersar*|Edwin van der Sar|Van der Sar|1|NL|91 89 93|s1 crop lbr longf smirk eblue gaunt lines bigears
zoff*|Dino Zoff|Zoff|1|IT|92 92 86|s3 side dkb square calm bthick lines nlong
banks*|Gordon Banks|Banks|1|EN|92 94 86|s1 slick brn longf smile lines
maier*|Sepp Maier|S. Maier|1|DE|90 91 85|s2 medium blk oval grin bthick
dida*|Dida|Dida|1|BR|89 88 92|s7 buzz blk longf calm nwide lips gaunt
juliocesar*|Júlio César|Júlio César|12|BR|87 90 82|s4 slick blk stub oval keen
toldo*|Francesco Toldo|Toldo|12|IT|87 87 89|s2 crop blk stub longf smirk bags
lloris*|Hugo Lloris|Lloris|1|FR|87 91 78|s2 side brn slim calm egreen gaunt
chilavert*|José Luis Chilavert|Chilavert|1|PY|88 88 82|s3 slick blk square angry goatee cheeks
higuita*|René Higuita|Higuita|1|CO|87 88 84|s5 longcurly blk goatee oval grin
campos*|Jorge Campos|J. Campos|1|MX|85 88 82|s5 mullet blk round smile dimple
`;

/** Divise da portiere: colori accesi, diversi da quelli delle squadre. */
const KEEPER_KITS: Kit[] = [
  k("#b6f22e", "#1d2b12", "#1d2b12"),
  k("#ff8a1f", "#2a1405", "#2a1405"),
  k("#b04dff", "#ffffff", "#ffffff"),
  k("#19d3c5", "#06322f", "#06322f"),
  k("#ff5fa2", "#3a0a20", "#3a0a20"),
  k("#ffe03a", "#2b2405", "#2b2405"),
];

function splitRow(row: string) {
  const parts = row.split("|");
  return { id: parts[0].replace("*", ""), legend: parts[0].endsWith("*"), name: parts[1], short: parts[2], number: Number(parts[3]), nation: NATIONS[parts[4]], rest: parts.slice(5) };
}

export const PLAYERS: PlayerDef[] = ROSTER.trim()
  .split("\n")
  .map((row) => {
    const { nation, rest, ...base } = splitRow(row);
    const [ovr, vel, tir, dri, dif] = rest[1].split(" ").map(Number);
    return {
      ...base, kind: "player", country: nation.name, role: ROLES[rest[0]], ovr, vel, tir, dri, dif,
      face: rest[2], home: nation.home, away: nation.away,
    };
  });

export const KEEPERS: KeeperDef[] = KEEPER_ROSTER.trim()
  .split("\n")
  .map((row, i) => {
    const { nation, rest, ...base } = splitRow(row);
    const [ovr, rif, sal] = rest[0].split(" ").map(Number);
    return {
      ...base, kind: "keeper", country: nation.name, role: "Portiere", ovr, rif, sal, face: rest[1],
      home: KEEPER_KITS[i % KEEPER_KITS.length], away: KEEPER_KITS[(i + 1) % KEEPER_KITS.length],
    };
  });

const PLAYER_BY_ID = new Map(PLAYERS.map((p) => [p.id, p]));
const KEEPER_BY_ID = new Map(KEEPERS.map((p) => [p.id, p]));

export const getPlayer = (id: string): PlayerDef => PLAYER_BY_ID.get(id) ?? PLAYERS[0];
export const getKeeper = (id: string): KeeperDef => KEEPER_BY_ID.get(id) ?? KEEPERS[0];
export const getChar = (id: string): PlayerDef | KeeperDef | undefined => PLAYER_BY_ID.get(id) ?? KEEPER_BY_ID.get(id);
export const hasPlayer = (id: string) => PLAYER_BY_ID.has(id);
export const hasKeeper = (id: string) => KEEPER_BY_ID.has(id);

const anyOf = <T,>(list: T[]): T => list[Math.floor(Math.random() * list.length)];

/** L'avversario viene sorteggiato tra tutti gli altri giocatori. */
export function pickOpponent(myId: string, avoidId?: string): string {
  return anyOf(PLAYERS.filter((p) => p.id !== myId && p.id !== avoidId)).id;
}

/** Il portiere avversario: se possibile della stessa nazionale, mai uguale al tuo. */
export function pickKeeper(opponentId: string, myKeeperId: string): string {
  const country = getPlayer(opponentId).country;
  const pool = KEEPERS.filter((g) => g.id !== myKeeperId);
  const same = pool.filter((g) => g.country === country);
  return anyOf(same.length ? same : pool).id;
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

export interface Kits {
  me: Kit;
  cpu: Kit;
  meGk: Kit;
  cpuGk: Kit;
}

/** Il primo gioca con la prima maglia; gli altri cambiano se i colori si confondono. */
export function pickKits(me: PlayerDef, cpu: PlayerDef, meGk: KeeperDef, cpuGk: KeeperDef): Kits {
  const far = (a: Kit, b: Kit) => colorDistance(a.primary, b.primary) > 130;
  const cpuKit = far(me.home, cpu.home) ? cpu.home : cpu.away;
  const mine = [meGk.home, ...KEEPER_KITS].find((g) => far(g, me.home)) ?? meGk.home;
  const theirs = [cpuGk.home, ...KEEPER_KITS].find((g) => far(g, cpuKit) && far(g, mine)) ?? cpuGk.away;
  return { me: me.home, cpu: cpuKit, meGk: mine, cpuGk: theirs };
}

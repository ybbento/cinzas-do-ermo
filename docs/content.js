"use strict";
const VERSION="1.9";
const DAMAGE_TYPES={steel:{name:"Aço",color:"#ddd0b6",icon:"⚔"},fire:{name:"Fogo",color:"#ef9b54",icon:"♨"},salt:{name:"Sal ritual",color:"#c8d8ed",icon:"✧"},arcane:{name:"Rúnico",color:"#c4aeff",icon:"✦"},venom:{name:"Venenoso",color:"#91cf8f",icon:"♧"}};
const MATERIALS={
 resin:{name:"Resina de brasa",icon:"♨",color:"#e7a16a"},salt:{name:"Sal pálido",icon:"✧",color:"#b4cde6"},tooth:{name:"Presa serrilhada",icon:"◈",color:"#c3be9f"},herb:{name:"Erva rubra",icon:"❧",color:"#cb7777"},essence:{name:"Essência opaca",icon:"✦",color:"#b0a4d8"},fungus:{name:"Fungo ácido",icon:"♧",color:"#98c99e"}
};
const RECIPES={
 fire:{name:"Óleo de Brasa",icon:"♨",kind:"oil",type:"fire",tag:"Contra madeira e malditos",desc:"A espada ganha +45% de dano elemental de fogo por toda a caçada.",cost:{resin:2,herb:1}},
 salt:{name:"Óleo de Sal Pálido",icon:"✧",kind:"oil",type:"salt",tag:"Contra espectros",desc:"A espada ganha +45% de dano de sal ritual por toda a caçada.",cost:{salt:2,essence:1}},
 venom:{name:"Óleo de Teia Ácida",icon:"♧",kind:"oil",type:"venom",tag:"Contra feras e carapaças",desc:"A espada ganha +45% de dano venenoso por toda a caçada.",cost:{fungus:2,tooth:1}},
 potion:{name:"Elixir Rubro",icon:"✚",kind:"potion",tag:"Cura adicional",desc:"+1 elixir de cura no começo da próxima caçada equipada.",cost:{herb:2,resin:1}},
 tonic:{name:"Tônico do Vigia",icon:"◇",kind:"tonic",tag:"Proteção",desc:"Na próxima caçada equipada: +15 vitalidade e 12% de redução do dano recebido.",cost:{salt:1,herb:2,tooth:1}}
};
const MONSTERS={
 husk:{name:"Lodento",family:"Maldito",hp:34,speed:63,r:15,damage:10,xp:7,color:"#9baf7c",dark:"#384b34",weak:{fire:1.55,salt:1.2,venom:.8},drop:"herb",attack:"claw",desc:"Restos animados pelo lodo do vale. Movem-se em bandos e atacam com as garras.",tip:"O fogo rompe os tecidos úmidos. Esquiva quando erguerem os braços."},
 wolf:{name:"Rasga-mato",family:"Fera",hp:42,speed:100,r:17,damage:13,xp:9,color:"#a89271",dark:"#49382b",weak:{venom:1.5,steel:1.15,salt:.85},drop:"tooth",attack:"pounce",desc:"Predador de patas compridas e dentes de osso negro. Fecha distância com um salto.",tip:"Venenos enfraquecem a fera. Sai do corredor marcado antes do bote."},
 shade:{name:"Umbral",family:"Espectro",hp:55,speed:66,r:19,damage:13,xp:12,color:"#b5b6d1",dark:"#4c506a",weak:{salt:1.8,arcane:1.25,steel:.55,venom:.35},drop:"essence",attack:"orb",desc:"Um corpo de névoa sem peso, que lança fragmentos de noite contra os vivos.",tip:"Aço e veneno pouco fazem. Usa sal ritual, runas ou mantém movimento lateral."},
 brute:{name:"Casca-oca",family:"Amaldiçoado",hp:139,speed:42,r:27,damage:22,xp:23,color:"#ac996f",dark:"#493c27",weak:{fire:1.65,steel:.75,venom:.8},drop:"resin",attack:"slam",desc:"Tronco vazio no qual uma entidade aprendeu a caminhar. Golpeia o solo.",tip:"Madeira seca é vulnerável ao fogo. Não fica dentro do círculo de impacto."},
 spider:{name:"Fiandeira do Brejo",family:"Artrópode",hp:62,speed:83,r:18,damage:12,xp:13,color:"#a68f66",dark:"#514f31",weak:{venom:1.5,fire:1.3,steel:.85,salt:.85},drop:"fungus",attack:"venom",desc:"Aranha de carapaça áspera que cospe uma toxina e cerca viajantes distraídos.",tip:"Usa veneno concentrado ou fogo. Desvia dos projéteis verdes."},
 knight:{name:"Guardião Carcomido",family:"Constructo",hp:115,speed:52,r:23,damage:20,xp:19,color:"#9e9c96",dark:"#474a45",weak:{arcane:1.5,venom:1.35,steel:.65,fire:.85},drop:"salt",attack:"claw",desc:"Armadura abandonada, animada por uma inscrição antiga. Avança sem medo.",tip:"Corrosão e energia rúnica atravessam a couraça; aço puro sofre resistência."},
 elite:{name:"Sentinela Oca",family:"Elite",hp:260,speed:53,r:31,damage:27,xp:48,color:"#b39a70",dark:"#574330",weak:{fire:1.4,arcane:1.2,steel:.85},drop:"resin",attack:"slam",desc:"Um guardião ancestral das trilhas, capaz de expandir impactos devastadores.",tip:"Bate com força e marca a área antes de atacar. Runa ajuda a manter distância."},
 boss:{name:"Vigia do Breu",family:"Chefe · Espectro",hp:1280,speed:50,r:43,damage:35,xp:100,color:"#c6b6aa",dark:"#4d3b46",weak:{salt:1.5,arcane:1.2,steel:.8,venom:.6},drop:"essence",attack:"boss",desc:"A figura que guarda o limite entre o vale e a noite. Seu poder cresce quando ferida.",tip:"Sal ritual é a preparação ideal. Sai das marcas no chão e contorna as rajadas."},
 bell:{name:"Sineiro Sem Rosto",family:"Chefe · Constructo",hp:1490,speed:47,r:43,damage:36,xp:100,color:"#b0b3ba",dark:"#4a5159",weak:{arcane:1.55,venom:1.3,steel:.7,fire:.8},drop:"salt",attack:"boss",desc:"O sino de uma capela soterrada ressoa dentro de seu peito de ferro.",tip:"Aço é pouco eficiente. Runas e corrosão quebram a guarda; esquiva dos pulsos."},
 mire:{name:"Mãe das Raízes",family:"Chefe · Amaldiçoado",hp:1570,speed:43,r:45,damage:37,xp:110,color:"#9aaf77",dark:"#3e5133",weak:{fire:1.7,arcane:1.15,steel:.75,salt:.9},drop:"fungus",attack:"boss",desc:"Uma árvore viva e faminta, fundida às criaturas do charco.",tip:"O fogo é sua maior fraqueza. Foge da explosão de raízes e das sementes tóxicas."}
};
const CONTRACTS={
 forest:{name:"Vale das Brumas",subtitle:"O ritual da neblina",difficulty:"I · Moderada",biome:"forest",boss:"boss",time:210,roster:[["husk",0,5],["wolf",15,2.5],["shade",45,2],["brute",88,1.4]],elite:"elite",recommend:"salt",reward:10,desc:"Rastreia o vigia que tomou as trilhas, entre pinheiros, névoa e velhas pedras.",palette:{ground:"#293c2b",tiles:["#2b402d","#2f422d","#293d2c","#314332"],path:"#a18a5c39",shadow:"#0a1712",leaf:["#1b3024","#294733","#3c5839"],fog:"#bfd0ba",accent:"#d5bf8c"}},
 ruins:{name:"Ruínas do Sino",subtitle:"O silêncio da capela",difficulty:"II · Difícil",biome:"ruins",boss:"bell",time:225,roster:[["husk",0,4],["knight",7,2.6],["shade",22,3],["brute",90,1.4]],elite:"elite",recommend:"venom",reward:13,desc:"Entre arcos quebrados, guardiões de metal e almas sem repouso, o sino voltou a soar.",palette:{ground:"#303b3c",tiles:["#303d3f","#364345","#2b3638","#394748"],path:"#aeb6ae36",shadow:"#131c20",leaf:["#283c3a","#36524a","#516654"],fog:"#b6c9d6",accent:"#c2d6d6"}},
 mire:{name:"Charco das Raízes",subtitle:"O coração sob a água",difficulty:"III · Severa",biome:"mire",boss:"mire",time:240,roster:[["spider",0,3.4],["husk",0,5],["wolf",28,2],["brute",55,2.8]],elite:"elite",recommend:"fire",reward:16,desc:"Água escura, raízes contorcidas e feras venenosas escondem o coração apodrecido do charco.",palette:{ground:"#333e2d",tiles:["#384b31","#3a4630","#303c2b","#414b32"],path:"#b19e5b38",shadow:"#121900",leaf:["#283c23","#374c27","#526433"],fog:"#b3cb91",accent:"#d1cf86"}}
};
const CHARACTERS={
 edrik:{name:"Edrik",title:"O Vigia de Aço",role:"Equilibrado",desc:"Um espadachim errante, treinado para romper cercos e enfrentar qualquer maldição.",passive:"+3 de dano base da espada.",skill:"Juramento de Aço",skillDesc:"Golpe circular de aço, com 260% do dano da espada e forte repulsão.",cd:17,stats:{damage:3},starting:{},visual:{cape:"#786047",trim:"#c6a36d",armor:"#89918d",hood:"#3f4034",glow:"#ebcf91",style:"sword"}},
 maura:{name:"Maura",title:"A Botânica das Cinzas",role:"Alquimia",desc:"Uma alquimista que transforma a flora do Ermo em misturas de venenos e chamas.",passive:"Começa com Frasco Corrosivo I e regenera 0,5 HP/s.",skill:"Caldeira Volátil",skillDesc:"Explode uma mistura de fogo e veneno, desacelerando criaturas em uma ampla área.",cd:18,stats:{maxhp:-10,speed:8,heal:.5},starting:{venom:1},visual:{cape:"#704d61",trim:"#bd93a3",armor:"#6b7d76",hood:"#594458",glow:"#db9fd4",style:"alchemy"}},
 lys:{name:"Lys",title:"A Caçadora da Geada",role:"Mobilidade",desc:"Rastreia feras pelas marcas deixadas no solo. Nunca permanece ao alcance delas.",passive:"Começa com Dente de Osso I, +22 velocidade e +5% crítico.",skill:"Linha de Caça",skillDesc:"Dispara cinco virotes perfurantes em um leque na direção do inimigo mais próximo.",cd:14,stats:{maxhp:-12,speed:22,crit:.05},starting:{bolt:1},visual:{cape:"#485e72",trim:"#85b5c4",armor:"#70818c",hood:"#304957",glow:"#a7d4e7",style:"ranger"}},
 orun:{name:"Orun",title:"O Guardião de Ferro",role:"Defesa",desc:"Antigo guardião de uma fortaleza abandonada. Usa runas para resistir às hordas.",passive:"Começa com Círculo de Sal I, +36 HP e 12% defesa; mais lento.",skill:"Bastião Rúnico",skillDesc:"Provoca uma onda de sal e reduz fortemente o dano recebido por 4,5 segundos.",cd:22,stats:{maxhp:36,speed:-22,defense:.12},starting:{ward:1},visual:{cape:"#4c5052",trim:"#b8a27e",armor:"#abb0a9",hood:"#424947",glow:"#bccfe7",style:"guardian"}}
};
const RARITIES={
 common:{name:"Comum",color:"#b9c4ad",mult:1},
 uncommon:{name:"Incomum",color:"#9bc681",mult:1.3},
 rare:{name:"Raro",color:"#8ebbe9",mult:1.65},
 epic:{name:"Épico",color:"#c4a0ec",mult:2.08},
 legendary:{name:"Lendário",color:"#e7bd6d",mult:2.65}
};
const GEAR_SLOTS={weapon:{name:"Arma",icon:"⚔"},armor:{name:"Armadura",icon:"◆"},charm:{name:"Talismã",icon:"✦"}};
const GEAR={
 blade:{name:"Lâmina do Vigia",slot:"weapon",icon:"⚔",desc:"Aço confiável, forjado para o combate próximo.",stats:{damage:2,range:5}},
 sabre:{name:"Sabre da Névoa",slot:"weapon",icon:"⚔",desc:"Lâmina leve que favorece ataques rápidos.",stats:{intervalCut:.045,speed:4}},
 runeaxe:{name:"Machado Inscrito",slot:"weapon",icon:"⚒",desc:"Gravações que ampliam a energia rúnica.",stats:{damage:3,runePower:5}},
 fang:{name:"Ferro Serrilhado",slot:"weapon",icon:"†",desc:"Fio irregular para golpes precisos.",stats:{crit:.025,damage:2}},
 leather:{name:"Couro de Andarilho",slot:"armor",icon:"◆",desc:"Equipamento leve que não impede a esquiva.",stats:{maxhp:6,speed:5}},
 plate:{name:"Cota do Exilado",slot:"armor",icon:"▣",desc:"Placas de ferro para suportar impactos.",stats:{maxhp:12,defense:.025}},
 mantle:{name:"Manto Inscrito",slot:"armor",icon:"◈",desc:"Traços arcanos cobrem o tecido do manto.",stats:{runePower:8,abilityCut:.035}},
 cloak:{name:"Manto das Trilhas",slot:"armor",icon:"◇",desc:"Costuras antigas, feitas para jornadas longas.",stats:{speed:9,heal:.11}},
 ashcharm:{name:"Selo de Carvão",slot:"charm",icon:"✧",desc:"Um pequeno selo guardado por caçadores.",stats:{runePower:5,magnet:8}},
 moon:{name:"Amuleto da Lua Pálida",slot:"charm",icon:"☾",desc:"Favorece a recuperação e a coleta.",stats:{heal:.16,magnet:13}},
 dusk:{name:"Gema do Crepúsculo",slot:"charm",icon:"◈",desc:"Ajuda a encontrar o ponto fraco da criatura.",stats:{crit:.035,range:5}},
 bellcharm:{name:"Fragmento do Sino",slot:"charm",icon:"✦",desc:"Acelera o retorno da técnica exclusiva.",stats:{abilityCut:.06,defense:.015}},
 spear:{name:"Lança do Batedor",slot:"weapon",icon:"↟",desc:"Estocadas estreitas e longas; perfila as criaturas.",stats:{range:16,damage:2}},
 greatsword:{name:"Espadão do Freixo",slot:"weapon",icon:"⚔",desc:"Cortes amplos e lentos, com grande força.",stats:{damage:5,range:10}},
 mace:{name:"Maça da Vigília",slot:"weapon",icon:"✣",desc:"Curto alcance e grande pressão contra a postura.",stats:{damage:3,defense:.012}}
};
const STAT_DEFS={damage:{name:"Dano",percent:false},maxhp:{name:"Vitalidade",percent:false},speed:{name:"Velocidade",percent:false},range:{name:"Alcance",percent:false},runePower:{name:"Dano rúnico",percent:false},magnet:{name:"Coleta",percent:false},heal:{name:"Regen/s",percent:false},crit:{name:"Crítico",percent:true},defense:{name:"Defesa",percent:true},intervalCut:{name:"Recarga da espada",percent:true,minus:true},abilityCut:{name:"Recarga da habilidade",percent:true,minus:true}};
const EVOLUTIONS=[
{id:"solar",icon:"☀",name:"Lâmina Solar",type:"EVOLUÇÃO · ESPADA",max:1,req:{blade:3,ember:2},desc:"A espada causa dano de fogo adicional e libera uma onda incandescente.",apply:()=>{}},
{id:"saltcrown",icon:"◉",name:"Coroa de Sal",type:"EVOLUÇÃO · RUNA",max:1,req:{ward:3,rune:2},desc:"Mais cristais orbitais, alcance ampliado e pulsos de sal ritual.",apply:()=>{}},
{id:"harpoon",icon:"➵",name:"Balestra Voraz",type:"EVOLUÇÃO · VIROTES",max:1,req:{bolt:3,crit:2},desc:"Virotes duplos com maior dano e penetração.",apply:()=>{}},
{id:"cauldron",icon:"♨",name:"Caldeirão do Ermo",type:"EVOLUÇÃO · ALQUIMIA",max:1,req:{venom:3,ember:2},desc:"O frasco corrosivo se torna uma erupção de ácido e fogo.",apply:()=>{}},
{id:"rift",icon:"✷",name:"Fenda do Vigia",type:"EVOLUÇÃO · GOLPE",max:1,req:{heavy:3,reach:2},desc:"O golpe forte abre uma fenda rúnica que atinge uma área maior.",apply:()=>{}}
];

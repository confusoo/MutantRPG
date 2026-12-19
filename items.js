import { relics } from './public/relics.js';
// Items, artifacts, scrap and the Gearhead's workbench. Shared by the server
// (rules and sanitizing) and the browser (lists and labels).
// Relics are optional campaign gear. Other numbers follow the rulebook tables.
// Every description and teaser here is
// our own wording, written for this table.

// Where an item can be worn or held in the backpack window.
export const SLOTS = ['main', 'off', 'body', 'head', 'tool'];
export function slotFits(item, slot) {
  if (!slot) return true;
  if (slot === 'head') return ['gasmask', 'sunglasses', 'helmet', 'bikehelmet'].includes(item.key);
  if (slot === 'body')
    return (
      (item.kind === 'armor' && !['shield', 'signshield'].includes(item.key)) ||
      ['suit'].includes(item.key) ||
      ['hazmat', 'warmclothes', 'kevlar', 'tuxedo', 'dress'].includes(item.key)
    );
  if (slot === 'main' || slot === 'off')
    return (
      item.kind === 'weapon' ||
      (item.kind === 'armor' && ['shield', 'signshield'].includes(item.key)) ||
      item.kind === 'gadget' ||
      item.key === 'flashlight' ||
      !!item.skill
    );
  return item.kind !== 'scrap' && item.kind !== 'vehicle';
}
export const KINDS = ['weapon', 'armor', 'gear', 'artifact', 'scrap', 'consumable', 'vehicle', 'gadget'];
export const RANGES = ['', 'arm', 'near', 'short', 'long'];
export const DEV_TYPES = ['tech', 'culture', 'war', 'food'];
export const RES = ['grub', 'water', 'bullets', 'booze'];
export const HEALS = ['', 'str', 'agi', 'wit', 'emp', 'all', 'str3'];

// ---------- the standard gear tables (scrap weapons and armor) ----------
// [key, EN, PT, kind, skill, bonus, damage, range, weight, extra]
const T = (key, name, pt, kind, skill, bonus, dmg, range, weight, extra = {}) => ({ key, name, pt, kind, skill, bonus, dmg, range, weight, ...extra });
export const GEAR = [
  T('arkkey', 'Ark car key', 'Chave do Ferrugem', 'gear', '', 0, 0, '', 0),
  T('chain', 'Bicycle chain', 'Corrente de bicicleta', 'weapon', 'fight', 1, 1, 'near', 1),
  T('scrapknife', 'Scrap knife', 'Faca de sucata', 'weapon', 'fight', 1, 2, 'arm', 0.5),
  T('machete', 'Machete', 'Facão', 'weapon', 'fight', 2, 2, 'arm', 1),
  T('scrapspear', 'Scrap spear', 'Lança de sucata', 'weapon', 'fight', 1, 2, 'near', 1),
  T('scrapaxe', 'Scrap axe', 'Machado de sucata', 'weapon', 'fight', 1, 3, 'arm', 2),
  T('club', 'Club', 'Porrete', 'weapon', 'fight', 1, 1, 'arm', 1),
  T('knuckles', 'Brass knuckles', 'Soco-inglês', 'weapon', 'fight', 1, 1, 'arm', 0.5),
  T('spikedbat', 'Spiked bat', 'Taco com pregos', 'weapon', 'fight', 2, 2, 'arm', 1),
  T('bat', 'Baseball bat', 'Taco de beisebol', 'weapon', 'fight', 2, 1, 'arm', 1),
  T('bow', 'Bow', 'Arco', 'weapon', 'shoot', 1, 1, 'long', 1),
  T('derringer', 'Scrap derringer', 'Garrucha de sucata', 'weapon', 'shoot', 1, 1, 'near', 0.5, { ammo: true }),
  T('sling', 'Sling', 'Estilingue', 'weapon', 'shoot', 1, 1, 'short', 0.5),
  T('flamer', 'Flamethrower', 'Lança-chamas', 'weapon', 'shoot', 1, 2, 'near', 2, { note: 'One dose of booze per attack.' }),
  T('scrappistol', 'Scrap pistol', 'Pistola de sucata', 'weapon', 'shoot', 1, 2, 'short', 1, { ammo: true }),
  T('scraprifle', 'Scrap rifle', 'Rifle de sucata', 'weapon', 'shoot', 1, 2, 'long', 1, { ammo: true }),
  T('scrapcannon', 'Scrap cannon', 'Canhão de sucata', 'weapon', 'shoot', 1, 4, 'long', 2, { ammo: true, note: 'Too heavy to carry around.' }),
  T('scraparmor', 'Scrap armor', 'Armadura de sucata', 'armor', '', 0, 0, '', 1, { prot: 3 }),
  T('shield', 'Shield', 'Escudo', 'armor', '', 0, 0, '', 1, { prot: 3 }),
  ...relics.filter(r => r.tier === 0),
];

// ---------- jury-rig recipes ----------
// cost = how many scrap items go in. gadget = one use unless a stunt makes it last.
const R = (key, name, pt, cost, gadget, item, need = '', needPt = '') => ({ key, name, pt, cost, gadget, item, need, needPt });
const G = (o) => ({ kind: 'gadget', weight: 1, ...o });
export const RECIPES = [
 R('suit','Rot suit','Traje anti-Podridão',1,true,G({prot:3,weight:1})),
 R('camo','Camouflage','Camuflagem',1,true,G({skill:'sneak',bonus:2,weight:1})),
 R('still','Still','Destilador',1,true,G({weight:1,notePt:'D6 doses em algumas horas'})),
  ...GEAR.filter((g) => !g.line && g.key !== 'arkkey' && g.key !== 'scrapcannon').map((g) => R(g.key, g.name, g.pt, g.weight >= 2 ? 3 : g.weight >= 1 ? 2 : 1, false, g)),
  R('scrapcannon', 'Scrap cannon', 'Canhão de sucata', 4, false, GEAR.find((g) => g.key === 'scrapcannon'), 'A long pipe and a few days of work', 'Um cano comprido e alguns dias de trabalho'),
  R('signshield', 'Road-sign shield', 'Escudo de placa de trânsito', 1, false, { kind: 'armor', prot: 3, weight: 1, name: 'Road-sign shield', pt: 'Escudo de placa de trânsito' }),
  R('warmclothes', 'Warm clothes', 'Roupas quentes', 1, true, G({ name: 'Warm clothes', pt: 'Roupas quentes', skill:'endure',bonus:3,notePt:'Somente contra frio' })),
  R('torch', 'Torch', 'Tocha', 1, true, G({ name: 'Torch', pt: 'Tocha', weight: 0.5, note: 'Light out to Near range.' })),
  R('lamp', 'Lamp', 'Lampião', 1, true, G({ name: 'Lamp', pt: 'Lampião', note: 'Burns booze or runs on a battery. Light out to Short range.' }), 'Booze or a battery', 'Birita ou uma bateria'),
  R('scrapbino', 'Scrap binoculars', 'Binóculo de sucata', 1, true, G({ name: 'Scrap binoculars', pt: 'Binóculo de sucata', skill: 'scout', bonus: 1, weight: 0.5 }), 'Two lenses', 'Duas lentes'),
  R('foghorn', 'Foghorn', 'Buzina de neblina', 1, true, G({ name: 'Foghorn', pt: 'Buzina de neblina', note: 'Heard across the whole sector.' })),
  R('raft', 'Scrap raft', 'Jangada de sucata', 3, true, G({ kind: 'vehicle', name: 'Scrap raft', pt: 'Jangada de sucata', weight: 2, note: 'Carries five mutants on water.' })),
  R('cart', 'Cart', 'Carroça', 2, true, G({ kind: 'vehicle', name: 'Cart', pt: 'Carroça', weight: 2, note: 'Hauls cargo. Someone has to pull it.' })),
  R('balloon', 'Hot-air balloon', 'Balão', 4, true, G({ kind: 'vehicle', name: 'Hot-air balloon', pt: 'Balão', weight: 2, note: 'Floats where the wind goes.' }), 'Lots of cloth and something that burns', 'Muito pano e algo que queime'),
  R('bomb', 'Scrap bomb', 'Bomba de sucata', 1, true, G({ kind: 'weapon', skill: 'shoot', bonus: 0, dmg: 2, range: 'short', name: 'Scrap bomb', pt: 'Bomba de sucata', note: 'Blast. Thrown once, then it is gone.' }), 'An explosive charge', 'Uma carga explosiva'),
];

// The Ark mechanic charges one bullet per scrap part for permanent gear.
export const COMMISSIONS = RECIPES.filter(r =>
  ['scrapknife', 'machete', 'bow', 'scrapaxe', 'signshield'].includes(r.key)
).map(r => ({ ...r, price: [r.cost, r.cost] }));

// ---------- artifacts, D666 ----------
// dev: [type, needed level] to understand without a roll. bonus: DEV gained when given to the Ark.
const A = (lo, hi, key, name, pt, o) => ({ lo, hi, key, name, pt, kind: 'artifact', weight: 1, ...o });
export const ARTIFACTS = [
  A(111, 114, 'painkillers', 'Painkillers', 'Analgésicos', { weight: 0, doses: 'D6', heal: 'str', dev: ['tech', 20], bonus: {},
    teaser: 'A rattling orange tube full of tiny white pebbles.', teaserPt: 'Um tubinho laranja que chacoalha, cheio de pedrinhas brancas.' }),
  A(115, 122, 'antidepressants', 'Antidepressants', 'Antidepressivos', { weight: 0, doses: 'D6', heal: 'emp', dev: ['tech', 20], bonus: {},
    teaser: 'A foil sheet of bubbles, each holding a little pastel moon.', teaserPt: 'Uma cartela de bolhas, cada uma com uma luazinha colorida.' }),
  A(123, 126, 'bow', 'Bow and arrows', 'Arco e flechas', { skill: 'shoot', bonus: 2, dmg: 1, range: 'long', dev: ['', 0], bonus_: { tech: '1', war: '1' },
    teaser: 'A curved stick of strange shiny wood with a humming string.', teaserPt: 'Uma vara curva de madeira brilhante, com uma corda que zumbe.' }),
  A(131, 134, 'car', 'Automobile', 'Automóvel', { kind: 'vehicle', weight: 0, bonus: 3, prot: 3, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: 'Needs fuel and a Jury-rig roll to run. Carries four.',
    teaser: 'A rusted metal beetle the size of a shack, with round black feet.', teaserPt: 'Um besouro de metal enferrujado do tamanho de um barraco, com pés redondos e pretos.' }),
  A(135, 142, 'battery', 'Battery', 'Bateria', { dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Powers other artifacts.',
    teaser: 'A heavy box with two metal nipples. It tingles on the tongue.', teaserPt: 'Uma caixa pesada com dois biquinhos de metal. Formiga na língua.' }),
  A(143, 146, 'crossbow', 'Crossbow', 'Besta', { skill: 'shoot', bonus: 3, dmg: 1, range: 'long', dev: ['tech', 5], bonus_: { tech: '1', war: '1' },
    teaser: 'A bow lying on its side, bolted to a wooden stock with a trigger.', teaserPt: 'Um arco deitado, preso numa coronha de madeira com gatilho.' }),
  A(151, 154, 'bicycle', 'Bicycle', 'Bicicleta', { kind: 'vehicle', weight: 0, bonus: 2, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Carries one.',
    teaser: 'Two thin wheels, a bent frame and a seat shaped like a bone.', teaserPt: 'Duas rodas finas, um quadro torto e um banco em forma de osso.' }),
  A(155, 162, 'binoculars', 'Binoculars', 'Binóculo', { skill: 'scout', bonus: 3, weight: 0.5, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Also +3 to Find the Path.',
    teaser: 'Two black tubes joined at the hip, glass eyes at both ends.', teaserPt: 'Dois tubos pretos grudados, com olhos de vidro nas pontas.' }),
  A(163, 166, 'smokebomb', 'Smoke bomb', 'Bomba de fumaça', { weight: 0.5, doses: 1, dev: ['tech', 10], bonus_: { tech: '1', war: '1' }, note: 'Lets the whole group slip out of a conflict.',
    teaser: 'A fat can with a ring on top. Something hisses inside.', teaserPt: 'Uma lata gorda com uma argola em cima. Algo chia lá dentro.' }),
  A(211, 214, 'jerrycan', 'Jerrycan', 'Galão', { dev: ['tech', 10], bonus_: { tech: '1' }, note: 'Fuel. Or a bomb: Force, Short range, blast 6.',
    teaser: 'A square red jug that smells sweet enough to make your head spin.', teaserPt: 'Um jarro quadrado vermelho com um cheiro doce de dar tontura.' }),
  A(215, 222, 'compass', 'Compass', 'Bússola', { skill: 'knowzone', bonus: 2, weight: 0, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: '+2 to Find the Path.',
    teaser: 'A little glass pond with a needle that always looks the same way.', teaserPt: 'Um laguinho de vidro com uma agulha que sempre olha para o mesmo lado.' }),
  A(223, 226, 'camera', 'Video camera', 'Câmera de vídeo', { dev: ['tech', 30], bonus_: { tech: 'D6' }, note: 'Needs power. Holds pictures from the Old Age.',
    teaser: 'A black box with one big glass eye and a strap for your hand.', teaserPt: 'Uma caixa preta com um olho grande de vidro e uma alça para a mão.' }),
  A(231, 234, 'canoe', 'Canoe', 'Canoa', { kind: 'vehicle', weight: 2, dev: ['', 0], bonus_: { tech: '1' }, note: 'Four mutants. +2 Move when fleeing on water.',
    teaser: 'A long hollow pod, pointy at both ends, light as a dried leaf.', teaserPt: 'Uma vagem oca e comprida, pontuda nas duas pontas, leve como folha seca.' }),
  A(235, 242, 'helmet', 'Hockey helmet', 'Capacete de hóquei', { kind: 'armor', prot: 3, dev: ['', 0], bonus_: { tech: '1' }, note: 'Protects the head only.',
    teaser: 'A hard plastic shell with a cage in front of the face.', teaserPt: 'Uma casca dura de plástico com uma grade na frente do rosto.' }),
  A(243, 246, 'idcard', 'ID card', 'Crachá', { weight: 0, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: 'A face and a name from the Old Age.',
    teaser: 'A flat shiny card with a smiling stranger printed on it.', teaserPt: 'Um cartão liso e brilhante com um estranho sorrindo impresso nele.' }),
  A(251, 254, 'wrench', 'Wrench', 'Chave inglesa', { skill: 'jury', bonus: 3, dmg: 1, range: 'arm', dev: ['tech', 10], bonus_: { tech: 'D6' }, note: '+3 to Jury-rig, or +2 to Fight.',
    teaser: 'A heavy steel jaw that opens and closes when you turn a little wheel.', teaserPt: 'Uma mandíbula de aço pesada que abre e fecha girando uma rodinha.' }),
  A(255, 262, 'mattress', 'Air mattress', 'Colchão inflável', { dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'One hour of sleep on it heals all confusion.',
    teaser: 'A flat sack of slippery skin. Blow into it and it grows.', teaserPt: 'Um saco achatado de pele escorregadia. Sopre e ele cresce.' }),
  A(263, 266, 'kevlar', 'Kevlar vest', 'Colete à prova de balas', { kind: 'armor', prot: 6, dev: ['tech', 10], bonus_: { tech: 'D6' },
    teaser: 'A thick black vest that no knife wants to go through.', teaserPt: 'Um colete grosso e preto que faca nenhuma quer atravessar.' }),
  A(311, 314, 'energypills', 'Energy pills', 'Pílulas de energia', { weight: 0, doses: 'D6', heal: 'agi', dev: ['tech', 20], bonus_: {},
    teaser: 'A jar of bright pills that make your heart drum just looking at them.', teaserPt: 'Um pote de pílulas coloridas que fazem o coração bater só de olhar.' }),
  A(315, 322, 'diary', 'Diary', 'Diário', { weight: 0.5, dev: ['culture', 20], bonus_: { culture: 'D6' }, note: 'Someone from the Old Age wrote their life in it.',
    teaser: 'A little book with a tiny lock and pages full of looping marks.', teaserPt: 'Um livrinho com um cadeado minúsculo e páginas cheias de rabiscos.' }),
  A(323, 326, 'diving', 'Diving gear', 'Equipamento de mergulho', { weight: 2, skill: 'move', bonus: 3, prot: 3, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: '+3 Move under water. Protection 3 against Rot.',
    teaser: 'A rubber skin, a glass face and a metal bottle on a harness.', teaserPt: 'Uma pele de borracha, uma cara de vidro e uma garrafa de metal num arreio.' }),
  A(331, 334, 'shotgun', 'Shotgun', 'Escopeta', { skill: 'shoot', bonus: 3, dmg: 3, range: 'short', weight: 1, ammo: true, dev: ['tech', 10], bonus_: { tech: 'D6', war: '1' }, note: 'Two shots, then reload.',
    teaser: 'Two fat tubes side by side on a wooden handle. It smells of burnt powder.', teaserPt: 'Dois tubos gordos lado a lado num cabo de madeira. Cheira a pólvora queimada.' }),
  A(335, 342, 'stimulants', 'Stimulants', 'Estimulantes', { weight: 0, doses: 'D6', heal: 'wit', dev: ['tech', 20], bonus_: {},
    teaser: 'Glass ampoules full of a liquid that glows a little in the dark.', teaserPt: 'Ampolas de vidro com um líquido que brilha um pouco no escuro.' }),
  A(343, 346, 'perfume', 'Perfume', 'Perfume', { skill: 'manipulate', bonus: 2, weight: 0, dev: ['culture', 10], bonus_: { culture: 'D6' },
    teaser: 'A tiny glass bottle. One sniff and you think of flowers you never saw.', teaserPt: 'Um vidrinho. Uma cheirada e você lembra de flores que nunca viu.' }),
  A(351, 354, 'assault', 'Assault rifle', 'Fuzil de assalto', { skill: 'shoot', bonus: 3, dmg: 2, range: 'long', ammo: true, dev: ['tech', 20], bonus_: { tech: 'D6', war: 'D6' }, note: 'Full auto.',
    teaser: 'A black rifle with a curved belly. It feels angry in your hands.', teaserPt: 'Um fuzil preto com a barriga curva. Parece furioso nas suas mãos.' }),
  A(355, 362, 'generator', 'Generator', 'Gerador', { weight: 2, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: 'Drinks one dose of booze a day and gives power.',
    teaser: 'A metal box with a cord to pull. It coughs and growls when you do.', teaserPt: 'Uma caixa de metal com uma cordinha. Tosse e rosna quando você puxa.' }),
  A(363, 366, 'comic', 'Comic book', 'Gibi', { weight: 0, dev: ['', 0], bonus_: { culture: 'D6' },
    teaser: 'Thin pages full of bright pictures of people in tight clothes punching things.', teaserPt: 'Páginas finas cheias de desenhos coloridos de gente de roupa justa socando coisas.' }),
  A(411, 414, 'grenade', 'Hand grenade', 'Granada', { kind: 'weapon', skill: 'shoot', bonus: 0, dmg: 2, range: 'short', weight: 0.5, doses: 1, dev: ['tech', 20], bonus_: { tech: 'D6', war: 'D6' }, note: 'Blast 9. Thrown with Shoot.',
    teaser: 'A metal pinecone with a ring. Everyone steps back when you hold it up.', teaserPt: 'Uma pinha de metal com uma argola. Todo mundo dá um passo para trás.' }),
  A(415, 422, 'umbrella', 'Umbrella', 'Guarda-chuva', { prot: 3, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Protection 3 against Rot from rain.',
    teaser: 'A stick that bursts into a black flower when you push a button.', teaserPt: 'Uma vara que vira uma flor preta quando você aperta um botão.' }),
  A(423, 426, 'katana', 'Katana', 'Katana', { skill: 'fight', bonus: 3, dmg: 2, range: 'arm', dev: ['', 0], bonus_: { culture: 'D6' },
    teaser: 'A long curved blade in a lacquered sheath. It sings when it comes out.', teaserPt: 'Uma lâmina longa e curva numa bainha laqueada. Canta ao sair.' }),
  A(431, 434, 'motorboat', 'Motorboat', 'Lancha', { kind: 'vehicle', weight: 0, bonus: 3, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: 'Five mutants. Needs fuel.',
    teaser: 'A boat with a metal tail full of blades and a rope to wake it up.', teaserPt: 'Um barco com um rabo de metal cheio de lâminas e uma corda para acordá-lo.' }),
  A(435, 442, 'flashlight', 'Flashlight', 'Lanterna', { weight: 0.5, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Light out to Short range. Needs a battery.',
    teaser: 'A metal tube with a glass mouth. Click it and the dark runs away.', teaserPt: 'Um tubo de metal com boca de vidro. Clique e o escuro foge.' }),
  A(443, 446, 'soda', 'Soda can', 'Lata de refrigerante', { weight: 0.5, doses: 1, heal: 'str3', dev: ['tech', 10], bonus_: {},
    teaser: 'A sealed red can that fizzes when you shake it. Sweet, sweet danger.', teaserPt: 'Uma lata vermelha lacrada que borbulha ao chacoalhar. Doce, doce perigo.' }),
  A(451, 454, 'map', 'Zone map', 'Mapa da Zona', { skill: 'knowzone', bonus: 3, weight: 0, dev: ['culture', 10], bonus_: { culture: 'D6' }, note: '+3 to Find the Path.',
    teaser: 'A folded paper full of lines, colors and names of places that are gone.', teaserPt: 'Um papel dobrado cheio de linhas, cores e nomes de lugares que sumiram.' }),
  A(455, 462, 'gasmask', 'Gas mask', 'Máscara de gás', { prot: 3, weight: 0.5, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Protection 3 against Rot.',
    teaser: 'A rubber face with big round eyes and a snout like a pig.', teaserPt: 'Uma cara de borracha com olhões redondos e focinho de porco.' }),
  A(463, 466, 'moped', 'Moped', 'Mobilete', { kind: 'vehicle', weight: 0, bonus: 2, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Two mutants. Needs fuel.',
    teaser: 'A bicycle that grew a belly and learned to buzz.', teaserPt: 'Uma bicicleta que criou barriga e aprendeu a zumbir.' }),
  A(511, 514, 'sunglasses', 'Sunglasses', 'Óculos escuros', { skill: 'manipulate', bonus: 2, weight: 0, dev: ['', 0], bonus_: { culture: '1' }, note: 'Also +2 to Intimidate.',
    teaser: 'Two black glass windows on a frame. Wear them and you look dangerous.', teaserPt: 'Duas janelas de vidro preto numa armação. Use e pareça perigoso.' }),
  A(515, 522, 'pistol', 'Semi-auto pistol', 'Pistola semiautomática', { skill: 'shoot', bonus: 2, dmg: 2, range: 'short', weight: 0.5, ammo: true, dev: ['tech', 10], bonus_: { tech: 'D6', war: '1' },
    teaser: 'A small, cold, square gun that clicks satisfyingly.', teaserPt: 'Uma arma pequena, fria e quadrada que faz um clique gostoso.' }),
  A(523, 526, 'painting', 'Painting', 'Quadro', { dev: ['', 0], bonus_: { culture: 'D6' },
    teaser: 'A framed window into a sunny place with a lady who smiles at nothing.', teaserPt: 'Uma janela emoldurada para um lugar ensolarado, com uma moça que sorri para o nada.' }),
  A(531, 534, 'regen', 'REGEN', 'REGEN', { weight: 0, doses: 1, heal: 'all', dev: ['tech', 30], bonus_: {}, note: 'Heals all trauma, even permanent harm.',
    teaser: 'A sealed syringe of green light with a warning label nobody can read.', teaserPt: 'Uma seringa lacrada de luz verde com um aviso que ninguém sabe ler.' }),
  A(535, 542, 'magazine', 'Magazine', 'Revista', { weight: 0, dev: ['', 0], bonus_: { culture: 'D6' },
    teaser: 'Glossy pages of happy people, shiny cars and food you can only dream of.', teaserPt: 'Páginas brilhantes de gente feliz, carros reluzentes e comida de sonho.' }),
  A(543, 546, 'revolver', 'Revolver', 'Revólver', { skill: 'shoot', bonus: 3, dmg: 2, range: 'short', weight: 0.5, ammo: true, dev: ['tech', 10], bonus_: { tech: 'D6', war: '1' },
    teaser: 'A heavy gun with a little wheel full of holes that spins with a click.', teaserPt: 'Uma arma pesada com um tambor cheio de furos que gira com um clique.' }),
  A(551, 554, 'huntingrifle', 'Hunting rifle', 'Rifle de caça', { skill: 'shoot', bonus: 2, dmg: 2, range: 'long', ammo: true, dev: ['tech', 10], bonus_: { tech: 'D6', war: '1' },
    teaser: 'A long gun with a glass tube on top that brings far things close.', teaserPt: 'Uma arma longa com um tubo de vidro em cima que traz o longe para perto.' }),
  A(555, 562, 'chainsaw', 'Chainsaw', 'Motosserra', { skill: 'fight', bonus: 2, dmg: 3, range: 'arm', weight: 2, dev: ['tech', 20], bonus_: { tech: 'D6' }, note: 'Needs fuel. Loud.',
    teaser: 'A heavy orange beast with a toothy chain for a tongue.', teaserPt: 'Uma fera laranja e pesada com uma corrente dentada no lugar da língua.' }),
  A(563, 566, 'flaregun', 'Flare gun', 'Sinalizador', { skill: 'shoot', bonus: 2, dmg: 2, range: 'short', weight: 0.5, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Lights up the sky for the whole sector.',
    teaser: 'A fat orange pistol with one huge barrel.', teaserPt: 'Uma pistola laranja e gorda com um cano enorme.' }),
  A(611, 614, 'tuxedo', 'Tuxedo', 'Smoking', { skill: 'manipulate', bonus: 2, weight: 0, dev: ['culture', 10], bonus_: { culture: 'D6' }, note: 'Does not count as an item while worn.',
    teaser: 'Black clothes with a tail and a white chest, folded with great care.', teaserPt: 'Roupas pretas com rabo e peito branco, dobradas com muito cuidado.' }),
  A(615, 622, 'tapeplayer', 'Tape player', 'Toca-fitas', { dev: ['tech', 20], bonus_: { tech: 'D6', culture: 'D6' }, note: 'Needs power. Plays music from the Old Age.',
    teaser: 'A box with buttons and a little window where a ribbon goes round.', teaserPt: 'Uma caixa com botões e uma janelinha onde uma fita dá voltas.' }),
  A(623, 626, 'hazmat', 'Protective suit', 'Traje de proteção', { prot: 6, weight: 1, dev: ['tech', 10], bonus_: { tech: 'D6' }, note: 'Protection 6 against Rot.',
    teaser: 'A yellow suit with a hood and a window for the face. It crinkles.', teaserPt: 'Um traje amarelo com capuz e janela para o rosto. Faz barulho de papel.' }),
  A(631, 634, 'dress', 'Dress', 'Vestido', { skill: 'manipulate', bonus: 2, dev: ['culture', 10], bonus_: { culture: 'D6' },
    teaser: 'Soft, shiny fabric that flows like water through your fingers.', teaserPt: 'Um tecido macio e brilhante que escorre como água entre os dedos.' }),
  A(635, 642, 'guitar', 'Guitar', 'Violão', { skill: 'manipulate', bonus: 3, dev: ['culture', 20], bonus_: { culture: 'D6' }, note: '+3 to Manipulate while playing.',
    teaser: 'A hollow wooden body with a long neck and six strings that hum.', teaserPt: 'Um corpo de madeira oco, de pescoço longo e seis cordas que zumbem.' }),
].map(({ bonus_, ...a }) => ({ ...a, devBonus: bonus_ || {} }));
// 643-666: roll again (handled in rollArtifact)

// ---------- scrap, D66 (our own table) ----------
const S = (roll, key, name, pt, o = {}) => ({ roll, key, name, pt, kind: 'scrap', weight: 1, ...o });
export const SCRAP = [
  S(11, 'springs', 'Bag of rusty springs', 'Saco de molas enferrujadas'),
  S(12, 'pipe', 'Length of copper pipe', 'Pedaço de cano de cobre'),
  S(13, 'caps', 'Jar of bottle caps', 'Pote de tampinhas', { weight: 0.5 }),
  S(14, 'hubcap', 'Dented hubcap', 'Calota amassada'),
  S(15, 'wire', 'Roll of electric wire', 'Rolo de fio elétrico', { weight: 0.5 }),
  S(16, 'nails', 'Box of bent nails', 'Caixa de pregos tortos', { weight: 0.5 }),
  S(21, 'plates', 'Stack of plastic plates', 'Pilha de pratos de plástico'),
  S(22, 'glass', 'Two lenses from old glasses', 'Duas lentes de óculos velhos', { weight: 0 }),
  S(23, 'sign', 'Road sign', 'Placa de trânsito'),
  S(24, 'tire', 'Bald car tire', 'Pneu careca', { weight: 2 }),
  S(25, 'blade', 'Saw blade', 'Lâmina de serra', { weight: 0.5 }),
  S(26, 'chain', 'Greasy chain', 'Corrente engordurada'),
  S(31, 'cans', 'Bundle of tin cans', 'Amarrado de latas'),
  S(32, 'rope', 'Coil of nylon rope', 'Rolo de corda de náilon'),
  S(33, 'tarp', 'Torn tarpaulin', 'Lona rasgada'),
  S(34, 'gears', 'Fistful of cogwheels', 'Punhado de engrenagens', { weight: 0.5 }),
  S(35, 'doll', 'Doll with no head', 'Boneca sem cabeça', { weight: 0.5 }),
  S(36, 'radio', 'Dead radio', 'Rádio quebrado'),
  S(41, 'sheet', 'Sheet of corrugated iron', 'Chapa de zinco', { weight: 2 }),
  S(42, 'helmet', 'Cracked bike helmet', 'Capacete de bike rachado'),
  S(43, 'pan', 'Frying pan', 'Frigideira'),
  S(44, 'shoes', 'Pair of mismatched shoes', 'Par de sapatos trocados'),
  S(45, 'bulbs', 'Box of light bulbs', 'Caixa de lâmpadas', { weight: 0.5 }),
  S(46, 'tubes', 'Bundle of plastic tubes', 'Feixe de tubos de plástico'),
  S(51, 'grub', 'Can of grub', 'Lata de rango', { weight: 0, res: { grub: 1 } }),
  S(52, 'water', 'Bottle of clean water', 'Garrafa de água limpa', { weight: 0, res: { water: 1 } }),
  S(53, 'bullets', 'Handful of bullets', 'Punhado de balas', { weight: 0, res: { bullets: 2 } }),
  S(54, 'booze', 'Half-full bottle of booze', 'Garrafa de birita pela metade', { weight: 0, res: { booze: 5 } }),
  S(55, 'grub2', 'Sealed ration pack', 'Pacote de ração lacrado', { weight: 0, res: { grub: 2 } }),
  S(56, 'charge', 'Explosive charge', 'Carga explosiva', { weight: 0.5 }),
  S(61, 'gaspipe', 'Gas cylinder (empty)', 'Botijão vazio', { weight: 2 }),
  S(62, 'keyboard', 'Keyboard with missing keys', 'Teclado sem teclas'),
  S(63, 'umbrellaframe', 'Umbrella frame', 'Armação de guarda-chuva'),
  S(64, 'battery', 'Small battery, half alive', 'Pilha meio viva', { weight: 0 }),
  S(65, 'toolbox', 'Rusty toolbox', 'Caixa de ferramentas enferrujada', { skill: 'jury', bonus: 1 }),
  S(66, 'mystery', 'Strange humming gadget', 'Engenhoca que zumbe', { note: 'Ask the GM.' }),
];

export const rollD666 = (d) => d() * 100 + d() * 10 + d();
export const artifactFor = (n) => ARTIFACTS.find((a) => n >= a.lo && n <= a.hi) || null;
export const scrapFor = (n) => SCRAP.find((s) => s.roll === n) || null;

// Random artifact, skipping anything the GM switched off and rolling again on 643-666.
export function rollArtifact(d, off = []) {
  const on = ARTIFACTS.filter((a) => !off.includes(a.key));
  if (!on.length) return null;
  for (let i = 0; i < 200; i++) {
    const n = rollD666(d);
    const a = artifactFor(n);
    if (a && !off.includes(a.key)) return { roll: n, key: a.key };
  }
  const a = on[Math.floor(Math.random() * on.length)];
  return { roll: a.lo, key: a.key };
}
export function rollScrap(d, off = []) {
  for (let i = 0; i < 200; i++) {
    const n = d() * 10 + d();
    const s = scrapFor(n);
    if (s && !off.includes(s.key)) return { roll: n, key: s.key };
  }
  return null;
}

// ---------- item instances on a sheet ----------
const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.trunc(Number(v) || 0)));
const str = (v, max) => String(v ?? '').slice(0, max);
const SKILL_KEYS = ['', 'endure', 'force', 'fight', 'sneak', 'move', 'shoot', 'scout', 'comprehend', 'knowzone', 'sense', 'manipulate', 'heal', 'jury'];

export function sanitizeItem(i = {}, id) {
  const weight = [0, 0.25, 0.5, 1, 2].includes(Number(i.weight)) ? Number(i.weight) : 1;
  const bonusMax = int(i.bonusMax ?? i.bonus, 0, 9);
  const protMax = int(i.protMax ?? i.prot, 0, 12);
  const devType = DEV_TYPES.includes(i.dev?.[0]) ? i.dev[0] : '';
  return {
    id: str(i.id || id, 12),
    key: str(i.key, 20),
    src: ['artifact', 'scrap', 'gear', 'craft', 'custom'].includes(i.src) ? i.src : 'custom',
    name: str(i.name, 40) || 'Item',
    pt: str(i.pt, 40),
    kind: KINDS.includes(i.kind) ? i.kind : 'gear',
    skill: SKILL_KEYS.includes(i.skill) ? i.skill : '',
    bonus: int(i.bonus, 0, bonusMax), bonusMax,
    dmg: int(i.dmg, 0, 9),
    range: RANGES.includes(i.range) ? i.range : '',
    prot: int(i.prot, 0, protMax), protMax,
    weight,
    doses: i.doses === null || i.doses === undefined || i.doses === '' ? null : int(i.doses, 0, 99),
    heal: HEALS.includes(i.heal) ? i.heal : '',
    ammo: !!i.ammo,
    oneUse: !!i.oneUse,
    understood: i.understood === undefined ? true : !!i.understood,
    dev: [devType, devType ? int(i.dev?.[1], 0, 99) : 0],
    devBonus: Object.fromEntries(Object.entries(i.devBonus || {}).filter(([k, v]) => DEV_TYPES.includes(k) && ['1', 'D6'].includes(v))),
    upgrades: int(i.upgrades, 0, 5),
    slot: SLOTS.includes(i.slot) ? i.slot : '',
    note: str(i.note, 300),
    notePt: str(i.notePt, 300),
    teaser: str(i.teaser, 200),
    teaserPt: str(i.teaserPt, 200),
    res: Object.fromEntries(Object.entries(i.res || {}).filter(([k]) => RES.includes(k)).map(([k, v]) => [k, int(v, 0, 99)])),
  };
}

// Build a new item from a catalog entry. d = D6 roller, used for D6 doses.
export function itemFrom(src, key, d, id) {
  if (src === 'artifact') {
    const a = ARTIFACTS.find((x) => x.key === key);
    if (!a) return null;
    const { lo, hi, doses, ...rest } = a;
    const made = sanitizeItem({ ...rest, src, bonusMax: a.bonus || 0, doses: doses === 'D6' ? d() : doses ?? null, understood: false }, id);
    // a car, moped or motorboat found in the Zone needs a Gearhead before its engine runs
    if (['car', 'moped', 'motorboat'].includes(key)) made.dead = true;
    return made;
  }
  if (src === 'scrap') {
    const s = SCRAP.find((x) => x.key === key);
    if (!s) return null;
    const { roll, ...rest } = s;
    return sanitizeItem({ ...rest, src }, id);
  }
  if (src === 'gear') {
    const g = GEAR.find((x) => x.key === key);
    return g ? sanitizeItem({ ...g, src }, id) : null;
  }
  return null;
}

// Carrying capacity: twice Strength. Heavy = 2, light = ½, tiny = 0; 4 rations of grub or water count as 1.
export function load(sheet) {
  const items = (sheet.items || []).reduce((n, i) => n + (i.kind === 'vehicle' && i.weight === 0 ? 0 : i.weight), 0);
  const res = sheet.res || {};
  const food = ((res.grub || 0) + (res.water || 0) + (sheet.tainted || 0)) / 4;
  const extra = Math.ceil((res.booze || 0) / 10) + (res.bullets > 40 ? 2 : res.bullets > 20 ? 1 : res.bullets > 10 ? 0.5 : 0);
  const multiplier = /burro de carga/i.test(sheet.talents || '') ? 4 : 2;
  return { used: items + food + extra, max: (sheet.attrs?.str || 0) * multiplier };
}

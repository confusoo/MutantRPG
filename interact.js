// Interactive objects on the map: examine cards, shops and little acts (radio,
// notice board, well, jukebox, memorial, telescope, easter eggs). Spots are the
// map details carrying look/shop/act plus the Ark camp's own list
// (public/ark-spots.js). Players use them from up to REACH squares away; the GM
// from anywhere. Everything that changes the table (a discovery, a visit to a
// shop) is decided here, never on the client.
import { findCard, spotList, spotGap, REACH } from './public/spots.js';
import { SHOPS } from './public/shops.js';
import { activeSector, tokenOnMap, layer, viewLevel } from './sectors.js';
import { placeRumours } from './zone-lore.js';

export const DEFAULT_RUMOURS = [
  'Dizem que o Barqueiro viu luzes azuis no meio do rio, três noites seguidas. Na quarta, não quis mais sair.',
  'Alguém trocou um rádio quebrado por duas cabras. As cabras eram, na verdade, uma cabra e um cachorro muito confuso.',
  'Tem uma porta de cofre no meio das ruínas do leste. Ninguém achou o resto do banco.',
  'O Ancião não dorme. Ele só fecha os olhos e conta quantos ainda estão vivos.',
  'Encontraram pegadas de bota no telhado da Enfermaria. Botas de quem não tem pé no chão.',
  'Um forasteiro pagou uma rodada inteira com uma moeda de ouro. Ainda tem gente tentando morder a moeda.',
  'Debaixo da Arca corre um cano tão grande que dá para andar em pé dentro. Dizem.',
  'As formigas da podridão estão marchando para o oeste. Ninguém sabe do que elas fogem.',
  'Uma criança achou um livro com figuras de bichos que ninguém conhece. Um deles tinha listras.',
  'O Mercante guarda uma caixa que nunca vende. Toda noite ele conversa com ela.',
];

const RADIO = [
  '…kkhh… repetindo: este é o sistema de alerta de emergência. Procure o abrigo mais próximo e… kssshh…',
  '…e a previsão para amanhã é de sol com possibilidade de… [chiado] …chuva ácida no litoral…',
  '…tocando agora o maior sucesso da semana, pedido pela ouvinte… krrr… do bairro…',
  '…a central informa que as linhas 4 e 7 estão interditadas até segunda ordem… shhh…',
  '…bip. bip. bip. [uma voz infantil conta até nove, e para]',
  '…se alguém ouvir esta mensagem, estamos no prédio da antena. Temos água. Não temos… kssh…',
  '…promoção imperdível: compre um e leve… [estática longa] …válido enquanto durarem os estoques.',
  '…você está ouvindo a Rádio Amanhecer, a voz da cidade que nunca para… krrhh…',
  '…atenção, motoristas: trânsito intenso no viaduto. Evitem a região do… [silêncio]',
  '…e o placar final ficou três a dois, numa virada histórica… zzzz…',
  '…morse? Três curtos, três longos, três curtos. Depois nada.',
  '…boa noite, e não se esqueçam de desligar a luz da cozinha. Até amanhã. Até amanhã. Até amanhã…',
];

const WELL = [
  'A água é fria e tem gosto de lata. Desce bem mesmo assim.',
  'Você bebe e vê seu reflexo tremer. Por um segundo, parece que tem mais alguém atrás de você.',
  'Uma folha seca gira na superfície. Alguém riscou “NÃO É PRA LAVAR PÉ” na borda.',
  'A caneca está amassada em forma de sorriso. A água tem um leve gosto de ferrugem e de casa.',
  'Ao fundo, uma moeda antiga brilha. Ninguém nunca teve coragem de pegar.',
  'Você bebe devagar. A sede vai embora; o cansaço, não.',
];

const GRAVE = [
  'Tito Cinzento', 'Mara dos Dedos', 'Dois-Rios', 'Zica', 'Velho Bento', 'Ninha', 'Guará',
  'Faísca', 'Irmãos Lopes', 'Cotó', 'Rosa Quebrada', 'Paçoca', 'Sargento Lima', 'Bia Tampinha',
];
const EPITAPHS = [
  'Foram buscar água limpa. A Zona ficou com eles.',
  'Saíram no inverno e prometeram voltar na primavera.',
  'Ninguém sabe o que aconteceu. Por isso a linha não termina.',
  'Alguém deixou uma flor de lata ao pé da placa.',
];

const SCOPE = [
  'Ao norte, a fumaça fina de uma fogueira que não é da Arca. Alguém mais está acordado.',
  'A leste, o rio brilha como uma lâmina. Uma silhueta de barco some atrás da curva.',
  'Torres tortas no horizonte, como dentes quebrados. Um pássaro enorme circula sobre elas.',
  'Ao sul, a estrada velha. Um ponto se move devagar demais para ser um animal.',
  'O vento levanta poeira vermelha a oeste. Tempestade em algumas horas, talvez menos.',
  'Nada. Só mato, ferrugem e céu. É estranho como isso acalma.',
];

const TUNES = [
  ['Valsa da Lata Velha', 0],
  ['Xote do Fim do Mundo', 1],
  ['Marchinha da Arca', 2],
];

// The reveal text of the Ark's easter eggs, kept off the public files.
const ARK_EGGS = {
  garrafa: 'Uma garrafa com um bilhete enrolado: “Se você achou isto, o mar ainda existe. — M.” A tinta é recente.',
  boneca: 'Uma boneca de plástico sem um braço, com um colar de tampinhas. Nas costas, a caneta: “Guardiã da Arca. Não mexa.”',
  placar: 'É um placar: “PREÁS 214 × LAGARTOS 213”. A última marca é dos Lagartos, e ninguém sabe quem são os Preás.',
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const sample = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n);
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// the spots of the map on screen, as the server sees them
// `p`: the spots of the floor that person stands on (the GM's: the live one)
export function spotsOf(room, p) {
  const live = activeSector(room);
  if (!live) return [];
  const s = layer(live, viewLevel(room, p));
  return spotList(s.details, { camp: !!s.camp && (s.floors?.[s.floor]?.level ?? 0) === 0, tiles: s.tiles, cols: s.cols });
}
export function findSpot(room, id, p) {
  if (typeof id !== 'string') return null;
  if (id.startsWith('item:')) {
    const floor = layer(activeSector(room), viewLevel(room, p));
    const item = floor?.items.find(it => it.id === id.slice(5) && (p.isGM || it.found));
    return item ? findCard(item) : null;
  }
  return spotsOf(room, p).find(x => x.id === id) || null;
}

// squares from the player's nearest token to the spot (Infinity: no token)
export function reach(room, p, spot) {
  let best = Infinity;
  for (const t of Object.values(room.tokens))
    if (t.owner === p.id && tokenOnMap(room, t, viewLevel(room, p))) best = Math.min(best, spotGap(t, spot));
  return best;
}
export const near = (room, p, spot) => !!spot && (p.isGM || reach(room, p, spot) <= REACH);

// a player stands at a shop counter: the shop id, or null
export function shopVisit(room, p, socket) {
  const at = socket.data.spot;
  if (!at) return null;
  const s = activeSector(room);
  const spot = s && s.id === at.sec && viewLevel(room, p) === at.level ? findSpot(room, at.id, p) : null;
  if (!spot?.shop || !SHOPS[spot.shop] || !near(room, p, spot)) {
    delete socket.data.spot;
    return null;
  }
  return spot;
}

// map details as players receive them: the reveal of an easter egg stays on the
// server until someone walks up to it. Cached by array so the map's identity
// check (and the atlas terrain cache) keeps working.
const shown = new WeakMap();
export function publicDetails(details) {
  if (!Array.isArray(details) || !details.some((d) => d?.act === 'egg')) return details;
  if (!shown.has(details))
    shown.set(details, details.map((d) => (d?.act === 'egg' && d.look ? { ...d, look: { t: d.look.t } } : d)));
  return shown.get(details);
}

export function registerInteract(on, { socket, broadcast, addLog, sendState }) {
  on('spot:edit', { gm: true }, (room, p, { id, sector, level, title, description, dialogue, reset }) => {
    const s = activeSector(room);
    if (!s || sector !== s.id || level !== viewLevel(room, p)) return { error: 'O mapa mudou. Abra o objeto novamente.' };
    const spot = findSpot(room, id, p);
    if (!spot || spot.shop) return { error: 'Objeto indisponível.' };
    const edits = ((s.spotTexts ||= {})[level] ||= {});
    if (reset) delete edits[id];
    else {
      const t = clean(title, 80);
      if (!t) return { error: 'Preencha o título.' };
      edits[id] = { t, d: String(description ?? '').trim().slice(0, 1200),
        dialogue: String(dialogue ?? '').trim().slice(0, 1200) };
    }
    broadcast(room);
    return { ok: true };
  });

  on('spot:use', {}, (room, p, { id }) => {
    const spot = findSpot(room, id, p);
    if (!spot) return { error: 'Nada para ver aí.' };
    if (!p.isGM) {
      const d = reach(room, p, spot);
      if (d === Infinity) return { error: 'Coloque seu token no mapa primeiro.' };
      if (d > REACH) return { error: 'Chegue mais perto.', far: true };
    }
    const edit = activeSector(room).spotTexts?.[viewLevel(room, p)]?.[id];
    if (edit) spot.look = { t: edit.t, d: edit.d };
    const egg = spot.act === 'egg';
    const look = spot.look ? { t: spot.look.t, d: egg ? undefined : spot.look.d } : null;
    const out = { ok: true, id: spot.id, look, act: spot.act || null, shop: spot.shop || null };
    if (spot.shop) {
      if (!SHOPS[spot.shop]) return { error: 'Loja desconhecida.' };
      if (!p.isGM) {
        const s = activeSector(room);
        socket.data.spot = { sec: s.id, level: viewLevel(room, p), id: spot.id };
        delete socket.data.merchant;
        sendState(room, p, socket);
      }
      return out;
    }
    switch (spot.act) {
      case 'radio':
        out.text = pick(RADIO);
        out.freq = (88 + Math.random() * 20).toFixed(1);
        break;
      case 'board': {
        const list = room.rumours?.length ? room.rumours : DEFAULT_RUMOURS;
        // a board out in the Zone tells first what is said about this place's surroundings
        const local = room.rumours?.length ? [] : placeRumours(activeSector(room)?.env);
        out.notes = [...sample(local, Math.min(2, local.length)), ...sample(list, Math.max(1, 3 - Math.min(2, local.length)))];
        if (p.isGM) out.all = list;
        break;
      }
      case 'well':
        out.text = pick(WELL);
        break;
      case 'jukebox': {
        const [title, tune] = pick(TUNES);
        Object.assign(out, { title, tune });
        break;
      }
      case 'grave':
        out.names = sample(GRAVE, 6);
        out.text = pick(EPITAPHS);
        break;
      case 'scope':
        out.text = pick(SCOPE);
        break;
      case 'egg': {
        const s = activeSector(room);
        out.text = edit ? edit.d : (spot.ark ? ARK_EGGS[spot.id.slice(2)] : spot.look?.d) || 'Você encontrou algo que não devia estar aqui.';
        if (p.isGM) break;
        const key = `${s.id}:${s.floor}:${spot.id}`;
        const mine = ((room.eggs ||= {})[p.id] ||= {});
        out.first = !mine[key];
        if (out.first) {
          mine[key] = Date.now();
          const name = room.sheets?.[p.id]?.name || p.name;
          addLog(room, { type: 'system', text: '✦ {name} encontrou algo curioso: {title}', args: { name, title: spot.look?.t || 'um segredo' } });
          broadcast(room);
        }
        break;
      }
    }
    if (edit?.dialogue) out.dialogue = edit.dialogue;
    return out;
  });

  // the overlay closed or the player walked off
  on('spot:leave', {}, (room, p) => {
    if (!socket.data.spot) return;
    delete socket.data.spot;
    sendState(room, p, socket);
  });

  // the GM writes the notice board's rumours (one per line); empty = the defaults
  on('rumours:set', { gm: true }, (room, p, { list }) => {
    if (!Array.isArray(list)) return { error: 'Lista inválida.' };
    room.rumours = list.map((x) => clean(x, 240)).filter(Boolean).slice(0, 40);
    if (!room.rumours.length) delete room.rumours;
    return { ok: true, list: room.rumours || DEFAULT_RUMOURS };
  });
}

export function rumourFor(room) {
  return pick(room.rumours?.length ? room.rumours : DEFAULT_RUMOURS);
}

// El Tigre (the Dealer): an NPC token (icon 'dealer') the GM drops on the map. When a
// player's token stands within one square of it, that player sits at his desk
// for a hand of blackjack. A win lets them pick a prize: a weapon, an artifact
// or a random piece of scrap. All cards live on the server; the dealer's face-down
// card and the deck never reach the browser.
import { randomInt } from 'node:crypto';
import { GEAR, ARTIFACTS } from './items.js';
import { tokenOnMap } from './sectors.js';

export const SUITS = ['S', 'H', 'D', 'C'];
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const PRIZES = ['weapon', 'artifact', 'random'];

export function newDeck(rand = randomInt) {
  const deck = SUITS.flatMap((s) => RANKS.map((r) => ({ r, s })));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// best total: aces count 11 while that doesn't bust
export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.r === 'A') { aces++; total += 11; } else total += ['J', 'Q', 'K'].includes(c.r) ? 10 : Number(c.r);
  }
  while (total > 21 && aces) { total -= 10; aces--; }
  return total;
}
const natural = (cards) => cards.length === 2 && handValue(cards) === 21;

// a token is the Dealer if it wears his icon, or if the GM named it after him
// (an icon picked twice in the grid gets unpicked, leaving only the name)
const DEALER_NAME = /tigre|tiger|crupi[eê]|dealer|vinte-e-um|blackjack/i;
export function isDealer(tok) {
  if (tok.icon === 'dealer') return true;
  if (tok.owner || !DEALER_NAME.test(tok.label || '')) return false;
  if (!tok.icon && !tok.img) tok.icon = 'dealer'; // and from now on he looks the part
  return true;
}

// squares between two tokens, counting diagonals (0 = touching... overlapping)
export function gap(a, b) {
  const dx = Math.max(0, a.x - (b.x + b.size - 1), b.x - (a.x + a.size - 1));
  const dy = Math.max(0, a.y - (b.y + b.size - 1), b.y - (a.y + a.size - 1));
  return Math.max(dx, dy);
}

// ---- one hand of blackjack, as plain state changes (tested on its own) ----
export function deal(rand = randomInt) {
  const deck = newDeck(rand);
  const g = { deck, p: [deck.pop()], d: [deck.pop()], phase: 'play', result: null };
  g.p.push(deck.pop());
  g.d.push(deck.pop());
  if (natural(g.p) || natural(g.d)) settle(g);
  return g;
}
export function hit(g) {
  if (g.phase !== 'play') return g;
  g.p.push(g.deck.pop());
  const v = handValue(g.p);
  if (v > 21) { g.phase = 'done'; g.result = 'bust'; } else if (v === 21) stand(g);
  return g;
}
export function stand(g) {
  if (g.phase !== 'play') return g;
  // the dealer draws to 17 and stands on every 17
  while (handValue(g.d) < 17) g.d.push(g.deck.pop());
  return settle(g);
}
function settle(g) {
  const p = handValue(g.p), d = handValue(g.d);
  if (natural(g.p) && !natural(g.d)) g.result = 'blackjack';
  else if (natural(g.d) && !natural(g.p)) g.result = 'lose';
  else if (d > 21 || p > d) g.result = 'win';
  else if (p === d) g.result = 'push';
  else g.result = 'lose';
  g.phase = g.result === 'win' || g.result === 'blackjack' ? 'choose' : 'done';
  return g;
}

// what one player is allowed to see of their own game
export function bjView(room, p) {
  const g = room.bj?.[p.id];
  if (!g) return null;
  const hide = g.phase === 'play';
  return {
    id: g.id,
    dealer: g.dealer,
    phase: g.phase,
    result: g.result,
    p: g.p,
    d: hide ? [g.d[0], { hidden: true }] : g.d,
    pv: handValue(g.p),
    dv: hide ? handValue([g.d[0]]) : handValue(g.d),
  };
}

export function registerBlackjack(on, { broadcast, addLog, uid, giveLoot }) {
  const pick = (arr) => arr[randomInt(arr.length)];
  const nameOf = (room, pid) => room.players[pid]?.name || '?';
  const log = (room, text, pid, extra = {}) => addLog(room, { type: 'system', text, args: { name: nameOf(room, pid), ...extra } });

  function start(room, pid, dealer) {
    room.bj ||= {};
    room.bj[pid] = { id: uid(), dealer: dealer.id, ...deal() };
    log(room, '🃏 {name} sits at El Tigre\'s table.', pid);
    finish(room, pid);
  }

  // after a move: anyone whose token now stands next to a dealer sits down
  function onMove(room, tok) {
    const pid = tok.owner;
    if (!pid || !room.sheets[pid] || room.bj?.[pid]) return;
    for (const d of Object.values(room.tokens)) {
      if (!isDealer(d) || d.hidden || d.id === tok.id || !tokenOnMap(room, d)) continue;
      if (d.dealt?.[pid]) continue;
      if (gap(tok, d) <= 1) return start(room, pid, d);
    }
  }

  // a hand that ended: log it, and win or lose the dealer won't deal to them again
  function finish(room, pid) {
    const g = room.bj[pid];
    if (!g || g.phase === 'play') return;
    if (g.logged !== g.result) {
      g.logged = g.result;
      const text = { blackjack: '🃏 Blackjack! {name} beat El Tigre.', win: '🃏 {name} beat El Tigre.', push: '🃏 {name} tied with El Tigre.', lose: '🃏 El Tigre beat {name}.', bust: '🃏 {name} went bust.' }[g.result];
      log(room, text, pid);
    }
    if (g.result !== 'push') {
      const d = room.tokens[g.dealer];
      if (d) (d.dealt ||= {})[pid] = true;
    }
  }

  const mine = (room, p) => room.bj?.[p.id] || null;

  on('bj:hit', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'play') return { error: 'No hand to play.' };
    hit(g);
    finish(room, p.id);
    broadcast(room);
  });
  on('bj:stand', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'play') return { error: 'No hand to play.' };
    stand(g);
    finish(room, p.id);
    broadcast(room);
  });
  // a tie: the dealer shuffles and deals again
  on('bj:again', {}, (room, p) => {
    const g = mine(room, p);
    if (!g || g.result !== 'push') return { error: 'No hand to play.' };
    Object.assign(g, deal(), { id: uid(), logged: null });
    finish(room, p.id);
    broadcast(room);
  });
  on('bj:choose', {}, (room, p, { prize }) => {
    const g = mine(room, p);
    if (!g || g.phase !== 'choose') return { error: 'No prize to take.' };
    if (!PRIZES.includes(prize)) return { error: 'Pick a prize.' };
    delete room.bj[p.id];
    if (prize === 'artifact') return giveLoot(room, p.id, 'artifact', '');
    if (prize === 'random') return giveLoot(room, p.id, 'scrap', '');
    const w = pick([...GEAR.filter((x) => x.kind === 'weapon').map((x) => ['gear', x.key]), ...ARTIFACTS.filter((x) => x.kind === 'weapon').map((x) => ['artifact', x.key])]);
    return giveLoot(room, p.id, w[0], w[1]);
  });
  // stand up: walking away mid-hand loses it; a prize can't be left behind
  on('bj:leave', {}, (room, p) => {
    const g = mine(room, p);
    if (!g) return;
    if (g.phase === 'choose') return { error: 'Pick your prize first.' };
    if (g.phase === 'play') { g.phase = 'done'; g.result = 'lose'; finish(room, p.id); }
    delete room.bj[p.id];
    broadcast(room);
  });
  // GM: the dealer shuffles up and deals to everybody again
  on('bj:reset', { gm: true }, (room, _p, { id }) => {
    const d = room.tokens[id];
    if (!d || !isDealer(d)) return { error: 'Not a dealer.' };
    d.dealt = {};
    broadcast(room);
  });

  return { onMove };
}
